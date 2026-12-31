'use strict';
// This is a transparent revision checklist. It does not use the grammar model as a grader.
function revisionMetrics(value,task){
  const raw=value.trim(), parts=segmentsOf(raw).map(p=>p.raw);
  const count=wordCount(raw), target=task&&task.target||0;
  const words=(raw.toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g)||[]);
  const types=new Set(words).size, lines=new Set(parts.map(s=>s.toLowerCase())).size;
  if(count<20||parts.length<2||types<10||lines<2)return {note:'先写至少 20 个英文单词、两个不同的句子，再检查。重复同一句无法可靠评估。'};
  const paragraphs=raw.split(/\n+/).filter(t=>wordCount(t)>=4).length;
  const result=[];
  function add(title,tests,ok){
    const issues=tests.filter(x=>!x[0]).map(x=>x[1]);
    result.push({title,points:2-issues.length,detail:issues.join(' ')||ok});
  }
  const repeated=parts.length-lines;
  add('篇幅与展开',[
    [target?count>=target*.85&&count<=target*1.15:count>=50,
      target?'当前 '+count+' 词，练习建议约 '+target+' 词，允许上下浮动 15%。':'再举一个具体例子，练习写到 50 词以上。'],
    [lines>=(target>=100?5:3)&&!repeated,repeated?'发现重复句，合并重复内容。':'多用一句话解释最重要的细节。']
  ],count+' 词，'+lines+' 个不同句子。');
  const short=target&&target<=60;
  const links=raw.match(/\b(?:but|also|while|whereas|first|next|second|finally|although|because|however|yet|therefore|in contrast|in addition|for example|for instance|as a result|instead|moreover|on the other hand)\b/gi)||[];
  add('结构与衔接',[
    [paragraphs>=(short?1:2),'按意思分段，事实和评论可以分开。'],
    [links.length>0,'检查因果或转折关系，可用 because 或 however。']
  ],paragraphs+' 段，识别到衔接表达 '+links.slice(0,3).join('、')+'。');
  const badStart=parts.findIndex(s=>/^[“"']?[a-z]/.test(s));
  const badEnd=parts.findIndex(s=>!/[.!?]["”']?$/.test(s));
  add('句首与标点',[
    [badStart<0,'检查第 '+(badStart+1)+' 句开头的大写。'],
    [badEnd<0,'检查第 '+(badEnd+1)+' 句末尾的标点。']
  ],'已识别的句子首字母和句末标点未见明显遗漏。');
  const reason=/\b(because|since|due to|reason|as a result of|explain\w*|may|might|perhaps|possibly|led to)\b/i.test(raw);
  const suggestion=/\b(could|should|suggest\w*|advis\w*|recommend\w*|propose\w*|need to|would be better|why not)\b/i.test(raw);
  if(task&&task.chart){
    const source=new Set(task.chart.reduce((a,row)=>a.concat(row.slice(1).map(Number)),[]));
    const figures=[], pattern=/(\d+(?:\.\d+)?)\s*(?:%|per\s*cent\b)/gi;
    let m;while((m=pattern.exec(raw)))figures.push(Number(m[1]));
    const matches=new Set(figures.filter(x=>source.has(x))), other=figures.filter(x=>!source.has(x));
    const comparison=/\b(rose|ris\w+|fell|went|chang\w*|grew|declin\w*|compar\w*|higher|lower|more|less|doubl\w*|drop\w*|increas\w*|decreas\w*|from|while|whereas|than)\b/i.test(raw);
    add('图表证据',[
      [matches.size>=2&&!other.length,other.length?'图中未直接列出 '+other.slice(0,3).join('%、')+'%，如为计算值请核对。':'引用至少两个不同的图中比例，写成数字和 %。'],
      [comparison,'用 rose from … to … 等表达写出变化。']
    ],'识别到图中的比例和比较表达。请亲自核对类别、年份和升降方向。');
    add('原因与建议',[[reason,'说明一种可能的原因。'],[suggestion,'补充一个具体、可行的建议。']],'找到了推测或原因及建议的语言线索。');
  }else{
    const mail=task&&/letter|email|e-mail|write to/i.test(task.prompt||'');
    if(mail){
      add('书信格式',[[/^dear\b|^(?:hi|hello)\b/im.test(raw),'检查收信人的称呼。'],
        [/\b(regards|yours|sincerely|best wishes|best|thanks)\b/i.test(raw),'补充合适的结尾与署名。']],'发现了称呼和结束语。');
    }else{
      add('观点与细节',[[reason||suggestion||/\b(I think|in my view|believe|prefer)\b/i.test(raw),'明确说明想法、原因或建议。'],
        [/\b(for example|such as|for instance|when|last|yesterday|during)\b|\d+/i.test(raw),'补充一个例子、时间或数字。']],'发现了观点或原因及具体细节的线索。');
    }
    const long=parts.findIndex(s=>wordCount(s)>32);
    add('句子可读性',[[long<0,'第 '+(long+1)+' 句超过 32 词，可尝试拆分。'],
      [parts.filter(s=>wordCount(s)>=5).length>=Math.ceil(parts.length/2),'检查短句是否缺少必要成分。']],'句长分布符合本次练习建议。');
  }
  return {count,rows:result,score:result.reduce((n,x)=>n+x.points,0)};
}
function revisionReport(){
  const box=$('fpScore'), draft=$('draft');
  if(!box||!draft)return;
  const task=editor?editor.assignment:bank[currentId]||syllabusBank[currentId];
  const report=revisionMetrics(draft.value,task);
  if(report.note){box.innerHTML='<p>'+report.note+'</p>';return}
  const id=editor?(editor.keyName==='freeEssay'?'free':editor.title):currentId;
  const history=data.revisions||(data.revisions={});
  const old=history[id],delta=old?report.score-old.score:0;
  const baseline=old?'上次 '+old.score+' 分 · '+(delta>0?'提高 '+delta+' 分':delta<0?'减少 '+(-delta)+' 分':'分数相同'):'首次检查';
  const focus=report.rows.find(r=>r.points<2);
  box.innerHTML='<section class="fpScore"><div class="between"><b>改稿练习 '+report.score+' / 10</b><small>'+baseline+'</small></div>'+
    '<p>'+(focus?'先改「'+focus.title+'」'+enc(focus.detail):'请再核对是否切题、事实是否准确，并逐句检查语法。')+'</p>'+
    '<details><summary>展开 5 项检查依据</summary>'+report.rows.map(r=>'<div><b>'+r.title+'　'+r.points+'/2</b><p>'+enc(r.detail)+'</p></div>').join('')+'</details>'+
    '<small>每项两条本地规则，每条 1 分。只查表面线索，不评内容正误或实际语法水平，不能换算为考试成绩。</small></section>';
  history[id]={score:report.score,date:day()};save();
}
