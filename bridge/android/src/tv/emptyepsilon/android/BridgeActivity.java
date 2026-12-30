package tv.emptyepsilon.android;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.Presentation;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.MutableContextWrapper;
import android.graphics.Color;
import android.hardware.display.DisplayManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.Display;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import java.security.SecureRandom;
import java.util.UUID;

public final class BridgeActivity extends Activity implements DisplayManager.DisplayListener {
    private static final int INK = Color.rgb(8, 13, 25);
    private static final int FILE_REQUEST = 1;
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private DisplayManager displays;
    private WebView main, station;
    private MutableContextWrapper stationContext;
    private FrameLayout mainDeck, lowerDeck;
    private Button swap;
    private Presentation lower;
    private OfflineAssets assets;
    private QwenVoice qwen;
    private ThorController inputs;
    private ValueCallback<Uri[]> filePicker;
    private WebView filePickerView;
    private String session, code, mode = "offline", onlineCode = "";
    private AlertDialog rendererNotice;
    private ThorDiagnostics diagnostics;
    private ThorMicrophone microphone;
    private long lastRendererRecovery;
    private boolean singleStation, foreground;
    private final Runnable recoverRenderer = this::recoverRenderer;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        displays = getSystemService(DisplayManager.class);
        diagnostics = new ThorDiagnostics(this);
        microphone = new ThorMicrophone(this);
        qwen = new QwenVoice(this);
        assets = new OfflineAssets(getAssets(), qwen);
        inputs = new ThorController(this::controllerEvent);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(INK);
        mainDeck = new FrameLayout(this);
        root.addView(mainDeck, new LinearLayout.LayoutParams(-1, 0, 1));
        swap = new Button(this);
        swap.setAllCaps(false);
        swap.setTextColor(Color.rgb(173, 236, 225));
        swap.setBackgroundColor(Color.rgb(20, 34, 53));
        swap.setGravity(Gravity.CENTER);
        swap.setOnClickListener(view -> switchDeck());
        root.addView(swap, new LinearLayout.LayoutParams(-1, dp(44)));
        setContentView(root);

