"""Exercise the real client, including saved state, spacing and original drills."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

root=Path(__file__).resolve().parents[1]
apple=(root/'Web').exists()
web=root/('Web' if apple else 'app/src/main/assets')
with sync_playwright() as pw:
    b=(pw.webkit if apple else pw.chromium).launch(executable_path=os.getenv('WEBKIT' if apple else 'CHROMIUM'))
    p=b.new_page(viewport={'width':390,'height':844},timezone_id='Asia/Shanghai',is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(5000)
    p.add_init_script("""window.Pets={silence(){},clearAudio(){},speak(text,speed){window.heard=[text,speed]},
        load(){return localStorage.getItem('mock')},save(v){localStorage.setItem('mock',v)}};""")
    p.goto((web/'index.html').as_uri())
    ev=p.evaluate
    def tap(a):
        p.locator('button[data-act="'+a+'"]').first.click()
        assert not errors, errors
    def check(label):
        assert ev("document.documentElement.scrollWidth<=innerWidth+1"),label
        if os.getenv('SCREENS'):
            p.screenshot(path=os.path.join(os.environ['SCREENS'],('i' if apple else 'a')+label+'.png'))
    assert ev("""()=>{
      const rows=coachBank.flatMap(g=>g[2]);
      return coachBank.length===10&&coachBank.every(g=>g[2].length===6)&&
      new Set(rows.map(q=>q[0])).size===60&&coachBank.every((g,s)=>g[2].every(q=>q.every(x=>x.trim())&&
      (coachKind(s)===1?q.length===4:q.length===6&&new Set(q.slice(2,5)).size===3)));
    }""")
    check('home')
    tap('ctHome');check('hub')
    tap('ctStart');check('listen')
    assert not ev('page.innerText.includes(coachBank[0][2][0][0])')
    tap('ctPick:2');tap('ctCheck')
    assert not ev('!!data.coach.active.items[0].done')
    tap('ctSpeed');tap('ctPlay')
    assert ev('heard[1]===.9 && heard[0]===coachBank[0][2][0][0]')
    tap('ctUnsure')
    saved=ev('data.coach.active')
    p.reload();tap('level:2');tap('ctHome');tap('ctResume')
    assert ev('data.coach.active')==saved
    tap('ctCheck');check('feedback')
    assert ev("coachSkill(0).status==='unsure' && coachSkill(0).due===day(1)")
    ev("act('ctCheck')");assert ev('coachSkill(0).count')==1
    tap('ctNext');tap('ctHelp');tap('ctAid')
    assert ev('page.innerText.includes(coachBank[1][2][0][0])')
    tap('ctPick:2');tap('ctCheck');tap('ctNext')
    tap('ctPlay');p.fill('#ctWord',' TWELVE ')
    tap('back');tap('ctResume');assert p.input_value('#ctWord')==' TWELVE '
    tap('ctCheck');tap('ctNext')
    tap('ctPlay');p.fill('#ctWord','<img src="" onerror="void 0">')
    tap('ctCheck')
    assert not p.locator('.ctFeedback img').count()
    tap('ctNext');check('read')
    ev("""()=>{for(let i=4;i<10;i++){act('ctPick','2');act('ctCheck');act('ctNext')}}""")
    assert ev('data.coach.last.sure===7 && data.coach.last.ok===9 && !coachDue().length')
    check('result')
    tap('ctLook');check('review')
    tap('back')
    for size in (320,768,1024):
        p.set_viewport_size({'width':size,'height':840})
        check('result'+str(size))
        tap('back');check('home'+str(size));tap('ctHome')
    ev("""()=>{
      window.setDay=(()=>{const Real=Date;return i=>{const d=new Real(2026,11,30+i,12);window.Date=class extends Real{constructor(...x){super(...(x.length?x:[d.getTime()]))}static now(){return d.getTime()}}}})();
      setDay(0); for(const r of Object.values(data.coach.skills)){r.date=day();r.due=day(1)}
      window.solve=()=>{const a=data.coach.active;while(data.coach.active){
        const t=a.items[a.i];if(coachKind(t.s)<2)act('ctPlay');
        if(t.order.length)act('ctPick','2');else{const w=$('ctWord');w.value=coachKeys(t)[0];w.oninput({target:w})}
        act('ctCheck');if(!t.done)throw Error('answer rejected');act('ctNext')
      }};
      setDay(1);render()
    }""")
    tap('ctStart')
    assert ev("data.coach.active.items.every(t=>t.n===1)")
    ev('solve()')
    assert ev("coachSkill(0).step===1 && coachSkill(0).due===day(3) && data.coach.first.sure===7")
    ev("setDay(2);render();act('ctAdd','1');solve()")
    assert ev("coachSkill(2).step===1 && coachSkill(2).due===day(2)")
    ev('setDay(4);render();act("ctStart");solve()')
    assert ev("coachSkill(2).step===2 && coachSkill(2).due===day(7)")
    ev('setDay(11);render();act("ctStart");solve()')
    assert ev("coachIds.every(s=>coachSkill(s).step===3 && !coachSkill(s).due)")
    ev("""()=>{
      setDay(12);render();act('ctAdd','0');act('ctPlay');act('ctPick','4');act('ctCheck');act('ctNext');solve()
    }""")
    assert ev("coachSkill(0).step===0 && coachSkill(0).due===day(1) && coachSkill(1).step===3")
    ev("""()=>{
      for(let i=13;i<16;i++){setDay(i);for(let k=0;k<5;k++){act('ctAdd',String(k));solve()}}
      if(!coachIds.every(s=>coachSkill(s).count>=6))throw Error('missing variant');
      act('ctKind','5')
    }""")
    assert ev("run.mode==='syllabus' && syllabusBank[currentId].kind===5")
    tap('back')
    ev("""()=>{beginPaper(0);getPaper().questions.forEach((q,i)=>{if(i!==27)session.picks[i]=i===26?'?':q.answer.split('/')[0]});
      session.flags[25]=true;handIn()}""")
    original=ev('data.papers[0]')
    tap('ctHome')
    assert ev("coachEvidence().rows[2].blank===1 && coachEvidence().rows[2].wrong===1 && coachEvidence().rows[2].evidence.includes('标记答对 1')")
    assert ev("document.querySelector('.ctRows b').textContent==='阅读理解'")
    tap('ctPaper:0')
    assert ev("data.papers[0]")==original
    assert not errors,errors
    print('PASS', 'Apple WebKit' if apple else 'Android Chromium', '60 variants, help, uncertainty, restore, spacing, transfer, exam evidence')
    b.close()
