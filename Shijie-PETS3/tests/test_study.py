"""Run python tests/test_study.py after installing Playwright and Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from datetime import date,timedelta
url=(Path(__file__).resolve().parents[1]/'app/src/main/assets/index.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
 p=b.new_page(viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
 p.set_default_timeout(3000)
 errors=[]
 p.on("pageerror",lambda error: errors.append(str(error)))
 p.goto(url)
 def click(name):p.locator('[data-act="'+name+'"]').first.click()
 def ev(expr):return p.evaluate(expr)
 def contains(txt):assert txt in p.locator('body').inner_text(),txt
 def choose(n):
  click('pick:'+str(n));click('submit')
 def placement(n):
  click('intro');click('startp')
  for i in range(8):choose(int(i>=n))
  assert ev('data.place.n')==n
  return ev('data.place.level')
 for n,l in [(0,0),(3,0),(4,1),(6,1),(7,2),(8,2)]:
  assert placement(n)==l
  click('apply:'+str(l))
  assert ev('level')==l
 print('OK placement thresholds and manual levels')
 click('level:0');click('path');click('style:1');click('daily');assert ev('run.ids.length')==6
 assert ev('currentId[0]')=='l' and ev("run.ids.filter(x=>x[0]==='l').length")==3
 click('back');click('path');click('style:2');click('daily');assert ev('run.ids.length')==12
 assert ev('currentId[0]')=='r' and ev("run.ids.filter(x=>x[0]==='r').length")==6
 click('back');click('path');click('style:0')
 assert ev('''() => {
 const saved={...data.plans},l=level;
 for (level=0;level<3;level++)for (data.style=0;data.style<3;data.style++)for (data.size of [0,6,10,15]){
 data.plans={};const ids=plan().ids;
 if(ids.length!==desired() || new Set(ids).size!==ids.length || !ids.every(x=>bank[x].level===level))return false
 }
 data.plans=saved;level=l;data.size=data.style=0;save();return true
 }''')
 print('OK all 36 combinations of learner profile, level and goal')
 click('daily');assert ev('run.ids.length')==8
 wrong=ev('currentId');click('fav:'+wrong);choose(1);contains('已加入错题本');click('next')
 correct=ev('currentId')
 choose(0);click('back');p.reload();contains('2 / 8 题')
 click('level:1');contains('0 / 12 题')
 click('level:2');contains('0 / 16 题')
 click('level:0');contains('2 / 8 题')
 click('tab:2');contains('错题 1');contains('收藏 1')
 click('batchReview');choose(0);click('next');click('finish');contains('错题 0')
 click('review:fav');click('single:'+wrong);click('fav:'+wrong);click('back');contains('收藏 0')
 assert ev('data.stats["'+wrong+'"].due===day(1)')
 ev('data.stats["'+correct+'"].due=day(-1); save()')
 click('review:due');click('single:'+correct);choose(0);click('next');click('finish')
 assert ev('data.stats["'+correct+'"].due===day(3)')
 print('OK review, favorites, spaced schedules, resume after reload')
 click('tab:0');click('daily')
 for i in range(6):choose(0);click('next')
 contains('今日计划已完成');contains('答对 7 题');click('finish');contains('查看结果')
 click('daily');click('retry');choose(0);click('next');click('finish')
 click('tab:3');click('goal');click('goalset:6');click('tab:0');contains('8 / 8 题');click('level:1');contains('0 / 6 题')
 print('OK daily study and changes of goal')
 click('tab:1');click('timed');click('startt')
 assert ev('run.ids.length===10 && new Set(run.ids).size===10')
 choose(0);choose(1);ev('run.end=Date.now()-1; tick()')
 contains('时间到');contains('未答 8 题');click('finish')
 click('timed');click('startt')
 for i in range(10):choose(0)
 contains('答对 10 题');click('finish')
 assert ev('data.best[1]')==10
 click('cat:w');click('single:w1_0')
 p.fill('#draft','Hi Sam! <img src=x onerror=alert(1)>')
 click('back');click('single:w1_0');assert p.locator('#draft').input_value().startswith('Hi Sam!')
 assert p.locator("img").count()==0
 p.fill('#draft','I have an appointment tomorrow.');contains('5 / 100 词')
 for c in p.locator('input').all():c.check()
 click('complete');assert ev("!!data.self.w1_0");p.reload();click('tab:3');click('single:w1_0');contains('5 / 100 词');click('back')
 print('OK timer, timeout, best score, writing and draft recovery')
 click('tab:0');click('cat:s');click('single:s1_0');click('watch');p.wait_for_timeout(1300);click('watch')
 for c in p.locator('input').all():c.check()
 click('complete');assert ev('!!data.self.s1_0')
 click('back');click('cat:l');click('single:l1_0');p.locator('#transcript summary').click();contains('We planned to hold')
 click('speed');assert ev('rate')==1;click('back');click('back')
 print('OK optional speaking timer, transcript and speed')
 for width in [320,360,393,412,768]:
  p.set_viewport_size({'width':width,'height':760})
  for t in range(4):
   click('tab:'+str(t));assert ev('document.documentElement.scrollWidth<=innerWidth'),(width,t)
 for l in range(3):
  click('tab:1');click('level:'+str(l))
  for t in 'vlrws':
   click('cat:'+t);click('single:'+t+str(l)+'_0')
   if t in 'vlr':choose(0);contains('回答正确')
   click('back');click('back')
 assert not errors,errors
 print('OK widths & all 15 learning sections, no uncaught errors')
