const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['bank.js','tasks.js'].map(f=>fs.readFileSync(path.join(__dirname,'../app/src/main/assets/',f),'utf8')).join('\n');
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
assert.deepEqual(counts,{v:72,l:24,r:24,w:9,s:12,p:8});
console.log('Validated',Object.keys(bank).length,'items',counts)
