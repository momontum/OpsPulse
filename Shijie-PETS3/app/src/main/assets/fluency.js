'use strict';
// A peak envelope measures quiet intervals, not phonemes or spoken words.
function voiceStats(samples){
  if(!Array.isArray(samples)||samples.length<15)return {note:'录音太短，请连续读完一句再停。'};
  const levels=[], intervals=[];
  let last=0, lost=0;
  for(const point of samples){
    if(!Array.isArray(point))continue;
    const [ms,db]=point;
    if(!Number.isFinite(ms)||!Number.isFinite(db)||ms<=last||ms>122000)continue;
    if(ms-last>420)lost+=ms-last;
    intervals.push(ms-last);levels.push(db);last=ms;
  }
  if(last<1600||lost>last*.15||levels.length<12)return {note:'采样时间不足或不连续，建议关掉后台任务后重录。'};
  const sorted=levels.slice().sort((a,b)=>a-b);
  const loud=sorted[Math.floor(levels.length*.9)],floor=sorted[Math.floor(levels.length*.1)];
  if(loud<-48)return {note:'声音很轻或没有录到声音。请靠近麦克风，检查权限后再试。'};
  if(loud-floor<9)return {note:'背景声与朗读的音量过于接近，暂不估算停顿。请在安静环境重录。'};
  const threshold=Math.max(-51,Math.min(loud-7,Math.max(loud-21,floor+6)));
  const first=levels.findIndex(db=>db>threshold);
  let end=levels.length-1;
  while(end>=first&&levels[end]<=threshold)end--;
  let ms=0,quiet=0,peak=0,pauses=0,totalQuiet=0;
  for(let i=first;i<=end;i++){
    ms+=intervals[i];
    if(levels[i]<=threshold){quiet+=intervals[i];totalQuiet+=intervals[i]}
    else {if(quiet>=850)pauses++;peak=Math.max(quiet,peak);quiet=0}
  }
  if(ms-totalQuiet<750)return {note:'有效声音过少，请连续朗读一整句。'};
  const bins=[];
  for(let i=0;i<30;i++){
    const part=levels.slice(Math.floor(i*levels.length/30),Math.ceil((i+1)*levels.length/30));
    bins.push(Math.round(Math.min(100,Math.max(6,100*(Math.max(...part)-floor)/(loud-floor)))));
  }
  return {ms,pauses,peak,bins};
}
let priorTake=null;
function resetTake(){
  priorTake=null;
  const box=$('voiceNotes');if(box)box.innerHTML='';
}
window.voiceEnvelope=samples=>{
  const box=$('voiceNotes');
  if(!box||recState!=='recording')return;
  const s=voiceStats(samples);
  if(s.note){box.innerHTML='<p>'+s.note+'</p>';return}
  const reading=syllabusBank[currentId];
  const secs=n=>(n/1000).toFixed(1);
  const comparison=priorTake?'<p>上次 '+secs(priorTake.ms)+' 秒，长停顿 '+priorTake.pauses+' 次。回听时留意是否把一个词组拆开了。</p>':'';
  box.innerHTML='<h3>录音反馈 · 节奏</h3><div class="fpBars" aria-hidden="true">'+s.bins.map(h=>'<i style="height:'+h+'%"></i>').join('')+'</div>'+
    '<b>首尾有效声之间 '+secs(s.ms)+' 秒 · 长停顿 '+s.pauses+' 次</b>'+
    '<p>最长低音量间隔 '+secs(s.peak)+' 秒。'+(s.pauses?'把长句按意思划成小组，一组连读完再换气。':'回听时检查重音是否清晰，句末是否留出了停顿。')+'</p>'+
    (reading&&reading.kind===6?'<p>若全文读完，按原文词数折算约 '+Math.round(60000*wordCount(reading.prompt)/s.ms)+' 词/分。漏读时请忽略此值。</p>':'')+
    comparison+'<small>仅按音量估计，低音量连续约 0.85 秒算一次长停顿。环境噪声会影响结果。发音请对照示范自查。</small>';
  priorTake=s;
};
const soundPairs=[
 ['ship','sheep','/ɪ/ 与 /iː/','短音放松，长音舌位稍高、嘴角展开。','The sheep are on the ship.'],
 ['sit','seat','/ɪ/ 与 /iː/','sit 的中间元音短而松，seat 保持长音。','Please sit down in your seat.'],
 ['bed','bad','/e/ 与 /æ/','读 bad 时下巴比读 bed 时再放低一点。','A bad bed can ruin your sleep.'],
 ['full','fool','/ʊ/ 与 /uː/','full 的元音短而松，fool 的元音更长，双唇更圆。','Only a fool would carry a full cup that way.'],
 ['fan','van','/f/ 与 /v/','上齿轻触下唇。手指轻放喉部，读 v 时能感觉到振动。','The fan is in the van.'],
 ['rice','rise','/s/ 与 /z/','词尾 s 气流清晰，z 带声带振动。不要在结尾加元音。','The price of rice may rise.'],
 ['thin','sin','/θ/ 与 /s/','读 thin 时舌尖略探齿间，读 sin 时舌尖收回。','It would be a sin to waste that thin slice.'],
 ['light','right','/l/ 与 /r/','读 l 时舌尖触上齿龈，读 r 时舌尖不接触上腭。','Turn right at the light.'],
 ['west','vest','/w/ 与 /v/','w 先圆唇再展开，v 用上齿轻触下唇。','He wore a vest on his trip west.'],
 ['cheap','jeep','/tʃ/ 与 /dʒ/','两者都先阻气再放开，jeep 的起始音带声带振动。','We found a cheap jeep.'],
 ['seat','seed','/t/ 与 /d/','两词都收住词尾。seed 的元音通常稍长，不要把 d 读成额外一拍。','I found a seed on my seat.'],
 ['cap','cab','/p/ 与 /b/','都用双唇收尾。cab 的元音通常稍长，注意听词尾差异。','I left my cap in the cab.']
];
let contrast=null;
function nextContrast(){
  cleanup();resetTake();overlay.innerHTML='';
  const stats=data.contrasts||{};
  // Give other pairs a turn, then favour previously missed contrasts.
  const pool=shuffle(soundPairs.map((_,i)=>i)).filter(i=>!contrast||i!==contrast.i);
  const rank=i=>!stats[i]?0:stats[i].date===day()?3:stats[i].right?2:1;
  pool.sort((a,b)=>rank(a)-rank(b));
  const i=pool[0],key=Math.random()<.5?0:1;
  contrast={i,key,played:false};
  nav.hidden=true;route='sounds';page.className='study fpSound';
  page.innerHTML=head('易混音跟读')+'<section class="white fpBlock"><div class="between"><b>先听一个词</b><small>'+
    Object.keys(stats).length+' / 12 组已练</small></div><p>留意首音、元音和词尾。选完再对照示范。</p>'+
    button('fpHear',icon('sound',18)+'播放单词','primary full')+
    '<div class="fpChoices">'+soundPairs[i].slice(0,2).map((w,n)=>button('fpPick:'+n,w,'small')).join('')+'</div>'+
    '<div id="soundNote"></div></section><section id="trySound"></section>';window.scrollTo(0,0);
}
function soundAction(a,id){
  if(!contrast||route!=='sounds')return;
  const c=contrast,p=soundPairs[c.i];
  if(['recording','playing','waiting'].includes(recState))return toast('请先停止录音或回放');
  if(a==='fpHear'){c.played=true;return say(p[c.key],1)}
  if(a==='fpDemo')return say(p[+id],id==='4' ? .85 : 1);
  if(a!=='fpPick'||c.done)return;
  if(!c.played)return toast('请先播放单词');
  c.done=true;
  const stats=data.contrasts||(data.contrasts={});
  stats[c.i]={date:day(),right:c.key===+id};
  logStudy();save();
  page.querySelectorAll('.fpChoices button').forEach((b,n)=>{b.disabled=true;if(n===c.key)b.classList.add('fpCorrect')});
  $('soundNote').innerHTML='<h3>'+(c.key===+id?'听对了':'刚才读的是 '+p[c.key])+' · '+p[2]+'</h3><p>'+p[3]+'</p>'+
    '<div class="fpChoices">'+[0,1].map(n=>small('fpDemo:'+n,'sound',p[n])).join('')+'</div>';
  $('trySound').innerHTML='<section class="white fpBlock"><b>跟读后回听</b><p lang="en">'+p[4]+'</p>'+small('fpDemo:4','sound','慢速示范')+
    (native?'<div id="record" class="fpChoices"></div><div id="voiceNotes"></div><small>录音仅供本题对照，离开即清除。</small>':'<p>在应用中可录音对照。</p>')+
    '</section>'+button('fpNext','再练一组','primary full');
  if(native)paintRecord();
}
