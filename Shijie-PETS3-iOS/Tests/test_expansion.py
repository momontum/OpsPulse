"""Regression checks for filters, stable old IDs, retakes and isolated review."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
ios=(root/'Web').exists()
url=(root/('Web' if ios else 'app/src/main/assets')/'index.html').as_uri()
with sync_playwright() as pw:
    kind=pw.webkit if ios else pw.chromium
    browser=kind.launch(executable_path=os.environ.get('WEBKIT' if ios else 'CHROMIUM') or None)
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    e=p.evaluate
    def go(a):
        p.locator('[data-act="'+a+'"]').first.evaluate('b=>b.click()')
    def fit():
        assert e('document.documentElement.scrollWidth<=innerWidth+1')
    def capture(n):
        if os.getenv('SCREENS'):p.screenshot(path=os.path.join(os.environ['SCREENS'],n+'.png'))
    e("""() => {data.fav.v0_1=1;data.drafts.w1_0='Prior work';beginPaper(0);session.picks[0]=getPaper().questions[0].answer;save()}""")
    old=e('session.deadline')
    p.reload()
    go('tab:1');go('cat:v');go('filterMode:star')
    assert p.locator('#bankList .row').count()==1
    go('filterMode:all')
    p.select_option('#topicPick',label='出行交通')
    assert p.locator('#bankList .row').count()==8
    p.fill('#findItem','车站')
    assert p.locator('#bankList .row').count()==1
    go('batch:v');assert e('run.ids.length===1 && bank[currentId].word==="station"')
    go('pick:1');go('submit');go('back');go('filterMode:wrong')
    assert p.locator('#bankList .row').count()==1
    p.fill('#findItem','<img>');go('resetFilters');assert p.locator('#bankList .row').count()==120
    go('back');go('level:2');go('cat:g');go('batch:g')
    assert e('run.ids.every(k=>bank[k].type==="g")')
    go('back');go('back');go('cat:v');p.select_option('#topicPick',label='科技媒体')
    capture('library')
    go('tab:4');capture('forecast')
    go('xfilter:forecast');assert p.locator('.paperCard').count()==4
    go('xfilter:active');go('xopen:0')
    assert e('session.deadline')==old and e("data.drafts.w1_0==='Prior work'")
    go('back');go('xfilter:all')
    for idx in range(2,6):
        go('xopen:'+str(idx));go('xbegin:'+str(idx))
        e("""() => {getPaper().questions.forEach((q,i)=>{if(![0,20,27,42,51].includes(i))session.picks[i]=q.answer.split('/')[0]});session.picks[0]='wrong';handIn()}""")
        before=e('JSON.stringify([session,data.records])')
        go('xredo');assert e('redo.ids.length===5')
        for n in range(5):
            fit()
            idx2=e('redo.ids[redo.pos]')
            q=e('getPaper().questions[redo.ids[redo.pos]]')
            if q['options']:go('xredoPick:'+str(q['options'].index(q['answer'])))
            else:
                p.fill('#redoText',q['answer'].split('/')[0].upper())
                go('xredoCheck')
            assert e('redo.correct')==n+1
            go('xredoNext')
        go('xreturn')
        assert e('JSON.stringify([session,data.records])')==before
        go('back')
    go('xfilter:done');assert p.locator('.paperCard').count()==4
    for w in [320,375,430,768,1194]:
        p.set_viewport_size(dict(width=w,height=810));fit()
        go('tab:1');go('cat:g');fit();go('back');go('tab:4');fit()
    assert not errors,errors
    print('OK 1.2 filters, 1.1.1 progress fields, 4 prediction papers, 20 retries, immutable original scores')
    browser.close()
