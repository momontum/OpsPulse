"""Run against the packaged web client on both Android and Apple engines."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
apple=(root/'Web').exists()
web=root/('Web' if apple else 'app/src/main/assets')
with sync_playwright() as pw:
    engine=pw.webkit if apple else pw.chromium
    b=engine.launch(executable_path=os.getenv('WEBKIT' if apple else 'CHROMIUM'))
    p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,timezone_id='Asia/Shanghai')
    errors=[]
    p.on('pageerror',lambda error: errors.append(str(error)))
    p.set_default_timeout(10000)
    p.goto((web/'index.html').as_uri())
    ev=p.evaluate
    def tap(action):
        p.locator('button[data-act="'+action+'"]').first.click()
        assert not errors,errors
    def capture(label):
        assert ev("document.documentElement.scrollWidth<=innerWidth+1"),label
        if os.getenv('SCREENS'):
            p.screenshot(path=os.path.join(os.environ['SCREENS'],('i' if apple else 'a')+label+'.png'))
    assert ev('syllabusPlan().length===3 && Object.keys(syllabusBank).length===81')
    capture('home')
    tap('syHome')
    capture('plan')
    p.evaluate('window.scrollTo(0,500)')
    capture('skills')
    plan=ev('syllabusPlan()')
    tap('level:2')
    assert ev('syllabusPlan().every(id=>syllabusBank[id].level===2)')
    tap('level:0')
    assert plan==ev('syllabusPlan()')
    tap('syKind:1')
    tap('syOpen:books_1')
    capture('listen')
    tap('dictate:item')
    assert ev('dictation.lines.length>1')
    tap('close')
    p.locator('[data-sy="0"]').fill('wrong')
    tap('back')
    p.reload()
    assert plan==ev('syllabusPlan()')
    tap('tab:1')
    tap('syHome')
    tap('syKind:1')
    tap('syOpen:books_1')
    assert p.locator('[data-sy="0"]').input_value()=='wrong'
    for index,value in enumerate(['twelve','Pencil','30','GARDEN'],1):
        p.locator('[data-sy="'+str(index)+'"]').fill(value)
    tap('syCheck')
    assert ev('syllabusWrong(currentId)===1')
    capture('result')
    tap('syErrors')
    assert p.locator('[data-sy]').count()==1
    p.locator('[data-sy="0"]').fill('friday')
    tap('syCheck')
    assert ev('syllabusWrong(currentId)===0')
    tap('back')
    tap('back')
    tap('syKind:4')
    tap('syOpen:books_4')
    for index in (0,1):
        p.locator('[data-sy="'+str(index)+'"]').select_option('build')
    assert '重复' in p.inner_text('#syStatus')
    assert p.locator('[data-act=syCheck]').is_disabled()
    capture('cloze')
    tap('back')
    tap('back')
    tap('syKind:5')
    tap('syOpen:books_5')
    capture('essay')
    p.fill('#draft','Our chart shows two years of changes.')
    tap('xai-run')
    assert p.locator('.writingTips').count()==1
    tap('back')
    tap('tab:3')
    tap('single:books_5')
    assert p.input_value('#draft').startswith('Our chart')
    tap('back')
    tap('tab:0')
    print('OK new daily queue, navigation, persistence, listening, wrong-only retry and writing assistance')
    assert ev("""() => {
       const savedLevel=level, savedDate=window.Date, before=data;
       try {
         for(let l=0;l<3;l++){
           level=l;
           const seen=new Set();
           data={self:{}};
           for(let i=0;i<12;i++){
             const now=new savedDate(2027,0,i+1,12).getTime();
             window.Date=class extends savedDate {
               constructor(...args) { super(...(args.length?args:[now])) }
               static now(){return now}
             };
             const ids=syllabusPlan();
             if(ids.length!==3 || ids.some(id=>syllabusBank[id].level!==level))return false;
             const kinds=ids.map(id=>syllabusBank[id].kind);
             if(kinds[0]>1||kinds[1]<2||kinds[1]>4||kinds[2]<5)return false;
             ids.forEach(id=>seen.add(id));
           }
           if(seen.size!==27)return false;
         }
         data={self:{},outline:{books_1:{date:day(-1),right:2}}};
         level=0;
         if(syllabusPick(1,2)!=='books_1')return false;
         data.outline.bus_1={draft:['a']};
         return syllabusPick(1,2)==='bus_1';
       } finally {window.Date=savedDate;level=savedLevel;data=before;save()}
    }""")
    for width,height in [(320,640),(390,844),(768,1024),(1024,768)]:
        p.set_viewport_size({'width':width,'height':height})
        tap('syHome')
        capture('plan'+str(width))
        tap('syKind:3')
        tap('syOpen:bus_3')
        capture('match'+str(width))
        tap('back')
        tap('tab:0')
        capture('home'+str(width))
    count=ev("""() => {
      let count=0;
      for(const t of Object.values(syllabusBank)){
        level=t.level;route='syllabus';
        syllabusOpen(t.id,t.questions?'all':'');
        if(t.questions){
          t.questions.forEach((q,i)=>{
            if(q.options) act('syPick', i+'-'+q.options.indexOf(q.answer));
            else syllabusSet(i,q.answer);
          });
          act('syCheck');
          if(syllabusWrong(t.id)||syllabusDone(t.id)!==day())throw Error(t.id);
          count+=t.questions.length;
        }else{
          if(t.type==='w'){
             $('draft').value=t.model;
             $('draft').dispatchEvent(new Event('input'));
          } else oralTime=30;
          document.querySelectorAll('.check input').forEach(el=>el.checked=true);
          act('complete');
          if(!data.self[t.id])throw Error(t.id);
          count++;
        }
      }
      return count;
    }""")
    assert count==297 and not errors,(count,errors)
    assert ev('syllabusSummary().finished===3')
    tap('tab:0')
    tap('report')
    assert '12 / 12' in p.inner_text('.syNumbers')
    print('OK 297 items, all nine task types, reports, 320 to 1024 px')
    b.close()
