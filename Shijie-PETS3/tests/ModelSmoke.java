import cn.shijie.pets3.EnglishModel;
import java.io.File;
public class ModelSmoke {
    public static void main(String[] args)throws Exception{
        String[] samples={"She go to school every day.","I am agree with you.","He don't like reading books.","I has a good friend.","Yesterday I go to the park with my brother.","I enjoy reading books after work.","The number of students increased from 20 to 45.","This chart show the changes in travel habits.","We should to protect the environment.","I look forward to hear from you.","They was very happy to see me.","i like english very much."};
        try(EnglishModel m=new EnglishModel(new File(args[0]))){
            int improved=0;
            for(String s:samples){
                long now=System.currentTimeMillis();String t=m.correct(s);
                if(!t.isEmpty()&&!s.equals(t))improved++;
                System.out.println(s+" -> "+t+" ("+(System.currentTimeMillis()-now)+" ms)");
            }
            if(improved<3)throw new AssertionError("model is not responding");
        }
    }
}
