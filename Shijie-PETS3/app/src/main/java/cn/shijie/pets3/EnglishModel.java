package cn.shijie.pets3;

import ai.onnxruntime.*;
import java.io.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.*;
import java.util.concurrent.CancellationException;

/** Unigram SentencePiece and incremental greedy T5 inference. Single-worker use. */
public final class EnglishModel implements AutoCloseable {
    private final OrtEnvironment env=OrtEnvironment.getEnvironment();
    private final Map<String,Integer> ids=new HashMap<>(45000);
    private final String[] vocab=new String[32100];
    private final float[] weights=new float[32100];
    private OrtSession encoder,decoder;
    private static MappedByteBuffer mapped(File file)throws IOException{
        try(FileInputStream stream=new FileInputStream(file)){
            return stream.getChannel().map(java.nio.channels.FileChannel.MapMode.READ_ONLY,0,file.length());
        }
    }
    public EnglishModel(File dir)throws IOException,OrtException{
        this(mapped(new File(dir,"encoder.onnx")),mapped(new File(dir,"decoder.onnx")),new FileInputStream(new File(dir,"vocab.tsv")));
    }
    public EnglishModel(ByteBuffer enc,ByteBuffer dec,InputStream tokens) throws IOException,OrtException {
        int count=0;
        try(BufferedReader in=new BufferedReader(new InputStreamReader(tokens, StandardCharsets.UTF_8))){
            String line;
            while((line=in.readLine())!=null){
                int split=line.lastIndexOf('\t');
                String piece=line.substring(0,split);
                vocab[count]=piece;
                weights[count]=Float.parseFloat(line.substring(split+1));
                if(count>=3&&count<32000)ids.put(piece,count);
                count++;
            }
        }
        if(count!=vocab.length)throw new IOException("Missing vocabulary");
        try(OrtSession.SessionOptions o=new OrtSession.SessionOptions()){
            o.setIntraOpNumThreads(2);o.setInterOpNumThreads(1);
            o.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.BASIC_OPT);
            encoder=env.createSession(enc,o);
            try{decoder=env.createSession(dec,o);}
            catch(OrtException e){encoder.close();throw e;}
        }
    }
    private long[] tokenize(String sentence) {
        String s="▁"+Normalizer.normalize(sentence,Normalizer.Form.NFKC).trim().replace('’','\'').replaceAll("\\s+","▁");
        int n=s.length();
        double[] best=new double[n+1];Arrays.fill(best,Double.NEGATIVE_INFINITY);best[0]=0;
        int[] prev=new int[n+1],piece=new int[n+1];
        for(int i=0;i<n;i++){
            for(int j=i+1;j<=Math.min(n,i+16);j++){
                Integer token=ids.get(s.substring(i,j));
                if(token==null&&j!=i+1)continue;
                double score=best[i]+(token==null?-100:weights[token]);
                if(score>best[j]){best[j]=score;prev[j]=i;piece[j]=token==null?2:token;}
            }
        }
        long[] result=new long[n+1];result[n]=1;
        int at=n;
        for(int i=n;i>0;i=prev[i])result[--at]=piece[i];
        return Arrays.copyOfRange(result,at,n+1);
    }
    public String correct(String sentence) throws OrtException {
        long[] tokens=tokenize(sentence),ones=new long[tokens.length];
        if(tokens.length>128||tokens.length<3)return "";
        for(long v:tokens)if(v==2)return "";
        Arrays.fill(ones,1);
        try(OnnxTensor x=OnnxTensor.createTensor(env,new long[][]{tokens});
            OnnxTensor mask=OnnxTensor.createTensor(env,new long[][]{ones});
            OnnxTensor empty=OnnxTensor.createTensor(env,FloatBuffer.allocate(0),new long[]{1,6,0,64});
            OnnxTensor first=OnnxTensor.createTensor(env,new boolean[]{false});
            OnnxTensor later=OnnxTensor.createTensor(env,new boolean[]{true})){
            Map<String,OnnxTensor> feed=new HashMap<>();
            feed.put("input_ids",x);feed.put("attention_mask",mask);
            try(OrtSession.Result state=encoder.run(feed)){
                feed.clear();feed.put("encoder_hidden_states",(OnnxTensor)state.get(0));feed.put("encoder_attention_mask",mask);
                OrtSession.Result initial=null,previous=null;
                int token=0;
                StringBuilder text=new StringBuilder();
                try{
                    for(int step=0;step<tokens.length+18;step++){
                        if(Thread.currentThread().isInterrupted())throw new CancellationException();
                        feed.put("use_cache_branch",step==0?first:later);
                        for(int k=0;k<8;k++){
                            for(int p=0;p<4;p++){
                                String key="past_key_values."+k+(p<2?".decoder.":".encoder.")+(p%2==0?"key":"value");
                                OrtSession.Result source=p<2?previous:initial;
                                feed.put(key,step==0?empty:(OnnxTensor)source.get(1+4*k+p));
                            }
                        }
                        try(OnnxTensor input=OnnxTensor.createTensor(env,new long[][]{{token}})){
                            feed.put("input_ids",input);
                            OrtSession.Result out=decoder.run(feed);
                            if(previous!=null&&previous!=initial)previous.close();
                            previous=out;
                            if(initial==null)initial=out;
                            FloatBuffer scores=((OnnxTensor)out.get(0)).getFloatBuffer();
                            float best=-Float.MAX_VALUE;int ix=1;
                            for(int j=1;j<32000;j++){
                                float candidate=scores.get(j);
                                if(candidate>best){ix=j;best=candidate;}
                            }
                            token=ix;
                            if(token==1)return text.toString().replace('▁',' ').trim();
                            if(token==2)return "";
                            text.append(vocab[token]);
                        }
                    }
                    return "";
                }finally{
                    if(previous!=null&&previous!=initial)previous.close();
                    if(initial!=null)initial.close();
                }
            }
        }
    }
    @Override public void close() throws OrtException {try{decoder.close();}finally{encoder.close();}}
}
