package fr.evasion.carnet;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.WindowInsets;
import android.widget.LinearLayout;
import android.webkit.*;
import android.net.Uri;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import android.graphics.Color;
import android.view.View;
import java.util.Collections;
public class MainActivity extends Activity {
 private WebView web;
 private boolean webBackPending;
 private ValueCallback<Uri[]> documentCallback;
 private static final int BUDGET_EXPORT_REQUEST=802;
 private static final int BUDGET_EXPORT_MAX_BYTES=1_000_000;
 private static final class BudgetExport {
  final String id;
  final byte[] bytes;
  final JavaScriptReplyProxy reply;
  BudgetExport(String id,byte[] bytes,JavaScriptReplyProxy reply){this.id=id;this.bytes=bytes;this.reply=reply;}
 }
 private BudgetExport budgetExport;
 private final LabDocumentReader docReader=new LabDocumentReader();
 private final LabAccess deviceAccess=new LabAccess();
 private final java.util.concurrent.atomic.AtomicBoolean pdfBusy=new java.util.concurrent.atomic.AtomicBoolean(false);
 private LinearLayout root;
 private void applyTheme(boolean dark){int color=Color.parseColor(dark?"#401E34":"#F0E2D0");int bottom=Color.parseColor(dark?"#361C31":"#F5ECE0");if(root!=null)root.setBackgroundColor(color);getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(bottom);if(Build.VERSION.SDK_INT>=29){getWindow().setStatusBarContrastEnforced(false);getWindow().setNavigationBarContrastEnforced(false);}if(Build.VERSION.SDK_INT>=30){android.view.WindowInsetsController c=getWindow().getInsetsController();if(c!=null){int mask=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;c.setSystemBarsAppearance(dark?0:mask,mask);}}else{int flags=dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;if(!dark&&Build.VERSION.SDK_INT>=26)flags|=View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;getWindow().getDecorView().setSystemUiVisibility(flags);}}

