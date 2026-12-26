package in.sutra.communication;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;
import org.json.*;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int CAMERA = 1, VIDEO = 2, VOICE = 3;
    private WebView web;
    private TextToSpeech voice;
    private boolean ready;
    private PermissionRequest pending;
    private String[] requestedMedia;
    private ValueCallback<Uri[]> picker;

    private static boolean local(Uri u) {
        return "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPort() == -1;
    }
    private static String mime(String name) {
        if (name.endsWith(".html")) return "text/html";
        if (name.endsWith(".js")) return "text/javascript";
        if (name.endsWith(".css")) return "text/css";
        if (name.endsWith(".svg")) return "image/svg+xml";
        if (name.endsWith(".woff2")) return "font/woff2";
        if (name.endsWith(".wasm")) return "application/wasm";
        if (name.endsWith(".webm")) return "video/webm";
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }
    private void toast(String message) { Toast.makeText(this,message,Toast.LENGTH_SHORT).show(); }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        web.setBackgroundColor(Color.WHITE);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            web.setOnApplyWindowInsetsListener((v,w) -> {
                android.graphics.Insets in = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(in.left,in.top,in.right,in.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        voice = new TextToSpeech(this,status -> ready = status == TextToSpeech.SUCCESS);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString()+" SutraAndroid/1");
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r) {
                Uri url = r.getUrl();
                if (!local(url)) return null;
                String path = url.getPath();
                try {
                    if ("/".equals(path)) path = "/index.html";
                    if (!path.matches("/[a-zA-Z0-9_./-]+") || path.contains("..")) throw new IOException();
                    return new WebResourceResponse(mime(path),null,getAssets().open(path.substring(1)));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r) {
                if (!r.isForMainFrame()) return false;
                Uri u = r.getUrl();
                if (local(u)) return false;
                if ("https".equals(u.getScheme()) && r.hasGesture()) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,u)); }
                    catch (Exception e) { toast("No browser available"); }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                if (!local(r.getOrigin()) || requestedMedia!=null) { r.deny(); return; }
                ArrayList<String> missing=new ArrayList<>();
                String[] media=r.getResources();
                for (String resource:media) {
                    String permission;
                    if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) permission=android.Manifest.permission.CAMERA;
                    else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) permission=android.Manifest.permission.RECORD_AUDIO;
                    else { r.deny(); return; }
                    if (checkSelfPermission(permission)!=PackageManager.PERMISSION_GRANTED) missing.add(permission);
                }
                if (missing.isEmpty()) { r.grant(media); return; }
                pending=r;
                requestedMedia=media;
                requestPermissions(missing.toArray(new String[0]),CAMERA);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (r==pending) pending=null; }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> reply, FileChooserParams params) {
                if (picker!=null || !local(Uri.parse(v.getUrl()))) return false;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("video/*"),VIDEO);
                    picker=reply;return true;
                } catch (Exception e) { return false; }
            }
            @Override public boolean onJsPrompt(WebView v,String url,String message,String value,JsPromptResult reply) {
                if (!local(Uri.parse(url)) || !"sutra-voice".equals(message)) { reply.cancel();return true; }
                try {
                    JSONObject data=new JSONObject(value);
                    String lang=data.getString("lang");
                    if (data.has("text")) {
                        if (!ready) throw new IllegalStateException();
                        if (voice.setLanguage(Locale.forLanguageTag(lang))<0) throw new IllegalStateException();
                        voice.setSpeechRate((float)data.getDouble("rate"));
                        if (voice.speak(data.getString("text"),TextToSpeech.QUEUE_FLUSH,null,"message")==TextToSpeech.ERROR)
                            throw new IllegalStateException();
                    } else {
                        Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE,lang);
                        startActivityForResult(i,VOICE);
                    }
                    reply.confirm("ok");
                } catch (Exception e) { reply.cancel(); }
                return true;
            }
        });
        web.loadUrl("https://"+HOST+"/");
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results) {
        super.onRequestPermissionsResult(code,names,results);
        if (code==CAMERA && requestedMedia!=null) {
            boolean allowed=results.length>0;
            for (int result:results) allowed&=result==PackageManager.PERMISSION_GRANTED;
            if (pending!=null) {
                if (allowed) pending.grant(requestedMedia);
                else pending.deny();
            }
            pending=null;
            requestedMedia=null;
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if (code==VIDEO && picker!=null) {
            Uri u=result==RESULT_OK && data!=null ? data.getData() : null;
            picker.onReceiveValue(u!=null && "content".equals(u.getScheme()) ? new Uri[]{u} : null);
            picker=null;
        }
        if (code==VOICE && result==RESULT_OK && data!=null) {
            ArrayList<String> text=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (text!=null && !text.isEmpty() && local(Uri.parse(web.getUrl())))
                web.evaluateJavascript("window.dispatchEvent(new CustomEvent('sutra-dictation',{detail:"+JSONObject.quote(text.get(0))+"}))",null);
        }
    }
    @Override public void onBackPressed(){
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override public void onPause(){web.onPause();super.onPause();}
    @Override public void onResume(){super.onResume();web.onResume();}
    @Override public void onDestroy(){
        if(voice!=null){voice.stop();voice.shutdown();}
        web.destroy();super.onDestroy();
    }
}
