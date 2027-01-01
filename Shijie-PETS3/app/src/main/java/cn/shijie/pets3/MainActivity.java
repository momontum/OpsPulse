package cn.shijie.pets3;

import android.Manifest;
import android.app.Activity;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.os.*;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.speech.tts.UtteranceProgressListener;
import android.view.*;
import android.webkit.*;
import java.io.File;
import java.util.*;
import org.json.JSONObject;

/** Local lesson UI. WebView networking is disabled. Only StudyServices loads archived PDFs. */
public final class MainActivity extends Activity {
    private WebView web;
    private StudyServices services;
    private SharedPreferences prefs;
    private TextToSpeech speech;
    private boolean ready, awaitingPermission, inForeground;
    private String pending;
    private float speed;
    private File clip;
    private MediaRecorder recorder;
    private MediaPlayer player;
    private final Handler handler = new Handler(Looper.getMainLooper());
    // Keep a short, in-memory peak envelope. Never include audio in the study state.
    private org.json.JSONArray envelope;
    private long meterStart;
    private final Runnable meter = new Runnable() {
        @Override public void run() {
            if (recorder == null || envelope == null || envelope.length() >= 1250) return;
            try {
                int amplitude = Math.max(1, recorder.getMaxAmplitude());
                int db = (int)Math.round(20 * Math.log10(amplitude / 32768.0));
                long ms = android.os.SystemClock.elapsedRealtime() - meterStart;
                envelope.put(new org.json.JSONArray().put(ms).put(db));
                handler.postDelayed(this, 100);
            } catch (RuntimeException unsupported) {
                envelope = null; // Recording and replay remain available.
            }
        }
    };
    private final Runnable limit = () -> finishRecording(true);
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("study",MODE_PRIVATE);
        clip = new File(getCacheDir(),"response.m4a");
        clip.delete();
        web = new WebView(this);
        web.setBackgroundColor(0xfff6f9f8);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
        });
        web.addJavascriptInterface(new Bridge(),"Pets");
        services=new StudyServices(this);web.addJavascriptInterface(services,"Study");
        android.widget.FrameLayout container = new android.widget.FrameLayout(this);
        container.addView(web);
        if(Build.VERSION.SDK_INT >= 35){
            container.setOnApplyWindowInsetsListener((v,ins)->{
                android.graphics.Insets p=ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(p.left,p.top,p.right,p.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(container);
        web.loadUrl("file:///android_asset/index.html");
    }
    void js(String command) {
        runOnUiThread(()->{if(web!=null)web.evaluateJavascript(command,null);});
    }
    private void status(String state,String message) {
        js("window.audioEvent && window.audioEvent("+JSONObject.quote(state)+","+JSONObject.quote(message)+")");
    }
    private void voiceError(){
        pending=null;
        js("window.showMessage && window.showMessage('未能朗读。请启用系统英语语音包，听力也可查看原文。')");
    }
    private void speakNow() {
        if(!ready || pending==null || !inForeground)return;
        String s=pending;pending=null;
        speech.setSpeechRate(speed);
        if(speech.speak(s,TextToSpeech.QUEUE_FLUSH,null,"line")==TextToSpeech.ERROR)voiceError();
    }
    private void initSpeech(){
        try{
            speech=new TextToSpeech(getApplicationContext(),result->handler.post(()->{
                if(speech==null||web==null)return;
                if(result!=TextToSpeech.SUCCESS){speech.shutdown();speech=null;voiceError();return;}
                int supported=speech.setLanguage(Locale.US);
                if(supported<0)supported=speech.setLanguage(Locale.UK);
                if(supported<0){speech.shutdown();speech=null;voiceError();return;}
                Set<Voice> voices=speech.getVoices();
                if(voices!=null){
                    Voice best=null;
                    for(Voice v:voices){
                        if(!"en".equals(v.getLocale().getLanguage()) || v.isNetworkConnectionRequired())continue;
                        if(v.getFeatures()!=null&&v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))continue;
                        if(best==null || (Locale.US.equals(v.getLocale())&&!Locale.US.equals(best.getLocale())) ||
                          (v.getLocale().equals(best.getLocale())&&v.getQuality()>best.getQuality()))best=v;
                    }
                    if(best!=null)speech.setVoice(best);
                }
                ready=true;
                speech.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                    @Override public void onDone(String id){}
                    @Override public void onStart(String id){}
                    @Override public void onError(String id){handler.post(()->voiceError());}
                });
                speakNow();
            }));
        }catch(Exception e){speech=null;voiceError();}
    }
    private void hush(){pending=null;if(speech!=null)speech.stop();}
    private void beginRecording(){
        if(!inForeground||recorder!=null){status("error","请返回前台重试");return;}
        if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
            awaitingPermission=true;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},10);return;
        }
        hush();stopPlayer();clip.delete();
        try{
            recorder=new MediaRecorder();
            recorder.setAudioSource(MediaRecorder.AudioSource.MIC);
            recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            recorder.setAudioSamplingRate(44100);
            recorder.setAudioEncodingBitRate(96000);
            recorder.setOutputFile(clip.getAbsolutePath());
            recorder.prepare();recorder.start();
            meterStart=android.os.SystemClock.elapsedRealtime();
            envelope=new org.json.JSONArray();
            handler.post(meter);
            status("recording","");handler.postDelayed(limit,120000);
        }catch(Exception e){finishRecording(false);status("error","麦克风不可用，请改用计时练习");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code!=10||!awaitingPermission)return;
        if(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED){
            if(inForeground){awaitingPermission=false;beginRecording();}
        }else{awaitingPermission=false;status("error","没有录音权限，仍可进行计时练习");}
    }
    private void finishRecording(boolean keep){
        handler.removeCallbacks(limit);
        handler.removeCallbacks(meter);
        org.json.JSONArray peaks=envelope;
        envelope=null;
        if(recorder==null)return;
        boolean ok=false;
        try{recorder.stop();ok=clip.length()>0;}catch(RuntimeException ignored){}
        finally{recorder.release();recorder=null;}
        if(!keep||!ok)clip.delete();
        if(keep && ok && peaks!=null)
            js("window.voiceEnvelope && window.voiceEnvelope("+peaks.toString()+")");
        if(keep)status(ok?"ready":"error",ok?"":"录音过短，请重新录制");
    }
    private void stopPlayer(){if(player!=null){player.release();player=null;}}
    private void clearClip(){awaitingPermission=false;finishRecording(false);stopPlayer();clip.delete();}
    private void play(){
        hush();stopPlayer();
        try{
            player=new MediaPlayer();player.setDataSource(clip.getAbsolutePath());
            player.setOnCompletionListener(p->{stopPlayer();status("ready","");});
            player.setOnErrorListener((p,a,b)->{stopPlayer();status("error","回听失败，请重录");return true;});
            player.prepare();player.start();status("playing","");
        }catch(Exception e){stopPlayer();status("error","回听失败，请重录");}
    }
    public final class Bridge {
        @JavascriptInterface public String load(){return prefs.getString("v1","");}
        @JavascriptInterface public void save(String value){if(value!=null)prefs.edit().putString("v1",value).apply();}
        @JavascriptInterface public void speak(String line,double rate){
            runOnUiThread(()->{
                if(line==null||line.length()>3000||!inForeground||recorder!=null)return;
                pending=line;speed=(float)Math.max(.6,Math.min(rate,1.4));
                if(speech==null)initSpeech();else speakNow();
            });
        }
        @JavascriptInterface public void silence(){runOnUiThread(MainActivity.this::hush);}
        @JavascriptInterface public void record(){runOnUiThread(MainActivity.this::beginRecording);}
        @JavascriptInterface public void endRecord(){runOnUiThread(()->finishRecording(true));}
        @JavascriptInterface public void replay(){runOnUiThread(MainActivity.this::play);}
        @JavascriptInterface public void stopPlay(){runOnUiThread(()->{stopPlayer();status("ready","");});}
        @JavascriptInterface public void clearAudio(){runOnUiThread(MainActivity.this::clearClip);}
        @JavascriptInterface public void background(){runOnUiThread(()->moveTaskToBack(true));}
    }
    @Override public void onBackPressed(){js("window.goBack && window.goBack()");}
    @Override protected void onResume(){
        super.onResume();inForeground=true;if(web!=null)web.onResume();
        if(awaitingPermission && checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED){
            awaitingPermission=false;beginRecording();
        }
    }
    @Override protected void onPause(){
        inForeground=false;hush();finishRecording(true);
        if(player!=null){stopPlayer();status("ready","");}
        if(web!=null)web.onPause();super.onPause();
    }
    @Override protected void onDestroy(){
        if(services!=null)services.close();
        clearClip();handler.removeCallbacksAndMessages(null);
        if(speech!=null){speech.shutdown();speech=null;}
        if(web!=null){web.removeJavascriptInterface("Pets");web.removeJavascriptInterface("Study");web.destroy();web=null;}
        super.onDestroy();
    }
}
