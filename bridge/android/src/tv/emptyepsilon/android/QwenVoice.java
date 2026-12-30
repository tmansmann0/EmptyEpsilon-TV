package tv.emptyepsilon.android;

import android.content.Context;
import android.os.CancellationSignal;
import android.webkit.JavascriptInterface;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;

final class QwenVoice {
    private static final String SOURCE = "https://huggingface.co/Serveurperso/Qwen3-TTS-GGUF/resolve/" +
        "b7ee2e8c7459c3bea99da23e3d178125a7d1713c/";
    private static final Model TALKER = new Model("qwen-talker-0.6b-customvoice-Q4_K_M.gguf", 604878080,
        "b3a7e6613d80f8a703c06267fc1e94d48ce91932ab82ab6e31c50f4ca4868e1e");
    private static final Model CODEC = new Model("qwen-tokenizer-12hz-Q4_K_M.gguf", 254974752,
        "cf3788b4d50aaa665fb6e57c170396aae03a3555fea52d2b5d0cda902d658039");
    private static final long TOTAL = (long)TALKER.bytes + CODEC.bytes;
    private static final String SPEAKERS = " aiden dylan eric ono_anna ryan serena sohee uncle_fu vivian ";
    private final File directory;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile boolean enabled;
    private volatile long received;
    private volatile String phase = "off";
    private volatile Job current;
    private volatile int activation;
    private long handle;
    private boolean runtimeLoaded;
    private boolean closed;

    QwenVoice(Context context) {
        directory = new File(context.getNoBackupFilesDir(), "qwen3tts");
    }

    @JavascriptInterface public String status() {
        Job job = current;
        String activity = job == null ? "idle" : !job.finished ? "synthesizing" : job.wav == null ? "error" : "ready";
        return phase + ":" + received + ":" + TOTAL + ":" + activity
            + (job == null ? "" : ":" + job.part + ":" + job.parts);
    }

    @JavascriptInterface public synchronized void enable(boolean value) {
        if (closed || value == enabled && (!value || !"error".equals(phase))) return;
        enabled = value;
        int ticket = ++activation;
        if (!value) {
            cancelCurrent();
            phase = "off";
            executor.execute(this::free);
            return;
        }
        phase = "download";
        received = 0;
        executor.execute(() -> prepare(ticket));
    }

    private void prepare(int ticket) {
        if (!active(ticket)) return;
        try {
            if (!runtimeLoaded) {
                System.loadLibrary("epsilon_qwen");
                runtimeLoaded = true;
            }
            if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Model directory unavailable");
            download(TALKER, ticket, 0);
            download(CODEC, ticket, TALKER.bytes);
            if (active(ticket)) phase = "ready";
        } catch (LinkageError error) {
            android.util.Log.w("EpsilonQwen", "Local speech runtime unavailable", error);
            if (active(ticket)) phase = "unavailable";
        } catch (Exception error) {
            if (active(ticket)) {
                android.util.Log.w("EpsilonQwen", "Unable to prepare Qwen speech files", error);
                phase = "error";
            }
        }
    }

    private boolean active(int ticket) { return enabled && activation == ticket; }

    private void download(Model model, int ticket, long prior) throws Exception {
        if (!active(ticket)) return;
        File complete = new File(directory, model.name);
        if (complete.length() == model.bytes) {
            received = prior + model.bytes;
            return;
        }
        if (directory.getUsableSpace() < model.bytes + 20_000_000L)
            throw new IOException("Insufficient model storage");
        File part = new File(directory, model.name + ".part");
        HttpsURLConnection connection = (HttpsURLConnection)new URL(SOURCE + model.name).openConnection();
        connection.setConnectTimeout(20_000);
        connection.setReadTimeout(30_000);
        MessageDigest hash = MessageDigest.getInstance("SHA-256");
        try {
            if (connection.getResponseCode() != 200) throw new IOException("Model server response " + connection.getResponseCode());
            try (BufferedInputStream input = new BufferedInputStream(connection.getInputStream());
                 FileOutputStream output = new FileOutputStream(part)) {
                byte[] bytes = new byte[131072];
                long count = 0;
                for (int length; (length = input.read(bytes)) >= 0;) {
                    if (!active(ticket)) return;
                    count += length;
                    if (count > model.bytes) throw new IOException("Invalid model size");
                    hash.update(bytes, 0, length);
                    output.write(bytes, 0, length);
                    received = prior + count;
                }
                if (count != model.bytes || !model.sha.equals(hex(hash.digest()))) throw new IOException("Model checksum mismatch");
                output.getFD().sync();
            }
            if (active(ticket) && !part.renameTo(complete)) throw new IOException("Could not install model weights");
        } finally {
            connection.disconnect();
            part.delete();
        }
    }

