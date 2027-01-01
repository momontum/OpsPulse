'use strict';
// Store only stable source IDs and progress. A transcript is never persisted here.
function sourceLine(id){
  const [kind,source,i,j]=id.split('.');
  if(kind==='m'){
    const paper=(data.papers||{})[source], group=exams[source]&&exams[source].groups[i];
    if(!paper||!paper.submitted||!group||!group.part.startsWith('听力'))return '';
    return studySentences(group.text)[+j]||'';
  }
  const task=bank[source]||syllabusBank[source];
  return task&&task.passage?studySentences(task.passage)[+i]||'':'';
}
function listeningDue(){
  const store=data.relisten||{};
  return Object.keys(store).filter(k=>store[k].due<=day()&&sourceLine(k))
    .sort((a,b)=>store[a].due.localeCompare(store[b].due)||store[b].miss-store[a].miss);
}
function listenToday(){
  return data.heardToday&&data.heardToday.day===day()?data.heardToday.ids:[];
}
function saveListen(correct,show){
  const d=dictation,i=d.index,id=d.refs[i];
  if(!id)return '';
  const store=data.relisten||(data.relisten={}),older=store[id];
  const played=d.played[i];
  let state='';
  if(!show&&played&&!d.assist[i]){
    if(!data.heardToday||data.heardToday.day!==day())data.heardToday={day:day(),ids:[]};
    if(!data.heardToday.ids.includes(id)){data.heardToday.ids.push(id);logStudy()}
  }
  if(!correct||show){
    if(!d.assist[i]||!older){
      store[id]={due:day(1),miss:(older?older.miss:0)+1,step:0};
    }
    state='已收入错句本，明天再听。';
  }else if(older&&older.due<=day()&&played&&!d.assist[i]){
    if(older.step){delete store[id];state='两次到期听写正确，已移出错句本。'}
    else{older.step=1;older.due=day(3);state='独立听写正确，3 天后再听。'}
  }else if(older)state=older.due>day()?'按原计划 '+older.due.slice(5)+' 再听。':'先播放，再独立听写才计入复习。';
  d.assist[i]=true;
  save();return state;
}
function listenSet(){
  stopSpeech();
  const due=listeningDue(), done=listenToday();
  const ids=due.slice(0,6);
  const bankIds=items(level,'l');
  const count=[2,3,4][level];
  for(let k=0;k<bankIds.length&&ids.length<count;k++){
    const q=bankIds[(dateNumber(day())+k)%bankIds.length];
    studySentences(q.passage).forEach((text,i)=>{
      const id='b.'+q.id+'.'+i;
      if(ids.length<count&&!done.includes(id)&&!(data.relisten||{})[id]&&tokens(text).length>=4)ids.push(id);
    });
  }
  if(!ids.length)return toast('今天可练的句子已经完成。');
  dictation={lines:ids.map(sourceLine),refs:ids,index:0,drafts:[],checked:[],assist:[],played:[],notes:[],speed:[.8,.9,1][level]};
  renderDictation();
}
function listenFocus(){
  const d=dictation,i=d.index,line=d.lines[i];
  const match=lineMatch(line,d.drafts[i]||'');
  const words=tokens(line);
  const pos=words.findIndex(w=>match.missing.includes(w));
  const snippet=pos<0?line:words.slice(Math.max(0,pos-2),pos+3).join(' ');
  say(snippet,.8);
}
function phaseFor(left){
  if(left===0)return '考试日';
  return left>21?'摸底与补漏':left>12?'分项强化':left>3?'整卷与订正':'减量回顾';
}
let sprintDiagnostic=false;
const mockDays=[27,22,17,12,8,4];
function focusKind(left){
  const ranked=coachEvidence().rows.slice().sort((a,b)=>b.priority-a.priority);
  return ranked[0].priority?ranked[0].k:(30-left)%5;
}
function sprintTemplate(left){
  const mock=mockDays.indexOf(left);
  if(mock>=0)return ['mock'];
  const after=mockDays.includes(left+1);
  if(left===1)return ['sounds','listen'];
  if(left===2)return ['listen','oral'];
  if(left===3)return ['review','sounds','oral'];
  const main=after?'review':left===30?'diagnose':'focus';
  return [main,left%3===0?'sounds':'listen',left%2===0?'oral':'writing'];
}
function sprintClock(){
  const end=data.examDay||data.practiceUntil;
  return {end,left:end?dateNumber(end)-dateNumber(day()):null};
}
function markSprint(){
  if(!data.sprints)return;
  const {end,left}=sprintClock();
  if(!(left>0&&left<=30))return;
  const record=data.sprints[sprintKey(end)];
  if(record&&!record.complete&&record.tasks.every(t=>sprintTask(t,left)[2]))record.complete=true;
}
function sprintKey(end,date=day()){return end+'_'+level+'_'+date}
function stablePlan(end,left){
  const key=sprintKey(end), all=data.sprints||(data.sprints={});
  if(!all[key]){
    const seq=dateNumber(day());
    const submitted=Object.keys(data.papers||{}).filter(i=>data.papers[i].submitted)
      .sort((a,b)=>data.papers[b].submitted-data.papers[a].submitted);
    const open=Object.keys(data.papers||{}).find(i=>!data.papers[i].submitted);
    const mock=[0,1,2,3,4,5].find(i=>!(data.papers||{})[i]);
    const tasks=sprintTemplate(left).map(type=>{
      let k=focusKind(left);
      if(type==='diagnose'&&data.coach&&data.coach.first)type='focus';
      if(type==='review'&&(!submitted.length||!reviewGroups(submitted[0]).pending.length))type='focus';
      if(type==='oral')k=6+Math.floor(left/2)%3;
      if(type==='writing')k=5;
      if(type==='mock')return {type,index:+(open!==undefined?open:mock!==undefined?mock:submitted[submitted.length-1])};
      if(type==='review')return {type,index:+submitted[0]};
      if(['focus','oral','writing'].includes(type))return {type,id:syllabusPick(k,seq)};
      return {type};
    });
    all[key]={tasks};
    for(const name in all)if(name.slice(-10)<day(-45))delete all[name];
    save();
  }
  return all[key];
}
function sprintTask(t,left){
  const paper=(data.papers||{})[t.index];
  if(t.type==='diagnose')return ['起点诊断','独立完成 10 道短题，猜测时标记没把握。',!!coachState().first];
  if(t.type==='listen'){
    const goal=left===1?1:[2,3,4][level],n=listenToday().length;
    return ['精听听写 · '+Math.min(n,goal)+' / '+goal+' 句','先播音再输入，核对前不看原句。优先复习到期错句。',n>=goal];
  }
  if(t.type==='sounds'){
    const goal=left===1?1:3,n=Object.values(data.contrasts||{}).filter(x=>x.date===day()).length;
    return ['易混音辨听 · '+Math.min(n,goal)+' / '+goal+' 组','听音选词，再跟读示范句。',n>=goal];
  }
  if(t.id){
    const task=syllabusBank[t.id];
    return [syllabusTypes[task.kind][0]+' · '+task.topic,
      t.type==='focus'?'根据薄弱项安排，核对整组答案。':t.type==='writing'?'先写初稿，检查练习分，改稿后完成自查。':'录音或计时，回顾后完成自查。',syllabusDone(t.id)===day()];
  }
  if(t.type==='mock'){
    const done=paper&&paper.submitted&&day(0,new Date(paper.submitted))===day()&&completedCount(paper)>0;
    return [paperName(t.index)+' · 100 分钟',paper&&paper.submitted&&!done?'先查看旧卷，再用「再做一遍」重考。仅在确认后替换本卷。':'预留连续时间，交卷后检查遗漏。空卷不计入完成。',!!done];
  }
  return ['订正 · '+paperName(t.index),'打开成绩，完成剩余错题订正。',!!(paper&&paper.submitted&&!reviewGroups(t.index).pending.length)];
}
function sprintEntry(){
  const {end,left}=sprintClock();
  const value=!end?'开始规划':left<0?'更新日期':left>30?'还有 '+left+' 天':left===0?'今天':'第 '+(31-left)+' 天';
  return '<div class="fpStrip">'+button('fpOpen',icon('clock',16)+'30 天冲刺 · '+value,'link')+
    button('fpBook','错句复听'+(listeningDue().length?' '+listeningDue().length:'')+icon('right',14),'link')+'</div>';
}
function sprintHub(){
  const {end,left}=sprintClock();
  const active=left>0&&left<=30;
  const until=data.examDay?'考试日':'训练目标日';
  const history=data.sprints||{};
  let body='';
  if(active){
    const plan=stablePlan(end,left),tasks=plan.tasks.map(t=>sprintTask(t,left));
    const done=tasks.filter(t=>t[2]).length;
    if(done===tasks.length&&!plan.complete){plan.complete=true;save()}
    body='<div class="fpHero"><small>'+until+' '+end+' · '+levels[level]+'</small><h2>第 '+(31-left)+' 天　'+phaseFor(left)+'</h2>'+
      '<p>今日完成 '+done+' / '+tasks.length+' 项'+(done===tasks.length?' · 今天的任务已完成':'')+'</p>'+bar(done,tasks.length)+'</div>'+
      '<div class="fpTasks">'+tasks.map(([label,tip,ok],i)=>button('fpTask:'+i,'<span class="fpDot '+(ok?'fpOk':'')+'">'+
        (ok?icon('tick',16):i+1)+'</span><div class="grow"><b>'+enc(label)+'</b><small>'+tip+'</small></div>'+icon('right',17),'white')).join('')+'</div>';
  }else{
    const line=!end?'设置笔试日期，或从今天开始训练 30 天。':left>30?'距'+until+'还有 '+left+' 天。冲刺安排从 '+day(left-30)+' 开始，今天可先做专项。':
      left===0?(data.examDay?'今天考试，检查证件和考点信息，轻量热身即可。':'本轮训练结束，可以回看完成记录。'):'本轮日期已过，可以设置新的考试日。';
    body='<div class="fpHero"><h2>考前 30 天</h2><p>'+line+'</p>'+button('examDate',data.examDay?'调整考试日':'设置考试日','primary full')+
      (!data.examDay?button('fpStart','从今天练 30 天','plain'):'')+'</div>';
  }
  const streaks=Array.from({length:30},(_,i)=>{
    const distance=30-i;
    const date=end?day(left-distance):'';
    const completed=date&&history[sprintKey(end,date)]&&history[sprintKey(end,date)].complete;
    const exam=mockDays.includes(distance);
    return button('fpPreview:'+distance,'<b>'+(i+1)+'</b><small>'+(completed?'完成':exam?'模考':distance===left?'今天':date?date.slice(5).replace('-','/'):'训练')+'</small>',
      'fpDay'+(exam?' fpMock':'')+(completed?' fpDone':'')+(distance===left?' fpNow':''),'第 '+(i+1)+' 天，'+phaseFor(distance)+(exam?' 模考':''));
  }).join('');
  const due=listeningDue().length,stored=Object.keys(data.relisten||{}).length;
  return head('30 天冲刺','back',button('examDate','考试日','link'))+levelSwitch()+
    '<div class="fpPage">'+body+sub('随时加练',button('fpBook','错句本'+icon('right',14),'link'))+
    '<section class="white fpBlock fpExtras">'+button('fpListen','精听听写<small>错句 '+stored+' · 到期 '+due+'</small>')+
    button('fpPairs','易混音跟读<small>12 组对比</small>')+button('fpWrite','图表写作<small>改稿练习分</small>')+'</section>'+
    sub('训练日历','<small>点日期看安排</small>')+'<section class="fpGrid">'+streaks+'</section>'+
    '<p class="note">数字是训练日序。6 天安排完整模考，次日优先订正。没有待订正题时改练薄弱项。每天首次打开时固定当天任务，切换级别可看另一份安排。漏学不会延后考试日。听写、辨音与模考进度各级共用。</p></div>';
}
function sprintAction(action,id){
  if(action==='fpOpen'){sprintDiagnostic=false;cleanup();route='sprint';return render()}
  if(action==='fpStart'){data.practiceUntil=day(30);save();return render()}
  if(action==='fpBook')return missedLines();
  if(action==='fpLine')return openMissed(id);
  if(action==='fpListen')return listenSet();
  if(action==='fpPairs'||action==='fpNext')return nextContrast();
  if(['fpHear','fpPick','fpDemo'].includes(action))return soundAction(action,id);
  if(action==='fpWrite')return syllabusOpen(syllabusPick(5,dateNumber(day())));
  if(action==='fpGrade')return revisionReport();
  const {left,end}=sprintClock();
  if(action==='fpPreview'){
    const labels={mock:'完整模考 100 分钟',review:'模考订正或弱项训练',focus:'薄弱专项',listen:'精听听写',sounds:'易混音辨听',oral:'口语自查',writing:'图表写作',diagnose:'诊断或弱项训练'};
    const d=+id;
    return sheet('第 '+(31-d)+' 天 · '+phaseFor(d),'<p>'+(end?day(left-d)+' · ':'')+sprintTemplate(d).map(k=>labels[k]).join('、')+'</p>'+
      '<p>预览不改变进度。当天根据当时的练习记录选题。</p>'+button('close','知道了','primary full'));
  }
  if(action!=='fpTask')return;
  if(!(left>0&&left<=30))return render();
  const plan=stablePlan(end,left);
  const t=plan.tasks[+id];
  if(!t)return render();
  if(t.type==='listen')return listenSet();
  if(t.type==='sounds')return nextContrast();
  if(t.type==='diagnose'){sprintDiagnostic=true;return coachAction('ctHome')}
  if(t.id)return syllabusAction('syDay',t.id);
  return openPaper(t.index);
}
function missedLines(){
  const items=Object.keys(data.relisten||{}).filter(k=>sourceLine(k)).sort((a,b)=>data.relisten[a].due.localeCompare(data.relisten[b].due));
  const total=items.length;
  const label=total?'已有 '+total+' 句，选一句听写。未到期加练不会提前通过复习。':'听写有遗漏，或选择查看原句时，这里会自动收录。';
  return sheet('错句本','<p>'+label+'</p>'+button('fpListen','练到期句与新句','primary full')+
    items.map((key,i)=>{
      const line=data.relisten[key];
      const source=key.split('.');
      const title=source[0]==='m'?paperName(+source[1]):(bank[source[1]]||syllabusBank[source[1]]).title;
      return button('fpLine:'+key,'<span class="grow">'+enc(title)+' · 第 '+(+source[source.length-1]+1)+' 句</span><small>'+
        (line.due<=day()?'已到期':line.due.slice(5)+' 复听')+'</small>'+icon('right',13),'fpLine');
    }).join(''));
}
function openMissed(id){
  if(!(data.relisten||{})[id]||!sourceLine(id))return missedLines();
  stopSpeech();
  dictation={lines:[sourceLine(id)],refs:[id],index:0,drafts:[],checked:[],assist:[],played:[],notes:[],speed:[.8,.9,1][level]};
  renderDictation();
}
