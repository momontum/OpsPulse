package cn.shijie.pets3;

import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.net.URL;
import java.nio.MappedByteBuffer;
import java.nio.channels.FileChannel;
import java.util.concurrent.*;
import java.util.regex.Pattern;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONObject;

/** All URLs originate here. No essay, session or user identifier is sent to the network. */
final class StudyServices {
    private static final String ARCHIVE="https://eol.nju.edu.cn/pets/";
    private static final Pattern PERIOD=Pattern.compile("201009|201[1-9](03|09)");
    private final ExecutorService reader=Executors.newSingleThreadExecutor();
    private final ExecutorService grader=Executors.newSingleThreadExecutor();
    private final MainActivity app;
    private Future<?> inference,loading;
    private volatile boolean closed;
    StudyServices(MainActivity app){this.app=app;}
    private void send(String function,int job,String value){
        if(!closed)app.js("window."+function+" && window."+function+"("+job+","+value+")");
    }
    private MappedByteBuffer mapped(String name)throws IOException {
        try(AssetFileDescriptor fd=app.getAssets().openFd("model/"+name);
            FileInputStream stream=new FileInputStream(fd.getFileDescriptor())){
            return stream.getChannel().map(FileChannel.MapMode.READ_ONLY,fd.getStartOffset(),fd.getLength());
        }
    }
    @JavascriptInterface public synchronized void cancelReview(){
        if(inference!=null)inference.cancel(true);
    }
    @JavascriptInterface public synchronized void review(int job,String body){
        if(closed||body==null||body.length()>15000)return;
        cancelReview();
        inference=grader.submit(()->{
            try{
                JSONArray input=new JSONArray(body);
                if(input.length()<1||input.length()>36)throw new IOException();
                try(EnglishModel model=new EnglishModel(mapped("encoder.onnx"),mapped("decoder.onnx"),app.getAssets().open("model/vocab.tsv"))){
                    for(int i=0;i<input.length();i++){
                        String s=input.getString(i);
                        if(Thread.currentThread().isInterrupted())return;
                        String out=s.length()<=500?model.correct(s):"";
                        send("receiveCorrection",job,i+","+JSONObject.quote(out));
                    }
                }
                send("receiveCorrection",job,"-1,null");
            }catch(CancellationException ignored){}
            catch(Exception|LinkageError|OutOfMemoryError e){
                if(!Thread.currentThread().isInterrupted())send("receiveCorrection",job,"-2,null");
            }
        });
    }
    @JavascriptInterface public void source(String period,String mode){
        if(period==null||!PERIOD.matcher(period).matches())return;
        String path="audio".equals(mode)?"files/P"+period+".wma":"papers/P"+period+".html";
        app.runOnUiThread(()->{
            try{app.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(ARCHIVE+path)));}
            catch(Exception e){app.js("showMessage('未找到可用的浏览器或播放器，请在原站打开。')");}
        });
    }
    private File paper(String code){return new File(app.getCacheDir(),"P"+code+".pdf");}
    @JavascriptInterface public boolean cached(String code){return code!=null&&PERIOD.matcher(code).matches()&&paper(code).isFile();}
    @JavascriptInterface public synchronized void cancelPage(){if(loading!=null)loading.cancel(true);}
    @JavascriptInterface public synchronized void removePaper(String code){
        if(!closed&&code!=null&&PERIOD.matcher(code).matches()){cancelPage();reader.submit(()->paper(code).delete());}
    }
    private void download(String code,File dest)throws IOException{
        File temp=new File(app.getCacheDir(),code+".partial");
        HttpsURLConnection conn=(HttpsURLConnection)new URL(ARCHIVE+"files/P"+code+".pdf").openConnection();
        conn.setInstanceFollowRedirects(false);
        conn.setConnectTimeout(15000);conn.setReadTimeout(25000);
        try{
            if(conn.getResponseCode()!=200)throw new IOException();
            long expected=conn.getContentLengthLong(),total=0;
            try(InputStream input=conn.getInputStream();OutputStream out=new BufferedOutputStream(new FileOutputStream(temp))){
                byte[] bytes=new byte[32768];
                int n;
                while((n=input.read(bytes))!=-1){
                    total+=n;
                    if(Thread.currentThread().isInterrupted()||total>67108864L)throw new IOException();
                    out.write(bytes,0,n);
                }
            }
            if((expected>0&&expected!=total)||total<100)throw new IOException();
            try(DataInputStream in=new DataInputStream(new FileInputStream(temp))){
                if(in.readInt()!=0x25504446)throw new IOException();
            }
            if(Thread.currentThread().isInterrupted()||!temp.renameTo(dest))throw new IOException();
        }finally{conn.disconnect();temp.delete();}
    }
    @JavascriptInterface public synchronized void showPage(int job,String code,int index){
        if(closed||code==null||!PERIOD.matcher(code).matches())return;
        cancelPage();
        loading=reader.submit(()->{
            File file=paper(code);
            try{
                if(!file.isFile())download(code,file);
                if(Thread.currentThread().isInterrupted())return;
                try(ParcelFileDescriptor fd=ParcelFileDescriptor.open(file,ParcelFileDescriptor.MODE_READ_ONLY);
                    PdfRenderer pdf=new PdfRenderer(fd)){
                    int pages=pdf.getPageCount(),at=Math.max(0,Math.min(pages-1,index));
                    try(PdfRenderer.Page page=pdf.openPage(at)){
                        double factor=Math.min(1450.0/page.getWidth(),2140.0/page.getHeight());
                        int w=(int)(page.getWidth()*factor),h=(int)(page.getHeight()*factor);
                        if(w<40||h<40)throw new IOException();
                        Bitmap bmp=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
                        try{
                            bmp.eraseColor(Color.WHITE);
                            page.render(bmp,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                            ByteArrayOutputStream buffer=new ByteArrayOutputStream();
                            bmp.compress(Bitmap.CompressFormat.JPEG,89,buffer);
                            String image=Base64.encodeToString(buffer.toByteArray(),Base64.NO_WRAP);
                            if(!Thread.currentThread().isInterrupted())send("receivePaper",job,at+","+pages+",'"+image+"'");
                        }finally{bmp.recycle();}
                    }
                }
            }catch(Exception|OutOfMemoryError e){
                if(!Thread.currentThread().isInterrupted()){
                    if(e instanceof IOException)file.delete();
                    send("receivePaper",job,"0,0,''");
                }
            }
        });
    }
    synchronized void close(){
        closed=true;cancelPage();cancelReview();reader.shutdownNow();grader.shutdownNow();
    }
}
