package fr.evasion.carnet;
import android.app.Activity;
import android.os.Build;
import android.os.CancellationSignal;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.content.SharedPreferences;
import android.util.Base64;
import org.json.JSONObject;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
/** Android Keystore-protected rotating refresh credential and independent random vault key. */
final class LabAccess {
 interface Callback {void done(JSONObject result);}
 private static final String STORE="evasion_v21_device_access",PREFIX="evasion_v21_auth_";
 private static final int VALIDITY=45;
 private CancellationSignal cancel;private boolean prompting=false;private String lease=null,leaseAccount=null;private long leaseUntil=0;
 private static boolean uuid(String v){return v!=null&&v.matches("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}");}
 private static boolean token(String v){return v!=null&&v.length()>=8&&v.length()<=8192&&!v.matches(".*\\s.*");}
 private static SharedPreferences prefs(Activity c){return c.getSharedPreferences(STORE,Activity.MODE_PRIVATE);}
 @android.annotation.TargetApi(30)
 private static int authenticators(){return BiometricManager.Authenticators.BIOMETRIC_STRONG|BiometricManager.Authenticators.DEVICE_CREDENTIAL;}
 @android.annotation.TargetApi(30)
 private static boolean supported(Activity c){if(Build.VERSION.SDK_INT<30)return false;BiometricManager m=c.getSystemService(BiometricManager.class);return m!=null&&m.canAuthenticate(authenticators())==BiometricManager.BIOMETRIC_SUCCESS;}
 @android.annotation.TargetApi(30)
 private static SecretKey key(String account,boolean create)throws Exception{KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);String alias=PREFIX+account;if(!ks.containsAlias(alias)){if(!create)throw new java.io.IOException();KeyGenerator generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");generator.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setRandomizedEncryptionRequired(true).setUserAuthenticationRequired(true).setUserAuthenticationParameters(VALIDITY,KeyProperties.AUTH_BIOMETRIC_STRONG|KeyProperties.AUTH_DEVICE_CREDENTIAL).build());generator.generateKey();}return (SecretKey)ks.getKey(alias,null);}
 @android.annotation.TargetApi(30)
 private static JSONObject read(Activity c,String account)throws Exception{String record=prefs(c).getString("record:"+account,null);if(record==null)return null;JSONObject encoded=new JSONObject(record);Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,key(account,false),new GCMParameterSpec(128,Base64.decode(encoded.getString("iv"),Base64.NO_WRAP)));cipher.updateAAD(account.getBytes(StandardCharsets.UTF_8));JSONObject clear=new JSONObject(new String(cipher.doFinal(Base64.decode(encoded.getString("blob"),Base64.NO_WRAP)),StandardCharsets.UTF_8));if(!account.equals(clear.optString("account"))||clear.optString("secret").length()!=44)throw new java.io.IOException();return clear;}
 @android.annotation.TargetApi(30)
 private static void write(Activity c,String account,JSONObject value)throws Exception{Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key(account,true));cipher.updateAAD(account.getBytes(StandardCharsets.UTF_8));byte[] data=cipher.doFinal(value.toString().getBytes(StandardCharsets.UTF_8));JSONObject stored=new JSONObject().put("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP)).put("blob",Base64.encodeToString(data,Base64.NO_WRAP));if(!prefs(c).edit().putString("record:"+account,stored.toString()).putString("active",account).commit())throw new java.io.IOException();}
 private JSONObject result(String id,boolean ok,String status){try{return new JSONObject().put("id",id).put("ok",ok).put("status",status);}catch(Exception e){return new JSONObject();}}
 private void revokeLease(){lease=null;leaseAccount=null;leaseUntil=0;}
 void stop(){if(cancel!=null)cancel.cancel();cancel=null;prompting=false;revokeLease();}
 void handle(Activity c,String raw,Callback cb){
  if(Build.VERSION.SDK_INT>=30){handleAndroid11(c,raw,cb);return;}
  String id="";try{JSONObject request=new JSONObject(raw);id=request.getString("id");if(!uuid(id))throw new java.io.IOException();String op=request.getString("op");
   if("status".equals(op)){cb.done(result(id,true,"ok").put("supported",false).put("enabled",false));return;}
   if("deactivate".equals(op)){stop();prefs(c).edit().remove("active").apply();cb.done(result(id,true,"disabled"));return;}
   cb.done(result(id,false,"unsupported"));
  }catch(Exception e){cb.done(result(id,false,"error"));}
 }
 @android.annotation.TargetApi(30)
 private void handleAndroid11(Activity c,String raw,Callback cb){String id="";try{JSONObject request=new JSONObject(raw);id=request.getString("id");if(!uuid(id))throw new java.io.IOException();String op=request.getString("op");String active=prefs(c).getString("active",null);
 if("status".equals(op)){JSONObject out=result(id,true,"ok");out.put("supported",supported(c));out.put("enabled",uuid(active)&&prefs(c).contains("record:"+active));out.put("ready",c.hasWindowFocus()&&!c.isFinishing()&&!c.isDestroyed());cb.done(out);return;}
 if("deactivate".equals(op)){stop();prefs(c).edit().remove("active").apply();cb.done(result(id,true,"disabled"));return;}
 if(!supported(c)){cb.done(result(id,false,"unsupported"));return;}
 if("rotate".equals(op)){String account=request.optString("account"),fresh=request.optString("refresh");if(!uuid(account)||!token(fresh)||lease==null||!lease.equals(request.optString("lease"))||!account.equals(leaseAccount)||System.currentTimeMillis()>leaseUntil){cb.done(result(id,false,"expired"));return;}try{JSONObject value=read(c,account);if(value==null)throw new java.io.IOException();value.put("refresh",fresh);write(c,account,value);revokeLease();cb.done(result(id,true,"ok"));}catch(Exception e){revokeLease();prefs(c).edit().remove("active").apply();cb.done(result(id,false,"reenroll"));}return;}
 final boolean enroll="enroll".equals(op);final boolean offline=request.optBoolean("offline",false);
 final String account=enroll?request.optString("account"):active,refresh=enroll?request.optString("refresh"):null,requestId=id;
 if((!enroll&&!"unlock".equals(op))||!uuid(account)||enroll&&!token(refresh)||prompting){cb.done(result(id,false,"unavailable"));return;}
 if(enroll)key(account,true);
 prompting=true;cancel=new CancellationSignal();
 BiometricPrompt prompt=new BiometricPrompt.Builder(c).setTitle("Évasion").setSubtitle(enroll?"Protéger l’accès à ton carnet":"Déverrouiller ton accès").setAllowedAuthenticators(authenticators()).build();
 prompt.authenticate(cancel,c.getMainExecutor(),new BiometricPrompt.AuthenticationCallback(){
  @Override public void onAuthenticationError(int code,CharSequence msg){prompting=false;cancel=null;revokeLease();cb.done(result(requestId,false,"cancelled"));}
  @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult success){prompting=false;cancel=null;try{JSONObject clear=read(c,account);if(enroll){if(clear==null){byte[] secret=new byte[32];new SecureRandom().nextBytes(secret);clear=new JSONObject().put("account",account).put("secret",Base64.encodeToString(secret,Base64.NO_WRAP));java.util.Arrays.fill(secret,(byte)0);}clear.put("refresh",refresh);write(c,account,clear);}if(clear==null)throw new java.io.IOException();JSONObject out=result(requestId,true,"ok").put("account",account).put("secret",clear.getString("secret"));
    if(!enroll&&!offline){String stored=clear.optString("refresh");if(!token(stored))throw new java.io.IOException();lease=UUID.randomUUID().toString();leaseAccount=account;leaseUntil=System.currentTimeMillis()+VALIDITY*1000L;out.put("refresh",stored).put("lease",lease);}
    cb.done(out);
   }catch(Exception e){revokeLease();cb.done(result(requestId,false,"protected-data-unavailable"));}}
 });
 }catch(Exception e){prompting=false;cancel=null;revokeLease();cb.done(result(id,false,"error"));}}
}
