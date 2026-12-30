package tv.emptyepsilon.android;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlertDialog;
import android.app.ApplicationExitInfo;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.widget.Toast;
import java.time.Instant;
import java.util.List;

/** App-private, bounded records. No console text, URLs, crash dumps or room data. */
final class ThorDiagnostics {
    private static boolean crashRecorderInstalled;
    private final Activity activity;
    private final SharedPreferences records;
    private AlertDialog dialog;
    private long nextSample;

    ThorDiagnostics(Activity activity) {
        this.activity = activity;
        records = activity.getSharedPreferences("thor-diagnostics", Context.MODE_PRIVATE);
        installJavaCrashRecorder(records);
    }

    private static synchronized void installJavaCrashRecorder(SharedPreferences records) {
        if (crashRecorderInstalled) return;
        Thread.UncaughtExceptionHandler previous = Thread.getDefaultUncaughtExceptionHandler();
        if (previous == null) return;
        Thread.setDefaultUncaughtExceptionHandler((thread, failure) -> {
            try {
                Throwable cause = failure;
                for (int i = 0; i < 4 && cause.getCause() != null && cause.getCause() != cause; i++)
                    cause = cause.getCause();
                StringBuilder stack = new StringBuilder().append(Instant.now()).append(' ')
                    .append(cause.getClass().getName());
                StackTraceElement[] frames = cause.getStackTrace();
                for (int i = 0; i < Math.min(frames.length, 12) && stack.length() < 2000; i++) {
                    StackTraceElement frame = frames[i];
                    stack.append("\n  ").append(frame.getClassName()).append('.')
                        .append(frame.getMethodName()).append(':').append(frame.getLineNumber());
                }
                // Android may terminate the process as soon as its handler runs.
                records.edit().putString("java", stack.toString()).commit();
            } catch (RuntimeException | OutOfMemoryError ignored) {
                // Let Android handle the original failure even if storage fails.
            } finally {
                previous.uncaughtException(thread, failure);
            }
        });
        crashRecorderInstalled = true;
    }

    private synchronized void append(String key, int limit, String line) {
        String[] previous = records.getString(key, "").split("\n", limit);
        StringBuilder result = new StringBuilder().append(Instant.now()).append(' ').append(line);
        for (int i = 0; i < previous.length && i < limit - 1 && !previous[i].isEmpty(); i++)
            result.append('\n').append(previous[i]);
        records.edit().putString(key, result.toString()).apply();
    }

    void rendererExit(boolean main, RenderProcessGoneDetail detail) {
        append("renderer", 6, (main ? "Viewscreen" : "Station")
            + (detail.didCrash() ? " crashed" : " killed") + " priority=" + detail.rendererPriorityAtExit());
    }

    @JavascriptInterface public void graphicsFault(String code) {
        if ("context-lost".equals(code) || "context-restored".equals(code) ||
                "fallback".equals(code) || "backend-failed".equals(code)) append("graphics", 6, code);
    }

    // The two views may run on different WebView bridge threads. Keep separate
    // histories so a long Tactical test cannot evict the preceding 3D run.
    @JavascriptInterface public synchronized void sample(String view, String line) {
        if (!("3D".equals(view) || "Tactical".equals(view) || "Other".equals(view))
                || line == null || line.length() > 400 || !line.matches("[a-zA-Z0-9 _.,%=/+-]+")) return;
        long now = SystemClock.elapsedRealtime();
        if (now < nextSample) return;
        nextSample = now + 500;
        // Keep device profiling opt-in and omit the mission and player context.
        int metrics = line.indexOf("quality=");
        if (metrics >= 0 && android.util.Log.isLoggable("EpsilonFrames", android.util.Log.DEBUG))
            android.util.Log.d("EpsilonFrames", line.substring(metrics));
        String bucket = line.contains(" comparison ") ? "Comparison " + view : view;
        append(bucket, 4, line);
    }

    private static String reason(int id) {
        switch (id) {
            case ApplicationExitInfo.REASON_CRASH: return "Java crash";
            case ApplicationExitInfo.REASON_CRASH_NATIVE: return "native crash";
            case ApplicationExitInfo.REASON_ANR: return "ANR";
            case ApplicationExitInfo.REASON_LOW_MEMORY: return "low memory";
            case ApplicationExitInfo.REASON_SIGNALED: return "signal";
            case ApplicationExitInfo.REASON_USER_REQUESTED: return "user requested";
            case ApplicationExitInfo.REASON_EXIT_SELF: return "self exit";
            case ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE: return "excessive resource use";
            default: return "other";
        }
    }

    private String report() {
        StringBuilder text = new StringBuilder("EmptyEpsilon TV ");
        try {
            text.append(activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0).versionName);
        } catch (PackageManager.NameNotFoundException ignored) { text.append("?"); }
        PackageInfo web = WebView.getCurrentWebViewPackage();
        text.append(" / ").append(Build.MODEL).append(" / Android ").append(Build.VERSION.RELEASE)
            .append(" / WebView ").append(web == null ? "?" : web.versionName)
            .append("\n\nAndroid process exits (UTC, newest first)\n");
        try {
            ActivityManager manager = activity.getSystemService(ActivityManager.class);
            List<ApplicationExitInfo> exits = manager.getHistoricalProcessExitReasons(null, 0, 6);
            if (exits.isEmpty()) text.append("None reported\n");
            for (ApplicationExitInfo exit : exits) {
                text.append(Instant.ofEpochMilli(exit.getTimestamp()))
                    .append(activity.getPackageName().equals(exit.getProcessName()) ? " app " : " child ")
                    .append(reason(exit.getReason())).append(" (").append(exit.getReason())
                    .append(") status=").append(exit.getStatus()).append(" PSS=").append(exit.getPss())
                    .append(" KiB RSS=").append(exit.getRss()).append(" KiB\n");
            }
        } catch (RuntimeException unavailable) { text.append("Unavailable\n"); }
        text.append("\nLatest uncaught Java error\n").append(records.getString("java", "None recorded"))
            .append("\n\nWebView renderer exits\n").append(records.getString("renderer", "None recorded"))
            .append("\n\nGraphics events\n").append(records.getString("graphics", "None recorded"))
            .append("\n\nMain display samples (up to 4 seconds per reading)");
        for (String key : new String[]{"Comparison 3D", "Comparison Tactical"})
            text.append("\n\n").append(key).append('\n').append(records.getString(key, "No samples"));
        for (String key : new String[]{"Comparison Other", "3D", "Tactical", "Other"}) {
            String samples = records.getString(key, "");
            if (!samples.isEmpty()) text.append("\n\n").append(key).append('\n').append(samples);
        }
        return text.toString();
    }

    // JavaScript can request a preview, never read the report or write the clipboard.
    @JavascriptInterface public void preview() {
        activity.runOnUiThread(() -> {
            if (dialog != null || activity.isFinishing() || activity.isDestroyed()) return;
            String content = report();
            dialog = new AlertDialog.Builder(activity)
                .setTitle("Local diagnostics")
                .setMessage(content)
                .setPositiveButton("Copy report", (d, which) -> {
                    activity.getSystemService(ClipboardManager.class)
                        .setPrimaryClip(ClipData.newPlainText("EmptyEpsilon TV diagnostics", content));
                    Toast.makeText(activity, "Diagnostics copied", Toast.LENGTH_SHORT).show();
                })
                .setNegativeButton("Close", null)
                .setOnDismissListener(d -> dialog = null)
                .show();
        });
    }

    void close() {
        if (dialog != null) dialog.dismiss();
    }
}
