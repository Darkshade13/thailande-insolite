package fr.evasion.carnet;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

// Test-only receiver. Never display arbitrary server strings or trip details.
public final class EvasionMessagingService extends FirebaseMessagingService {
    @Override public void onMessageReceived(RemoteMessage message) {
        if (!"evasion_fcm_test".equals(message.getData().get("kind"))) return;
        NativeReminders.show(this, "Notification distante Firebase reçue.", true);
    }
    // Tokens are obtained again on authenticated activation; never log them.
    @Override public void onNewToken(String token) {}
}
