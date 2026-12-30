package tv.emptyepsilon.android;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import android.webkit.WebView;

final class ThorMicrophone {
    static final int REQUEST_CODE = 2;
    private static final String AUDIO = PermissionRequest.RESOURCE_AUDIO_CAPTURE;
    private final Activity activity;
    private PermissionRequest pending;
    private WebView owner;

    ThorMicrophone(Activity activity) { this.activity = activity; }

    void request(WebView view, PermissionRequest request, boolean fromPackagedStation) {
        boolean audio = false;
        for (String resource : request.getResources()) {
            if (AUDIO.equals(resource)) audio = true;
        }
        if (!fromPackagedStation || !audio || pending != null) {
            request.deny();
        } else if (granted()) {
            request.grant(new String[]{AUDIO});
        } else {
            pending = request;
            owner = view;
            activity.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQUEST_CODE);
        }
    }

    void permissionResult() {
        PermissionRequest request = pending;
        clear();
        if (request == null) return;
        if (granted()) request.grant(new String[]{AUDIO});
        else request.deny();
    }

    void canceled(PermissionRequest request) {
        if (pending == request) clear();
    }

    void detached(WebView view) {
        if (owner == view) clear();
    }

    private boolean granted() {
        return activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    private void clear() {
        pending = null;
        owner = null;
    }
}
