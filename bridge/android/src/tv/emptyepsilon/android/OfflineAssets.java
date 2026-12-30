package tv.emptyepsilon.android;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class OfflineAssets {
    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST;
    static final String ONLINE_ORIGIN = "https://tmansmann0.github.io";
    static final String ONLINE_PATH = "/EmptyEpsilon-TV";
    private static final Pattern RANGE = Pattern.compile("bytes=(\\d+)-(\\d*)");
    private final AssetManager assets;
    private final QwenVoice qwen;

    OfflineAssets(AssetManager assets, QwenVoice qwen) {
        this.assets = assets;
        this.qwen = qwen;
    }

    static boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPort() == -1 &&
            uri.getUserInfo() == null;
    }

    static boolean isOnline(Uri url) {
        return url.toString().startsWith(ONLINE_ORIGIN + ONLINE_PATH + "/");
    }

    // The relay checks the Pages origin. Both origins serve only APK bytes,
    // including workers and dynamic scripts. Never fall through to HTTP.
    WebResourceResponse load(WebResourceRequest request) {
        Uri url = request.getUrl();
        if (!isLocal(url) && !isOnline(url)) return response(403, "Offline", "text/plain", null, Collections.emptyMap());
        String path = url.getPath();
        if (isOnline(url)) path = path.substring(ONLINE_PATH.length());
        if (request.isForMainFrame() && !("/tv/".equals(path) || "/join/".equals(path) || "/screen/".equals(path)))
            return response(403, "Blocked", "text/plain", null, Collections.emptyMap());
        if (path == null || path.contains("\\") || path.indexOf('\0') >= 0 ||
                Pattern.compile("(^|/)\\.{1,2}(/|$)").matcher(path).find()) {
            return response(404, "Not Found", "text/plain", null, Collections.emptyMap());
        }
        if (path.endsWith("/")) path += "index.html";
        if (qwen != null && path.startsWith("/__qwen/")) {
            byte[] wav = qwen.audio(path.substring("/__qwen/".length()));
            if (wav != null) return response(200, "OK", "audio/wav", new ByteArrayInputStream(wav),
                Collections.singletonMap("Cache-Control", "no-store"));
        }
        String file = "game" + path;
        String mime = mime(file);
        try {
            // The JS pack reader retains the whole response on a 200. Honor its
            // byte ranges so the renderer only holds the requested meshes and maps.
            if (file.endsWith(".pack") || mime.startsWith("audio/") || mime.startsWith("video/")) {
                return rangedAsset(request, file, mime);
            }
            return response(200, "OK", mime, assets.open(file, AssetManager.ACCESS_STREAMING), Collections.emptyMap());
        } catch (IOException | NumberFormatException e) {
            return response(404, "Not Found", "text/plain", null, Collections.emptyMap());
        }
    }

    private WebResourceResponse rangedAsset(WebResourceRequest request, String file, String mime) throws IOException {
        String slice = file.endsWith(".pack") ? request.getUrl().getQueryParameter("slice") : null;
        String range = null;
        for (Map.Entry<String, String> header : request.getRequestHeaders().entrySet()) {
            if ("Range".equalsIgnoreCase(header.getKey())) range = header.getValue();
        }
        // Chromium may apply a second seek to intercepted Range responses.
        // A pack slice is its own URL and starts at offset zero for WebView.
        if (slice != null) range = "bytes=" + slice;
        try (AssetFileDescriptor descriptor = assets.openFd(file)) {
            long size = descriptor.getLength();
            Map<String, String> headers = new HashMap<>();
            headers.put("Accept-Ranges", "bytes");
            if (range == null) {
                headers.put("Content-Length", Long.toString(size));
                return response(200, "OK", mime, assets.open(file, AssetManager.ACCESS_STREAMING), headers);
            }
            Matcher match = RANGE.matcher(range);
            long start = match.matches() ? Long.parseLong(match.group(1)) : size;
            long end = start < size && !match.group(2).isEmpty()
                ? Math.min(size - 1, Long.parseLong(match.group(2))) : size - 1;
            if (start >= size || end < start) {
                headers.put("Content-Range", "bytes */" + size);
                return response(416, "Range Not Satisfiable", mime, null, headers);
            }
            if (slice == null) headers.put("Content-Range", "bytes " + start + "-" + end + "/" + size);
            headers.put("Content-Length", Long.toString(end - start + 1));
            InputStream stream = assets.open(file, AssetManager.ACCESS_RANDOM);
            try {
                if (stream.skip(start) != start) throw new IOException("Unable to seek in " + file);
            } catch (IOException error) {
                stream.close();
                throw error;
            }
            // Asset streams end at their own entry boundary. Bound the requested slice too.
            return response(slice == null ? 206 : 200, slice == null ? "Partial Content" : "OK",
                mime, new Slice(stream, end - start + 1), headers);
        }
    }

    private static WebResourceResponse response(int status, String reason, String mime, InputStream stream,
                                                 Map<String, String> headers) {
        String encoding = mime.startsWith("text/") || mime.equals("application/json") ? "UTF-8" : null;
        return new WebResourceResponse(mime, encoding, status, reason, headers,
            stream == null ? new ByteArrayInputStream(new byte[0]) : stream);
    }

    private static String mime(String file) {
        String ext = file.substring(file.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "lua": case "txt": case "md": case "wgsl": return "text/plain";
            case "json": return "application/json";
            case "wasm": return "application/wasm";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "gif": return "image/gif";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            case "mp3": return "audio/mpeg";
            case "wav": return "audio/wav";
            case "ogg": return "audio/ogg";
            case "mp4": return "video/mp4";
            default: return "application/octet-stream";
        }
    }

    private static final class Slice extends InputStream {
        private final InputStream stream;
        private long remaining;

        Slice(InputStream stream, long remaining) {
            this.stream = stream;
            this.remaining = remaining;
        }

        @Override public int available() throws IOException {
            return (int)Math.min(remaining, stream.available());
        }

        @Override public int read() throws IOException {
            if (remaining == 0) return -1;
            int byteValue = stream.read();
            if (byteValue != -1) remaining--;
            return byteValue;
        }

        @Override public int read(byte[] buffer, int offset, int length) throws IOException {
            if (length == 0) return 0;
            if (remaining == 0) return -1;
            int count = stream.read(buffer, offset, (int)Math.min(length, remaining));
            if (count > 0) remaining -= count;
            return count;
        }

        @Override public void close() throws IOException {
            stream.close();
        }
    }
}