 private void notifyNativeReady(){if(web!=null&&HOME.equals(web.getUrl()))web.evaluateJavascript("window.dispatchEvent(new Event(\'evasion-native-ready\'))",null);}
 @Override public void onWindowFocusChanged(boolean hasFocus){super.onWindowFocusChanged(hasFocus);if(hasFocus)notifyNativeReady();}
 private static final String HOME="https://appassets.androidplatform.net/assets/lab/index.html";
 private void sendPhoneTheme(){
  if(web==null || !HOME.equals(web.getUrl()))return;
  int mode=getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK;
  String theme=mode==android.content.res.Configuration.UI_MODE_NIGHT_YES?"dark":"light";
  web.evaluateJavascript("window.dispatchEvent(new CustomEvent('evasion-phone-theme',{detail:'"+theme+"'}))",null);
 }
 @Override public void onConfigurationChanged(android.content.res.Configuration config){
  super.onConfigurationChanged(config);
  sendPhoneTheme();
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
   android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::navigateBack);
  java.io.File[] stale=getCacheDir().listFiles((dir,name)->name.startsWith("evpdf-")&&name.endsWith(".tmp"));if(stale!=null)for(java.io.File f:stale)f.delete();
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
  WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setBlockNetworkLoads(false);s.setCacheMode(WebSettings.LOAD_DEFAULT);s.setUserAgentString(s.getUserAgentString()+" EvasionLab/20.58 (+https://github.com/Darkshade13/thailande-insolite)");
  WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
  web.setWebViewClient(new WebViewClient(){
    @Override public void onPageFinished(WebView view,String url){
      super.onPageFinished(view,url);
      if(HOME.equals(url))sendPhoneTheme();
    }
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){Uri u=r.getUrl();
      if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&u.getPort()==-1&&u.getPath()!=null&&u.getPath().startsWith("/assets/lab/")){
        WebResourceResponse local=loader.shouldInterceptRequest(u);if(local!=null)return local;
      }
      if(!r.isForMainFrame()&&"https".equals(u.getScheme())&&"ehdqdnvrqaoctfuhmchd.supabase.co".equals(u.getHost())&&u.getPort()==-1&&u.getUserInfo()==null){
        String p=u.getPath(),m=r.getMethod();
        if(("POST".equals(m)&&("/rest/v1/evasion_profiles".equals(p)||"/auth/v1/token".equals(p)||"/auth/v1/logout".equals(p)||"/rest/v1/rpc/evasion_create_trip_v20".equals(p)||"/rest/v1/rpc/evasion_add_destination_v20".equals(p)||"/rest/v1/rpc/evasion_edit_expense_v20".equals(p)||"/rest/v1/rpc/evasion_add_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_edit_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_reservation_price_v20".equals(p)||"/rest/v1/rpc/evasion_add_expense_v20".equals(p)||"/rest/v1/rpc/evasion_relink_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_create_personalized_trip_v20".equals(p)||"/rest/v1/rpc/evasion_get_preferences_v20".equals(p)||("/rest/v1/rpc/evasion_archive_trip_v20".equals(p)||"/rest/v1/rpc/evasion_rename_trip_v21".equals(p))||"/rest/v1/rpc/evasion_regenerate_budget_v20".equals(p)||"/functions/v1/evasion-location-search".equals(p)||"/functions/v1/evasion-seasonal-context".equals(p)||"/functions/v1/evasion-event-search".equals(p)||"/rest/v1/rpc/evasion_create_itinerary_trip_v20".equals(p)||"/rest/v1/rpc/evasion_create_itinerary_trip_v21".equals(p)||"/functions/v1/evasion-road-route".equals(p)||"/functions/v1/evasion-travel-advice".equals(p)||("/functions/v1/evasion-place-discovery".equals(p)||("/functions/v1/evasion-destination-brief".equals(p)||"/functions/v1/evasion-documents-v21".equals(p)))||("/functions/v1/evasion-experience-discovery".equals(p)||("/functions/v1/evasion-hotel-sandbox".equals(p)||"/functions/v1/evasion-wikidata-hotels".equals(p)))))||("GET".equals(m)&&("/rest/v1/evasion_profiles".equals(p)||"/rest/v1/evasion_trip_members".equals(p)||"/rest/v1/evasion_trip_invites".equals(p)||"/rest/v1/evasion_accounts".equals(p)||"/rest/v1/evasion_trips".equals(p)||"/rest/v1/evasion_expenses".equals(p)||"/rest/v1/evasion_destinations".equals(p)||"/rest/v1/evasion_events".equals(p)||"/rest/v1/evasion_sources".equals(p)))||("OPTIONS".equals(m)&&("/auth/v1/token".equals(p)||"/auth/v1/logout".equals(p)||"/rest/v1/evasion_profiles".equals(p)||"/rest/v1/evasion_trip_members".equals(p)||"/rest/v1/evasion_trip_invites".equals(p)||"/rest/v1/evasion_accounts".equals(p)||"/rest/v1/evasion_trips".equals(p)||"/rest/v1/evasion_expenses".equals(p)||"/rest/v1/evasion_destinations".equals(p)||"/rest/v1/evasion_events".equals(p)||"/rest/v1/evasion_sources".equals(p)||"/rest/v1/rpc/evasion_create_trip_v20".equals(p)||"/rest/v1/rpc/evasion_add_destination_v20".equals(p)||"/rest/v1/rpc/evasion_edit_expense_v20".equals(p)||"/rest/v1/rpc/evasion_add_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_edit_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_reservation_price_v20".equals(p)||"/rest/v1/rpc/evasion_add_expense_v20".equals(p)||"/rest/v1/rpc/evasion_relink_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_create_personalized_trip_v20".equals(p)||"/rest/v1/rpc/evasion_get_preferences_v20".equals(p)||("/rest/v1/rpc/evasion_archive_trip_v20".equals(p)||"/rest/v1/rpc/evasion_rename_trip_v21".equals(p))||"/rest/v1/rpc/evasion_regenerate_budget_v20".equals(p)||"/functions/v1/evasion-location-search".equals(p)||"/functions/v1/evasion-seasonal-context".equals(p)||"/functions/v1/evasion-event-search".equals(p)||"/rest/v1/rpc/evasion_create_itinerary_trip_v20".equals(p)||"/rest/v1/rpc/evasion_create_itinerary_trip_v21".equals(p)||"/functions/v1/evasion-road-route".equals(p)||"/functions/v1/evasion-travel-advice".equals(p)||("/functions/v1/evasion-place-discovery".equals(p)||("/functions/v1/evasion-destination-brief".equals(p)||"/functions/v1/evasion-documents-v21".equals(p)))||("/functions/v1/evasion-experience-discovery".equals(p)||("/functions/v1/evasion-hotel-sandbox".equals(p)||"/functions/v1/evasion-wikidata-hotels".equals(p))))))return null;
      }
      if(!r.isForMainFrame()&&"https".equals(u.getScheme())&&u.getPort()==-1&&u.getUserInfo()==null&&"GET".equals(r.getMethod())){
        if("api.open-meteo.com".equals(u.getHost())&&"/v1/forecast".equals(u.getEncodedPath())&&u.getFragment()==null&&u.getQueryParameterNames().equals(new java.util.HashSet<>(java.util.Arrays.asList("latitude","longitude","timezone","forecast_days","daily")))&&"16".equals(u.getQueryParameter("forecast_days"))&&"temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code".equals(u.getQueryParameter("daily")))return null;
        if(isHotelMedia(u)||isApprovedPhoto(u)||isApprovedHotelPhoto(u)||isProviderHotelPhoto(u))return null;
        if("api.frankfurter.dev".equals(u.getHost())&&u.getQuery()==null&&u.getFragment()==null&&u.getEncodedPath().matches("/v2/rate/[A-Z]{3}/[A-Z]{3}"))return null;
        if("tiles.openfreemap.org".equals(u.getHost())&&u.getFragment()==null)return null;
        if("tile.openstreetmap.org".equals(u.getHost())&&u.getQuery()==null&&u.getFragment()==null&&u.getEncodedPath().matches("/[0-9]{1,2}/[0-9]{1,6}/[0-9]{1,6}\\.png"))return null;
      }
      return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));}
    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();
      if(HOME.equals(u.toString()))return false;
      if(r.isForMainFrame()&&r.hasGesture()&&"GET".equals(r.getMethod())&&HOME.equals(v.getUrl())&&(isExcursionSearch(u)||isCommercialSearch(u)||isMapSource(u)||isTravelAdvice(u))){
        try{android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_VIEW,u);intent.addCategory(android.content.Intent.CATEGORY_BROWSABLE);startActivity(intent);}catch(android.content.ActivityNotFoundException e){android.widget.Toast.makeText(MainActivity.this,"Aucun navigateur disponible.",android.widget.Toast.LENGTH_SHORT).show();}
      }
      return true;
    }
    @Override public void onReceivedSslError(WebView v,SslErrorHandler h,android.net.http.SslError e){h.cancel();}
  });
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabTheme",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(main&&"https://appassets.androidplatform.net".equals(origin.toString())){String theme=message.getData();if("dark".equals(theme)||"light".equals(theme))applyTheme("dark".equals(theme));}});
  web.setWebChromeClient(new WebChromeClient(){@Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){if(!HOME.equals(view.getUrl())){callback.onReceiveValue(null);return true;}if(documentCallback!=null)documentCallback.onReceiveValue(null);documentCallback=callback;try{android.content.Intent i=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);i.addCategory(android.content.Intent.CATEGORY_OPENABLE);i.setType("*/*");i.putExtra(android.content.Intent.EXTRA_MIME_TYPES,new String[]{"application/pdf","image/jpeg","image/png","image/webp"});startActivityForResult(i,801);}catch(Exception e){documentCallback.onReceiveValue(null);documentCallback=null;}return true;}});
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabPdf",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(!main||!HOME.equals(v.getUrl())||!"https://appassets.androidplatform.net".equals(origin.toString()))return;String raw=message.getData();if(raw==null||raw.length()>950000||!pdfBusy.compareAndSet(false,true))return;new Thread(()->{String id="";org.json.JSONObject result=new org.json.JSONObject();java.io.File f=null;try{org.json.JSONObject request=new org.json.JSONObject(raw);id=request.getString("id");if(!id.matches("[0-9a-f-]{36}"))throw new Exception();byte[] pdfBytes=android.util.Base64.decode(request.getString("data"),android.util.Base64.DEFAULT);if(pdfBytes.length<5||pdfBytes.length>700000||pdfBytes[0]!=37||pdfBytes[1]!=80||pdfBytes[2]!=68||pdfBytes[3]!=70||pdfBytes[4]!=45)throw new Exception();f=java.io.File.createTempFile("evpdf-",".tmp",getCacheDir());try(java.io.FileOutputStream out=new java.io.FileOutputStream(f)){out.write(pdfBytes);}android.os.ParcelFileDescriptor fd=android.os.ParcelFileDescriptor.open(f,android.os.ParcelFileDescriptor.MODE_READ_ONLY);f.delete();try(android.graphics.pdf.PdfRenderer renderer=new android.graphics.pdf.PdfRenderer(fd);android.graphics.pdf.PdfRenderer.Page page=renderer.openPage(0)){float scale=Math.min(1000f/page.getWidth(),1400f/page.getHeight());int w=Math.max(1,Math.round(page.getWidth()*scale)),h=Math.max(1,Math.round(page.getHeight()*scale));android.graphics.Bitmap image=android.graphics.Bitmap.createBitmap(w,h,android.graphics.Bitmap.Config.ARGB_8888);image.eraseColor(Color.WHITE);page.render(image,null,null,android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();image.compress(android.graphics.Bitmap.CompressFormat.PNG,90,out);image.recycle();result.put("ok",true);result.put("png",android.util.Base64.encodeToString(out.toByteArray(),android.util.Base64.NO_WRAP));}}catch(Exception e){try{result.put("ok",false);}catch(Exception ignored){}}finally{if(f!=null)f.delete();pdfBusy.set(false);}try{result.put("id",id);}catch(Exception ignored){}runOnUiThread(()->{if(web!=null)try{reply.postMessage(result.toString());}catch(RuntimeException ignored){}});}).start();});
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabReminders",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(!main||!HOME.equals(v.getUrl())||!"https://appassets.androidplatform.net".equals(origin.toString()))return;String raw=message.getData();if(raw==null||raw.length()>16000)return;org.json.JSONObject result=new org.json.JSONObject();try{org.json.JSONObject req=new org.json.JSONObject(raw);result.put("id",req.getString("id"));result.put("status",LabReminderReceiver.handle(this,req));}catch(Exception e){try{result.put("status","error");}catch(Exception ignored){}}reply.postMessage(result.toString());});
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabDocumentPdf",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(!main||!HOME.equals(v.getUrl())||!"https://appassets.androidplatform.net".equals(origin.toString()))return;String raw=message.getData();if(raw==null||raw.length()>350000)return;new Thread(()->{org.json.JSONObject result=docReader.handle(this,raw);runOnUiThread(()->{if(web!=null)try{reply.postMessage(result.toString());}catch(RuntimeException ignored){}});}).start();});
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabDeviceAccess",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(!main||!HOME.equals(v.getUrl())||!"https://appassets.androidplatform.net".equals(origin.toString()))return;String raw=message.getData();if(raw==null||raw.length()>18000)return;deviceAccess.handle(this,raw,result->{if(web!=null)try{reply.postMessage(result.toString());}catch(RuntimeException ignored){}});});
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
   WebViewCompat.addWebMessageListener(web,"LabBudgetExport",Collections.singleton("https://appassets.androidplatform.net"),(view,message,origin,main,reply)->{
    if(main&&HOME.equals(view.getUrl())&&"https://appassets.androidplatform.net".equals(origin.toString()))chooseBudgetFile(message.getData(),reply);
   });
  web.loadUrl(HOME);
 }
 private static boolean isApprovedPhoto(Uri u){String value=u.toString();return "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/960px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/800px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/330px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg".equals(value)||"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/960px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/960px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/800px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/330px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg".equals(value)||"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/960px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/960px-Wat_Lok_Moli.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/800px-Wat_Lok_Moli.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/330px-Wat_Lok_Moli.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/d/de/Wat_Lok_Moli.jpg".equals(value)||"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/960px-Wat_Lok_Moli.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/960px-Mu_Ko_Lanta_National_Park.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/800px-Mu_Ko_Lanta_National_Park.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/330px-Mu_Ko_Lanta_National_Park.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/0/0b/Mu_Ko_Lanta_National_Park.jpg".equals(value)||"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/960px-Mu_Ko_Lanta_National_Park.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/960px-Wat_Yan_Nawa.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/800px-Wat_Yan_Nawa.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/330px-Wat_Yan_Nawa.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/d/d3/Wat_Yan_Nawa.jpg".equals(value)||"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/960px-Wat_Yan_Nawa.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/1280px-Pang_Nga_bay.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/960px-Pang_Nga_bay.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/800px-Pang_Nga_bay.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/330px-Pang_Nga_bay.jpg".equals(value)||"https://upload.wikimedia.org/wikipedia/commons/1/1d/Pang_Nga_bay.jpg".equals(value);}

 private static boolean isHotelMedia(Uri u){
  if(u.getFragment()!=null||u.toString().length()>2200)return false;
  String path=u.getEncodedPath(),query=u.getEncodedQuery();
  if("upload.wikimedia.org".equals(u.getHost())||"thumb.wikimedia.org".equals(u.getHost()))return query==null&&path.matches("/wikipedia/commons/thumb/[a-f0-9]/[a-f0-9]{2}/[^/]+/[^/]+[.](?i:jpe?g|webp)")&&!u.getPath().contains("/../");
  if("api.openstreetmap.org".equals(u.getHost()))return query==null&&path.matches("/api/0[.]6/(node|way|relation)/[0-9]+[.]json");
  if(!"/w/api.php".equals(path)||query==null)return false;
  if("fr.wikipedia.org".equals(u.getHost())||"en.wikipedia.org".equals(u.getHost()))return query.matches("format=json&origin=[*]&action=query&prop=pageprops&pageids=[0-9]+&ppprop=wikibase_item");
  if("www.wikidata.org".equals(u.getHost()))return query.matches("format=json&origin=[*]&action=wbgetentities&ids=Q[1-9][0-9]*&props=claims");
  return "commons.wikimedia.org".equals(u.getHost())&&query.matches("format=json&origin=[*]&action=query&prop=imageinfo&titles=File%3A[^&]+&iiprop=url%7Cextmetadata&iiurlwidth=640");
 }
 private static boolean isProviderHotelPhoto(Uri u){
  if(u.getEncodedQuery()!=null||u.getEncodedFragment()!=null)return false;
  String path=u.getEncodedPath(),host=u.getHost();
  if(path==null||!path.matches("(?:/[A-Za-z0-9_.~-]+)+[.](?:jpg|jpeg|png|webp)")||
      path.contains("/../")||path.contains("/./"))return false;
  return "static.cupid.travel".equals(host)
      ||("snaphotelapi.com".equals(host)&&path.startsWith("/hotels/"))
      ||("liteapi-travel-static-data.s3.amazonaws.com".equals(host)&&path.startsWith("/images/hotels/"));
 }
 private static boolean isApprovedHotelPhoto(Uri u){String value=u.toString();return "https://static.wixstatic.com/media/e46130_bbf1e65b8c6d43719ab3f09154963fed~mv2.jpg".equals(value)||"https://pix8.agoda.net/hotelImages/79097217/0/f15313225bebbf315ecdc2328479a37c.jpg?ce=3&s=1024x768".equals(value)||"https://pix10.agoda.net/hotelImages/79097217/0/ed7fb87bb8443be57a8e6ff9c8fd12d0.jpg?ce=3&s=1024x768".equals(value)||"https://ak-d.tripcdn.com/images/1mi12224x8xeohsxx60A4_W_640_0_R5_Q80.jpg?proc=source%2Ftrip".equals(value)||"https://www.civilaihillkhaoyai.com/civ/gallery/ani-bird01s.jpg".equals(value)||"https://cf.bstatic.com/xdata/images/hotel/max1024x768/836432237.jpg?k=e0f45b3f20a550d3224b7e60d7877893fa84ce4073af65e2b6602b4fbfbb614d&o=".equals(value)||"https://cf.bstatic.com/xdata/images/hotel/max1024x768/760164496.jpg?k=ea1ac6891351eb4cf38392c6a8cb7e6bebfccbe13449774bb058ae0ac9dc26a9&o=".equals(value)||"https://s-light.tiket.photos/t/01E25EBZS3W0FY9GTG6C42E1SE/t_htl-dskt/tix-hotel/images-web/2025/09/04/c71230fb-7b0b-4e10-8efe-2eea0585e4ea-1756960502706-77197fd17df89f8a332c1d9ca8008a37.jpg".equals(value)||"https://images.trvl-media.com/lodging/16000000/15990000/15985500/15985491/ba631c6b.jpg?impolicy=resizecrop&ra=fit&rw=297".equals(value)||"https://www.99theheritagehotels.com/thailand/99-The-Heritage-Hotel-Pool-2-1.jpg".equals(value)||"https://images.trvl-media.com/lodging/8000000/7070000/7062500/7062407/2b6aa2c8.jpg?h=800&impolicy=fcrop&quality=medium&w=1200".equals(value)||"https://pix10.agoda.net/hotelImages/216/216200/216200_20032411220089667558.jpg?ca=10&ce=1&s=1024x".equals(value)||"https://www.lantacasablanca.com/images/2076x1600x1000.jpg".equals(value)||"https://www.lantacasablanca.com/images/2075x1600x1000.jpg".equals(value)||"https://www.lantacasablanca.com/images/2253.jpg".equals(value)||"https://www.discoverasr.com/content/dam/tal/media/images/properties/thailand/bangkok/ten-six-hundred-chao-phraya-bangkok-by-preference/gallery/amenities/PRCPB-floating-breakfast-bird-eye-view-01.jpg".equals(value)||"https://assets.hyatt.com/content/dam/hyatt/hyattdam/images/2025/03/31/0423/BKKRB-P0035-King-Bed.jpg/BKKRB-P0035-King-Bed.16x9.jpg?imwidth=2560".equals(value)||"https://assets.hyatt.com/content/dam/hyatt/hyattdam/images/2025/01/22/0632/BKKRB-P0010-Outdoor-Swimming-Pool.jpg/BKKRB-P0010-Outdoor-Swimming-Pool.16x9.jpg?imwidth=1920".equals(value);}
 private static boolean isMapSource(Uri u){if(!"https".equals(u.getScheme())||u.getPort()!=-1||u.getUserInfo()!=null||u.getFragment()!=null)return false;if("https://openfreemap.org/".equals(u.toString())||"https://openmaptiles.org/".equals(u.toString()))return true;if("commons.wikimedia.org".equals(u.getHost()))return u.getQuery()==null&&u.getEncodedPath().matches("/wiki/File:[^/]+[.](?i:jpe?g|webp)");if("www.wikidata.org".equals(u.getHost()))return u.getQuery()==null&&u.getEncodedPath().matches("/wiki/Q[1-9][0-9]*");if("www.openstreetmap.org".equals(u.getHost())&&"/search".equals(u.getEncodedPath()))return u.getEncodedQuery()!=null&&u.getEncodedQuery().matches("query=[^&]{1,2200}");if("www.openstreetmap.org".equals(u.getHost())&&u.getQuery()==null)return "/copyright".equals(u.getEncodedPath())||u.getEncodedPath().matches("/(node|way|relation)/[0-9]+");return ("fr.wikipedia.org".equals(u.getHost())||"en.wikipedia.org".equals(u.getHost()))&&"/".equals(u.getEncodedPath())&&u.getQueryParameterNames().size()==1&&u.getQueryParameters("curid").size()==1&&u.getQueryParameter("curid").matches("[0-9]+");}
 private static boolean isTravelAdvice(Uri u){
  if("https://france-visas.gouv.fr/".equals(u.toString()))return true;
  if(u.toString().matches("https://www[.]diplomatie[.]gouv[.]fr/fr/conseils-aux-voyageurs/conseils-par-pays-destination/([a-z0-9-]+/)?"))return true;
  return u.toString().matches("https://www[.]gov[.]uk/foreign-travel-advice/[a-z0-9-]+");}
 private static boolean isCommercialSearch(Uri u){
  if(!"https".equals(u.getScheme())||u.getPort()!=-1||u.getUserInfo()!=null||u.getFragment()!=null||u.toString().length()>2000)return false;
  if("www.google.com".equals(u.getHost())&&"/search".equals(u.getEncodedPath()))return u.getQueryParameterNames().size()==1&&u.getQueryParameters("q").size()==1&&u.getQueryParameter("q").length()<=400;
  if(!"www.booking.com".equals(u.getHost())||!"/searchresults.html".equals(u.getEncodedPath()))return false;
  java.util.Set<String> allowed=new java.util.HashSet<>(java.util.Arrays.asList("ss","checkin","checkout","group_adults","group_children","no_rooms"));
  java.util.Set<String> keys=u.getQueryParameterNames();
  if(u.getQueryParameters("ss").size()!=1||u.getQueryParameter("ss").trim().isEmpty()||u.getQueryParameter("ss").length()>400)return false;
  if(keys.size()==1)return true;
  if(keys.equals(new java.util.HashSet<>(java.util.Arrays.asList("ss","checkin","checkout"))))
   return u.getQueryParameters("checkin").size()==1&&u.getQueryParameters("checkout").size()==1&&u.getQueryParameter("checkin").matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")&&u.getQueryParameter("checkout").matches("[0-9]{4}-[0-9]{2}-[0-9]{2}");
  if(!keys.equals(allowed))return false;
  for(String k:allowed)if(u.getQueryParameters(k).size()!=1)return false;
  return u.getQueryParameter("ss").length()<=400&&u.getQueryParameter("checkin").matches("\\d{4}-\\d{2}-\\d{2}")&&u.getQueryParameter("checkout").matches("\\d{4}-\\d{2}-\\d{2}")&&u.getQueryParameter("group_adults").matches("[1-9]|1[0-9]|20")&&"0".equals(u.getQueryParameter("group_children"))&&u.getQueryParameter("no_rooms").matches("[1-9]|10");
 }
 // Exact public search endpoints, never external content inside the authenticated WebView.
 private static boolean isExcursionSearch(Uri u){
  if(!"https".equals(u.getScheme())||u.getPort()!=-1||u.getUserInfo()!=null||u.getFragment()!=null)return false;
  String key=null;
  if("www.getyourguide.com".equals(u.getHost())&&"/s/".equals(u.getEncodedPath()))key="q";
  if("www.viator.com".equals(u.getHost())&&"/searchResults/all".equals(u.getEncodedPath()))key="text";
  if(key==null||u.getQueryParameterNames().size()!=1||!u.getQueryParameterNames().contains(key)||u.getQueryParameters(key).size()!=1)return false;
  String q=u.getQueryParameter(key);return q!=null&&!q.trim().isEmpty()&&q.length()<=400;
 }
 private void chooseBudgetFile(String message,JavaScriptReplyProxy reply){
  if(message==null)return;
  String id="";
  try{
   // The WebView exports a snapshot only into the destination explicitly chosen by the user.
   org.json.JSONObject request=new org.json.JSONObject(message);
   id=request.getString("id");
   if(!id.matches("[0-9a-f-]{36}"))return;
   if(budgetExport!=null){reply.postMessage(id+":busy");return;}
   String csv=request.getString("csv");
   if(csv.length()>BUDGET_EXPORT_MAX_BYTES||!csv.startsWith("\uFEFF\"Catégorie\";\"Destination\";"))throw new IllegalArgumentException();
   byte[] bytes=csv.getBytes(java.nio.charset.StandardCharsets.UTF_8);
   if(bytes.length>BUDGET_EXPORT_MAX_BYTES)throw new IllegalArgumentException();
   budgetExport=new BudgetExport(id,bytes,reply);
   android.content.Intent picker=new android.content.Intent(android.content.Intent.ACTION_CREATE_DOCUMENT);
   picker.addCategory(android.content.Intent.CATEGORY_OPENABLE);
   picker.setType("text/csv");
   picker.putExtra(android.content.Intent.EXTRA_TITLE,"budget-voyage.csv");
   startActivityForResult(picker,BUDGET_EXPORT_REQUEST);
  }catch(Exception failure){
   if(budgetExport!=null&&budgetExport.id.equals(id))budgetExport=null;
   if(!id.isEmpty())try{reply.postMessage(id+":error");}catch(RuntimeException ignored){}
  }
 }
 private void finishBudgetExport(BudgetExport request,String result){
  if(budgetExport!=request)return;
  budgetExport=null;
  if(web!=null)try{request.reply.postMessage(request.id+":"+result);}catch(RuntimeException ignored){}
 }
 @Override protected void onActivityResult(int requestCode,int resultCode,android.content.Intent data){
  super.onActivityResult(requestCode,resultCode,data);
  if(requestCode==801&&documentCallback!=null){
   ValueCallback<Uri[]> callback=documentCallback;documentCallback=null;
   Uri uri=resultCode==RESULT_OK&&data!=null?data.getData():null;
   callback.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);
  }
  if(requestCode!=BUDGET_EXPORT_REQUEST||budgetExport==null)return;
  BudgetExport request=budgetExport;
  if(resultCode!=RESULT_OK){finishBudgetExport(request,"cancelled");return;}
  Uri uri=data==null?null:data.getData();
  if(uri==null||!"content".equals(uri.getScheme())){finishBudgetExport(request,"error");return;}
  new Thread(()->{
   String result="error";
   try(java.io.OutputStream file=getContentResolver().openOutputStream(uri)){
    if(file!=null){file.write(request.bytes);result="ok";}
   }catch(Exception ignored){result="error";}
   String outcome=result;
   runOnUiThread(()->finishBudgetExport(request,outcome));
  },"evasion-budget-export").start();
 }
 @Override public void onBackPressed(){navigateBack();}
 private void navigateBack(){
  if(webBackPending||isFinishing())return;
  if(web==null||!HOME.equals(web.getUrl())){
   if(web!=null&&web.canGoBack())web.goBack();
   else confirmExit();
   return;
  }
  webBackPending=true;
  web.evaluateJavascript("typeof window.evasionAndroidBack === 'function' && window.evasionAndroidBack()",handled->{
   webBackPending=false;
   if(!"true".equals(handled)&&!isFinishing()&&!isDestroyed())confirmExit();
  });
 }
 private void confirmExit(){new android.app.AlertDialog.Builder(this).setMessage("Quitter Évasion ?").setNegativeButton("Annuler",null).setPositiveButton("Quitter",(dialog,which)->finish()).show();}
 @Override protected void onStop(){docReader.close();super.onStop();}
 @Override protected void onDestroy(){budgetExport=null;deviceAccess.stop();docReader.close();if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