    @JavascriptInterface public synchronized String speak(String speaker, String line, int part, int parts) {
        if (closed || !enabled || !"ready".equals(phase) || speaker == null || line == null ||
                !speaker.matches("[a-z_]{1,12}") || !SPEAKERS.contains(" " + speaker + " ") ||
                line.isEmpty() || line.length() > 4000) return "";
        cancelCurrent();
        Job job = new Job(part, parts);
        current = job;
        executor.execute(() -> render(job, speaker, line));
        return job.id;
    }

    private void render(Job job, String speaker, String line) {
        // Keep the UI ahead of speech without confining the inference
        // workers to Android's background CPU group during an active call.
        android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_DEFAULT + 2);
        if (job.signal.isCanceled()) return;
        try {
            if (handle == 0) handle = load(new File(directory, TALKER.name).getPath(), new File(directory, CODEC.name).getPath());
            if (handle != 0 && !job.signal.isCanceled()) {
                int tokens = Math.min(1100, Math.max(90, 45 + line.length() * 3));
                job.wav = generate(handle, speaker, line.getBytes(StandardCharsets.UTF_8), tokens, job.signal);
            }
        } catch (RuntimeException | UnsatisfiedLinkError error) {
            android.util.Log.w("EpsilonQwen", "Local speech generation failed", error);
        } finally { job.finished = true; }
    }

    @JavascriptInterface public String result(String id) {
        Job job = current;
        if (job == null || !job.id.equals(id) || job.signal.isCanceled()) return "missing";
        if (!job.finished) return "pending";
        return job.wav == null ? "error" : "ready";
    }

    byte[] audio(String id) {
        Job job = current;
        return job != null && job.id.equals(id) && job.finished && !job.signal.isCanceled() ? job.wav : null;
    }

    @JavascriptInterface public synchronized void cancel(String id) {
        if (current != null && current.id.equals(id)) cancelCurrent();
    }

    private void cancelCurrent() {
        if (current != null) current.signal.cancel();
        current = null;
    }

    synchronized void close() {
        if (closed) return;
        enable(false);
        closed = true;
        executor.shutdown();
    }

    private void free() {
        if (handle != 0) release(handle);
        handle = 0;
    }

    private static String hex(byte[] data) {
        StringBuilder value = new StringBuilder(data.length * 2);
        for (byte entry : data) {
            int n = entry & 255;
            value.append(Character.forDigit(n >>> 4, 16)).append(Character.forDigit(n & 15, 16));
        }
        return value.toString();
    }

    private static final class Model {
        final String name, sha;
        final int bytes;
        Model(String name, int bytes, String sha) { this.name = name; this.bytes = bytes; this.sha = sha; }
    }

    private static final class Job {
        final String id = UUID.randomUUID().toString();
        final CancellationSignal signal = new CancellationSignal();
        final int part, parts;
        Job(int part, int parts) { this.part = part; this.parts = parts; }
        byte[] wav;
        volatile boolean finished;
    }

    private static native long load(String talker, String codec);
    private static native byte[] generate(long handle, String speaker, byte[] text, int tokens, CancellationSignal signal);
    private static native void release(long handle);
}
