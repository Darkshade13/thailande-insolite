# Android FCM staging

This branch is isolated from main and uses the exact Android application ID fr.evasion.carnet registered in Firebase. The preview is temporarily debug-key signed and is not the final release. The web app on main remains unchanged.

The Firebase Android client configuration is read from the GitHub Actions secret FIREBASE_ANDROID_CONFIG (the original google-services.json, never a service account private key). Firebase auto-init and analytics are disabled. The trusted origin bridge supports explicit token retrieval and reset. The receiver accepts only a fixed diagnostic message type, displays no private itinerary data, and does not log tokens.

The authenticated server test route, device preferences and recurring FCM synchronization are subsequent integration work. The native local reminders are unchanged. Do not release this staging build as the final APK.

2.0.3-v16.8-test aligns native system colors with the restored editorial web palette. The app still loads the hosted web UI; this build retains the local reminder and FCM diagnostic bridge. The temporary signing certificate may differ from earlier installations; do not uninstall a working app to install this test build.
