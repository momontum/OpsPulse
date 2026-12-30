'use strict';
let desk='',paperIndex=0,session=null,examFilter='all';
const letters='ABCDEFGHIJKLMNO';
function workPage(nextScreen,html,reset=true){
 desk=nextScreen;overlay.innerHTML='';nav.hidden=true;page.className='study examPage '+nextScreen;page.innerHTML=html;
 if(reset)window.scrollTo(0,0);
}
function leaveDesk(){
 stopSpeech();cancelAI();closeArchive();clearInterval(tHandle);tHandle=null;
 desk='';session=null;render()
}
function shortcuts(){
 return '<div class="shortcuts white">'+[['archive','book','历年真题'],['hub','test','模考押题'],['editor','v','AI 批改']].map(([a,i,t])=>button('x'+a,icon(i,19)+t)).join('')+'</div>'
}
function hub(){
 let history=data.papers||{};
 return topName('考试练习',next('xguide','使用说明'))+
 '<div class="portal">'+button('xarchive',art('r')+'<h3>历年真题</h3><p>19 套 · 按年月查找</p>','r')+button('xeditor',art('w')+'<h3>AI 作文批改</h3><p>离线逐句修改</p>','w')+'</div>'+
 '<section class="sprintIntro"><div class="between"><h2>考前押题 · 4 套</h2>'+button('xfilter:forecast','只看押题'+icon('arr',16),'link')+'</div><p>数字生活、绿色城市、职场学习、社区文化。按常见话题原创，训练解题方法，不承诺命中。</p></section>'+
 sub('完整模拟试卷','<small>每套 100 分钟</small>')+
 '<div class="bankModes">'+[['all','全部'],['forecast','押题'],['active','进行中'],['done','已交卷']].map(([id,label])=>button('xfilter:'+id,label,examFilter===id?'chosen':'')).join('')+'</div>'+
 ([2,3,4,5,0,1].map(i=>{let t=exams[i];
  let s=history[i],done=s&&s.submitted,late=s&&s.deadline<=Date.now(),prev=data.records&&data.records[i];
  if((examFilter==='forecast'&&!t.forecast)||(examFilter==='active'&&(!s||done||late))||(examFilter==='done'&&!(done||late)))return '';
  return '<div class="white paperCard '+(t.forecast?'sprint':'')+'"><div class="between"><span class="tagline">'+paperName(i)+'</span><small>'+(done?'已交卷':late?'已到时':s?'进行中':'未开始')+'</small></div><h2>'+t.title+'</h2>'+(t.forecast?'<p class="focus">'+t.forecast+'</p>':'')+'<p>听力 25 题　阅读 30 题　图表作文 1 篇</p>'+
   (s?bar(completedCount(s),56)+'<small>'+(done?'客观题答对 '+countCorrect(i,s)+'/55':'已作答 '+completedCount(s)+'/56')+'</small>':'')+
   button('xopen:'+i,(done||late?'查看成绩与解析':s?'继续考试':'开始模考')+icon('arr',18),'primary full')+
   (prev&&prev.length?'<details><summary>历史成绩 · '+prev.length+' 次</summary>'+prev.slice().reverse().map(x=>'<p>'+enc(x.date)+'　听力 '+x.l+'/25　阅读 '+x.r+'/30</p>').join('')+'</details>':'')+'</div>'
 }).join('')||'<div class="white noMatch">这里暂时没有试卷。'+button('xfilter:all','查看全部','link')+'</div>')+'<p class="note">模考支持分组作答，可在各部分之间跳转。分数仅供复习参考。口语请在首页单独练习。</p>'
}
const getPaper=()=>exams[paperIndex];
const completedCount=s=>Object.values(s.picks).filter(x=>x.trim()).length+(s.text.trim()?1:0);
const norm=s=>String(s||'').trim().toLowerCase().replace(/[.,!?]$/,'');
const isRight=(q,v)=>q.answer.split('/').some(a=>norm(a)===norm(v));
const countCorrect=(index,s,lo=0,hi=55)=>exams[index].questions.slice(lo,hi).filter((q,i)=>isRight(q,s.picks[i+lo])).length;
function openPaper(i){
 const s=(data.papers||{})[i];paperIndex=i;
 if(s){session=s;if(s.submitted)return summary();if(Date.now()>=s.deadline)return handIn();return showGroup(s.group)}
 sheet(paperName(i)+' · 笔试','<p>共 56 题，限时 100 分钟。建议听力用 25 分钟、阅读用 50 分钟，留 25 分钟写作。播放依赖系统英语语音，请先试听。</p>'+small('try','sound','试听英语')+'<p>开始后按实际时间倒计时，退出仍计时，答案自动保存。到时锁定答卷，重新进入也能看结果。作文在交卷后单独批改。</p>'+button('xbegin:'+i,'开始计时','primary full'))
}
function beginPaper(i){
 data.papers=data.papers||{};
 if(data.papers[i]&&!data.papers[i].submitted)return openPaper(i);
 paperIndex=i;
 const now=Date.now();
 session=data.papers[i]={start:now,deadline:now+6000000,group:0,picks:{},flags:{},text:'',revealed:{}};
 save();showGroup(0)
}
function expired(){return desk==='paper'&&session&&!session.submitted&&Date.now()>=session.deadline}
function examTick(){
 if(expired())return handIn();
 if(desk==='paper'&&$('clock')){
  const seconds=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));
  $('clock').textContent=Math.floor(seconds/60)+':'+pad(seconds%60);
  $('clock').classList.toggle('urgent',seconds<=300)
 }
}
function chartHTML(t){
 return '<div class="white chart"><h3>'+t.title+'</h3><p><b></b>'+t.years[0]+'　<b></b>'+t.years[1]+'</p>'+t.chart.map(([k,a,b])=>'<div class="chartRow"><span>'+k+'</span><div>'+[a,b].map(n=>'<div><i style="width:'+n*1.16+'%"></i>'+n+t.unit+'</div>').join('')+'</div></div>').join('')+'<small>Share of respondents · Practice data</small></div>'
}
function groupPassage(g,showAnswers=false){
 let raw=enc(g.text);
 if(g.part==='阅读 C')raw=raw.replace(/\[(\d+)\]/g,(_,n)=>'<strong class="blank">'+n+' · '+enc(showAnswers?getPaper().questions[n-1].answer:session.picks[n-1]||'____')+'</strong>');
 return '<article class="passage white">'+raw+'</article>'
}
function groupAnswers(g){
 let t=getPaper(),html='';
 if(g.pool)html+='<div class="white wordpool"><b>'+(g.part==='阅读 B'?'选择与每人观点最符合的一项。':'选出最合适的单词。')+'</b> 每项限用一次，重复选择会标黄。</div>';
 for(let i=g.start;i<g.start+g.count;i++){
  const q=t.questions[i],sel=session.picks[i]||'';
  const flagged=!!session.flags[i];
  const duplicate=g.pool&&sel&&t.questions.slice(g.start,g.start+g.count).some((_,j)=>j+g.start!==i&&session.picks[j+g.start]===sel);
  html+='<div id="examQ'+i+'" class="examQ '+(duplicate?'dup':'')+'"><div class="flex"><b class="grow">'+(i+1)+'. '+enc(q.prompt.replace(/^\[\d+\]$/,'选择填空词'))+'</b>'+button('xflag:'+i,icon('flag',17,flagged),'round '+(flagged?'marked':''),'标记第 '+(i+1)+' 题')+'</div>';
  if(duplicate)html+='<small>此选项已在本节其他题使用，请核对。</small>';
  if(!q.options)html+='<textarea rows="1" lang="en" autocapitalize="none" autocomplete="off" spellcheck="false" enterkeyhint="next" class="blankInput" placeholder="一个英文单词或数字" maxlength="30" aria-label="第 '+(i+1)+' 题" data-blank="'+i+'">'+enc(sel)+'</textarea>';
  else if(g.pool)html+='<select class="bankSelect" aria-label="第 '+(i+1)+' 题" data-pool="'+i+'"><option value="">请选择</option>'+q.options.map((o,j)=>'<option '+(sel===o?'selected':'')+' value="'+j+'">'+letters[j]+'. '+enc(o)+'</option>').join('')+'</select>';
  else html+=q.options.map((o,j)=>button('xpick:'+i+'-'+j,'<span>'+letters[j]+'</span><div class="grow">'+enc(o)+'</div>','option '+(sel===o?'selected':''))).join('');
  html+='</div>';
 }
 return html
}
function paintCount(){if($('solved'))$('solved').textContent=completedCount(session)+'/56'}
function showGroup(n,goTo){
 clearInterval(tHandle);stopSpeech();
 let t=getPaper(),g=t.groups[n],essay=t.essay;
 session.group=n;save();
 let header='<div class="examHeader">'+button('back',icon('left'),'round','返回')+'<strong>'+paperName(paperIndex)+'</strong><div class="grow"></div>'+icon('clock',16)+'<b id="clock"></b></div>';
 let footer='<div class="examFooter">'+button('xprev',icon('left',16)+'上一组','','',n===0)+button('xgrid',icon('test',18)+'答题卡 <span id="solved"></span>','link')+button(n===11?'xsubmit':'xnext',n===11?'交卷':'下一组'+icon('right',16),'primary compact')+'</div>';
 let main;
 if(g){
   let listening=n<6;
   main='<div class="eyebrow">'+g.part+'　·　'+(g.start+1)+'–'+(g.start+g.count)+'</div><h2>'+(listening?'听力材料 '+(n+1):g.title)+'</h2>'+
    '<div class="studyGrid">'+(listening?'<div class="audio"><div class="between">'+small('xplay','play','播放材料')+small('silence','stop','停止')+'</div><p class="note">'+(n===5?'听两遍，每空填写一个英文单词或数字。':'听材料，选择最佳答案。')+'</p>'+
    (session.revealed[n]?'<p class="passage">'+enc(g.text)+'</p>':button('xreveal','无法播放？查看原文','link'))+'</div>':groupPassage(g))+
    '<div id="examQs">'+groupAnswers(g)+'</div></div>';
 }else{
  main='<div class="eyebrow">写作　·　56</div><h2>图表作文</h2><div class="studyGrid"><section>'+chartHTML(essay)+'<p class="passage">'+enc(essay.prompt)+'</p></section><section><textarea id="examDraft" lang="en" maxlength="5000" placeholder="在此输入英文作文…">'+enc(session.text)+'</textarea><div class="between"><small>已自动保存 · 交卷后可批改</small><small id="examWords">'+wordCount(session.text)+' 词</small></div></section></div>';
 }
 workPage('paper',header+'<div class="examBody">'+main+button('xsubmit','检查并交卷','plain')+'</div>'+footer);
 paintCount();examTick();
 if(desk!=='paper')return;
 tHandle=setInterval(examTick,500);
 if($('examDraft'))$('examDraft').oninput=e=>{
  if(expired())return handIn();
  session.text=e.target.value;$('examWords').textContent=wordCount(session.text)+' 词';save();paintCount()
 };
 if(goTo!=null&&$('examQ'+goTo))$('examQ'+goTo).scrollIntoView()
}
function grid(){
 const t=getPaper();let html='';
 for(let [label,a,b] of [['听力',0,25],['阅读',25,55],['作文',55,56]]){
  html+='<h3>'+label+'</h3><div class="answerGrid">';
  for(let i=a;i<b;i++){
   let solved=i===55?session.text.trim():(session.picks[i]||'').trim();
   html+=button('xgo:'+i,String(i+1),(solved?'filled ':'')+(session.flags[i]?'flagged':''));}
  html+='</div>'
 }
 sheet('答题卡 · '+completedCount(session)+'/56','<p>绿色已答，灰色未答，橙色角标为待检查。</p>'+html+button('xsubmit','交卷','primary full'))
}
function confirmSubmit(){
 const left=56-completedCount(session),marked=Object.values(session.flags).filter(Boolean).length;
 sheet('确认交卷？','<p>还剩 '+left+' 题未答，'+marked+' 题标记待检查。交卷后不能再修改本次答案。</p>'+button('xhand','确认交卷','primary full')+button('xgrid','回到答题卡','plain'))
}
function handIn(){
 if(session.submitted)return summary();
 session.submitted=Math.min(session.deadline,Date.now());
 data.records=data.records||{};let records=data.records[paperIndex]=data.records[paperIndex]||[];
 records.push({date:day(0,new Date(session.submitted)),l:countCorrect(paperIndex,session,0,25),r:countCorrect(paperIndex,session,25,55)});
 if(completedCount(session))logStudy();
 save();summary()
}
function summary(){
 stopSpeech();
 clearInterval(tHandle);
 let t=getPaper(),l=countCorrect(paperIndex,session,0,25),r=countCorrect(paperIndex,session,25,55);
 let rows=t.groups.map((g,k)=>{
  let qs=t.questions.slice(g.start,g.start+g.count);
  let wrong=qs.filter((q,i)=>!isRight(q,session.picks[g.start+i])).length;
  return '<details class="white solution"><summary>'+g.part+' · '+g.title+'　'+(g.count-wrong)+'/'+g.count+'</summary>'+
   (k<6?small('xhear:'+k,'sound','重听材料'):'')+groupPassage(g,true)+qs.map((q,j)=>{
    let n=g.start+j,v=session.picks[n],ok=isRight(q,v);
    return '<article class="explain '+(ok?'pass':'')+'"><p><b class="'+(ok?'ok':'bad')+'">'+(n+1)+'</b> '+enc(q.prompt)+'</p><p>作答　'+enc(v||'未作答')+'<br>答案　'+enc(q.answer)+'</p><small>'+enc(q.why)+'</small></article>'
   }).join('')+'</details>'
 }).join('');
 workPage('summary',head(paperName(paperIndex)+' · 复盘')+
 '<div class="results white"><h3>'+(session.submitted===session.deadline?'时间到，已交卷':'客观题答对')+'</h3><div class="count">'+(l+r)+' <small>/ 55</small></div><p>听力 '+l+'/25　阅读 '+r+'/30　写作 '+wordCount(session.text)+' 词</p><small>用时 '+Math.ceil((session.submitted-session.start)/60000)+' 分钟'+(Object.keys(session.revealed).length?' · 使用过听力原文辅助':'')+' · 正确数不折算官方分数</small>'+button('xeditmock','AI 作文批改'+icon('arr',18),'primary full')+'</div>'+
 '<details class="white solution"><summary>查看交卷原文与参考范文</summary>'+chartHTML(t.essay)+'<p>'+enc(t.essay.prompt)+'</p><h3>交卷原文</h3><p>'+enc(session.text||'未作答')+'</p><h3>参考范文</h3><p>'+enc(t.essay.model)+'</p></details>'+(l+r<55?button('xredo','错题重练 · '+(55-l-r)+' 题（含未答）','primary full'):'')+sub('逐题解析')+rows+button('xagain','再做一遍','small full'))
}
// Review only. Keep the submitted answers, deadline and first score intact.
let redo=null;
const paperName=i=>exams[i].forecast?'押题卷 '+pad(i-1):'模拟卷 '+pad(i+1);
function startRedo(){
 const ids=getPaper().questions.map((q,i)=>isRight(q,session.picks[i])?-1:i).filter(i=>i>=0);
 if(!ids.length)return;
 redo={ids,pos:0,correct:0,locked:false};showRedo()
}
function showRedo(){
 stopSpeech();
 const {ids,pos,correct}=redo;
 if(pos===ids.length){
   workPage('redo',head('重练完成')+'<div class="white results"><h2>本次答对 '+correct+' / '+ids.length+'</h2><p>原卷答案和成绩保持不变。</p>'+button('xreturn','返回复盘','primary full')+'</div>');return
 }
 const i=ids[pos],q=getPaper().questions[i],g=getPaper().groups[q.group];
 redo.locked=false;
 const material=q.group<6?small('xhear:'+q.group,'play','听材料')+small('silence','stop','停止')+'<details><summary>查看原文</summary><p class="passage">'+enc(g.text)+'</p></details>':'<p class="white passage">'+enc(g.text)+'</p>';
 const choices=q.options?q.options.map((o,j)=>button('xredoPick:'+j,letters[j]+'. '+enc(o),'option')).join(''):
 '<textarea id="redoText" lang="en" rows="1" maxlength="30" placeholder="一个英文单词或数字" aria-label="填空答案"></textarea>'+button('xredoCheck','核对答案','primary full');
 workPage('redo',head('错题重练 · '+(pos+1)+' / '+ids.length)+bar(pos,ids.length)+'<div class="redoWrap"><div class="eyebrow">'+g.part+' · 原卷第 '+(i+1)+' 题</div>'+material+'<div class="prompt">'+enc(q.prompt)+'</div><div id="redoOptions">'+choices+'</div><div id="redoResult"></div></div>');
}
function gradeRedo(n){
 if(!redo||redo.locked||desk!=='redo')return;
 const i=redo.ids[redo.pos],q=getPaper().questions[i],v=q.options?q.options[+n]:$('redoText').value.trim();
 if(!v)return toast('请先作答');
 const ok=isRight(q,v);redo.locked=true;redo.correct+=Number(ok);
 stopSpeech();
 $('redoOptions').innerHTML='<p class="note">本次作答　'+enc(v)+'</p>';
 $('redoResult').innerHTML='<div class="feedback '+(ok?'':'miss')+'"><h3>'+(ok?'回答正确':'再看解析')+'</h3><p>正确答案　'+enc(q.answer)+'</p><p>'+enc(q.why)+'</p></div>'+button('xredoNext',redo.pos+1===redo.ids.length?'查看重练结果':'下一题','primary full');
 $('redoResult').scrollIntoView({block:'nearest'})
}

