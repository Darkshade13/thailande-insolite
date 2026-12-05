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
    private static final String TAG="EvasionStartup";
    private WebView web;
    private boolean startupReady=false;
    private LinearLayout root;
    private ValueCallback<Uri[]> chooser;
    private Runnable pendingPermission;
    private int dp(float v){return Math.round(v*getResources().getDisplayMetrics().density);}
    private static boolean trusted(Uri u){return u!=null&&"https".equals(u.getScheme())&&"darkshade13.github.io".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&u.getUserInfo()==null&&u.getEncodedPath()!=null&&u.getEncodedPath().startsWith("/thailande-insolite/");}
    private static boolean carnet(Uri u){return trusted(u)&&("/thailande-insolite/private-carnet/".equals(u.getPath())||"/thailande-insolite/private-carnet/index.html".equals(u.getPath()));}
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        android.util.Log.i(TAG,"activity-created");
        try { NativeReminders.channel(this); } catch(RuntimeException e) { android.util.Log.w(TAG,"notification-channel: "+e.getClass().getSimpleName()); }
        try { initializeCarnet(); } catch(RuntimeException | LinkageError e) { showStartupError("Initialisation Android",e); }
    }
    private void initializeCarnet(){
        startupReady=false;
        root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);
        setContentView(root);
        safeSystemBars();
        root.setOnApplyWindowInsetsListener((v,insets)->{
            if(Build.VERSION.SDK_INT>=30){android.graphics.Insets a=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(a.left,a.top,a.right,a.bottom);}
            else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return Build.VERSION.SDK_INT>=30?WindowInsets.CONSUMED:insets.consumeSystemWindowInsets();
        });
        web=new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));root.requestApplyInsets();
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSafeBrowsingEnabled(true);
        try { if(WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING))WebSettingsCompat.setAlgorithmicDarkeningAllowed(s,false); } catch(RuntimeException | LinkageError e) { android.util.Log.w(TAG,"darkening: "+e.getClass().getSimpleName()); }
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){if(!r.isForMainFrame())return true;Uri u=r.getUrl();if(trusted(u))return false;if("https".equals(u.getScheme())&&r.hasGesture()){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(ActivityNotFoundException ignored){}}return true;}
            @Override public void onPageFinished(WebView w,String url){super.onPageFinished(w,url);if(w==web&&carnet(Uri.parse(url))){syncSystemTheme();android.util.Log.i(TAG,"carnet-page-finished");}}
            @Override public boolean onRenderProcessGone(WebView w,RenderProcessGoneDetail detail){if(w==web){showStartupError("Moteur WebView",null);}return true;}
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
        try { if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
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
                    if("androidSettings".equals(action)){try{startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));reply(reply,id,true,"",0);}catch(Exception e){reply(reply,id,false,"Réglages Android indisponibles.",0);}return;}
                    if("exactSettings".equals(action)){try{if(Build.VERSION.SDK_INT>=31&&!NativeReminders.exact(this))startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));reply(reply,id,true,"",0);}catch(Exception e){reply(reply,id,false,"Réglages Android indisponibles.",0);}return;}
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
        } } catch(RuntimeException | LinkageError e) { android.util.Log.w(TAG,"native-bridge: "+e.getClass().getSimpleName()); }
        web.loadUrl(CARNET);
        startupReady=true;android.util.Log.i(TAG,"webview-ready");
    }
    private void safeSystemBars(){try{applySystemBars();}catch(RuntimeException | LinkageError e){android.util.Log.w(TAG,"system-bars: "+e.getClass().getSimpleName());}}
    private void showStartupError(String stage,Throwable error){
        startupReady=false;
        String code=error==null?"RendererStopped":error.getClass().getSimpleName();
        android.util.Log.e(TAG,"startup-error: "+stage+" / "+code);
        if(web!=null){try{if(web.getParent() instanceof ViewGroup)((ViewGroup)web.getParent()).removeView(web);web.destroy();}catch(RuntimeException ignored){}web=null;}
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(24),dp(40),dp(24),dp(24));panel.setGravity(Gravity.CENTER);
        TextView message=new TextView(this);message.setText("Évasion n’a pas pu démarrer.\n\n"+stage+" : "+code+"\n\nTes données ne sont pas effacées.");message.setGravity(Gravity.CENTER);panel.addView(message);
        Button retry=new Button(this);retry.setText("Réessayer");retry.setOnClickListener(v->recreate());panel.addView(retry);setContentView(panel);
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
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] grants){super.onRequestPermissionsResult(code,p,grants);if(code==202){Runnable r=pendingPermission;pendingPermission=null;if(r!=null)r.run();}}
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==201&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));chooser=null;}}
    @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
    private void applySystemBars(){
        final boolean dark=(getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        int color=dark?Color.rgb(23,38,47):Color.rgb(255,250,242);
        if(root!=null)root.setBackgroundColor(color);
        getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(color);
        if(Build.VERSION.SDK_INT>=30){WindowInsetsController c=getWindow().getInsetsController();if(c!=null){int mask=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;c.setSystemBarsAppearance(dark?0:mask,mask);}}
        else{int flags=dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;if(!dark&&Build.VERSION.SDK_INT>=26)flags|=View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;getWindow().getDecorView().setSystemUiVisibility(flags);}
    }
    private void syncSystemTheme(){
        safeSystemBars();
        if(!startupReady||web==null||!carnet(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
        final boolean dark=(getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        try{web.evaluateJavascript("document.dispatchEvent(new CustomEvent('evasion-native-theme',{detail:'"+(dark?"dark":"light")+"'}));",null);}catch(RuntimeException e){android.util.Log.w(TAG,"theme-sync: "+e.getClass().getSimpleName());}
    }
    @Override public void onConfigurationChanged(Configuration config){super.onConfigurationChanged(config);syncSystemTheme();}
    @Override protected void onResume(){super.onResume();if(web!=null){web.onResume();syncSystemTheme();}}
    @Override protected void onPause(){if(web!=null)web.onPause();super.onPause();}
    @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
