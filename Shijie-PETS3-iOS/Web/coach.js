'use strict';
// The PETS-3 target is shared across levels. Only pace and syllabus links follow the selected level.
const coachIds=coachBank.map((_,i)=>i);
const coachKind=s=>Math.floor(s/2);
const coachRow=t=>coachBank[t.s][2][t.n];
const coachKeys=t=>coachRow(t)[2].split('/');
const coachState=()=>data.coach||{skills:{}};
const coachSkill=s=>coachState().skills[s]||{};
const coachDue=()=>coachIds.filter(s=>coachSkill(s).due && coachSkill(s).due<=day())
  .sort((a,b)=>coachSkill(a).due.localeCompare(coachSkill(b).due) ||
    ['wrong','unsure','sure'].indexOf(coachSkill(a).status)-['wrong','unsure','sure'].indexOf(coachSkill(b).status));
const coachNames=['起点诊断','到期复习','弱项加练'];
const coachIndependent=t=>t.ok&&!t.aid&&!t.unsure;
function coachTile(){
  const c=coachState(), due=coachDue().length;
  const label=c.active?'继续'+coachNames[c.active.mode]:!c.first?'先测 10 题':due?'复习 '+due+' 项':'看训练建议';
  const line=c.active?'进度已保存 · 第 '+(c.active.i+1)+' / '+c.active.items.length+' 题':
    !c.first?'用短题找出听力和阅读的失分点':due?'换个场景再做一次，检验是否记牢':'查看失分原因，安排下一次练习';
  return button('ctHome','<span class="ctBadge">'+icon('wave',21)+'</span><div class="grow"><div class="between"><b>提分训练</b><span>'+
    label+'</span></div><small>'+line+'</small></div>'+icon('right',17),'ctTile white');
}
function coachEvidence(){
  const papers=Object.keys(data.papers||{}).filter(i=>exams[i]&&data.papers[i].submitted)
    .sort((a,b)=>data.papers[b].submitted-data.papers[a].submitted);
  const index=papers[0], p=(data.papers||{})[index];
  const rows=paperSkills.map(({label,first,end},k)=>{
    const ids=[2*k,2*k+1];
    let blank=0,wrong=0,marked=0,outline=0,miss=0;
    if(p)for(let i=first;i<end;i++){
      if(!String(p.picks[i]||'').trim())blank++;
      else if(!isRight(exams[index].questions[i],p.picks[i]))wrong++;
      else if(p.flags[i])marked++;
    }
    Object.values(syllabusBank).forEach(t=>{
      if(t.level!==level||t.kind!==k)return;
      const r=syllabusProgress(t.id);
      if(!r.date)return;
      outline+=t.questions.length;
      miss+=t.questions.length-r.right;
    });
    const shaky=ids.filter(s=>coachSkill(s).status==='unsure').length;
    const failed=ids.filter(s=>coachSkill(s).status==='wrong').length;
    const priority=(wrong*2+marked+blank)/(end-first)+(miss/(outline||1))+failed+shaky*.6;
    const evidence=[];
    if(p)evidence.push('模考 '+(end-first)+' 题中错 '+wrong+'、未答 '+blank+(marked?'、标记答对 '+marked:''));
    if(outline)evidence.push('大纲 '+outline+' 题中错 '+miss);
    if(coachState().first)evidence.push('短题待巩固 '+(shaky+failed)+'/2');
    return {k,label,priority,evidence:evidence.join(' · ')||ids.map(s=>coachBank[s][0]).join(' · '),blank,wrong,ids};
  });
  return {rows,index};
}
function coachHub(){
  const c=coachState(),a=c.active,due=coachDue(),{rows,index}=coachEvidence();
  const available=r=>r.ids.filter(s=>coachSkill(s).date!==day());
  const ranked=rows.slice().sort((a,b)=>b.priority-a.priority);
  const lead=ranked.find(r=>available(r).length&&r.priority>0);
  const focus=ranked[0];
  const target=focus.ids.find(s=>coachSkill(s).status==='wrong');
  const caution=focus.ids.find(s=>coachSkill(s).status==='unsure');
  const advice=target!==undefined?'先练「'+coachBank[target][0]+'」。'+coachBank[target][1]:
    caution!==undefined?'「'+coachBank[caution][0]+'」还需确认。'+coachBank[caution][1]:
    focus.priority>0?(focus.blank>focus.wrong?'优先解决漏答。先完成有把握的题，再回头处理标记题。':'试试完整题组，检查在较长语境中的表现。'):
    '今天没有到期题。可以做一组大纲专项，练习在完整语境中运用。';
  const nextDate=coachIds.map(s=>coachSkill(s).due).filter(Boolean).sort()[0];
  const title=a?'继续'+coachNames[a.mode]:!c.first?'先做一次小诊断':due.length?'今天复习 '+due.length+' 个考点':
    lead?'优先练'+lead.label:nextDate?'下次复习 · '+nextDate.slice(5):'完成一轮间隔复习';
  let line=a?'第 '+(a.i+1)+' / '+a.items.length+' 题，作答会自动保存。':!c.first?
    '5 种题型，每种 2 题。先独立作答，猜对或查看原文的题会单独记录。':
    due.length?'先练'+coachBank[due[0]][0]+'。换一道同考点的题，看看能否独立答对。':
    lead?lead.evidence:advice;
  let action=a?button('ctResume','继续答题','primary full'):
    !c.first?button('ctStart','开始诊断 · 10 题','primary full'):
    due.length?button('ctStart','开始复习 · '+due.length+' 题','primary full'):
    lead?button('ctAdd:'+lead.k,'加练 '+available(lead).length+' 题','primary full'):
    button('ctKind:'+ranked[0].k,'练一组'+ranked[0].label,'primary full');
  let content='<section class="ctLead"><div>拾阶英语　/　PETS-3</div><h2>'+title+'</h2><p>'+line+'</p>'+action+'</section>';
  if(c.last){
    const last=c.last;
    content+='<section class="white ctBox"><div class="between"><b>'+coachNames[last.mode]+' · '+last.date.slice(5)+'</b>'+
      button('ctLook','逐题回顾'+icon('right',14),'link')+'</div>'+
      '<div class="ctTally">'+[['独立有把握',last.sure],['答对待确认',last.ok-last.sure],['答错',last.items.length-last.ok]]
      .map(([label,n])=>'<div><strong>'+n+'</strong>'+label+'</div>').join('')+'</div>'+
      '<p>首次独立有把握 '+c.first.sure+'/10 · 三轮复习完成 '+coachIds.filter(s=>coachSkill(s).step===3).length+'/10 项</p></section>';
  }
  content+=sub(!c.first&&index===undefined?'分项练习':'失分分析',index!==undefined?button('ctPaper:'+index,'最近模考'+icon('right',15),'link'):'')+
    '<div class="white ctBox ctRows">'+ranked.map((r,i)=>{
      const {ids,label,k}=r;
      const tip=r.blank>r.wrong?'漏答比错答多，重做时先标记难题，留时间回填。':
        coachBank[ids.find(s=>['wrong','unsure'].includes(coachSkill(s).status))||ids[0]][1];
      return '<details><summary><b>'+label+'</b>'+(i===0&&r.priority>0?'<em>优先巩固</em>':'')+icon('down',15)+'<small>'+r.evidence+'</small></summary>'+
        '<p>'+tip+'</p>'+ids.map(s=>{
          const r=coachSkill(s);
          const status=!r.date?'未测':r.status==='wrong'?'答错':r.status==='unsure'?'待确认':'独立答对';
          return '<p><b>'+coachBank[s][0]+'</b> · '+status+(r.due?' · '+(r.due<=day()?'已到期':r.due.slice(5)+' 复习'):r.step===3?' · 已完成':'')+'</p>';
        }).join('')+'<div class="between">'+button('ctKind:'+k,'大纲专项'+icon('right',14),'link')+
          (c.first&&!a&&available(r).length?button('ctAdd:'+k,'换题加练 '+available(r).length+' 题','small'):'')+'</div></details>';
    }).join('')+'</div>'+
    '<p class="note">按最近一次已交模考、当前级别大纲练习的最新结果和各考点最近一次短题综合排序。漏答和标记答对也会影响顺序。用于安排练习，不折算考试成绩。</p>'+
    sub('今天也练表达','<small>'+levels[level]+' · 大纲练习</small>')+
    '<div class="white ctBox ctMore">'+[5,6,7,8].map(k=>button('ctKind:'+k,syllabusTypes[k][0]+icon('right',15),'link')).join('')+'</div>'+
    '<details class="ctHelp"><summary>复习日期是怎么安排的？</summary><p>首次诊断后隔 1 天换题复习。到期后独立答对且有把握，下次间隔延长到 3 天、7 天。答错、没把握或借助听力原文，次日再练。提前加练不会跳过复习。每个考点有 6 道原创短题，用完后轮换。</p><p>切换学习级别会改变语速与配套大纲练习，保留同一份三级诊断记录。短题只用于定位问题，写作、口试另练。</p></details>';
  return head('提分训练')+'<div class="ctHub">'+content+'</div>';
}
function coachStart(k){
  const c=data.coach||(data.coach={skills:{}});
  if(!c.active){
    const mode=!c.first?0:k===undefined?1:2;
    const ids=mode===0?coachIds:mode===1?coachDue():[2*k,2*k+1].filter(s=>coachSkill(s).date!==day());
    if(!ids.length)return render();
    c.active={mode,i:0,items:ids.map(s=>{
      const n=(coachSkill(s).count||0)%coachBank[s][2].length;
      const order=coachKind(s)===1?[]:shuffle([2,3,4]);
      return {s,n,order,pick:'',speed:[.8,.9,1][level]};
    })};
    save();
  }
  coachDraw();
}
function coachFeedback(t){
  const row=coachRow(t),kind=coachKind(t.s);
  return '<div class="ctFeedback '+(t.ok?'':'ctMiss')+'"><strong>'+
    (coachIndependent(t)?'独立答对':t.ok?'答对了，换题再确认':'再看一次关键线索')+'</strong>'+
    '<p>你的答案　'+enc(t.pick)+(t.unsure?' · 没把握':'')+(t.aid?' · 看过原文':'')+'</p>'+
    (!t.ok?'<p>参考答案　<b>'+enc(coachKeys(t)[0])+'</b></p>':'')+
    (kind<2?'<p lang="en">'+enc(row[0])+'</p>':'')+
    '<p>'+enc(row[row.length-1])+'</p><p><b>'+coachBank[t.s][0]+'</b> · '+coachBank[t.s][1]+'</p>'+
    '<small>'+(t.due?'下次复习 '+t.due:'这个考点已完成三轮间隔复习')+'</small></div>';
}
function coachDraw(reset=true){
  const a=coachState().active;
  if(!a)return render();
  const t=a.items[a.i],k=coachKind(t.s),row=coachRow(t);
  nav.hidden=true;route='ctQuiz';page.className='study ctQuiz';
  const sound=k<2?'<div class="ctAudio"><div class="between">'+small('ctPlay','sound',t.played?'重新播放':'播放听力')+
    button('ctSpeed',t.speed+'×','small','切换语速')+
    (!t.done&&!t.aid?button('ctHelp','看原文','link'):'')+'</div>'+
    (t.aid&&!t.done?'<p lang="en">'+enc(row[0])+'</p>':'')+'</div>':'';
  const options=t.order.length?t.order.map((o,j)=>button('ctPick:'+o,'<i>'+letters[j]+'</i><span lang="en">'+enc(row[o])+'</span>',
    'ctOption'+(t.pick===row[o]?' selected':'')+(t.done&&o===2?' ctRight':''),'',t.done)).join(''):
    '<input id="ctWord" aria-label="一个英文单词或数字" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" lang="en" placeholder="一个英文单词或数字" maxlength="42" value="'+enc(t.pick)+'" '+(t.done?'disabled':'')+'>';
  page.innerHTML=head(coachNames[a.mode],'back','<b>'+(a.i+1)+' / '+a.items.length+'</b>')+bar(a.i+Number(!!t.done),a.items.length)+
    '<section class="ctTask"><div class="ctLabel">'+paperSkills[k].label+'　·　原创短题</div>'+sound+
    (k>=2?'<article lang="en">'+enc(row[0])+'</article>':'')+'<h3 lang="en">'+enc(row[1])+'</h3>'+options+
    (t.done?coachFeedback(t)+button('ctNext',a.i+1===a.items.length?'看本轮结果':'下一题','primary full'):
      '<div class="between ctCheck">'+button('ctUnsure',(t.unsure?icon('tick',16):'')+'没把握','small'+(t.unsure?' ctOn':''))+
      button('ctCheck','确认答案','primary'))+'</section>';
  if($('ctWord')&&!t.done)$('ctWord').oninput=e=>{t.pick=e.target.value;save()};
  if(reset)window.scrollTo(0,0);
}
function coachCheck(t){
  if(!t.pick.trim())return toast('请先作答，猜测的答案可标记“没把握”');
  if(coachKind(t.s)<2&&!t.played&&!t.aid)return toast('请先播放听力，或选择原文辅助');
  stopSpeech();
  t.done=true;t.ok=coachKeys(t).some(v=>norm(t.pick)===norm(v));
  const r=coachSkill(t.s);
  r.count=(r.count||0)+1;
  r.status=coachIndependent(t)?'sure':t.ok?'unsure':'wrong';
  if(!coachIndependent(t)||!r.date){
    r.step=0;r.due=day(1);
  }else if(r.due&&r.due<=day()&&r.date!==day()){
    r.step++;r.due=r.step===3?'':day(r.step===1?3:7);
  }
  r.date=day();t.due=r.due;
  coachState().skills[t.s]=r;
  logStudy();save();coachDraw(false);
  const feedback=page.querySelector('.ctFeedback');
  if(feedback.getBoundingClientRect().bottom>innerHeight)feedback.scrollIntoView({block:'start'});
}
function coachReview(){
  const last=coachState().last;
  route='ctReview';nav.hidden=true;page.className='study ctQuiz';
  page.innerHTML=head('逐题回顾')+last.items.map((t,i)=>{
    const row=coachRow(t);
    return '<section class="white ctBox"><b>'+(i+1)+' · '+coachBank[t.s][0]+'</b>'+
      (coachKind(t.s)>=2?'<p lang="en">'+enc(row[0])+'</p>':'')+'<h3 lang="en">'+enc(row[1])+'</h3>'+coachFeedback(t)+'</section>';
  }).join('')+button('ctHome','返回提分训练','primary full');
  window.scrollTo(0,0);
}
function coachAction(action,id){
  const c=coachState(),a=c.active;
  if(action==='ctHome'){
    if(desk){desk='';session=null}
    cleanup();route='coach';return render();
  }
  if(action==='ctKind'){
    const task=syllabusPick(+id,dateNumber(day())),progress=syllabusProgress(task);
    return syllabusOpen(task,progress.date&&!progress.draft?(syllabusWrong(task)?'errors':'all'):'');
  }
  if(action==='ctPaper')return openPaper(+id);
  if(action==='ctStart'||action==='ctResume')return coachStart();
  if(action==='ctAdd')return coachStart(+id);
  if(action==='ctLook')return coachReview();
  if(!a)return;
  const t=a.items[a.i],row=coachRow(t);
  if(action==='ctPlay'){t.played=true;save();coachDraw(false);return say(row[0],t.speed)}
  if(action==='ctSpeed'){stopSpeech();t.speed=nextSpeed(t.speed);save();return coachDraw(false)}
  if(action==='ctNext'&&t.done){
    stopSpeech();
    if(a.i+1<a.items.length){a.i++;save();return coachDraw()}
    c.last={date:day(),items:a.items,mode:a.mode,ok:a.items.filter(x=>x.ok).length,sure:a.items.filter(coachIndependent).length};
    if(!c.first)c.first={date:day(),sure:c.last.sure};
    delete c.active;save();route='coach';return render();
  }
  if(t.done)return;
  if(action==='ctCheck')return coachCheck(t);
  if(action==='ctPick'&&t.order.includes(+id))t.pick=row[+id];
  else if(action==='ctUnsure')t.unsure=!t.unsure;
  else if(action==='ctHelp')return sheet('使用原文辅助？','<p>原文会给出听力线索。本题即使答对也会安排次日再练。</p>'+button('ctAid','查看原文','primary full')+button('close','取消','plain'));
  else if(action==='ctAid'){overlay.innerHTML='';t.aid=true}
  else return;
  save();coachDraw(false);
}