function examAction(a,id){
 if(expired())return handIn();
 if(a==='xfilter'){examFilter=id;render(false);return}
 if(a==='xredo')return startRedo();
 if(a==='xreturn'){redo=null;return summary()}
 if(a==='xredoPick'||a==='xredoCheck')return gradeRedo(id);
 if(a==='xredoNext'&&redo&&redo.locked){redo.locked=false;redo.pos++;return showRedo()}
 if(a==='xhub')return act('tab','4');
 if(a==='xguide')return sheet('使用说明','<p>历年真题来自南京大学网站公开资料。历史题型可能与现行大纲不同。原站提供的试卷和音频不随安装包分发。</p><p>原创模考练习听力、阅读与图表作文。听力练习允许重听，显示原文会留下辅助标记。AI 建议仅供改稿，不代表考试成绩。</p>');
 if(a==='xarchive'||a.startsWith('xa-'))return archiveAction(a,id);
 if(a==='xeditor'||a.startsWith('xai-'))return writingAction(a,id);
 if(a==='xopen')return openPaper(+id);
 if(a==='xbegin')return beginPaper(+id);
 if(a==='xprev')return showGroup(session.group-1);
 if(a==='xnext')return showGroup(session.group+1);
 if(a==='xgrid')return grid();
 if(a==='xgo')return showGroup(+id===55?11:getPaper().questions[id].group,+id);
 if(a==='xplay')return say(getPaper().groups[session.group].text);
 if(a==='xhear')return say(getPaper().groups[id].text);
 if(a==='xreveal')return sheet('查看听力原文？','<p>如果设备缺少英语语音包，可改为阅读材料作答。成绩页会注明使用过原文。</p>'+button('xshow','展开本段原文','primary full'));
 if(a==='xshow'){session.revealed[session.group]=true;return showGroup(session.group)}
 if(a==='xsubmit')return confirmSubmit();
 if(a==='xhand')return handIn();
 if(a==='xagain')return sheet('重新开始？','<p>会保留历次答对题数，替换本卷现有答卷和修改稿。新一轮限时 100 分钟。</p>'+button('xbegin:'+paperIndex,'重新计时','primary full'));
 if(a==='xeditmock')return editMock();
 if(a==='xflag'){
  session.flags[id]=!session.flags[id];save();
  const b=$('examQ'+id).querySelector('.round');b.classList.toggle('marked',session.flags[id]);b.innerHTML=icon('flag',17,session.flags[id]);return
 }
 if(a==='xpick'){
   const [i,j]=id.split('-').map(Number);
   let q=getPaper().questions[i];session.picks[i]=q.options[j];
   $('examQ'+i).querySelectorAll('.option').forEach((b,k)=>b.classList.toggle('selected',k===j));save();paintCount()
 }
}
document.addEventListener('keydown',e=>{
 if(desk!=='paper'||e.target.dataset.blank==null||e.key!=='Enter'||e.isComposing)return;
 e.preventDefault();
 const next=document.querySelector('[data-blank="'+(Number(e.target.dataset.blank)+1)+'"]');
 if(next)next.focus();else e.target.blur()
});
document.addEventListener('input',e=>{
 if(desk!=='paper'||e.target.dataset.blank==null)return;
 if(expired())return handIn();
 if(/[\r\n]/.test(e.target.value))e.target.value=e.target.value.replace(/[\r\n]+/g,' ');
 session.picks[e.target.dataset.blank]=e.target.value;save();paintCount()
});
document.addEventListener('change',e=>{
 if(desk!=='paper'||e.target.dataset.pool==null)return;
 if(expired())return handIn();
 let i=+e.target.dataset.pool,t=getPaper(),q=t.questions[i],g=t.groups[q.group];
 session.picks[i]=e.target.value===''?'':q.options[+e.target.value];
 save();paintCount();
 $('examQs').innerHTML=groupAnswers(g);
 if(g.part==='阅读 C')document.querySelector('.studyGrid>.passage').outerHTML=groupPassage(g)
});
function deskBack(){
 if(desk==='redo'){redo=null;return summary()}
 if(expired())return handIn();
 if(desk==='archiveSheet'){closeArchive();return archiveList()}
 if(desk==='editor'&&session){cancelAI();return summary()}
 if(desk==='editor'&&archiveCode){cancelAI();return archiveSheet(false)}
 if(desk==='paper')toast('进度已保存，考试继续计时');
 return leaveDesk()
}
