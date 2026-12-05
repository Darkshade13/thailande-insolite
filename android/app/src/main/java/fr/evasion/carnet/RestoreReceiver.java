package fr.evasion.carnet;
import android.content.*;
public final class RestoreReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if(i!=null&&(Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())||Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction()))){try{NativeReminders.restore(c);}catch(RuntimeException e){android.util.Log.w("EvasionStartup","restore-reminders: "+e.getClass().getSimpleName());}}
    }
}
