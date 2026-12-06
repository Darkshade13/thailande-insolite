package fr.evasion.carnet;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.WindowInsets;
import android.widget.LinearLayout;
import android.webkit.*;
import android.net.Uri;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import android.graphics.Color;
import android.view.View;
import java.util.Collections;
public class MainActivity extends Activity {
 private WebView web;
 private LinearLayout root;
 private void applyTheme(boolean dark){int color=Color.parseColor(dark?"#49363F":"#FFFAF6");int bottom=Color.parseColor(dark?"#352930":"#F4EDE7");if(root!=null)root.setBackgroundColor(color);getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(bottom);if(Build.VERSION.SDK_INT>=29){getWindow().setStatusBarContrastEnforced(false);getWindow().setNavigationBarContrastEnforced(false);}if(Build.VERSION.SDK_INT>=30){android.view.WindowInsetsController c=getWindow().getInsetsController();if(c!=null){int mask=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;c.setSystemBarsAppearance(dark?0:mask,mask);}}else{int flags=dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;if(!dark&&Build.VERSION.SDK_INT>=26)flags|=View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;getWindow().getDecorView().setSystemUiVisibility(flags);}}

 private static final String HOME="https://appassets.androidplatform.net/assets/lab/index.html";
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
  web=new WebView(this);
  root=new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL);
  root.addView(web,new LinearLayout.LayoutParams(-1,-1)); setContentView(root);
  root.setOnApplyWindowInsetsListener((v,insets)->{
   if(Build.VERSION.SDK_INT>=30){android.graphics.Insets a=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(a.left,a.top,a.right,a.bottom);}
   else v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
   return Build.VERSION.SDK_INT>=30?WindowInsets.CONSUMED:insets.consumeSystemWindowInsets();
  }); root.requestApplyInsets();
  applyTheme((getResources().getConfiguration().uiMode&android.content.res.Configuration.UI_MODE_NIGHT_MASK)==android.content.res.Configuration.UI_MODE_NIGHT_YES);
  WebView.setWebContentsDebuggingEnabled(false);
  WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setBlockNetworkLoads(false);s.setCacheMode(WebSettings.LOAD_NO_CACHE);
  WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
  web.setWebViewClient(new WebViewClient(){
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){Uri u=r.getUrl();
      if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&u.getPort()==-1&&u.getPath()!=null&&u.getPath().startsWith("/assets/lab/")){
        WebResourceResponse local=loader.shouldInterceptRequest(u);if(local!=null)return local;
      }
      if(!r.isForMainFrame()&&"https".equals(u.getScheme())&&"ehdqdnvrqaoctfuhmchd.supabase.co".equals(u.getHost())&&u.getPort()==-1&&u.getUserInfo()==null){
        String p=u.getPath(),m=r.getMethod();
        if(("POST".equals(m)&&("/auth/v1/token".equals(p)||"/auth/v1/logout".equals(p)||"/rest/v1/rpc/evasion_create_trip_v20".equals(p)||"/rest/v1/rpc/evasion_add_destination_v20".equals(p)||"/rest/v1/rpc/evasion_edit_expense_v20".equals(p)||"/rest/v1/rpc/evasion_add_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_edit_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_reservation_price_v20".equals(p)||"/rest/v1/rpc/evasion_add_expense_v20".equals(p)||"/rest/v1/rpc/evasion_relink_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_create_personalized_trip_v20".equals(p)||"/rest/v1/rpc/evasion_get_preferences_v20".equals(p)||"/rest/v1/rpc/evasion_archive_trip_v20".equals(p)||"/rest/v1/rpc/evasion_regenerate_budget_v20".equals(p)||"/functions/v1/evasion-location-search".equals(p)||"/functions/v1/evasion-seasonal-context".equals(p)||"/functions/v1/evasion-event-search".equals(p)||"/rest/v1/rpc/evasion_create_itinerary_trip_v20".equals(p)||"/functions/v1/evasion-road-route".equals(p)||"/functions/v1/evasion-travel-advice".equals(p)||"/functions/v1/evasion-place-discovery".equals(p)||"/functions/v1/evasion-experience-discovery".equals(p)))||("GET".equals(m)&&("/rest/v1/evasion_accounts".equals(p)||"/rest/v1/evasion_trips".equals(p)||"/rest/v1/evasion_expenses".equals(p)||"/rest/v1/evasion_destinations".equals(p)||"/rest/v1/evasion_events".equals(p)||"/rest/v1/evasion_sources".equals(p)))||("OPTIONS".equals(m)&&("/auth/v1/token".equals(p)||"/auth/v1/logout".equals(p)||"/rest/v1/evasion_accounts".equals(p)||"/rest/v1/evasion_trips".equals(p)||"/rest/v1/evasion_expenses".equals(p)||"/rest/v1/evasion_destinations".equals(p)||"/rest/v1/evasion_events".equals(p)||"/rest/v1/evasion_sources".equals(p)||"/rest/v1/rpc/evasion_create_trip_v20".equals(p)||"/rest/v1/rpc/evasion_add_destination_v20".equals(p)||"/rest/v1/rpc/evasion_edit_expense_v20".equals(p)||"/rest/v1/rpc/evasion_add_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_edit_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_reservation_price_v20".equals(p)||"/rest/v1/rpc/evasion_add_expense_v20".equals(p)||"/rest/v1/rpc/evasion_relink_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_create_personalized_trip_v20".equals(p)||"/rest/v1/rpc/evasion_get_preferences_v20".equals(p)||"/rest/v1/rpc/evasion_archive_trip_v20".equals(p)||"/rest/v1/rpc/evasion_regenerate_budget_v20".equals(p)||"/functions/v1/evasion-location-search".equals(p)||"/functions/v1/evasion-seasonal-context".equals(p)||"/functions/v1/evasion-event-search".equals(p)||"/rest/v1/rpc/evasion_create_itinerary_trip_v20".equals(p)||"/functions/v1/evasion-road-route".equals(p)||"/functions/v1/evasion-travel-advice".equals(p)||"/functions/v1/evasion-place-discovery".equals(p)||"/functions/v1/evasion-experience-discovery".equals(p))))return null;
      }
      return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));}
    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();
      if(HOME.equals(u.toString()))return false;
      if(r.isForMainFrame()&&r.hasGesture()&&"GET".equals(r.getMethod())&&HOME.equals(v.getUrl())&&isExcursionSearch(u)){
        try{android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_VIEW,u);intent.addCategory(android.content.Intent.CATEGORY_BROWSABLE);startActivity(intent);}catch(android.content.ActivityNotFoundException e){android.widget.Toast.makeText(MainActivity.this,"Aucun navigateur disponible.",android.widget.Toast.LENGTH_SHORT).show();}
      }
      return true;
    }
    @Override public void onReceivedSslError(WebView v,SslErrorHandler h,android.net.http.SslError e){h.cancel();}
  });
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabTheme",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(main&&"https://appassets.androidplatform.net".equals(origin.toString())){String theme=message.getData();if("dark".equals(theme)||"light".equals(theme))applyTheme("dark".equals(theme));}});
  web.loadUrl(HOME);
 }
 // Only two exact public search endpoints, never external content inside the authenticated WebView.
 private static boolean isExcursionSearch(Uri u){
  if(!"https".equals(u.getScheme())||u.getPort()!=-1||u.getUserInfo()!=null||u.getFragment()!=null)return false;
  String key=null;
  if("www.getyourguide.com".equals(u.getHost())&&"/s/".equals(u.getEncodedPath()))key="q";
  if("www.viator.com".equals(u.getHost())&&"/searchResults/all".equals(u.getEncodedPath()))key="text";
  if(key==null||u.getQueryParameterNames().size()!=1||!u.getQueryParameterNames().contains(key)||u.getQueryParameters(key).size()!=1)return false;
  String q=u.getQueryParameter(key);return q!=null&&!q.trim().isEmpty()&&q.length()<=400;
 }
 @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
