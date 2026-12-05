package fr.evasion.carnet;
import android.content.*;
public final class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if(NativeReminders.FIRE.equals(i.getAction()))NativeReminders.fire(c,i.getLongExtra("at",0));
    }
}
