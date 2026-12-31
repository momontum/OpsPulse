'use strict';
let aiJob=0,work=null,editor=null;
function cancelAI(){
 ++aiJob;if(services&&services.cancelReview)services.cancelReview();
 work=null;editor=null
}
function aiZone(){
 return '<div class="assist"><div class="between"><div><h3>AI 作文批改</h3><small>本机运行 · 原文不上传</small></div>'+button('xai-run','开始批改','primary compact')+'</div><div id="aiReport" aria-live="polite"></div>'+button('fpGrade','检查练习分 · 10 分制','small full fpGrade')+'<div id="fpScore" aria-live="polite"></div></div>'
}
function openEditor(title,record,keyName,assignment){
 editor={title,record,keyName,assignment};const original=record[keyName]||'';
 workPage('editor',head('AI 作文批改')+'<div class="editorGrid"><section><h2>'+enc(title)+'</h2>'+
  (assignment?'<details class="white solution"><summary>查看图表和题目</summary>'+chartHTML(assignment)+'<p>'+enc(assignment.prompt)+'</p></details>':'<p class="note">英文作文逐句检查。建议每次不超过 300 词，保留你的原意后再采纳。</p>')+
  '<textarea id="draft" lang="en" placeholder="输入或粘贴你的英文作文…" maxlength="12000">'+enc(original)+'</textarea><div class="between"><small>修改稿自动保存到本机</small><small id="wc">'+wordCount(original)+' 词</small></div>'+
  '</section><section>'+aiZone()+'<p class="note">AI 可能漏改或改变原意。篇幅、衔接和图表要点为辅助检查，不能代替阅卷评分。</p>'+
  (assignment?'<details class="white example"><summary>参考范文</summary><p class="passage">'+enc(assignment.model)+'</p></details>':'')+
  button('xai-about','关于离线模型','link')+'</section></div>');
 $('draft').oninput=e=>{
   record[keyName]=e.target.value;$('wc').textContent=wordCount(e.target.value)+' 词';save();draftChanged()
 }
}
function editMock(){
 if(session.revision==null)session.revision=session.text;
 openEditor('模拟卷 '+pad(paperIndex+1)+' · 修改稿',session,'revision',getPaper().essay)
}
function draftChanged(){
 if($('fpScore'))$('fpScore').innerHTML='';
 if(work&&!work.applying){
   work=null;aiJob++;if(services&&services.cancelReview)services.cancelReview();
   if($('aiReport'))$('aiReport').innerHTML='<p class="note">原文已编辑，可重新批改。</p>';
   busyAI(false)
 }
}
function busyAI(busy){
 const b=document.querySelector('[data-act="xai-run"]');
 if(b){b.disabled=busy;b.textContent=busy?'正在批改':'开始批改'}
}
function segmentsOf(text){
 const out=[];let start=0;
 function add(end){
  const full=text.slice(start,end),raw=full.trim();
  if(/[a-z]/i.test(raw)&&wordCount(raw)>=2)out.push({raw,at:start+full.indexOf(raw)});
  start=end
 }
 for(let i=0;i<text.length;i++){
  if(text[i]==='\n'){add(i+1);continue}
  if(!/[.!?]/.test(text[i])||i+1<text.length&&!/\s/.test(text[i+1]))continue;
  if(/(?:^|\s)(?:Ms|Mrs|Mr|Dr|Prof|e\.g|i\.e|St|[A-Z])\.$/.test(text.slice(0,i+1)))continue;
  add(i+1)
 }
 add(text.length);return out
}
function checks(text,assignment){
 let words=wordCount(text),paras=text.split(/\n+/).filter(x=>x.trim()).length;
 let tips=[],target=assignment&&assignment.target;
 if(target&&Math.abs(words-target)>target*.15)tips.push(words<target?'目标约 '+target+' 词。可补充一个具体细节或例子。':'目标约 '+target+' 词。检查是否有重复表达。');
 if(paras===1&&words>=80)tips.push('目前只有一段。可以把事实描述与个人评论分开。');
 if(words>65&&!/\b(and yet|but|however|also|moreover|because|although|therefore|first|while|so|for example|in addition|by contrast|instead|whereas)\b/i.test(text))tips.push('段落间缺少明显的衔接词。根据逻辑尝试 however 或 for example。');
 if(assignment&&assignment.chart){
   if(!/\d+\s*(%|percent)|half|quarter|third/i.test(text))tips.push('图表作文可引用两组关键比例，说明差异。');
   if(!/\b(rose|increas\w*|declin\w*|fell|drop\w*|grew|higher|lower|compar\w*|more|less|chang\w*|went)\b/i.test(text))tips.push('检查是否比较了两个年份的变化。');
   if(!/\b(may|might|reason|because|due|could|possibly|perhaps|explanation)\b/i.test(text))tips.push('题目要求解释可能的原因，可用 One possible reason is that ...');
   if(!/\b(should|recommend\w*|suggest\w*|advise|could|propose)\b/i.test(text))tips.push('检查结尾是否给出了具体建议。')
 }
 if(assignment&&assignment.target===100&&/email|write to|letter/i.test(assignment.prompt)&&!/^dear\b/im.test(text))tips.push('检查邮件开头是否需要 Dear 加称呼。');
 if(assignment&&assignment.list)tips.push('回看任务要求：'+assignment.list.join('、')+'。');
 return '<div class="writingTips"><h3>写作检查 · '+words+' 词 / '+paras+' 段</h3>'+(tips.length?tips.map(t=>'<p>'+enc(t)+'</p>').join(''):'<p>再检查是否回应了题目的每一项要求。</p>')+'</div>'
}
function advice(item,reply){
 const s=item.raw;
 let fixed=s.replace(/\b(I) am agree\b/gi,'I agree').replace(/\b(we|they|you) are agree\b/gi,'$1 agree').replace(/\b(he|she) is agree\b/gi,'$1 agrees');
 fixed=fixed.replace(/\b(he|she|it) go (to|home)\b/gi,(a,b,c)=>/every (day|week|morning)|usually|often/i.test(s)?b+' goes '+c:a);
 if(fixed!==s)return {out:fixed,why:/agree/i.test(s)?'agree 本身是动词，表示同意时去掉多余的 be 动词。':'经常发生的动作一般用一般现在时，第三人称单数用 goes。',rule:true};
 if(!reply||s===reply)return null;
 const tokens=x=>(x.toLowerCase().match(/[a-z]+(?:'[a-z]+)?|\d+(?:\.\d+)?/g)||[]);
 const a=tokens(s),b=tokens(reply);
 const numbers=x=>(x.match(/\d+(?:\.\d+)?%?/g)||[]).join(',');
 const polarity=x=>/\b(?:never|not|no|without|none)\b|n['’]t\b/i.test(x);
 const overlap=a.filter(w=>b.includes(w)).length;
 if(numbers(s)!==numbers(reply)||polarity(s)!==polarity(reply)||overlap/Math.max(a.length,b.length)<.53||reply.length>1.6*s.length||/\b(increase\w*|rose|grew)\b/i.test(s)&&/\b(decrease\w*|fell|dropped)\b/i.test(reply)&&!/\b(decrease\w*|fell|dropped)\b/i.test(s))return {blocked:true};
 let why='核对搭配和句子结构，确认改写保留了原意。';
 if(a.join(' ')===b.join(' '))why='注意句首、专有名词的大小写和标点。';
 else if(/\b(he|she|it|chart|number)\b/i.test(s)&&/\b(doesn.t|has|is|shows|goes)\b/i.test(reply))why='核对主语与谓语的人称和单复数是否一致。';
 else if(/\b(you|they|we) was\b/i.test(s))why='you、we 和 they 搭配过去式 were。';
 else if(/\bI has\b/i.test(s))why='主语 I 在一般现在时中搭配 have。';
 else if(/\b(should|can|must|will) to\b/i.test(s))why='这些情态动词后面直接接动词原形。';
 else if(/look forward to/i.test(s))why='look forward to 里的 to 是介词，后接名词或动名词。';
 else if(/yesterday|last week|last year|ago\b/i.test(s))why='这里有过去时间标记，请核对动词时态及时间短语的位置。';
 return {out:reply,why}
}
function diffSpan(text,other){
 let a=text.split(/(\s+)/),b=other.split(/(\s+)/),l=0,r=0;
 while(l<Math.min(a.length,b.length)&&a[l]===b[l])l++;
 while(r<Math.min(a.length,b.length)-l&&a[a.length-r-1]===b[b.length-r-1])r++;
 return enc(a.slice(0,l).join(''))+'<mark>'+enc(a.slice(l,a.length-r).join(''))+'</mark>'+enc(a.slice(a.length-r).join(''))
}
function showReport(){
 if(!work||!$('aiReport'))return;
 const {parts,base,assignment}=work;
 let cards='',n=0,skipped=0;
 parts.forEach((q,i)=>{
  if(q.skipped||q.blocked)skipped++;
  if(!q.out)return;
  n++;
  cards+='<article class="suggest"><div class="between"><b>第 '+(i+1)+' 句 · '+(q.rule?'搭配检查':'AI 建议')+'</b>'+button('xai-apply:'+i,q.accept?'撤销':'采纳','link')+'</div><p class="before">'+diffSpan(q.raw,q.out)+'</p><p class="after">'+diffSpan(q.out,q.raw)+'</p><small>'+q.why+'</small></article>'
 });
 $('aiReport').innerHTML='<h3>'+(work.failed?'模型未完成，本次只显示已检查的内容':n?'发现 '+n+' 处可修改表达':'未发现明确改法，请继续核对原文')+'</h3>'+
 '<small>检查 '+work.received+' / '+parts.length+' 句'+(skipped?' · 跳过或过滤 '+skipped+' 句':'')+'。请核对时态、数据和原意。</small>'+cards+
 (parts.some(x=>x.accept)?button('xai-reset','撤销本轮全部修改','link'):'')+checks($('draft').value,assignment)
}
window.receiveCorrection=(job,i,value)=>{
 if(job!==aiJob||!work||!$('aiReport'))return;
 if(i<0){busyAI(false);work.failed=i===-2;showReport();return}
 const part=work.parts[i];if(!part)return;
 if(!value)part.skipped=true;
 Object.assign(part,advice(part,value)||{});work.received++;
 $('aiReport').innerHTML='<p>正在检查第 '+work.received+' / '+work.parts.length+' 句…</p>'+button('xai-stop','停止批改','link')
};
function writingAction(a,id){
 if(a==='xeditor'){stopSpeech();return openEditor('自由写作',data,'freeEssay',null)}
 if(a==='xai-about')return sheet('离线模型','<p>使用 pszemraj/grammar-synthesis-small 的 Xenova 量化版和 ONNX Runtime。原项目说明将模型标为 Apache 2.0，训练数据集标为 CC BY-NC-SA 4.0。本应用未附带训练数据。模型按句检查语言，补充的常见搭配、篇幅和结构检查使用本地规则。</p><p>不会判断事实真伪、深层逻辑或给出官方分数。长句和大幅度改写建议可能被过滤。</p>');
 if(a==='xai-stop'){draftChanged();$('aiReport').innerHTML='<p>已停止，原文未改动。</p>';return}
 if(a==='xai-run'){
   let base=$('draft').value,parts=segmentsOf(base);
   const assignment=editor?editor.assignment:(bank[currentId]||syllabusBank[currentId]);
   if(!parts.length)return toast('请先输入至少含两个单词的英文句子');
   if(parts.length>36||wordCount(base)>350||base.length>6000)return toast('请分段批改，每次不超过 350 词、36 句');
   work={base,parts,assignment,received:0};revisionReport();
   if(!services||!services.review){
    $('aiReport').innerHTML='<p>当前环境无离线模型，请在应用内使用 AI 批改。</p>'+checks(base,assignment);return
   }
   busyAI(true);$('aiReport').innerHTML='<p>正在本机加载模型…</p>'+button('xai-stop','停止批改','link');
   $('aiReport').scrollIntoView({block:'nearest'});
   services.review(++aiJob,JSON.stringify(parts.map(q=>q.raw)));return
 }
 if(!work)return;
 if(a==='xai-apply')work.parts[id].accept=!work.parts[id].accept;
 if(a==='xai-reset')work.parts.forEach(q=>q.accept=false);
 let value=work.base;
 for(let q of work.parts.slice().reverse())if(q.accept&&q.out)value=value.slice(0,q.at)+q.out+value.slice(q.at+q.raw.length);
 work.applying=true;$('draft').value=value;$('draft').dispatchEvent(new Event('input',{bubbles:true}));work.applying=false;showReport()
}
