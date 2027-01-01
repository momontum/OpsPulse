'use strict';
const path = require('path'), fs = require('fs'), assert = require('assert');
const web = fs.existsSync(path.join(__dirname,'../Web')) ? '../Web':'../app/src/main/assets';
const source = fs.readFileSync(path.join(__dirname,web,'syllabus-bank.js'),'utf8');
const [bank,types,themes]=require('vm').runInNewContext(source+'\n;[syllabusBank,syllabusTypes,syllabusThemes]');
const tasks=Object.values(bank);
let total=0;
for(const t of tasks){
 const n=types[t.kind][3];total+=n;
 const check=(ok,label)=>assert(ok,t.id+' / '+label);
 if(t.questions){
  check(t.questions.length===n,'count');
  if(t.pool){
   check(t.pool.length===(t.kind===3?7:15),'pool');
   check(new Set(t.pool).size===t.pool.length,'unique options');
   check(new Set(t.questions.map(q=>q.answer)).size===n,'unique keys');
  }
  for(const q of t.questions){
   check(q.prompt && q.why && q.answer,'text');
   if(t.kind===1)check(/^[a-z0-9]+$/i.test(q.answer),'one word');
   else check((q.options||t.pool).includes(q.answer),'answer');
   if(q.options)check(q.options.length===4&&new Set(q.options).size===4,'choices');
  }
 }else{
   check(t.model&&t.prompt&&t.list.length===3,'self assessment');
   if(t.kind===5){
     check(t.model.trim().split(/\s+/).length>=95,'sample');
     for(const column of [1,2])check(t.chart.reduce((sum,r)=>sum+r[column],0)===100,'chart');
   }
 }
}
console.log(themes.length+' themes, '+tasks.length+' tasks, '+total+' items');
assert.equal(tasks.length,81);
assert.equal(total,297);
for(let level=0;level<3;level++)for(let kind=0;kind<9;kind++)
 assert.equal(tasks.filter(t=>t.level===level&&t.kind===kind).length,3);
