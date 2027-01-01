"""Render every item, test all objective answers and check for overflow on small screens."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
url=(Path(__file__).resolve().parents[1]/'app/src/main/assets/index.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
 p=b.new_page(viewport={'width':320,'height':690},is_mobile=True,has_touch=True)
 p.on('pageerror',lambda err:print('Uncaught',err))
 p.goto(url)
 results=p.evaluate('''()=>{
 const assert=(x,m)=>{if(!x)throw new Error(m)};
 let choices=0,written=0,speech=0,placement=0;
 for(const q of Object.values(bank)){
  if(q.level>=0)level=q.level;
  if(q.options){
   if(q.type==='p'){
    start('test',[q]);act('pick',q.answer);act('submit');
    assert(data.place.n==1&&page.innerText.includes('建议从初级开始'),q.id);
    page.querySelector('details').open=true;
    assert(page.innerText.includes(q.why),q.id+' missing test solution');
    placement++;
   }else{
    for (let i=0;i<4;i++){
     start('single',[q]);
     if (q.type==='l') {
       document.querySelector('#transcript').open=true;
       assert(page.innerText.includes(q.passage),q.id);
     }
     const options=[...document.querySelectorAll('.option')];
     assert(options.length===4 && new Set(options.map(o=>o.dataset.act)).size===4,q.id+' options');
     const target=document.querySelector('[data-act="pick:'+i+'"]');
     assert(target.innerText.includes(q.options[i]),q.id+' answer text');
     target.click();document.querySelector('[data-act="submit"]').click();
     assert(document.querySelector('.correct').innerText.includes(q.options[q.answer]),q.id+' correct');
     assert((i===q.answer)===!score(q).wrong,q.id+' grade');
     assert(document.querySelector('#feedback').textContent.includes(q.why.split('\\n')[0]),q.id+' solution');
     assert(document.documentElement.scrollWidth<=innerWidth,q.id+' width');
     choices++;
    }
   }
  }else{
    start('single',[q]);
    document.querySelector('.example').open=true;
    assert(document.querySelector('.example .passage').textContent===q.model,q.id+' model');
    assert(document.querySelectorAll('label').length===3,q.id+' checklist');
    assert(document.documentElement.scrollWidth<=innerWidth,q.id+' width');
    if(q.type==='w')written++;else speech++;
  }
 }
 return {choices,written,speech,placement}
 }''')
 print(results)
 assert results==dict(choices=2112,written=21,speech=48,placement=8)
