const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['bank.js','tasks.js','practice.js','exam-bank.js','forecast.js'].map(f=>fs.readFileSync(path.join(__dirname,'../app/src/main/assets/',f),'utf8')).join('\n');
const bank=vm.runInNewContext(source+'\nbank');
const counts={};
for(const [id,q] of Object.entries(bank)){
 const loc=key=>id+': '+key;
 counts[q.type]=(counts[q.type]||0)+1;
 for(const key of ['title','prompt',...(q.options?['why']:['hint','model']),...(['l','r'].includes(q.type)?['passage','hint']:[])])assert(q[key]&&q[key].trim(),loc(key));
 if(q.options){
   assert.equal(q.options.length,4,id);assert.equal(new Set(q.options).size,4,id);assert(q.options.every(Boolean),id);
   assert(q.options[q.answer],id);
 }else{
   const words=q.model.match(/[a-z]+(?:[’'-][a-z]+)*/ig).length;
   assert.equal(q.list.length,3,id);if(q.type==='w')assert(Math.abs(q.target-words)<q.target*0.2,loc(words))
 }
 if(q.type==='v'&&q.level!==0)assert.equal(q.prompt.replace('_____',q.options[q.answer]).toLowerCase(),q.ex.toLowerCase(),id);
}
assert.deepEqual(counts,{v:360,l:60,r:60,w:21,s:48,p:8,g:48});
console.log('Validated',Object.keys(bank).length,'items',counts)
const {exams,topics,items}=vm.runInNewContext(source+'\n;({exams,topics,items})');
assert.equal(exams.length,6);
assert.equal(topics.length,12);
assert.equal(new Set(items(null,'v').map(q=>q.word.toLowerCase())).size,360);
for(let level=0;level<3;level++){
 assert.equal(items(level).length,199);
 for(const tag of topics)assert.equal(items(level,'v').filter(q=>q.topic===tag).length,8);
}
const texts=new Set(),essays=new Set(),stems=new Set();
for(const [i,t] of exams.entries()){
 assert.equal(Boolean(t.forecast),i>=2);
 assert.equal(t.questions.length,55);
 assert.equal(t.groups.map(g=>g.count).join('/'),'4/4/4/4/4/5/5/5/5/5/10');
 for(const [index,g] of t.groups.entries()){
  assert(g.text.length>60&&g.text.length<3500);
  assert(!texts.has(g.text),g.title);texts.add(g.text);
  const qs=t.questions.slice(g.start,g.start+g.count);
  const size=index===5?0:index===9?7:index===10?15:4;
  for(const q of qs){
   assert(q.answer&&q.why&&q.prompt&&q.group===index);
   assert.equal(new Set(q.options||[]).size,size);
   if(q.options)assert.equal(q.options.filter(x=>x===q.answer).length,1);
   if(index<9){assert(!stems.has(q.prompt),q.prompt);stems.add(q.prompt)}
  }
  if(g.pool)assert.equal(new Set(qs.map(q=>q.answer)).size,g.count);
  if(index===10)assert.equal((g.text.match(/\[\d+\]/g)||[]).join(''),'[46][47][48][49][50][51][52][53][54][55]');
 }
 assert(!essays.has(t.essay.prompt));essays.add(t.essay.prompt);
 assert(t.essay.model.trim().split(/\s+/).length>=100);
 for(let k of [1,2])assert.equal(t.essay.chart.reduce((s,row)=>s+row[k],0),100);
}
console.log('Validated',texts.size,'distinct passages,',essays.size,'essays and',exams.length*55,'objective items');
require('./check_syllabus.js');
