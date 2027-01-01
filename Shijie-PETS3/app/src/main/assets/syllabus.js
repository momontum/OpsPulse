'use strict';

// Keep recommendations separate from regular daily quizzes and from timed papers.
// A date and stage identify a frozen set of tasks, not the answers themselves.
function syllabusProgress(id) {
  return (data.outline || {})[id] || {};
}

function syllabusCount(t) { return syllabusTypes[t.kind][3] }
function syllabusDone(id) {
  const t=syllabusBank[id], p=syllabusProgress(id);
  return t.questions ? p.date : data.self[id];
}
function syllabusWrong(id) {
  const t=syllabusBank[id], p=syllabusProgress(id);
  return p.date ? t.questions.length-p.right : 0;
}
function syllabusPick(kind, serial) {
  const list=Object.values(syllabusBank).filter(t=>t.level===level && t.kind===kind);
  const rank=t=>{
    const p=syllabusProgress(t.id);
    if (p.draft) return 0;
    if (syllabusWrong(t.id) && p.date<day()) return 1;
    return syllabusDone(t.id) ? 3 : 2;
  };
  const offset=Math.floor(serial/[2,2,3,3,3,4,4,4,4][kind])%list.length;
  const ordered=list.slice(offset).concat(list.slice(0,offset));
  ordered.sort((a,b)=>rank(a)-rank(b) ||
    (syllabusDone(a.id)||'').localeCompare(syllabusDone(b.id)||'') ||
    syllabusWrong(b.id)-syllabusWrong(a.id));
  return ordered[0].id;
}
function syllabusPlan() {
  const today=day();
  const key=today+'_'+level;
  const plans=data.outlinePlans||(data.outlinePlans={});
  if(!plans[key]){
    const d=dateNumber(today);
    const kinds=[d%2,2+d%3,5+d%4];
    plans[key]=kinds.map(k=>syllabusPick(k,d));
    for(const k of Object.keys(plans)) if(k.slice(0,10)<day(-10))delete plans[k];
    save();
  }
  return plans[key];
}
function syllabusSummary() {
  const ids=syllabusPlan();
  const finished=ids.filter(id=>syllabusDone(id)===day()).length;
  const n=ids.reduce((sum,id)=>sum+syllabusCount(syllabusBank[id]),0);
  return {ids,n,finished};
}
function syllabusTile() {
  const {ids,finished}=syllabusSummary();
  const label=ids.map(id=>syllabusTypes[syllabusBank[id].kind][0]).join(' · ');
  return button('syHome','<span class="syBadge">'+icon('book',21)+'</span><div class="grow"><div class="between">'+
    '<b>今日大纲推荐</b><span class="syRatio">'+finished+' / 3 组</span></div><small>'+label+'</small></div>'+icon('right',17),'syTile white');
}
function syllabusRow(id,today) {
  const t=syllabusBank[id], p=syllabusProgress(id), done=syllabusDone(id);
  const [name,section]=syllabusTypes[t.kind];
  const wrong=syllabusWrong(id), count=syllabusCount(t);
  const status=p.draft?'继续作答':today && done===day()?'今日已练':
    wrong?'错 '+wrong+' 题':done?(today?'再练一次':t.questions?'全对':'已自查'):'开始';
  const info=t.questions ? count+' 题' : t.kind===5?'约 120 词':'约 90 秒';
  return button((today?'syDay:':'syOpen:')+id,'<div class="grow"><b>'+name+' · '+t.topic+'</b><small>'+section+'　'+info+
    (p.draft?' · 进度已存':today&&wrong?' · 先订正':!today&&done?' · '+done.slice(5):'')+'</small></div>'+
    '<span class="syGo">'+status+icon('right',15)+'</span>','syRow');
}
function syllabusHub(){
  const {ids,n,finished}=syllabusSummary();
  const tasks=Object.values(syllabusBank).filter(t=>t.level===level);
  const done=tasks.filter(t=>syllabusDone(t.id)).length;
  const wrong=tasks.filter(t=>syllabusWrong(t.id));
  const errors=wrong.reduce((sum,t)=>sum+syllabusWrong(t.id),0);
  const nextId=ids.find(id=>syllabusDone(id)!==day());
  const heading=finished===3?'今日推荐已完成':'今日推荐';
  const sections=syllabusTypes.map(([name,section,help,count],kind)=>{
    const group=tasks.filter(t=>t.kind===kind);
    const num=group.filter(t=>syllabusDone(t.id)).length;
    return button('syKind:'+kind,'<span class="syMark m'+kind+'">'+section+'</span><div class="grow"><b>'+name+'</b>'+
       '<small>'+group.length+' 组 · '+group.length*count+(kind<5?' 题':' 项')+'</small></div><span>'+num+'/'+group.length+'</span>'+icon('right',15),'syRow');
  });
  return head('大纲专项')+levelSwitch()+
    '<div class="syToday white"><div class="between"><h2>'+heading+'</h2><b>'+finished+' / 3 组</b></div>'+
    '<p>今日 '+(n-1)+' 道客观题 · 1 项表达练习</p>'+bar(finished,3)+ids.map(id=>syllabusRow(id,true)).join('')+
    (nextId?button('syDay:'+nextId,(finished?'继续':'开始')+'今日推荐'+icon('arr',18),'primary full'):'')+'</div>'+
    '<p class="note">每天轮换听力、阅读和表达题型。同题型先续练未完成的组，再复习往日错题。当天完成一组核对或自查即打卡。</p>'+
    (errors?'<details class="white syErrors" open><summary>待订正 '+errors+' 题 · '+wrong.length+' 组</summary>'+
      wrong.map(t=>syllabusRow(t.id,false)).join('')+'</details>':'')+
    sub('按题型训练','<small>已练 '+done+' / '+tasks.length+' 组</small>')+
    '<div class="sySections">'+['听力理解','阅读理解','书面表达','口语表达'].map((s,i)=>
      '<section class="white syPanel"><h3>'+s+'</h3>'+sections.slice([0,2,5,6][i],[2,5,6,9][i]).join('')+'</section>').join('')+
    '<details class="syInfo white"><summary>大纲依据与练习说明</summary><p>参照 PETS 三级 2025 版大纲的公开说明设置专项，使用原创材料。三档均面向同一考试，选题节奏、篇幅与建议用时由应用设定。</p>'+
    '<p>每档 99 项，共 297 项。阅读与朗读可共用篇章。表达任务用自查记录，口语使用文字情景卡练习。完整限时训练请进入“考试”。</p>'+
    '<p>依据可在中国教育考试网 PETS 栏目查看“大纲教材”和“考生须知”。正式要求以考试机构最新发布为准。</p></details>';
}
let syllabusSection=-1;
function syllabusList(){
  const kind=syllabusSection;
  const tasks=Object.values(syllabusBank).filter(t=>t.kind===kind && t.level===level);
  return head(syllabusTypes[kind][0])+levelSwitch()+'<section class="syIntro"><b>'+syllabusTypes[kind][1]+
    ' · '+levels[level]+'</b><p>'+syllabusTypes[kind][2]+'</p></section><div class="white syPanel">'+
    tasks.map(t=>syllabusRow(t.id,false)).join('')+'</div>';
}
function syllabusReviewLink(){
  const n=Object.values(syllabusBank).filter(t=>t.level===level).reduce((sum,t)=>sum+syllabusWrong(t.id),0);
  return n?button('syHome',icon('book',18)+'<div class="grow">大纲待订正 · '+levels[level]+'</div><b>'+n+' 题</b>'+icon('right',16),'syRow syReview white'):'';
}
function syllabusReport(){
  const tasks=Object.values(syllabusBank).filter(t=>t.level===level);
  const objective=tasks.filter(t=>t.questions&&syllabusDone(t.id));
  const total=objective.reduce((a,t)=>a+t.questions.length,0);
  const correct=objective.reduce((a,t)=>a+syllabusProgress(t.id).right,0);
  const expression=tasks.filter(t=>!t.questions&&syllabusDone(t.id)).length;
  return sub('大纲专项',next('syHome','去练习'))+
    '<div class="white syPanel"><div class="syNumbers"><div><b>'+correct+' / '+total+'</b><small>答对 / 已练</small></div><div><b>'+
    (total-correct)+'</b><small>待订正</small></div><div><b>'+expression+' / 12</b><small>表达自查</small></div></div>'+
    '<p class="note">按当前阶段每组最近的核对结果统计，表达自查单独计数。</p></div>';
}

