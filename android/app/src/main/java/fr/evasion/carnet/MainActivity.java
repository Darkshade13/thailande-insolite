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
 private ValueCallback<Uri[]> documentCallback;
 private final java.util.concurrent.atomic.AtomicBoolean pdfBusy=new java.util.concurrent.atomic.AtomicBoolean(false);
 private LinearLayout root;
 private void applyTheme(boolean dark){int color=Color.parseColor(dark?"#49363F":"#FFFAF6");int bottom=Color.parseColor(dark?"#352930":"#F4EDE7");if(root!=null)root.setBackgroundColor(color);getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(bottom);if(Build.VERSION.SDK_INT>=29){getWindow().setStatusBarContrastEnforced(false);getWindow().setNavigationBarContrastEnforced(false);}if(Build.VERSION.SDK_INT>=30){android.view.WindowInsetsController c=getWindow().getInsetsController();if(c!=null){int mask=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;c.setSystemBarsAppearance(dark?0:mask,mask);}}else{int flags=dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;if(!dark&&Build.VERSION.SDK_INT>=26)flags|=View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;getWindow().getDecorView().setSystemUiVisibility(flags);}}

 private static final String HOME="https://appassets.androidplatform.net/assets/lab/index.html";
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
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
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){Uri u=r.getUrl();
      if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&u.getPort()==-1&&u.getPath()!=null&&u.getPath().startsWith("/assets/lab/")){
        WebResourceResponse local=loader.shouldInterceptRequest(u);if(local!=null)return local;
      }
      if(!r.isForMainFrame()&&"https".equals(u.getScheme())&&"ehdqdnvrqaoctfuhmchd.supabase.co".equals(u.getHost())&&u.getPort()==-1&&u.getUserInfo()==null){
        String p=u.getPath(),m=r.getMethod();
        if(("POST".equals(m)&&("/auth/v1/token".equals(p)||"/auth/v1/logout".equals(p)||"/rest/v1/rpc/evasion_create_trip_v20".equals(p)||"/rest/v1/rpc/evasion_add_destination_v20".equals(p)||"/rest/v1/rpc/evasion_edit_expense_v20".equals(p)||"/rest/v1/rpc/evasion_add_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_edit_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_reservation_price_v20".equals(p)||"/rest/v1/rpc/evasion_add_expense_v20".equals(p)||"/rest/v1/rpc/evasion_relink_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_create_personalized_trip_v20".equals(p)||"/rest/v1/rpc/evasion_get_preferences_v20".equals(p)||"/rest/v1/rpc/evasion_archive_trip_v20".equals(p)||"/rest/v1/rpc/evasion_regenerate_budget_v20".equals(p)||"/functions/v1/evasion-location-search".equals(p)||"/functions/v1/evasion-seasonal-context".equals(p)||"/functions/v1/evasion-event-search".equals(p)||"/rest/v1/rpc/evasion_create_itinerary_trip_v20".equals(p)||"/functions/v1/evasion-road-route".equals(p)||"/functions/v1/evasion-travel-advice".equals(p)||"/functions/v1/evasion-place-discovery".equals(p)||"/functions/v1/evasion-experience-discovery".equals(p)))||("GET".equals(m)&&("/rest/v1/evasion_accounts".equals(p)||"/rest/v1/evasion_trips".equals(p)||"/rest/v1/evasion_expenses".equals(p)||"/rest/v1/evasion_destinations".equals(p)||"/rest/v1/evasion_events".equals(p)||"/rest/v1/evasion_sources".equals(p)))||("OPTIONS".equals(m)&&("/auth/v1/token".equals(p)||"/auth/v1/logout".equals(p)||"/rest/v1/evasion_accounts".equals(p)||"/rest/v1/evasion_trips".equals(p)||"/rest/v1/evasion_expenses".equals(p)||"/rest/v1/evasion_destinations".equals(p)||"/rest/v1/evasion_events".equals(p)||"/rest/v1/evasion_sources".equals(p)||"/rest/v1/rpc/evasion_create_trip_v20".equals(p)||"/rest/v1/rpc/evasion_add_destination_v20".equals(p)||"/rest/v1/rpc/evasion_edit_expense_v20".equals(p)||"/rest/v1/rpc/evasion_add_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_edit_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_reservation_price_v20".equals(p)||"/rest/v1/rpc/evasion_add_expense_v20".equals(p)||"/rest/v1/rpc/evasion_relink_reservation_v20".equals(p)||"/rest/v1/rpc/evasion_create_personalized_trip_v20".equals(p)||"/rest/v1/rpc/evasion_get_preferences_v20".equals(p)||"/rest/v1/rpc/evasion_archive_trip_v20".equals(p)||"/rest/v1/rpc/evasion_regenerate_budget_v20".equals(p)||"/functions/v1/evasion-location-search".equals(p)||"/functions/v1/evasion-seasonal-context".equals(p)||"/functions/v1/evasion-event-search".equals(p)||"/rest/v1/rpc/evasion_create_itinerary_trip_v20".equals(p)||"/functions/v1/evasion-road-route".equals(p)||"/functions/v1/evasion-travel-advice".equals(p)||"/functions/v1/evasion-place-discovery".equals(p)||"/functions/v1/evasion-experience-discovery".equals(p))))return null;
      }
      if(!r.isForMainFrame()&&"https".equals(u.getScheme())&&u.getPort()==-1&&u.getUserInfo()==null&&"GET".equals(r.getMethod())){
        if("api.open-meteo.com".equals(u.getHost())&&"/v1/forecast".equals(u.getEncodedPath())&&u.getFragment()==null&&u.getQueryParameterNames().equals(new java.util.HashSet<>(java.util.Arrays.asList("latitude","longitude","timezone","forecast_days","daily")))&&"16".equals(u.getQueryParameter("forecast_days"))&&"temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code".equals(u.getQueryParameter("daily")))return null;
        if(isApprovedPhoto(u))return null;
        if("api.frankfurter.dev".equals(u.getHost())&&u.getQuery()==null&&u.getFragment()==null&&u.getEncodedPath().matches("/v2/rate/EUR/[A-Z]{3}"))return null;
        if("tile.openstreetmap.org".equals(u.getHost())&&u.getQuery()==null&&u.getFragment()==null&&u.getEncodedPath().matches("/[0-9]{1,2}/[0-9]{1,6}/[0-9]{1,6}\\.png"))return null;
      }
      return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));}
    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();
      if(HOME.equals(u.toString()))return false;
      if(r.isForMainFrame()&&r.hasGesture()&&"GET".equals(r.getMethod())&&HOME.equals(v.getUrl())&&(isExcursionSearch(u)||isCommercialSearch(u)||isMapSource(u))){
        try{android.content.Intent intent=new android.content.Intent(android.content.Intent.ACTION_VIEW,u);intent.addCategory(android.content.Intent.CATEGORY_BROWSABLE);startActivity(intent);}catch(android.content.ActivityNotFoundException e){android.widget.Toast.makeText(MainActivity.this,"Aucun navigateur disponible.",android.widget.Toast.LENGTH_SHORT).show();}
      }
      return true;
    }
    @Override public void onReceivedSslError(WebView v,SslErrorHandler h,android.net.http.SslError e){h.cancel();}
  });
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabTheme",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(main&&"https://appassets.androidplatform.net".equals(origin.toString())){String theme=message.getData();if("dark".equals(theme)||"light".equals(theme))applyTheme("dark".equals(theme));}});
  web.setWebChromeClient(new WebChromeClient(){@Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){if(!HOME.equals(view.getUrl())){callback.onReceiveValue(null);return true;}if(documentCallback!=null)documentCallback.onReceiveValue(null);documentCallback=callback;try{android.content.Intent i=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);i.addCategory(android.content.Intent.CATEGORY_OPENABLE);i.setType("*/*");i.putExtra(android.content.Intent.EXTRA_MIME_TYPES,new String[]{"application/pdf","image/jpeg","image/png"});startActivityForResult(i,801);}catch(Exception e){documentCallback.onReceiveValue(null);documentCallback=null;}return true;}});
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabPdf",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(!main||!HOME.equals(v.getUrl())||!"https://appassets.androidplatform.net".equals(origin.toString()))return;String raw=message.getData();if(raw==null||raw.length()>950000||!pdfBusy.compareAndSet(false,true))return;new Thread(()->{String id="";org.json.JSONObject result=new org.json.JSONObject();java.io.File f=null;try{org.json.JSONObject request=new org.json.JSONObject(raw);id=request.getString("id");if(!id.matches("[0-9a-f-]{36}"))throw new Exception();byte[] pdfBytes=android.util.Base64.decode(request.getString("data"),android.util.Base64.DEFAULT);if(pdfBytes.length<5||pdfBytes.length>700000||pdfBytes[0]!=37||pdfBytes[1]!=80||pdfBytes[2]!=68||pdfBytes[3]!=70||pdfBytes[4]!=45)throw new Exception();f=java.io.File.createTempFile("evpdf-",".tmp",getCacheDir());try(java.io.FileOutputStream out=new java.io.FileOutputStream(f)){out.write(pdfBytes);}android.os.ParcelFileDescriptor fd=android.os.ParcelFileDescriptor.open(f,android.os.ParcelFileDescriptor.MODE_READ_ONLY);f.delete();try(android.graphics.pdf.PdfRenderer renderer=new android.graphics.pdf.PdfRenderer(fd);android.graphics.pdf.PdfRenderer.Page page=renderer.openPage(0)){float scale=Math.min(1000f/page.getWidth(),1400f/page.getHeight());int w=Math.max(1,Math.round(page.getWidth()*scale)),h=Math.max(1,Math.round(page.getHeight()*scale));android.graphics.Bitmap image=android.graphics.Bitmap.createBitmap(w,h,android.graphics.Bitmap.Config.ARGB_8888);image.eraseColor(Color.WHITE);page.render(image,null,null,android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();image.compress(android.graphics.Bitmap.CompressFormat.PNG,90,out);image.recycle();result.put("ok",true);result.put("png",android.util.Base64.encodeToString(out.toByteArray(),android.util.Base64.NO_WRAP));}}catch(Exception e){try{result.put("ok",false);}catch(Exception ignored){}}finally{if(f!=null)f.delete();pdfBusy.set(false);}try{result.put("id",id);}catch(Exception ignored){}runOnUiThread(()->{if(web!=null)try{reply.postMessage(result.toString());}catch(RuntimeException ignored){}});}).start();});
  if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))WebViewCompat.addWebMessageListener(web,"LabReminders",Collections.singleton("https://appassets.androidplatform.net"),(v,message,origin,main,reply)->{if(!main||!HOME.equals(v.getUrl())||!"https://appassets.androidplatform.net".equals(origin.toString()))return;String raw=message.getData();if(raw==null||raw.length()>1800)return;org.json.JSONObject result=new org.json.JSONObject();try{org.json.JSONObject req=new org.json.JSONObject(raw);result.put("id",req.getString("id"));result.put("status",LabReminderReceiver.handle(this,req));}catch(Exception e){try{result.put("status","error");}catch(Exception ignored){}}reply.postMessage(result.toString());});
  web.loadUrl(HOME);
 }
 private static boolean isApprovedPhoto(Uri u){return "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Pang_Nga_bay.jpg/1280px-Pang_Nga_bay.jpg".equals(u.toString())||"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg/960px-Khao_Yai%2C_Thailand%2C_Haew_Suwat_Waterfall.jpg".equals(u.toString())||"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg/960px-%E0%B8%AB%E0%B8%A1%E0%B8%B9%E0%B9%88%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%99%E0%B9%81%E0%B8%A1%E0%B9%88%E0%B8%81%E0%B8%B3%E0%B8%9B%E0%B8%AD%E0%B8%87_%E0%B9%80%E0%B8%8A%E0%B8%B5%E0%B8%A2%E0%B8%87%E0%B9%83%E0%B8%AB%E0%B8%A1%E0%B9%88.jpg".equals(u.toString())||"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Wat_Lok_Moli.jpg/960px-Wat_Lok_Moli.jpg".equals(u.toString())||"https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Mu_Ko_Lanta_National_Park.jpg/960px-Mu_Ko_Lanta_National_Park.jpg".equals(u.toString())||"https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Wat_Yan_Nawa.jpg/960px-Wat_Yan_Nawa.jpg".equals(u.toString());}
 private static boolean isMapSource(Uri u){if(!"https".equals(u.getScheme())||u.getPort()!=-1||u.getUserInfo()!=null||u.getFragment()!=null)return false;if("www.openstreetmap.org".equals(u.getHost())&&u.getQuery()==null)return "/copyright".equals(u.getEncodedPath())||u.getEncodedPath().matches("/(node|way|relation)/[0-9]+");return ("fr.wikipedia.org".equals(u.getHost())||"en.wikipedia.org".equals(u.getHost()))&&"/".equals(u.getEncodedPath())&&u.getQueryParameterNames().size()==1&&u.getQueryParameters("curid").size()==1&&u.getQueryParameter("curid").matches("[0-9]+");}
 private static boolean isCommercialSearch(Uri u){
  if(!"https".equals(u.getScheme())||u.getPort()!=-1||u.getUserInfo()!=null||u.getFragment()!=null||u.toString().length()>2000)return false;
  if("www.google.com".equals(u.getHost())&&"/search".equals(u.getEncodedPath()))return u.getQueryParameterNames().size()==1&&u.getQueryParameters("q").size()==1&&u.getQueryParameter("q").length()<=400;
  if(!"www.booking.com".equals(u.getHost())||!"/searchresults.html".equals(u.getEncodedPath()))return false;
  java.util.Set<String> allowed=new java.util.HashSet<>(java.util.Arrays.asList("ss","checkin","checkout","group_adults","group_children","no_rooms"));
  if(!u.getQueryParameterNames().equals(allowed))return false;
  for(String k:allowed)if(u.getQueryParameters(k).size()!=1)return false;
  return u.getQueryParameter("ss").length()<=400&&u.getQueryParameter("checkin").matches("\\d{4}-\\d{2}-\\d{2}")&&u.getQueryParameter("checkout").matches("\\d{4}-\\d{2}-\\d{2}")&&u.getQueryParameter("group_adults").matches("[1-9]|1[0-9]|20")&&"0".equals(u.getQueryParameter("group_children"))&&"1".equals(u.getQueryParameter("no_rooms"));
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
 @Override protected void onActivityResult(int requestCode,int resultCode,android.content.Intent data){super.onActivityResult(requestCode,resultCode,data);if(requestCode==801&&documentCallback!=null){ValueCallback<Uri[]> c=documentCallback;documentCallback=null;Uri u=resultCode==RESULT_OK&&data!=null?data.getData():null;c.onReceiveValue(u!=null&&"content".equals(u.getScheme())?new Uri[]{u}:null);}}
 @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
