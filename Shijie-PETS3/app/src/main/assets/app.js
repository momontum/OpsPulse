'use strict';
// Android WebView before Chromium 84 supports grid gap, but not flex gap.
(function(){
 const el=document.createElement('div');
 el.style.cssText='position:absolute;display:flex;flex-direction:column;row-gap:1px';
 el.appendChild(document.createElement('div'));el.appendChild(document.createElement('div'));
 document.body.appendChild(el);if(el.scrollHeight!==1)document.body.classList.add('legacy');el.remove();
})();
const $=id=>document.getElementById(id), native=window.Pets, page=$('screen'), nav=$('nav'), overlay=$('overlay');
const enc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='pets3-v1', pad=n=>('0'+n).slice(-2), day=(offset=0,base=new Date())=>{let d=new Date(base);d.setDate(d.getDate()+offset);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
let data={level:0,size:0,style:0,plans:{},history:{},fav:{},stats:{},drafts:{},self:{},place:null,best:{}};
let tab=0,route='',review='wrong',level=0,run=null,lastChoice=null,selection=null,order=[],tHandle,currentId='',toastHandle,recState='idle',recStart=0,oralTime=0,oralStart=0,recorded=false,storageError=false,rate=1;
try {
 const stored=native?native.load():localStorage.getItem(key);
 if(stored){
  const parsed=JSON.parse(stored);
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Invalid study state');
  Object.assign(data,parsed);
 }
}catch(e){storageError=true}
level=data.level;
function toast(s){$('toast').textContent=s;$('toast').className='show';clearTimeout(toastHandle);toastHandle=setTimeout(()=>$('toast').className='',2700)}
function save(){
 if(storageError){toast('未能读取原记录，本次练习暂不保存。请重开应用');return}
 try{markSprint();let raw=JSON.stringify(data);if(native)native.save(raw);else localStorage.setItem(key,raw)}catch(e){toast('无法保存进度，请检查本机存储空间')}}
const button=(action,html,cls='',label='',disabled=false)=>'<button type="button" data-act="'+action+'" class="'+cls+'" '+(label?'aria-label="'+enc(label)+'"':'')+(disabled?' disabled':'')+'>'+html+'</button>';
const next=(a,t)=>button(a,t+icon('right',16),'link');
const small=(a,ic,txt,cls='')=>button(a,icon(ic,18)+txt,'small '+cls);
const head=(title,back='back',right='')=>'<div class="head">'+button(back,icon('left',22),'round','返回')+'<h2>'+title+'</h2>'+(right||'<div class="round"></div>')+'</div>';
const score=q=>data.stats[q.id]||{}, done=q=>q.options?score(q).right>0:!!data.self[q.id];
const bar=(n,total)=>'<div class="bar"><i style="width:'+Math.round(n*100/(total||1))+'%"></i></div>';
const shuffle=a=>{let b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const labels=['词义联想 · 慢速精听','语境填空 · 理解细节','独立作答 · 阅读推断'];
const modes=['适合零基础或多年没学英语的人。先看例句和中文提示，听力默认 0.8 倍速，可展开原文跟读。','适合能看懂简单句、想系统巩固的人。通过语境填空和短文练细节，需要时再看提示。','适合基础较好、准备冲刺的人。作答前隐藏提示，练习推理、概括和观点表达，可做限时挑战。'];
function levelSwitch(){return '<div class="levels">'+levels.map((l,i)=>button('level:'+i,'<span class="signal s'+i+'"><b></b><b></b><b></b></span>'+l,(i===level?'active':''))).join('')+'</div>'}
function streak(){let s=0,i=data.history[day()]?0:1;while(data.history[day(-i)]){s++;i++}return s}
function logStudy(date=day()){data.history[date]=(data.history[date]||0)+1}
function reviewQs(k){
 let list=Object.values(bank).filter(q=>q.type!=='p');
 if(k==='fav')return list.filter(q=>data.fav[q.id]).sort((a,b)=>data.fav[b.id]-data.fav[a.id]);
 if(k==='wrong')return list.filter(q=>score(q).wrong).sort((a,b)=>score(b).time-score(a).time);
 return list.filter(q=>score(q).due&&score(q).due<=day()&&!score(q).wrong).sort((a,b)=>score(a).due.localeCompare(score(b).due));
}
const paths=['均衡学习','通勤听练','阅读强化','薄弱项优先'];
const pathDescriptions=['按阶段分配词汇、语法、听力和阅读。完成后可继续口语或写作，适合按部就班备考。','适合上班族和碎片时间学习。先练听力，约一半题量用于听辨，完成后可接着练口语。','适合听力基础较好、阅读较弱的人。先读短文，约一半题量用于阅读，完成后可继续写作。','根据当前阶段的答题记录分配题量，词汇、语法、听力和阅读每天都练。错题和到期题优先。'];
function defaultSizes(){return [[8,12,16][level],6,12,10]}
function desired(){return data.size||defaultSizes()[data.style]}
function dailyMix(){
 if(data.style===3)return adaptiveMix(desired());
 let n=desired(), v=Math.round(n*[.50,.34,.25][level]),l=Math.floor((n-v)/2);
 if(data.style!==0){v=Math.round(n/3);l=data.style===1?Math.floor(n/2):n-v-Math.floor(n/2)}
 const g=data.style===0?Math.max(1,Math.round(n/7)):0;
 return {v:v-g,g,l,r:n-v-l};
}
function plan(){
 let k=day()+'_'+level+'_'+data.style;
 if(!data.plans[k]){
  const ids=dailyQuestions();
  data.plans[k]={ids,answers:[]};Object.keys(data.plans).forEach(x=>{if(x.slice(0,10)<day(-10))delete data.plans[x]});save();
 }return data.plans[k];
}
function bottom(){
 let num=reviewQs('wrong').length+reviewQs('due').length;
 nav.innerHTML=[0,1,4,2,3].map(i=>button('tab:'+i,icon(['home','book','repeat','user','test'][i],23,i===tab&&i!==2&&i!==4)+['学习','题库','复习','我的','考试'][i]+(i===2&&num?'<i></i>':''),tab===i?'current':'')).join('');
}
function topName(a,b){return '<div class="between title"><h1>'+a+'</h1>'+b+'</div>'}
const sub=(t,right='')=>'<div class="between sub"><h2>'+t+'</h2>'+right+'</div>';
function fav(id){return button('fav:'+id,icon('star',21,!!data.fav[id]),'round fav '+(data.fav[id]?'marked':''),data.fav[id]?'取消收藏':'收藏')}
function wordOfDay(){let ds=day().split('-').map(Number);return items(level,'v')[Math.floor(Date.UTC(ds[0],ds[1]-1,ds[2])/86400000)%items(level,'v').length]}
function home(){
 let p=plan(),i=p.answers.length,n=p.ids.length,completed=i===n,q=wordOfDay();
 let progress=Object.keys(data.history).length+(data.history[day()]?0:1);
 return '<header class="between"><div class="brand"><img src="logo.svg" width="34" height="34" alt="">拾阶英语<span>PETS-3</span></div>'+button('tab:3',icon('fire',21)+'<strong>'+streak()+'</strong> 天','streak','连续学习 '+streak()+' 天，查看学习记录')+'</header>'+levelSwitch()+
 '<section class="hero"><div class="eyebrow">DAY '+String(progress).padStart(2,'0')+button('path',paths[data.style]+icon('down',13),'path')+'</div><h1>'+(completed?'基础计划已完成':'今日学习计划')+'</h1><p>'+(data.style===0?labels[level]:data.style===1?'听力优先 · 跟读复述':data.style===2?'短文精读 · 读写结合':'按答题记录分配练习')+'</p><div class="progress">'+bar(i,n)+'<span>'+i+' / '+n+' 题</span></div>'+button('daily',(completed?'查看结果':i?'继续学习':'开始学习')+icon('arr',19),'primary')+'</section>'+
 coachTile()+syllabusTile()+shortcuts()+'<div class="studyToolsWrap">'+homeTools()+'</div>'+sub('专项训练',button('intro',icon('test',17)+'水平测试'+icon('right',15),'link'))+
 '<div class="tiles">'+['l','r','w','s'].map((t,j)=>button('cat:'+t,'<div><h3>'+names[t]+'</h3><p>'+[['慢速听辨','短句精读','句型仿写','开口跟读'],['抓取细节','语篇理解','实用邮件','情景对话'],['听懂言外之意','逻辑推断','观点论证','连续表达']][level][j]+'</p></div>'+art(t),'tile '+t)).join('')+'</div>'+
 sub('每日一词',next('cat:v','词汇练习'))+'<article class="word white"><div class="between"><div class="flex"><strong>'+q.word+'</strong>'+button('speak:'+q.id,icon('sound',20),'sound round','单词发音')+'</div>'+fav(q.id)+'</div><p><em>'+q.pos+'</em> '+q.zh+'</p><p class="english">'+enc(q.ex)+'</p>'+(q.topic?'<small>'+q.topic+' · '+button('readWord:'+q.id,'听例句','link')+'</small>':'<details><summary>查看译文</summary><p>'+q.cn+'</p></details>')+'</article>';
}
function library(){return topName('分级题库',next('levels','分级说明'))+levelSwitch()+syllabusTile()+
 '<div class="panel callout"><div class="between"><h2>'+icon('clock')+'限时挑战</h2>'+small('timed','play','开始')+'</div><p>8 分钟 · 10 题 · 交卷后看解析</p><p>本档最高成绩 '+(data.best[level]==null?'暂无记录':data.best[level]+' / 10')+'</p></div>'+
 sub('专项练习','<small>'+levels[level]+' · '+items(level).length+' 项</small>')+'<div class="white rows">'+['v','g','l','r','w','s'].map(t=>{
  let a=items(level,t),n=a.filter(done).length;
  return button('cat:'+t,'<div class="thumb '+t+'">'+art(t==='g'?'w':t)+'</div><div class="grow"><div class="between"><h3>'+names[t]+'</h3><small>'+n+' / '+a.length+'</small></div>'+bar(n,a.length)+'</div>'+icon('right',16),'row')
 }).join('')+'</div><p class="note">常规题库含 597 项分级训练和 8 道摸底题。点上方“今日大纲推荐”可进入另设的 297 项大纲专项。</p>'}
function row(q,i){
 let s=score(q),text=q.type==='v'?(q.level?q.prompt:q.ex):q.prompt;
 return button('single:'+q.id,'<span class="num '+(s.wrong?'bad':done(q)?'ok':'')+'">'+(s.wrong?'!':done(q)?icon('tick',17):String(i+1).padStart(2,0))+'</span><div class="grow"><h3>'+(route?'':levels[q.level]+' · ')+enc(q.title)+(data.fav[q.id]?' <span class="marked">★</span>':'')+'</h3><small class="cut">'+(q.type==='w'&&data.drafts[q.id]?'草稿 · ':'')+enc(text)+'</small></div>'+icon('right',16),'row')
}
let bankTopic='',bankMode='all',bankQuery='';
function resetFilters(){bankTopic=bankQuery='';bankMode='all'}
function filtered(){
 const term=bankQuery.trim().toLowerCase();
 return items(level,route).filter(q=>(!bankTopic||q.topic===bankTopic)
   &&(bankMode==='all'||(bankMode==='new'?!score(q).attempts&&!done(q):bankMode==='wrong'?score(q).wrong:data.fav[q.id]))
   &&(!term||[q.title,q.zh,q.prompt,q.topic,q.ex,q.passage].join(' ').toLowerCase().includes(term)));
}
function filteredList(){
 const list=filtered(),n=Math.min(list.length,6);
 return '<div class="between listhead"><b>匹配 '+list.length+' 项</b>'+
 (list.length&&list[0].options?button('batch:'+route,'随机练 '+n+' 题'+icon('arr',16),'primary compact'):'')+
 '</div>'+(list.length?'<div class="white rows">'+list.map(row).join('')+'</div>':
 '<div class="white noMatch">当前条件下没有练习。'+button('resetFilters','查看全部','link')+'</div>');
}
function category(t){
 const list=items(level,t),a=list.filter(q=>q.options).length;
 const ts=topics.filter(tag=>list.some(q=>q.topic===tag));
 const modes={all:'全部',new:'未练',wrong:'错题',star:'收藏'};
 return head(names[t])+'<div class="panel '+t+'"><div class="between"><div><h2>'+levels[level]+' · '+list.length+(t==='v'?' 词':' 题')+'</h2><p>已'+(a?'答对':'自查')+' '+list.filter(done).length+' 项</p></div>'+art(t==='g'?'w':t)+'</div></div>'+
 '<div class="filterbar"><input id="findItem" type="search" autocomplete="off" placeholder="搜索中英文或考点" aria-label="搜索题库" value="'+enc(bankQuery)+'">'+
 (ts.length?'<select id="topicPick" aria-label="筛选主题"><option value="">全部主题</option>'+ts.map(topic=>'<option '+(bankTopic===topic?'selected':'')+'>'+topic+'</option>').join('')+'</select>':'')+'</div>'+
 '<div class="bankModes">'+Object.keys(modes).filter(x=>a||x!=='wrong').map(x=>button('filterMode:'+x,modes[x],bankMode===x?'chosen':'')).join('')+'</div><section id="bankList">'+filteredList()+'</section>';
}
document.addEventListener('input',e=>{
 if(e.target.id!=='findItem')return;
 bankQuery=e.target.value;$('bankList').innerHTML=filteredList()
});
document.addEventListener('change',e=>{
 if(e.target.id!=='topicPick')return;
 bankTopic=e.target.value;$('bankList').innerHTML=filteredList()
});
function reviews(){
 let keys=['wrong','due','fav'],a=reviewQs(review),i=keys.indexOf(review);
 return topName('复习本',next('rule','复习规则'))+sprintEntry()+syllabusReviewLink()+paperReviewLink()+'<div class="levels review">'+keys.map((k,j)=>button('review:'+k,['错题','待复习','收藏'][j]+' '+reviewQs(k).length,k===review?'active':'')).join('')+'</div>'+
 (a.length?(a.some(q=>q.options)?button('batchReview','练习选择题（'+Math.min(10,a.filter(q=>q.options).length)+' 题）'+icon('arr',18),'primary full'):'')+'<div class="white rows spaced">'+a.map(row).join('')+'</div>':
 '<div class="empty">'+icon(['test','clock','star'][i],44)+'<h2>'+['暂时没有错题','今天的复习已清空','还没有收藏'][i]+'</h2><p>'+['练习中答错的题会自动收进这里。','答对后，题目会在后续复习日出现。','点击题目右上角的星星，随时回来查看。'][i]+'</p>'+small('tab:1','book','去题库练习')+'</div>')
}
function profile(){
 let all=Object.values(data.stats),total=all.reduce((n,s)=>n+s.attempts,0),right=all.reduce((n,s)=>n+(s.right||0),0);
 let week=Array.from({length:7},(_,i)=>day(i-6));
 return topName('我的学习',button('about','关于拾阶','link'))+
 '<div class="panel callout"><div class="metrics">'+[[Object.keys(data.history).length,'学习天数'],[total,'累计答题'],[total?Math.round(100*right/total)+'%':'—','正确率']].map(([n,t])=>'<div><strong>'+n+'</strong><small>'+t+'</small></div>').join('')+'</div><div class="week">'+week.map((x,i)=>'<div><span class="'+(data.history[x]?'studied':'')+'">'+(data.history[x]?icon('tick',15):x.slice(-2))+'</span><small>'+(i===6?'今天':'日一二三四五六'[new Date(x+'T12:00:00').getDay()])+'</small></div>').join('')+'</div></div>'+
 button('report',icon('wave')+'查看学习报告'+icon('right',16),'small full')+
 sub('学习设置')+'<div class="white rows">'+[['examDate','clock','考试日期',data.examDay||'设置日期'],['levels','flag','学习阶段',levels[level]],['path','book','学习方式',paths[data.style]],['goal','goal','每日计划',(data.size?'固定 ':'自动 ')+desired()+' 题'],['intro','test','水平测试',data.place?'上次 '+data.place.n+'/8':'未测试'],['voice','sound','发音与录音','设置说明']].map(([a,ic,n,t])=>button(a,icon(ic,20)+'<h3 class="grow">'+n+'</h3><small>'+t+'</small>'+icon('right',16),'row')).join('')+'</div>'+
 sub('写作草稿','<small>仅保存在本机</small>')+'<div class="white rows">'+(Object.keys(data.drafts).filter(k=>data.drafts[k].trim()).map((k,i)=>row(bank[k]||syllabusBank[k],i)).join('')||'<p class="note">在写作训练中输入英文后会自动保存。</p>')+'</div><p class="note">答题统计含重复练习，不含水平测试和自查任务。</p>';
}
function render(reset=true){
 settleExpiredPapers();
 clearInterval(tHandle);tHandle=null;currentId='';run=null;overlay.innerHTML='';nav.hidden=false;bottom();
 page.className='';page.innerHTML=route==='sprint'?sprintHub():route==='coach'?coachHub()+(sprintDiagnostic?button('fpOpen','返回今日冲刺','primary full'):''):route==='syllabus'?syllabusHub():route==='syList'?syllabusList():route==='report'?trainingReport():route?category(route):[home,library,reviews,profile,hub][tab]();
 if(reset)window.scrollTo(0,0)
}
function sheet(title,body){overlay.innerHTML='<div class="shade" data-act="close"></div><section class="sheet"><div class="between"><h2>'+title+'</h2>'+button('close',icon('close'),'round','关闭')+'</div>'+body+'</section>'}
function info(a){
 const tips={
 intro:['水平测试','用 8 道词汇、语法和阅读题估计学习起点，不代表正式考试成绩。答对 0–3 题推荐初级，4–6 题中级，7–8 题高级。'+(data.place?'<br><br>上次答对 '+data.place.n+' 题，推荐'+levels[data.place.level]+'。':'')],
 rule:['复习规则','错题会保留到重新答对。答对后依次间隔 1、3、7、14 天复习，以后每隔 14 天再练。答错后重新开始。各档练习集中在同一本复习本里。<br><br>收藏独立保留，可随时点星星取消。水平测试单独统计。'],
 about:['拾阶英语 · 1.6.0','面向全国英语等级考试三级（PETS-3）的独立学习工具。三档代表学习起点，目标均为三级。提供分级训练、原创模考与南京大学网站历年真题入口。<br><br>练习记录和草稿仅保存在此设备，卸载或清除应用数据后会丢失。真题 PDF 按需联网读取。英文作文在设备本地检查，本版面向个人学习。详见 AI 作文批改中的模型说明。'],
 voice:['发音与录音','朗读调用手机的英语文字转语音服务。请在系统设置里搜索“文字转语音”，选择支持英语的引擎并下载英语语音包。没有英语语音时，可展开听力原文练习。<br><br>麦克风仅用于主动录音。每次最多录 2 分钟，离开当前口语题或重录会清除上次录音。也可只用计时练习。'],
 timed:['限时挑战','当前为'+levels[level]+'。随机抽取 3 道词汇、3 道听力与 4 道阅读题，限时 8 分钟。提交单题后不能修改。时间到自动交卷，未答题按未得分处理。<br><br>这是自测短练习，分数仅用于跟踪进步。']
 };
 if(tips[a])return sheet(tips[a][0],'<p>'+tips[a][1]+'</p>'+(a==='intro'?button('startp','开始测试','primary full'):a==='timed'?button('startt','开始计时','primary full'):a==='voice'?small('try','sound','试听英语发音'):''));
 if(a==='levels')return sheet('选择学习阶段','<p>三个阶段都面向 PETS 三级，可随时切换。</p>'+levels.map((l,i)=>button('level:'+i,'<h3>'+l+(level===i?' · 当前':'')+'</h3><p>'+modes[i]+'</p>','pick '+(level===i?'picked':''))).join('')+small('intro','test','测一测适合我的阶段'));
 if(a==='path')return sheet('选择学习方式','<p>四种方式分别记录当天进度，随时切换。题量可在「我的」中调整。</p>'+paths.map((t,i)=>button('style:'+i,'<h3>'+t+' · '+(data.size||defaultSizes()[i])+' 题'+(data.style===i?' · 当前':'')+'</h3><p>'+pathDescriptions[i]+'</p>','pick '+(data.style===i?'picked':''))).join(''));
 if(a==='goal')return sheet('每日题量','<p>调整常规学习计划的题量。已开始的计划从次日调整，大纲推荐仍为每天三组。</p>'+[0,6,10,15].map((n,i)=>button('goalset:'+n,['根据学习方式自动分配','轻量 · 6 题','常规 · 10 题','加强 · 15 题'][i]+(data.size===n?icon('tick'):''),'pick between '+(data.size===n?'picked':''))).join(''));
}
function stopSpeech(){if(native)native.silence();else if(window.speechSynthesis)speechSynthesis.cancel()}
function say(text,speed=1){
 if(!text)return;
 if(native){native.speak(text,speed);return}
 if(!window.speechSynthesis)return toast('当前设备没有英语朗读服务，可查看原文。');
 speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=speed;u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast('请启用英语语音包，或查看原文')};speechSynthesis.speak(u)
}
function cleanup(){
 resetTake();
 cancelAI();
 clearInterval(tHandle);tHandle=null;stopSpeech();if(native)native.clearAudio();
 recState='idle';oralTime=oralStart=0;recorded=false;currentId='';
}
function recordAnswer(q,pick){
 let old=score(q),ok=pick===q.answer,reps=ok?(old.reps||0)+1:0;
 data.stats[q.id]={time:Date.now(),attempts:(old.attempts||0)+1,right:(old.right||0)+Number(ok),wrong:!ok,reps,due:ok?day([1,3,7,14][Math.min(reps-1,3)]):null};
 logStudy();
}
function start(mode,qs){
 overlay.innerHTML='';nav.hidden=true;page.className='study';
 if(mode==='daily'){let p=plan();run={mode,ids:p.ids,answers:p.answers}}
 else run={mode,ids:qs.map(q=>q.id),answers:[]};
 if(mode==='timed')run.end=Date.now()+480000;
 showNext()
}
const quiz=()=>run&&['test','timed'].includes(run.mode);
function showNext(){
 cleanup();
 if(run.answers.length===run.ids.length)return results();
 currentId=run.ids[run.answers.length];
 let q=bank[currentId];selection=null;lastChoice=null;rate=[.8,.9,1][q.level]||1;
 order=q.options?shuffle([0,1,2,3]):[];
 let title=({test:'水平测试',timed:'限时挑战',daily:'今日学习',review:'复习本'})[run.mode]||names[q.type];
 let right=q.type==='p'?'<div class="round"></div>':fav(q.id);
 page.innerHTML=head(title,'back',right)+'<div class="between step"><span>'+(q.level>=0?levels[q.level]+' · ':'')+(q.type==='p'?q.title:names[q.type])+'</span><b id="timer"></b><span>'+(run.answers.length+1)+' / '+run.ids.length+'</span></div>'+bar(run.answers.length+1,run.ids.length)+'<section class="question" id="question"></section>';
 if(q.options)renderChoice(q);else openEnded(q);
 window.scrollTo(0,0);
 if(run.end){tick();tHandle=setInterval(tick,400)}
}
function tick(){
 if(!run||!run.end||run.finished)return;
 let n=Math.ceil((run.end-Date.now())/1000);
 if(n<=0){run.expired=true;return results()}
 if($('timer'))$('timer').textContent=pad(Math.floor(n/60))+':'+pad(n%60)
}
function hint(q){return !q.hint||quiz()||q.level===2?'':q.level===0?'<div class="tip">'+icon('tip',18)+'<span>'+enc(q.hint)+'</span></div>':'<details class="hint"><summary>查看提示</summary><p>'+enc(q.hint)+'</p></details>'}
function playback(q){
 return '<div class="audio"><div class="flex">'+button('listen',icon('play',18)+'播放听力','primary compact')+button('silence',icon('stop',16),'round','停止播放')+'<div class="grow"></div>'+button('speed',rate+'×','speed','切换语速')+'</div>'+(quiz()?'':button('dictate:item',icon('wave',17)+'逐句精听','link dissect'))+'<details id="transcript"><summary>查看听力原文</summary><p class="passage">'+enc(q.passage)+'</p></details></div>'
}
function renderChoice(q){
 const isV=q.type==='v',title=({v:q.level?'选择最合适的词填空':'选择单词的含义',l:q.level===2?'听短文，选择最佳答案':q.title,r:q.title,g:'选择正确的语法形式',p:'选择最佳答案'})[q.type];
 $('question').innerHTML='<h3>'+title+'</h3>'+(q.type==='l'?playback(q):q.type==='r'?'<div class="passage white">'+enc(q.passage)+'</div>':'')+
 '<div class="prompt '+(isV&&!q.level?'big':'')+'">'+enc(q.prompt)+(isV&&(!q.level||!quiz()&&lastChoice!=null)?button('speak:'+q.id,icon('sound',22),'round sound','单词发音'):'')+'</div>'+hint(q)+'<div id="options"></div><div id="feedback"></div><div id="actions"></div>';
 paintChoices(q)
}
function paintChoices(q){
 let locked=lastChoice!=null;
 $('options').innerHTML=order.map((n,i)=>button('pick:'+n,'<span>'+('ABCD'[i])+'</span><div class="grow">'+enc(q.options[n])+'</div>'+(locked&&n===q.answer?icon('tick'):locked&&n===selection?icon('close'):''),'option '+(locked?(n===q.answer?'correct':n===selection?'incorrect':''):n===selection?'selected':''),'',locked)).join('');
 $('actions').innerHTML=button(locked?'next':'submit',(locked?(run.answers.length===run.ids.length?'查看结果':'下一题'):(quiz()?(run.answers.length+1===run.ids.length?'交卷':'提交并继续'):'确认答案'))+icon('arr',18),'primary full','',!locked&&selection==null)
}
function submit(){
 if(selection==null||lastChoice!=null||!run||run.finished)return;
 if(run.end&&Date.now()>=run.end)return tick();
 let q=bank[currentId];lastChoice=selection;run.answers.push(selection);stopSpeech();
 if(run.mode!=='test'&&run.mode!=='timed')recordAnswer(q,selection);
 save();
 if(quiz())return showNext();
 paintChoices(q);
 let ok=selection===q.answer;
 $('feedback').innerHTML='<div class="feedback '+(ok?'':'miss')+'"><h3>'+(ok?'回答正确':'已加入错题本')+'</h3><p>'+enc(q.why)+'</p>'+(q.type==='v'?small('read','sound','朗读例句'):q.type==='l'?'<p>'+enc(q.passage)+'</p>':'')+'</div>';
 $('actions').scrollIntoView({block:'nearest'})
}
function results(){
 cleanup();overlay.innerHTML='';run.finished=true;
 let {mode,answers,ids}=run,a=ids.map(id=>bank[id]),right=a.filter((q,i)=>q.answer===answers[i]&&answers[i]!=null).length;
 if(mode==='timed'&&!run.saved){
  a.forEach((q,i)=>{if(answers[i]!=null)recordAnswer(q,answers[i])});
  data.best[level]=Math.max(data.best[level]||0,right);run.saved=true;save();
 }
 let rec=right<4?0:right<7?1:2;
 if(mode==='test'){data.place={level:rec,n:right};save()}
 let errors=a.filter((q,i)=>q.answer!==answers[i]);
 let caption=mode==='test'?'建议从'+levels[rec]+'开始':run.expired?'时间到，已交卷':mode==='daily'?'今日计划已完成':'本组练习已完成';
 let btn=mode==='test'?button('apply:'+rec,'使用'+levels[rec]+'学习计划','primary full'):errors.length?button('retry','重练未答对的题','primary full'):button('finish','完成练习','primary full');
 if(mode==='daily'){
  let extra=data.style===1?'s':data.style===2?'w':(Object.keys(data.history).length%2?'s':'w');
  btn+=button('extra:'+extra,'继续练习 · '+names[extra]+icon('arr',16),'small full');
 }
 page.innerHTML=head('练习结果','finish')+'<div class="white results"><div class="count">'+right+' <small>/ '+a.length+'</small></div><h2>'+caption+'</h2><p>'+(mode==='test'?modes[rec]:('答对 '+right+' 题 · 答错 '+(answers.length-right)+' 题 · 未答 '+(ids.length-answers.length)+' 题'))+'</p>'+btn+(mode==='test'||errors.length?button('finish',mode==='test'?'保留当前阶段':'返回','plain'):'')+'</div>'+sub('逐题解析')+a.map((q,i)=>'<details class="white solution"><summary><b class="'+(q.answer===answers[i]?'ok':'bad')+'">'+(q.answer===answers[i]?'✓':'×')+'</b> '+(i+1)+'. '+enc(q.title)+'</summary><p>'+enc(q.prompt)+'</p>'+(q.passage?'<p>'+enc(q.passage)+'</p>':'')+'<p>你的选择　'+enc(q.options[answers[i]]||'未作答')+'<br>正确答案　'+enc(q.options[q.answer])+'</p><p>'+enc(q.why)+'</p></details>').join('');
 window.scrollTo(0,0)
}
function wordCount(s){return (s.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[]).length}
function elapsed(){return oralTime+(oralStart?Math.floor((Date.now()-oralStart)/1000):0)}
function openEnded(q){
 let w=q.type==='w',text=data.drafts[q.id]||'';
 let editor=w?'<textarea id="draft" maxlength="12000" lang="en" placeholder="在这里写下你的英文回答…">'+enc(text)+'</textarea><div class="between"><small id="status">草稿自动保存在本机</small><small id="wc">'+wordCount(text)+' / '+q.target+' 词</small></div>':
 '<div class="white oral"><strong id="watch">00:00</strong><p>建议表达 '+q.target+' 秒</p><div id="record"></div><div id="voiceNotes" aria-live="polite"></div><p class="note">'+(native?'录音只供本题回听，离开即清除。':'浏览器预览可计时，录音请用安卓版。')+'</p></div>';
 $('question').innerHTML='<h2>'+q.title+'</h2><p class="passage">'+enc(q.prompt)+'</p>'+(!w?small('read','sound','听题目'):'')+hint(q)+editor+(w?aiZone():'')+
 '<details class="white example"><summary>查看参考'+(w?'范文':'表达')+'</summary><p class="passage">'+enc(q.model)+'</p>'+small('model','sound','朗读范例')+'</details>'+
 '<div class="check white"><h3>自我检查</h3><p>逐项对照，完成后记录本次练习。</p>'+q.list.map(s=>'<label><input type="checkbox">'+s+'</label>').join('')+'</div>'+button('complete','完成自查','primary full')+'<p class="note">自查记录不计入客观题正确率。</p>';
 if(w)$('draft').oninput=e=>{draftChanged();let v=e.target.value;data.drafts[q.id]=v;$('wc').textContent=wordCount(v)+' / '+q.target+' 词';save();$('status').textContent='草稿已保存'};
 else {paintRecord();tHandle=setInterval(()=>{let n=elapsed();if($('watch'))$('watch').textContent=pad(Math.floor(n/60))+':'+pad(n%60)},250)}
}
function paintRecord(){
 if(!$('record'))return;
 $('record').innerHTML=recState==='recording'?small('stopRecord','stop','停止录音','red'):recState==='waiting'?'<p>正在准备麦克风…</p>':recState==='playing'?small('stopPlay','stop','停止回放'):(native?small('record','mic',recorded?'重录':'开始录音'):'')+(recorded?small('replay','play','回听'):'')+small('watch',oralStart?'stop':'clock',oralStart?'暂停计时':'仅计时')+small('reset','shuffle','重置计时')
}
window.audioEvent=(state,message)=>{
 if(message)toast(message);
 if(!$('record')||(route!=='sounds'&&(!currentId||(bank[currentId]||syllabusBank[currentId]).type!=='s')))return;
 if(state==='recording'){if($('voiceNotes'))$('voiceNotes').innerHTML='';recorded=false;oralTime=0;oralStart=Date.now()}
 if(state==='ready'||state==='error'){if(oralStart)oralTime=elapsed();oralStart=0;recorded=state==='ready'}
 recState=state;paintRecord()
};
window.showMessage=toast;
function act(a,id){
 if(a.startsWith('fp'))return sprintAction(a,id);
 if(a.startsWith('ct'))return coachAction(a,id);
 if(a.startsWith('sy'))return syllabusAction(a,id);
 if(a.charAt(0)==='x')return examAction(a,id);
 if(a==='close'){
  if(dictation){stopSpeech();dictation=null;if(!run&&!desk&&(!route||route==='sprint'))return render(false)}
  overlay.innerHTML='';return
 }
 if(a==='dictate')return beginDictation(id);
 if(a.startsWith('line'))return lineAction(a,id);
 if(a==='paperSpeed'){
  if(expired())return handIn();
  data.paperRate=nextSpeed(data.paperRate||1);
  document.querySelectorAll('.studyAudio .speed').forEach(b=>b.textContent=data.paperRate+'×');
  stopSpeech();save();return
 }
 if(a==='back'){
  if(overlay.innerHTML)return act('close');
  if(desk)return deskBack();
  if(run){
   if(run.finished)return act('finish');
   if(quiz())return sheet('退出本次练习？','<p>本次未交卷的答案将不会保存。</p>'+button('finish','退出练习','primary full')+button('close','继续作答','plain'));
   return act('finish')
  }
  if(route==='sounds'||(route==='coach'&&sprintDiagnostic))return sprintAction('fpOpen');
  if(route==='ctQuiz'||route==='ctReview')return coachAction('ctHome');
  if(route){route=route==='syList'?'syllabus':'';render();return}
  if(tab!==0)return act('tab','0');
  if(native)native.background();
  return
 }
 if(a==='finish'){cleanup();render();return}
 if(a==='tab'){sprintDiagnostic=false;if(+id!==4)examFilter='all';tab=+id;route='';stopSpeech();render();return}
 if(a==='examDate')return editExamDate();
 if(a==='setDate'||a==='clearDate')return updateExamDate(a==='clearDate');
 if(a==='report'){route='report';render();return}
 if(a==='focus')return start('batch',trainingQueue(items(level,id)).slice(0,6));
 if(a==='level'||a==='apply'){if(run)cleanup();if(a==='apply'){tab=0;route=''}level=data.level=+id;save();render(route!=='report');return}
 if(a==='style'){data.style=+id;save();render();return}
 if(a==='goalset'){data.size=+id;for(let k of Object.keys(data.plans))if(!data.plans[k].answers.length)delete data.plans[k];save();render();toast('每日题量已更新');return}
 if(a==='review'){review=id;render();return}
 if(a==='filterMode'){bankMode=id;render(false);return}
 if(a==='resetFilters'){resetFilters();render();return}
 if(a==='readWord')return say(bank[id].ex,.9);
 if(a==='cat'){resetFilters();route=id;render();return}
 if(a==='fav'){
  if(!bank[id])return;
  if(data.fav[id])delete data.fav[id];else data.fav[id]=Date.now();
  save();document.querySelectorAll('[data-act="fav:'+id+'"]').forEach(b=>b.outerHTML=fav(id));toast(data.fav[id]?'已加入复习本收藏':'已取消收藏');return
 }
 if(a==='startp')return start('test',items(-1));
 if(a==='startt')return start('timed',shuffle(['v','l','r'].map((t,i)=>shuffle(items(level,t)).slice(0,[3,3,4][i])).reduce((a,b)=>a.concat(b),[])));
 if(a==='extra'){resetFilters();cleanup();route=id;render();return}
 if(a==='daily')return start('daily');
 if(a==='single')return syllabusBank[id]?syllabusOpen(id):start('single',[bank[id]]);
 if(a==='batch')return start('batch',shuffle(filtered()).sort((x,y)=>Number(done(x))-Number(done(y))).slice(0,6));
 if(a==='batchReview')return start('review',reviewQs(review).filter(q=>q.options).slice(0,10));
 if(a==='retry'&&run)return start('review',run.ids.map(k=>bank[k]).filter((q,i)=>run.answers[i]!==q.answer));
 if(a==='try')return say('Welcome to your English practice. Let’s get started.');
 if(a==='speak')return say(bank[id].word,.85);
 if(a==='silence')return stopSpeech();
 let q=bank[currentId]||syllabusBank[currentId]||(route==='sounds'?{type:'s'}:null);
 if(!q)return info(a);
 if(a==='pick'&&lastChoice==null){selection=+id;paintChoices(q);return}
 if(a==='submit')return submit();
 if(a==='next')return showNext();
 if(a==='listen')return say(q.passage,rate);
 if(a==='speed'){rate=nextSpeed(rate);document.querySelector('.speed').textContent=rate+'×';return say(q.passage,rate)}
 if(['read','model'].includes(a)){
  if(['recording','playing','waiting'].includes(recState))return toast('请先停止录音或回放');
  return say(a==='read'?q.ex||q.prompt:q.model,rate)
 }
 if(a==='watch'){if(oralStart){oralTime=elapsed();oralStart=0}else oralStart=Date.now();return paintRecord()}
 if(a==='reset'){oralTime=oralStart=0;return paintRecord()}
 if(a==='record'){stopSpeech();recState='waiting';paintRecord();native.record();return}
 if(a==='stopRecord'){native.endRecord();return}
 if(a==='replay'){stopSpeech();native.replay();return}
 if(a==='stopPlay'){native.stopPlay();return}
 if(a==='complete'){
  if(['recording','playing','waiting'].includes(recState))return toast('请先停止录音或回放');
  if(q.type==='w'&&!wordCount($('draft').value))return toast('请先输入英文草稿');
  if(q.type==='s'&&!elapsed()&&!recorded)return toast('请先进行录音或计时练习');
  if(document.querySelectorAll('input:checked').length<q.list.length)return toast('请逐项检查，确认后勾选');
  data.self[q.id]=day();logStudy();save();act('finish');toast('已记录本次自查');return
 }
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b&&!b.disabled)act(...b.dataset.act.split(':'))});
document.addEventListener('keydown',e=>{if(e.key==='Escape')act('back')});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpeech();else if(desk){if(desk==='paper')examTick()}else if(run&&run.end)tick();else if(!run&&!overlay.innerHTML&&(!route||route==='sprint'||route==='coach'||route==='report'||route==='syllabus'||route==='syList'))render(false)});
window.goBack=()=>act('back');
render();if(storageError)toast('未能读取原记录，本次练习暂不保存。请重开应用');
