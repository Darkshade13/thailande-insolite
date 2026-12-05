package fr.evasion.carnet;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.webkit.*;
import org.json.*;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String ORIGIN="https://darkshade13.github.io";
    private static final String BASE=ORIGIN+"/thailande-insolite/";
    private static final String CARNET=BASE+"private-carnet/";
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private Runnable pendingPermission;
    private int dp(float v){return Math.round(v*getResources().getDisplayMetrics().density);}
    private static boolean trusted(Uri u){return u!=null&&"https".equals(u.getScheme())&&"darkshade13.github.io".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&u.getUserInfo()==null&&u.getEncodedPath()!=null&&u.getEncodedPath().startsWith("/thailande-insolite/");}
    private static boolean carnet(Uri u){return trusted(u)&&("/thailande-insolite/private-carnet/".equals(u.getPath())||"/thailande-insolite/private-carnet/index.html".equals(u.getPath()));}
    @Override public void onCreate(Bundle b){
        super.onCreate(b);NativeReminders.channel(this);
        if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(Color.rgb(21,59,54));
        root.setOnApplyWindowInsetsListener((v,insets)->{
            if(Build.VERSION.SDK_INT>=30){android.graphics.Insets a=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(a.left,a.top,a.right,a.bottom);}
            else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return Build.VERSION.SDK_INT>=30?WindowInsets.CONSUMED:insets.consumeSystemWindowInsets();
        });
        LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);bar.setPadding(dp(14),0,dp(8),0);
        ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.evasion_logo);bar.addView(logo,new LinearLayout.LayoutParams(dp(28),dp(28)));
        TextView title=new TextView(this);title.setText("Évasion");title.setTextColor(Color.WHITE);title.setTextSize(17);title.setPadding(dp(10),0,0,0);bar.addView(title,new LinearLayout.LayoutParams(0,dp(40),1));title.setGravity(Gravity.CENTER_VERTICAL);
        ImageButton menu=new ImageButton(this);menu.setImageResource(android.R.drawable.ic_menu_more);menu.setColorFilter(Color.WHITE);menu.setBackgroundColor(Color.TRANSPARENT);menu.setContentDescription("Options Android");bar.addView(menu,new LinearLayout.LayoutParams(dp(44),dp(44)));menu.setOnClickListener(v->options(menu));
        root.addView(bar,new LinearLayout.LayoutParams(-1,dp(44)));
        web=new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));setContentView(root);root.requestApplyInsets();
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSafeBrowsingEnabled(true);
        if(WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING))WebSettingsCompat.setAlgorithmicDarkeningAllowed(s,false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){if(!r.isForMainFrame())return true;Uri u=r.getUrl();if(trusted(u))return false;if("https".equals(u.getScheme())&&r.hasGesture()){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(ActivityNotFoundException ignored){}}return true;}
            @Override public void onPageFinished(WebView w,String url){super.onPageFinished(w,url);syncSystemTheme();}
            @Override public void onReceivedSslError(WebView w,SslErrorHandler h,android.net.http.SslError e){h.cancel();}
            @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame())Toast.makeText(MainActivity.this,"Carnet indisponible. Vérifie Internet ou réessaie.",Toast.LENGTH_LONG).show();}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
                if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;
                try{startActivityForResult(p.createIntent(),201);return true;}catch(Exception e){chooser.onReceiveValue(null);chooser=null;return false;}
            }
        });
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
            WebViewCompat.addWebMessageListener(web,"EvasionAndroid",Collections.singleton(ORIGIN),(view,message,sourceOrigin,isMainFrame,reply)->{
                if(!isMainFrame||!ORIGIN.equals(sourceOrigin.toString())||!carnet(Uri.parse(view.getUrl()==null?"":view.getUrl())))return;
                try{
                    String raw=message.getData();if(raw==null||raw.length()>18000)return;
                    JSONObject req=new JSONObject(raw);String id=req.optString("id","");
                    if(!id.matches("[a-zA-Z0-9_-]{1,60}"))return;
                    String action=req.optString("action");
                    if("fcmStatus".equals(action)){
                        reply(reply,id,true,"Service Firebase disponible.",0);return;
                    }
                    if("fcmToken".equals(action)){
                        withNotificationPermission(()->{
                            if(!NativeReminders.permitted(this)){reply(reply,id,false,"Notifications Android non autorisées.",0);return;}
                            com.google.firebase.messaging.FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task->{
                                if(!carnet(Uri.parse(web==null||web.getUrl()==null?"":web.getUrl())))return;
                                if(!task.isSuccessful()||task.getResult()==null){reply(reply,id,false,"Enregistrement Firebase non confirmé.",0);return;}
                                try{JSONObject d=new JSONObject();d.put("id",id);d.put("ok",true);d.put("token",task.getResult());reply.postMessage(d.toString());}catch(Exception ignored){}
                            });
                        });return;
                    }
                    if("fcmReset".equals(action)){
                        com.google.firebase.messaging.FirebaseMessaging.getInstance().deleteToken().addOnCompleteListener(task->reply(reply,id,task.isSuccessful(),task.isSuccessful()?"Enregistrement Firebase réinitialisé.":"Réinitialisation non confirmée.",0));return;
                    }
                    if("status".equals(action)){reply(reply,id,true,"",NativeReminders.read(this).size());return;}
                    if("clear".equals(action)){NativeReminders.replace(this,new JSONArray());reply(reply,id,true,"Rappels supprimés.",0);return;}
                    if("schedule".equals(action)){
                        JSONArray times=req.getJSONArray("times");int count=NativeReminders.replace(this,times);
                        reply(reply,id,true,count+" rappels enregistrés sur cet appareil.",count);return;
                    }
                    if("test".equals(action)||"delayed".equals(action)||"permission".equals(action)){
                        withNotificationPermission(()->{
                            try{boolean allowed=NativeReminders.permitted(this);
                                if(allowed&&"test".equals(action))NativeReminders.show(this,"Notification native reçue.",true);
                                if(allowed&&"delayed".equals(action))NativeReminders.delayedTest(this);
                                reply(reply,id,allowed,allowed?("delayed".equals(action)?"Test programmé dans environ 30 secondes.":"Notifications Android autorisées."):"Notifications non autorisées.",NativeReminders.read(this).size());
                            }catch(Exception ignored){}
                        });return;
                    }
                    reply(reply,id,false,"Action inconnue.",0);
                }catch(Exception ignored){}
            });
        }
        web.loadUrl(CARNET);
    }
    private void reply(JavaScriptReplyProxy reply,String id,boolean ok,String message,int count){
        try{JSONObject d=new JSONObject();d.put("id",id);d.put("ok",ok);d.put("message",message);d.put("count",count);d.put("allowed",NativeReminders.permitted(this));d.put("exact",NativeReminders.exact(this));reply.postMessage(d.toString());}catch(Exception ignored){}
    }
    private void withNotificationPermission(Runnable action){
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            if(pendingPermission!=null){Toast.makeText(this,"Autorisation en cours.",Toast.LENGTH_SHORT).show();return;}
            pendingPermission=action;requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},202);
        }else action.run();
    }
    private void options(View v){
        PopupMenu p=new PopupMenu(this,v);String[] entries={"Tester une notification native","Tester carnet fermé (30 s)","Autorisations des notifications","Précision des rappels","Actualiser le carnet"};
        for(int i=0;i<entries.length;i++)p.getMenu().add(0,i,i,entries[i]);
        p.setOnMenuItemClickListener(item->{switch(item.getItemId()){
            case 0:withNotificationPermission(()->{if(NativeReminders.permitted(this))NativeReminders.show(this,"Notification native reçue.",true);else Toast.makeText(this,"Notifications non autorisées.",Toast.LENGTH_LONG).show();});break;
            case 1:withNotificationPermission(()->{if(NativeReminders.permitted(this)){NativeReminders.delayedTest(this);Toast.makeText(this,"Test programmé dans environ 30 secondes. Ferme le carnet.",Toast.LENGTH_LONG).show();}else Toast.makeText(this,"Notifications non autorisées.",Toast.LENGTH_LONG).show();});break;
            case 2:startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));break;
            case 3:if(Build.VERSION.SDK_INT>=31&&!NativeReminders.exact(this)){try{startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));}catch(Exception e){Toast.makeText(this,"Précision limitée par Android.",Toast.LENGTH_LONG).show();}}else Toast.makeText(this,"Alarmes précises autorisées.",Toast.LENGTH_SHORT).show();break;
            case 4:web.reload();break;
        }return true;});p.show();
    }
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] grants){super.onRequestPermissionsResult(code,p,grants);if(code==202){Runnable r=pendingPermission;pendingPermission=null;if(r!=null)r.run();}}
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==201&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));chooser=null;}}
    @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
    private void syncSystemTheme(){
        if(web==null||!carnet(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
        final boolean dark=(getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        web.evaluateJavascript("document.dispatchEvent(new CustomEvent('evasion-native-theme',{detail:'"+(dark?"dark":"light")+"'}));",null);
    }
    @Override public void onConfigurationChanged(Configuration config){super.onConfigurationChanged(config);syncSystemTheme();}
    @Override protected void onResume(){super.onResume();if(web!=null){web.onResume();syncSystemTheme();}}
    @Override protected void onPause(){if(web!=null)web.onPause();super.onPause();}
    @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
