package fr.evasion.carnet;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.os.ParcelFileDescriptor;
import android.util.Base64;
import org.json.JSONObject;
import java.io.*;
/** One private, temporary PDF per activity; chunks are bounded and strictly ordered. */
final class LabDocumentReader {
 private File file; private String session; private int expected=0,received=0;
 synchronized void close(){if(file!=null)file.delete();file=null;session=null;expected=received=0;}
 synchronized JSONObject handle(Context context,String raw){JSONObject out=new JSONObject();try{
  JSONObject r=new JSONObject(raw);String id=r.getString("id"),op=r.getString("op"),sid=r.getString("session");if(!id.matches("[0-9a-f-]{36}")||!sid.matches("[0-9a-f-]{36}"))throw new IOException();out.put("id",id);
  if("close".equals(op)){if(sid.equals(session))close();return out.put("ok",true);}
  if("begin".equals(op)){int size=r.getInt("bytes");if(size<12||size>5000000)throw new IOException();close();file=File.createTempFile("evpdf-doc-",".tmp",context.getCacheDir());session=sid;expected=size;return out.put("ok",true);}
  if(!sid.equals(session)||file==null)throw new IOException();
  if("append".equals(op)){int offset=r.getInt("offset");byte[] data=Base64.decode(r.getString("data"),Base64.DEFAULT);if(offset!=received||data.length<1||data.length>240000||received+data.length>expected)throw new IOException();if(received==0&&(data.length<5||data[0]!=37||data[1]!=80||data[2]!=68||data[3]!=70||data[4]!=45))throw new IOException();try(FileOutputStream stream=new FileOutputStream(file,true)){stream.write(data);}received+=data.length;return out.put("ok",true);}
  if(!"render".equals(op)||received!=expected)throw new IOException();
  try(ParcelFileDescriptor fd=ParcelFileDescriptor.open(file,ParcelFileDescriptor.MODE_READ_ONLY);PdfRenderer renderer=new PdfRenderer(fd)){
   int index=r.getInt("page"),count=renderer.getPageCount();if(index<0||index>=count||count<1)throw new IOException();
   try(PdfRenderer.Page page=renderer.openPage(index)){float scale=Math.min(900f/page.getWidth(),1200f/page.getHeight());int w=Math.max(1,Math.round(page.getWidth()*scale)),h=Math.max(1,Math.round(page.getHeight()*scale));Bitmap image=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);try{image.eraseColor(Color.WHITE);page.render(image,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);ByteArrayOutputStream data=new ByteArrayOutputStream();image.compress(Bitmap.CompressFormat.JPEG,87,data);return out.put("ok",true).put("page",index).put("count",count).put("image",Base64.encodeToString(data.toByteArray(),Base64.NO_WRAP));}finally{image.recycle();}}
  }
 }catch(Exception e){try{out.put("ok",false);}catch(Exception ignored){}return out;}}
}