const syllabusNumbers = {two:'2',seven:'7',nine:'9',ten:'10',twelve:'12',fourteen:'14',fifteen:'15',sixteen:'16',eighteen:'18',twenty:'20',thirty:'30'};
function syllabusCorrect(q,value) {
  const normalized=String(value||'').toLowerCase().trim();
  const check=/^\d+$/.test(q.answer) && Object.prototype.hasOwnProperty.call(syllabusNumbers,normalized)
    ? syllabusNumbers[normalized] : normalized;
  return check===q.answer.toLowerCase();
}
function syllabusOpen(id,mode){
  const t=syllabusBank[id];
  cleanup();nav.hidden=true;overlay.innerHTML='';
  currentId=id;rate=[.8,.9,1][t.level];
  const p=syllabusProgress(id);
  if(!data.outline)data.outline={};
  data.outline[id]=p;
  run={mode:'syllabus',ids:[id],answers:[]};
  page.className='study syStudy';
  page.innerHTML=head(syllabusTypes[t.kind][0])+'<div class="syIntro"><b>'+levels[t.level]+' · '+t.topic+
    '</b><p>'+syllabusTypes[t.kind][2]+'</p></div><section class="question" id="question"></section>';
  if(!t.questions){
    openEnded(t);
    const prompt=$('question').querySelector('.passage');
    if(t.chart)prompt.insertAdjacentHTML('beforebegin',chartHTML(Object.assign({},t,{title:t.heading})));
    if(t.partner)prompt.insertAdjacentHTML('afterend','<div class="syPartner white"><b>搭档</b><p>'+enc(t.partner)+'</p>'+small('syPartner','sound','听搭档发言')+'</div>');
    if(t.kind===6)document.querySelector('[data-act="read"]').innerHTML=icon('sound',18)+'听朗读示范';
    if(t.kind===6)$('question').querySelector('details.example').remove();
  }else{
    if(mode==='all'||mode==='errors'){
      p.retry=mode==='errors';
      p.draft=t.questions.map((q,i)=>p.retry&&syllabusCorrect(q,p.picks[i])?p.picks[i]:'');
      save();
    }
    if(!p.draft && !p.date){p.draft=t.questions.map(()=>'');save()}
    syllabusQuestions(t,p);
  }
  window.scrollTo(0,0);
}
function syllabusQuestions(t,p){
  const locked=!p.draft;
  const selections=p.draft||p.picks;
  const listening=t.kind<=1;
  const block=listening?playback(t):'<div class="white passage syPassage">'+enc(t.passage)+'</div>';
  const choices=t.questions.map((q,i)=>{
    const selected=selections[i]||'';
    const fixed=locked||(p.retry&&syllabusCorrect(q,p.picks[i]));
    const right=syllabusCorrect(q,selected);
    const name='第 '+(i+1)+' 题';
    let controls='';
    if(fixed) {
      controls='<div class="syCheck '+(right?'':'syMiss')+'"><b>'+(right?'正确':'待订正')+' · '+enc(q.answer)+'</b>'+
        (!right?'<p>你的答案　'+enc(selected)+'</p>':'')+'<p>'+enc(q.why)+'</p></div>';
    }else if(t.pool){
      controls='<select class="bankSelect" data-sy="'+i+'" aria-label="'+name+'"><option value="">请选择</option>'+
        t.pool.map((w,j)=>'<option value="'+enc(w)+'" '+(selected===w?'selected':'')+'>'+letters[j]+'. '+enc(w)+'</option>').join('')+'</select>';
    }else if(q.options){
      controls=q.options.map((w,j)=>button('syPick:'+i+'-'+j,'<span>'+letters[j]+'</span><div class="grow">'+enc(w)+'</div>',
        'option '+(selected===w?'selected':''))).join('');
    }else{
      controls='<input data-sy="'+i+'" class="syInput" lang="en" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="'+name+'" maxlength="36" value="'+enc(selected)+'" placeholder="一个英文单词或数字">';
    }
    return '<div class="syItem" id="syItem'+i+'"><b>'+(i+1)+'. '+enc(q.prompt)+'</b>'+controls+'</div>';
  }).join('');
  const done=locked?'<div class="syScore"><b>本组答对 '+p.right+' / '+t.questions.length+'</b><small>'+p.date+'</small></div>'+
    (syllabusPlan().includes(t.id)?button('syHome','今日推荐 · 已练 '+syllabusSummary().finished+'/3 组'+icon('right',16),'syReturn link'):''):'';
  const pool=t.pool?'<details class="syPool white" open><summary>候选项 · 每项最多使用一次</summary>'+
    t.pool.map((word,i)=>'<span>'+letters[i]+'. '+enc(word)+'</span>').join('')+'</details>':'';
  $('question').innerHTML=done+'<div class="syGrid"><div>'+block+(locked?'':pool)+'</div><div>'+choices+
    (locked?((p.right<t.questions.length?button('syErrors','只练错题 · '+(t.questions.length-p.right)+' 题','primary full'):'')+
      button('syAgain','重练本组','small full')+button('syHome','查看今日推荐','small full')):
      '<div id="syStatus" role="status"></div>'+button('syCheck','核对本组答案','primary full'))+'</div></div>';
  if(t.kind===4){
    document.querySelector('.syPassage').innerHTML=enc(t.passage).replace(/\[(\d+)\]/g,(_,n)=>
      '<b class="syBlank">'+n+'·'+enc(locked?t.questions[n-1].answer:selections[n-1]||'___')+'</b>');
  }
  if(!locked) {
    $('question').querySelectorAll('[data-sy]').forEach(el=>{
      el[el.tagName==='SELECT'?'onchange':'oninput']=()=>syllabusSet(+el.dataset.sy,el.value);
    });
    syllabusStatus(t,p);
  }
}
function syllabusStatus(t,p){
  const picks=p.draft.map(s=>s.trim()).filter(Boolean);
  const dup=t.pool&&new Set(picks).size!==picks.length;
  $('syStatus').textContent=dup?'有选项重复，调整后再核对':'已答 '+picks.length+' / '+p.draft.length+' · 自动保存';
  const check=document.querySelector('[data-act="syCheck"]');
  check.disabled=!!dup || picks.length!==p.draft.length;
  return !check.disabled;
}
function syllabusSet(i,value){
  const t=syllabusBank[currentId], p=syllabusProgress(currentId);
  if(!p.draft)return;
  p.draft[i]=value;
  if(t.kind===4)document.querySelectorAll('.syBlank')[i].textContent=(i+1)+'·'+(value||'___');
  syllabusStatus(t,p);save();
}
function syllabusAction(action,id){
  if(action==='syHome'){
    cleanup();route='syllabus';render();return;
  }
  if(action==='syKind'){syllabusSection=+id;route='syList';render();return}
  if(action==='syDay'){
    const saved=syllabusProgress(id);
    const refresh=saved.date && saved.date!==day() && !saved.draft;
    return syllabusOpen(id,refresh?(syllabusWrong(id)?'errors':'all'):'');
  }
  if(action==='syOpen')return syllabusOpen(id);
  const t=syllabusBank[currentId],p=syllabusProgress(currentId);
  if(!t)return;
  if(action==='syPartner'){
    if(['recording','playing','waiting'].includes(recState))return toast('请先停止录音或回放');
    return say(t.partner,rate);
  }
  if(action==='syAgain')return syllabusOpen(currentId,'all');
  if(action==='syErrors')return syllabusOpen(currentId,'errors');
  if(!p.draft)return;
  if(action==='syPick'){
    const [i,j]=id.split('-').map(Number);
    syllabusSet(i,t.questions[i].options[j]);
    $('syItem'+i).querySelectorAll('button').forEach((el,k)=>el.classList.toggle('selected',k===j));
  }
  if(action==='syCheck'&&syllabusStatus(t,p)){
    p.picks=p.draft;
    p.right=t.questions.filter((q,i)=>syllabusCorrect(q,p.picks[i])).length;
    p.date=day();
    delete p.draft;delete p.retry;
    logStudy();save();syllabusOpen(t.id);
  }
}