        session = state == null ? UUID.randomUUID().toString() : state.getString("session", UUID.randomUUID().toString());
        code = state == null ? roomCode() : state.getString("roomCode", roomCode());
        if (state != null) {
            mode = state.getString("mode", "offline");
            onlineCode = state.getString("onlineCode", "");
        }
        singleStation = state != null && state.getBoolean("singleStation");
        stationContext = new MutableContextWrapper(this);
        restoreWebViews();
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        state.putString("session", session);
        state.putString("roomCode", code);
        state.putString("mode", mode);
        state.putString("onlineCode", onlineCode);
        state.putBoolean("singleStation", singleStation);
        super.onSaveInstanceState(state);
    }

    @Override protected void onStart() {
        super.onStart();
        foreground = true;
        displays.registerDisplayListener(this, null);
        refreshDisplays();
        if (main == null || station == null) scheduleRecovery();
        immersive(getWindow());
    }

    @Override protected void onResume() {
        super.onResume();
        if (main != null) main.onResume();
        if (station != null) station.onResume();
    }

    @Override protected void onPause() {
        inputs.reset();
        if (main != null) main.onPause();
        if (station != null) station.onPause();
        super.onPause();
    }

    @Override protected void onStop() {
        foreground = false;
        displays.unregisterDisplayListener(this);
        detachLower();
        super.onStop();
    }

    @Override protected void onDestroy() {
        mainDeck.removeCallbacks(recoverRenderer);
        if (rendererNotice != null) rendererNotice.dismiss();
        diagnostics.close();
        microphone.detached(station);
        if (filePicker != null) filePicker.onReceiveValue(null);
        if (qwen != null) qwen.close();
        destroy(main);
        destroy(station);
        super.onDestroy();
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) immersive(getWindow());
    }

    @Override public void onDisplayAdded(int id) { refreshDisplays(); }
    @Override public void onDisplayRemoved(int id) { refreshDisplays(); }
    @Override public void onDisplayChanged(int id) { refreshDisplays(); }

    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode() == KeyEvent.KEYCODE_BACK && event.isLongPress()) {
            diagnostics.preview();
            return true;
        }
        return inputs != null && inputs.key(event) || super.dispatchKeyEvent(event);
    }

    @Override public boolean dispatchGenericMotionEvent(MotionEvent event) {
        return inputs != null && inputs.motion(event) || super.dispatchGenericMotionEvent(event);
    }

    private void controllerEvent(String event) {
        if (station == null) return;
        station.evaluateJavascript("window.dispatchEvent(new CustomEvent('epsilon-controller',{detail:" + event + "}))", null);
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        WebView active = lower != null || singleStation ? station : main;
        if (active == null) return;
        active.evaluateJavascript("(function(){const picker=document.querySelector('dialog.handheld-picker[open]');" +
            "if(picker){picker.close();return true}const d=document.querySelector('#sheet[open]');" +
            "if(!d)return false;d.querySelector('[data-act=back],[data-act=close]')?.click();return true})()", handled -> {
            if ("true".equals(handled) || !foreground) return;
            if (lower == null && singleStation) switchDeck();
            else if (!mode.equals("offline")) {
                if (active == main || main == null) leaveOnline();
                else main.evaluateJavascript("(function(){const d=document.querySelector('#sheet[open]');" +
                    "if(!d)return false;d.querySelector('[data-act=back],[data-act=close]')?.click();return true})()", closed -> {
                    if (!"true".equals(closed) && foreground) leaveOnline();
                });
            } else if (lower != null && main != null) main.evaluateJavascript(
                "document.querySelector('#sheet[open]')?.querySelector('[data-act=back],[data-act=close]')?.click()", null);
            else moveTaskToBack(true);
        });
    }

    private void refreshDisplays() {
        if (!foreground || station == null) return;
        Display next = null;
        for (Display display : displays.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)) {
            // The Thor firmware exposes the lower OLED as a presentation. Match
            // its panel in either rotation and avoid accidentally using HDMI.
            if (display.getDisplayId() == getDisplay().getDisplayId() ||
                    display.getState() == Display.STATE_OFF || !hasThorPanel(display)) continue;
            next = display;
            break;
        }
        if (lower != null && lower.isShowing() && next != null &&
                lower.getDisplay().getDisplayId() == next.getDisplayId()) return;
        if (lower != null) detachLower();
        if (next == null) return;

        Presentation presentation = new Presentation(this, next, android.R.style.Theme_Material_NoActionBar) {
            @Override public boolean dispatchKeyEvent(KeyEvent event) {
                return inputs.key(event) || super.dispatchKeyEvent(event);
            }
            @Override public boolean dispatchGenericMotionEvent(MotionEvent event) {
                return inputs.motion(event) || super.dispatchGenericMotionEvent(event);
            }
        };
        presentation.requestWindowFeature(Window.FEATURE_NO_TITLE);
        Window window = presentation.getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        window.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
        FrameLayout target = new FrameLayout(presentation.getContext());
        target.setBackgroundColor(INK);
        presentation.setContentView(target);
        presentation.setOnDismissListener(dialog -> {
            if (lower == presentation) detachLower();
        });
        try {
            presentation.show();
            window.setLayout(-1, -1);
            immersive(window);
            lower = presentation;
            lowerDeck = target;
            remove(station);
            stationContext.setBaseContext(presentation.getContext());
            attach(target, station);
            refreshLayer();
        } catch (WindowManager.InvalidDisplayException unavailable) {
            presentation.dismiss();
        }
    }

    private void detachLower() {
        if (lower == null) return;
        Presentation showing = lower;
        lower = null;
        lowerDeck = null;
        remove(station);
        stationContext.setBaseContext(this);
        if (station != null) attach(mainDeck, station);
        showing.dismiss();
        refreshLayer();
    }

    private static boolean hasThorPanel(Display display) {
        for (Display.Mode mode : display.getSupportedModes()) {
            int width = mode.getPhysicalWidth();
            int height = mode.getPhysicalHeight();
            if (Math.max(width, height) == 1240 && Math.min(width, height) == 1080) return true;
        }
        return false;
    }

    private void switchDeck() {
        if (lower != null) return;
        singleStation = !singleStation;
        refreshLayer();
    }

    private void refreshLayer() {
        boolean both = lower != null;
        boolean stationInFront = !both && singleStation;
        // Keep the host attached when its view is covered on a single display.
        // The browser simulation pauses when its document becomes hidden.
        View front = stationInFront ? station : main;
        if (front != null) {
            front.bringToFront();
            front.requestFocus();
        }
        if (main != null) main.setImportantForAccessibility(stationInFront
            ? View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS : View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        if (station != null) station.setImportantForAccessibility(both || stationInFront
            ? View.IMPORTANT_FOR_ACCESSIBILITY_AUTO : View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        swap.setVisibility(both ? View.GONE : View.VISIBLE);
        swap.setText(stationInFront ? "Viewscreen" : "Controls");
    }

    private WebView webView(Context context) {
        WebView view = new WebView(context);
        view.setBackgroundColor(INK);
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (qwen != null) view.addJavascriptInterface(qwen, "EpsilonQwen");
        view.addJavascriptInterface(diagnostics, "EpsilonDiagnostics");
        view.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView source, WebResourceRequest request) {
                return assets.load(request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView source, WebResourceRequest request) {
                if (request.isForMainFrame()) route(request.getUrl());
                return true;
            }
            @Override public boolean onRenderProcessGone(WebView source, RenderProcessGoneDetail detail) {
                return rendererExited(source, detail);
            }
        });
        view.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                Uri origin = request.getOrigin();
                String page = view.getUrl();
                boolean packagedStation = view == station && !mode.equals("offline") && page != null &&
                    OfflineAssets.isOnline(Uri.parse(page)) && origin != null &&
                    OfflineAssets.ONLINE_ORIGIN.equals(origin.toString().replaceAll("/+$", ""));
                microphone.request(view, request, packagedStation);
            }

            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                microphone.canceled(request);
            }

            @Override public boolean onShowFileChooser(WebView source, ValueCallback<Uri[]> callback,
                                                       FileChooserParams params) {
                if (filePicker != null) filePicker.onReceiveValue(null);
                filePicker = callback;
                filePickerView = source;
                try {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                    startActivityForResult(intent, FILE_REQUEST);
                } catch (ActivityNotFoundException unavailable) {
                    filePicker = null;
                    filePickerView = null;
                    callback.onReceiveValue(null);
                }
                return true;
            }
        });
        return view;
    }

    private boolean rendererExited(WebView source, RenderProcessGoneDetail detail) {
        diagnostics.rendererExit(source == main, detail);
        microphone.detached(source);
        Log.w("EpsilonDisplay", (source == main ? "Viewscreen" : "Station")
            + " renderer exited; crashed=" + detail.didCrash() + ", priority=" + detail.rendererPriorityAtExit());
        // A renderer can serve both WebViews. Android invokes this callback for
        // each affected view and would terminate the app if any is unhandled.
        if (filePickerView == source) {
            filePickerView = null;
            filePicker = null;
        }
        if (source == main) main = null;
        if (source == station) station = null;
        destroy(source);
        scheduleRecovery();
        return true;
    }

    private void scheduleRecovery() {
        mainDeck.removeCallbacks(recoverRenderer);
        mainDeck.postDelayed(recoverRenderer, 300);
    }

    private void recoverRenderer() {
        if (!foreground || isFinishing() || rendererNotice != null) return;
        inputs.reset();
        long now = SystemClock.elapsedRealtime();
        if (lastRendererRecovery != 0 && now - lastRendererRecovery < 15_000) {
            rendererNotice = new AlertDialog.Builder(this)
                .setTitle("Bridge display stopped")
                .setMessage("Restart the display to reconnect to your latest mission checkpoint.")
                .setCancelable(false)
                .setNeutralButton("Diagnostics", null)
                .setPositiveButton("Restart display", (dialog, which) -> {
                    lastRendererRecovery = SystemClock.elapsedRealtime();
                    restoreWebViews();
                })
                .setOnDismissListener(dialog -> rendererNotice = null)
                .show();
            // Keep Restart available after closing the report.
            rendererNotice.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(v -> diagnostics.preview());
            return;
        }
        lastRendererRecovery = now;
        restoreWebViews();
    }

    private void restoreWebViews() {
        if (main == null) {
            main = webView(this);
            attach(mainDeck, main);
            main.loadUrl(deckUrl(mode.equals("offline") || mode.equals("host") ? "/tv/" : "/screen/"));
        }
        if (station == null) {
            station = webView(stationContext);
            attach(lowerDeck == null ? mainDeck : lowerDeck, station);
            station.loadUrl(deckUrl("/join/"));
        }
        refreshLayer();
        if (foreground) refreshDisplays();
    }

    private String deckUrl(String path) {
        if (mode.equals("offline")) return OfflineAssets.ORIGIN + path + "?handheld=" + session + "#" + code;
        boolean screen = path.equals("/screen/");
        String invite = mode.equals("fleet") && !screen ? "" : screen ? onlineCode.split("\\.")[0] : onlineCode;
        return OfflineAssets.ONLINE_ORIGIN + OfflineAssets.ONLINE_PATH + path + "?handheld=" + session +
            "&mode=" + mode + (screen && mode.equals("fleet") ? "&fleet=1" : "") + "#" + invite;
    }

    private void route(Uri url) {
        if (OfflineAssets.isOnline(url) && (OfflineAssets.ONLINE_PATH + "/handheld/offline/").equals(url.getPath())) {
            leaveOnline();
            return;
        }
        if (!mode.equals("offline") || !OfflineAssets.isLocal(url)) return;
        String path = url.getPath();
        if (path == null || !path.matches("/handheld/(host|crew|fleet|display)/")) return;
        String next = path.split("/")[2];
        String invite = next.equals("host") ? roomCode() : url.getFragment();
        if (invite == null || !invite.matches("[A-HJ-NP-Z2-9]{8}" + (next.equals("crew") ? "(\\.[A-F0-9]{8})?" : ""))) return;
        switchMode(next, invite);
    }

    private void leaveOnline() {
        if (mode.equals("offline") || !foreground) return;
        new AlertDialog.Builder(this)
            .setTitle(mode.equals("host") ? "End this room for all players?" : "Leave this room?")
            .setMessage("Return to the offline bridge on this device.")
            .setNegativeButton("Stay", null)
            .setPositiveButton("Return offline", (dialog, which) -> {
                // Give the host time to flush the room-closed notice, or the
                // remote station time to release its seat before navigation.
                WebView owner = mode.equals("host") ? main : station;
                if (owner != null) owner.evaluateJavascript("window.dispatchEvent(new Event('epsilon-online-leave'))", null);
                mainDeck.postDelayed(() -> {
                    if (!isDestroyed() && !isFinishing()) switchMode("offline", "");
                }, 400);
            })
            .show();
    }

    private void switchMode(String next, String invite) {
        inputs.reset();
        microphone.detached(station);
        mode = next;
        onlineCode = invite;
        session = UUID.randomUUID().toString();
        singleStation = next.equals("crew");
        // Replace both documents together. A guest must never keep the
        // previous simulation or another ship's station underneath it.
        if (main != null) main.loadUrl(deckUrl(next.equals("offline") || next.equals("host") ? "/tv/" : "/screen/"));
        if (station != null) station.loadUrl(deckUrl("/join/"));
        refreshLayer();
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == ThorMicrophone.REQUEST_CODE) microphone.permissionResult();
    }

    @Deprecated
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != FILE_REQUEST || filePicker == null) return;
        Uri[] files = null;
        if (result == RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            if (clip != null) {
                files = new Uri[clip.getItemCount()];
                for (int i = 0; i < files.length; i++) files[i] = clip.getItemAt(i).getUri();
            } else if (data.getData() != null) files = new Uri[]{data.getData()};
        }
        ValueCallback<Uri[]> callback = filePicker;
        filePicker = null;
        filePickerView = null;
        callback.onReceiveValue(files);
    }

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }

    private static void immersive(Window window) {
        window.setDecorFitsSystemWindows(false);
        WindowInsetsController chrome = window.getInsetsController();
        if (chrome != null) {
            chrome.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            chrome.hide(WindowInsets.Type.systemBars());
        }
    }

    private static void attach(FrameLayout parent, View view) {
        parent.addView(view, new FrameLayout.LayoutParams(-1, -1));
    }

    private static void remove(View view) {
        if (view != null && view.getParent() instanceof ViewGroup) ((ViewGroup)view.getParent()).removeView(view);
    }

    private static void destroy(WebView view) {
        if (view == null) return;
        remove(view);
        view.destroy();
    }

    private static String roomCode() {
        SecureRandom random = new SecureRandom();
        StringBuilder code = new StringBuilder(8);
        for (int i = 0; i < 8; i++) code.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
        return code.toString();
    }
}
