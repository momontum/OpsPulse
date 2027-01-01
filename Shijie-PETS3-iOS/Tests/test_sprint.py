"""PETS-3 training calendar, listening recall, pronunciation practice and transparent revision feedback."""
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
    p.add_init_script("""window.Pets={record(){audioEvent("recording","")},endRecord(){audioEvent("ready","")},silence(){},clearAudio(){},speak(text,speed){window.heard=[text,speed]},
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
    check('home')
    tap('fpOpen')
    assert ev('!data.examDay && !data.practiceUntil')
    tap('fpStart')
    assert ev('data.practiceUntil===day(30)&&!data.examDay&&document.querySelectorAll(".fpDay").length===30')
    assert ev('document.querySelectorAll(".fpMock").length===6')
    assert ev('document.querySelectorAll(".fpTasks button").length===3')
    first=ev('stablePlan(data.practiceUntil,30)')
    check('calendar')
    tap('fpPreview:27');assert '100 分钟' in p.locator('.sheet').inner_text();tap('close')
    tap('level:2');tap('level:0')
    assert first==ev('stablePlan(data.practiceUntil,30)')
    tap('fpPairs')
    assert p.locator('.fpChoices button').count()==2
    tap('fpPick:0');assert not ev('!!contrast.done')
    tap('fpHear')
    assert ev('heard[0]===soundPairs[contrast.i][contrast.key]')
    tap('fpPick:'+str(ev('contrast.key')))
    check('pair')
    assert ev('data.contrasts[contrast.i].right')
    tap('record')
    ev("""()=>{window.series=Array.from({length:65},(_,i)=>[(i+1)*100,i<6||i>=58||i>=28&&i<40?-65:-10]);voiceEnvelope(series)}""")
    tap('stopRecord')
    assert ev("voiceStats(series).pauses===1 && voiceStats(series).peak===1200")
    assert ev("!!voiceStats(series.map(([i])=>[i,-91])).note && !!voiceStats([]).note && !!voiceStats(series.map(([i])=>[i,-12])).note")
    assert '长停顿 1 次' in p.locator('#voiceNotes').inner_text()
    check('meter')
    tap('record');ev('voiceEnvelope(series)');tap('stopRecord')
    assert '上次' in p.locator('#voiceNotes').inner_text()
    assert not ev("localStorage.mock.includes('bins')||localStorage.mock.includes('peak')")
    tap('fpNext');assert not ev("!!priorTake")
    tap('back')
    assert ev("route==='sprint'&&!nav.hidden")
    tap('fpListen');tap('linePlay')
    ref=ev('dictation.refs[0]');sentence=ev('dictation.lines[0]')
    assert sentence and sentence==ev('sourceLine(dictation.refs[0])')
    p.fill('#heard','wrong <img>');tap('lineCheck');check('miss')
    assert ev("listenToday().length===1 && !listeningDue().length")
    tap('lineFocus');assert ev("heard[1]===.8")
    p.fill('#heard',sentence);tap('lineCheck')
    assert ev("Object.values(data.relisten)[0].due===day(1)")
    tap('close');p.reload();tap('fpBook')
    assert sentence not in p.locator('.sheet').inner_text()
    tap('fpLine:'+ref);tap('lineShow');tap('close')
    ev("""()=>{window.Real=Date;
      window.advance=offset=>{const now=new Real();now.setDate(now.getDate()+offset);window.Date=class extends Real{
         constructor(...args){super(...(args.length?args:[now.getTime()]))}static now(){return now.getTime()}
      };render()};advance(1)}""")
    tap('fpBook');tap('fpLine:'+ref)
    tap('linePlay');p.fill('#heard',sentence);tap('lineCheck')
    assert ev("Object.values(data.relisten)[0].due===day(3)")
    tap('close');ev('advance(4)');tap('fpBook');tap('fpLine:'+ref);tap('linePlay')
    p.fill('#heard',sentence);tap('lineCheck');tap('close')
    assert ev("Object.keys(data.relisten).length===0")
    tap('fpOpen');tap('fpWrite')
    p.fill('#draft','Short.');tap('fpGrade')
    assert '20' in p.locator('#fpScore').inner_text()
    p.fill('#draft','The report describes an interesting change in how people use the town library in recent years. A large group went there for the books.')
    tap('fpGrade')
    assert ev("!!document.querySelector('.fpScore')")
    p.fill('#draft',ev('syllabusBank[currentId].model'))
    assert not p.locator('.fpScore').count()
    tap('fpGrade');assert '上次' in p.locator('#fpScore').inner_text()
    p.locator('.fpScore summary').click();check('grade')
    assert ev("""()=>{let q=syllabusBank[currentId],r=revisionMetrics(q.model+' It rose to 99%.',q);
      return r.rows.length===5&&r.rows[3].points<2&&r.rows[3].detail.includes("99%")}""")
    tap('back');tap('examDate');p.fill('#examDate',ev('day(27)'));tap('setDate')
    assert ev("sprintClock().left===27&&!data.practiceUntil")
    tap('fpTask:0');tap('xbegin:0')
    ev("()=>{session.picks[0]='?';handIn();leaveDesk()}")
    assert ev("stablePlan(data.examDay,27).complete")
    ev("advance(5)")
    assert ev("stablePlan(data.examDay,26).tasks[0].type==='review'")
    tap('fpTask:0');assert ev("desk==='summary'");tap('back')
    for size in (320,390,768,1024):
        p.set_viewport_size({'width':size,'height':810})
        check('schedule'+str(size))
    ev("""()=>{
      for(let l=0;l<3;l++){
        level=l;
        for(let n=30;n>=1;n--){
          advance(31-n);
          const p=stablePlan(data.examDay,n);
          if(!p.tasks.every(t=>sprintTask(t,n).length===3&&(!t.id||syllabusBank[t.id].level===l))) throw Error('task');
          if(document.documentElement.scrollWidth>innerWidth+1)throw Error('overflow');
        }
      }
      advance(31)
    }""")
    assert ev("!document.querySelector('.fpTasks')&&page.innerText.includes('今天考试')")
    assert not errors,errors
    print('PASS', 'Apple' if apple else 'Android', '90 daily schedules, dictation spacing, revision, sound contrasts and synthetic amplitude fixtures')
    b.close()
