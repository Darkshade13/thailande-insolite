# Android FCM staging and permanent APK signing

Application ID: fr.evasion.carnet. This branch builds the Android shell and loads the hosted carnet. The web app on main remains unchanged.

Since 2.0.5, the APK requires a permanent PKCS12 signing key from the encrypted GitHub Actions repository secret EVASION_ANDROID_SIGNING. Its JSON holds keystore_b64 and password; the alias is evasion. Do not commit the key, password, or secret JSON. Keep an encrypted offline backup under the owner's control. The SHA-256 fingerprint of the public certificate is locked to cb5d39686f286bb4d89bd83fbcb4b19474ed5d89f17d6304a6de79f45ce6e82d. Both the input key and the final APK certificate are checked. No temporary debug signing fallback is permitted. Future builds must reuse this key and increase versionCode. Restrict signing to this workflow's trusted branch; never supply secrets to untrusted pull requests.

Existing APKs signed with temporary runner keys cannot be upgraded in place with this new certificate. Before a one-time reinstall, synchronize and check any local-only edits, documents, settings and login access. Local WebView data and device notification preferences may be reset.

Firebase config remains in FIREBASE_ANDROID_CONFIG. Firebase auto-init and analytics are disabled; the diagnostic bridge and native local reminders are unchanged. End-to-end remote push is not certified by this build.
