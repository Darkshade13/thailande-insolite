package fr.evasion.carnet;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import org.json.JSONObject;
public class LabReminderReceiver extends BroadcastReceiver {
 private static final String CHANNEL="evasion_lab_reminders",PREF="evasion_lab_reminder_schedule",SCHEME="evasionlab";
 private static boolean uuid(String value){return value!=null&&value.matches("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}");}
 private static NotificationManager manager(Context c){return c.getSystemService(NotificationManager.class);}
 private static boolean enabled(Context c){NotificationManager nm=manager(c);if(nm==null)return false;if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return false;nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Rappels de voyage",NotificationManager.IMPORTANCE_DEFAULT));NotificationChannel channel=nm.getNotificationChannel(CHANNEL);return nm.areNotificationsEnabled()&&channel!=null&&channel.getImportance()!=NotificationManager.IMPORTANCE_NONE;}
 private static void notifyNow(Context c,String key,boolean test){if(!enabled(c))return;Intent open=new Intent(c,MainActivity.class);open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);PendingIntent tap=PendingIntent.getActivity(c,0,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("Évasion").setContentText(test?"Notification de test":"Un rappel de voyage est prévu. Consulte ton carnet.").setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(tap).setAutoCancel(true).build();manager(c).notify(key,1,n);}
 private static PendingIntent alarm(Context c,String key,int flags){Intent intent=new Intent(c,LabReminderReceiver.class);intent.setAction("fr.evasion.carnet.REMINDER");intent.setData(Uri.parse(SCHEME+"://reminder/"+key));return PendingIntent.getBroadcast(c,0,intent,flags|PendingIntent.FLAG_IMMUTABLE);}
 private static void cancel(Context c,String key){PendingIntent p=alarm(c,key,PendingIntent.FLAG_NO_CREATE);if(p!=null){AlarmManager a=c.getSystemService(AlarmManager.class);if(a!=null)a.cancel(p);p.cancel();}}
 static String handle(Activity c,JSONObject r)throws Exception{
  String account=r.optString("account"),trip=r.optString("trip"),action=r.optString("action");if(!uuid(account)||!uuid(trip))return "invalid";String prefix=account+"_"+trip+"_";SharedPreferences store=c.getSharedPreferences(PREF,Context.MODE_PRIVATE);
  if("permission".equals(action)){if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)c.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},802);else if(!enabled(c)){Intent settings=new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,c.getPackageName());c.startActivity(settings);}return "permission";}
  if("test".equals(action)){if(!enabled(c))return "disabled";notifyNow(c,"test",true);return "test";}
  if("clear".equals(action)){SharedPreferences.Editor edit=store.edit();for(String key:store.getAll().keySet())if(key.startsWith(prefix)){cancel(c,key);edit.remove(key);}return edit.commit()?"cleared":"error";}
  String event=r.optString("event");int offset=r.optInt("offset");if(!uuid(event)||(offset!=60&&offset!=1440))return "invalid";String key=prefix+event+"_"+offset;
  if("cancel".equals(action)){cancel(c,key);return store.edit().remove(key).commit()?"cancelled":"error";}
  if(!"schedule".equals(action))return "invalid";if(!enabled(c))return "disabled";long at=r.optLong("at",0),now=System.currentTimeMillis();if(at<=now+60000||at>now+366L*86400000L)return "invalid";
  int count=0;SharedPreferences.Editor cleanup=store.edit();for(java.util.Map.Entry<String,?> entry:store.getAll().entrySet()){if(entry.getValue() instanceof Long&&(Long)entry.getValue()>now)count++;else cleanup.remove(entry.getKey());}cleanup.apply();if(count>=60&&!store.contains(key))return "limit";AlarmManager a=c.getSystemService(AlarmManager.class);if(a==null)return "error";PendingIntent p=alarm(c,key,PendingIntent.FLAG_UPDATE_CURRENT);if(!store.edit().putLong(key,at).commit())return "error";try{a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,p);}catch(RuntimeException e){store.edit().remove(key).apply();cancel(c,key);return "error";}return "scheduled";
 }
 @Override public void onReceive(Context c,Intent intent){if(!"fr.evasion.carnet.REMINDER".equals(intent.getAction())||intent.getData()==null)return;String key=intent.getData().getLastPathSegment();if(key==null||!key.matches("[0-9a-f-]{36}_[0-9a-f-]{36}_[0-9a-f-]{36}_(60|1440)"))return;SharedPreferences store=c.getSharedPreferences(PREF,Context.MODE_PRIVATE);if(!store.contains(key))return;store.edit().remove(key).apply();notifyNow(c,key,false);}
}
