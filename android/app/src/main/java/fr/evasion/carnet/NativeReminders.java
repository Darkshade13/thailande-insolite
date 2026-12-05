package fr.evasion.carnet;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import org.json.*;
import java.util.*;

final class NativeReminders {
    static final String CHANNEL = "evasion_reminders_v1";
    static final String STORE = "evasion_native_reminders";
    static final String FIRE = "fr.evasion.carnet.REMINDER";
    static final long MAX_FUTURE = 400L * 24 * 60 * 60 * 1000;
    static final long LATE = 60L * 60 * 1000;
    static final long TEST = -1;
    static android.content.SharedPreferences prefs(Context c) { return c.getSharedPreferences(STORE, Context.MODE_PRIVATE); }
    static void channel(Context c) {
        NotificationChannel n = new NotificationChannel(CHANNEL, "Rappels Évasion", NotificationManager.IMPORTANCE_HIGH);
        n.setDescription("Rappels du carnet et notifications de test");
        n.enableVibration(true);
        c.getSystemService(NotificationManager.class).createNotificationChannel(n);
    }
    static boolean permitted(Context c) {
        return (Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
            && c.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }
    static boolean exact(Context c) {
        return Build.VERSION.SDK_INT < 31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }
    static PendingIntent alarm(Context c, long at) {
        Intent i = new Intent(c, ReminderReceiver.class).setAction(FIRE).setData(Uri.parse("evasion-reminder://at/" + at)).putExtra("at", at);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    static Set<Long> read(Context c) {
        Set<Long> r = new TreeSet<>();
        try { JSONArray a = new JSONArray(prefs(c).getString("times","[]")); for(int i=0;i<a.length();i++) r.add(a.getLong(i)); } catch(Exception ignored) {}
        return r;
    }
    static void write(Context c, Set<Long> values) {
        JSONArray a = new JSONArray(); for (long t: values) a.put(t);
        if (!prefs(c).edit().putString("times", a.toString()).commit()) throw new IllegalStateException("Rappels non enregistrés.");
    }
    @android.annotation.SuppressLint("ScheduleExactAlarm") // guarded by exact(c) and SecurityException fallback
    static void set(Context c, long id, long at) {
        AlarmManager a = c.getSystemService(AlarmManager.class); PendingIntent pi = alarm(c,id);
        if(exact(c)) { try { a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); return; } catch(SecurityException ignored) {} }
        a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi);
    }
    static synchronized int replace(Context c, JSONArray array) throws JSONException {
        if(array.length()>400) throw new JSONException("Trop de rappels.");
        long now=System.currentTimeMillis(); Set<Long> next=new TreeSet<>();
        for(int i=0;i<array.length();i++){long t=array.getLong(i);if(t>now+1000&&t<now+MAX_FUTURE)next.add(t);}
        Set<Long> old=read(c); AlarmManager am=c.getSystemService(AlarmManager.class);
        // Keep the new snapshot durable before changing alarms. Receivers verify membership.
        write(c,next);
        for(long t:old) if(!next.contains(t))am.cancel(alarm(c,t));
        for(long t:next) if(!old.contains(t))set(c,t,t);
        return next.size();
    }
    static synchronized void restore(Context c) {
        long now=System.currentTimeMillis(); Set<Long> values=read(c); values.removeIf(t->t<=now||t>now+MAX_FUTURE);
        write(c,values); for(long t:values)set(c,t,t);
    }
    static synchronized void delayedTest(Context c) {
        long due=System.currentTimeMillis()+30000;
        prefs(c).edit().putLong("test_due",due).apply();set(c,TEST,due);
    }
    static synchronized void fire(Context c,long at) {
        long now=System.currentTimeMillis();
        if(at==TEST){long due=prefs(c).getLong("test_due",0);prefs(c).edit().remove("test_due").apply();if(due>0&&now>=due-1000&&now-due<LATE)show(c,"Test en arrière-plan réussi.",true);return;}
        Set<Long> values=read(c);if(!values.contains(at)||now<at-1000)return;
        values.remove(at);write(c,values);if(now-at<LATE)show(c,"Un rappel du carnet est arrivé. Ouvrez Évasion.",false);
    }
    @android.annotation.SuppressLint("MissingPermission") // runtime permission checked by permitted(c)
    static void show(Context c,String body,boolean test) {
        channel(c);if(!permitted(c))return;
        Intent launch=new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent open=PendingIntent.getActivity(c,0,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification n=new Notification.Builder(c,CHANNEL)
          .setSmallIcon(R.drawable.ic_notification)
          .setLargeIcon(BitmapFactory.decodeResource(c.getResources(),R.drawable.evasion_logo))
          .setContentTitle(test?"Évasion · test":"Évasion")
          .setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body))
          .setContentIntent(open).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE)
          .setCategory(Notification.CATEGORY_REMINDER).build();
        c.getSystemService(NotificationManager.class).notify((int)(System.currentTimeMillis()%Integer.MAX_VALUE),n);
    }
}
