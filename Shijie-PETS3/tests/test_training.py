"""Protect the daily queue, dictation, expiry date and separate mock corrections."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

assets = Path(__file__).resolve().parents[1] / 'app/src/main/assets'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.add_init_script("""window.Pets={
        load:()=>localStorage.state||'', save:raw=>localStorage.state=raw,
        speak:(t,r)=>window.heardLine=[t,r], silence:()=>{}, clearAudio:()=>{}
    }""")
    page.goto((assets / 'index.html').as_uri())
    evaluate = page.evaluate

    def tap(action):
        page.locator('button[data-act="' + action + '"]').first.click()

    def capture(name):
        assert evaluate('document.documentElement.scrollWidth<=innerWidth+1'), name
        if os.getenv('SCREENS'):
            page.screenshot(path=os.path.join(os.environ['SCREENS'], name + '.png'))

    assert not evaluate('storageError')
    assert evaluate("""() => {
        const original = [level,data.style,data.size];
        for (level=0;level<3;level++) {
            for (data.style=0;data.style<4;data.style++) {
                for (data.size of [0,6,10,15]) {
                    const ids = dailyQuestions();
                    if (new Set(ids).size !== desired() || ids.length !== desired()) return false;
                    if (ids.some(k=>bank[k].level!==level)) return false;
                    if ([0,3].includes(data.style) &&
                        !studyAreas.every(t=>ids.some(k=>bank[k].type===t))) return false;
                }
            }
        }
        [level,data.style,data.size]=original;
        return true;
    }""")
    tap('examDate')
    page.fill('#examDate', evaluate('day(-1)'))
    tap('setDate')
    assert page.locator('#dateError').inner_text()
    page.fill('#examDate', evaluate('day(26)'))
    tap('setDate')
    page.reload()
    assert '距考试 26 天' in page.inner_text('body')
    evaluate("""() => {
       items(level,'g').slice(0,5).forEach(q=>recordAnswer(q, 1));
       items(level,'r').slice(0,8).forEach(q=>recordAnswer(q, 0));
       for (let i=1; i<=6; i++) data.history[day(-i)]=i*2;
       save();
    }""")
    tap('path')
    tap('style:3')
    assert evaluate("plan().ids.filter(k=>bank[k].type==='g').length>=4")
    capture('home')
    tap('report')
    assert page.locator('.focusRow').count()==4
    assert '建议先练语法' in page.inner_text('body')
    capture('report')
    tap('focus:g')
    assert evaluate("run.ids.length===6 && run.ids.slice(0,5).every(k=>data.stats[k].wrong)")
    tap('back')
    tap('back')
    tap('examDate')
    tap('clearDate')
    assert not evaluate("Boolean(data.examDay)")
    print('OK 48 study settings, date validation and targeted practice')

    tap('cat:l')
    tap('single:l0_0')
    tap('dictate:item')
    tap('linePlay')
    assert evaluate('heardLine[0]===dictation.lines[0]')
    tap('lineRate')
    assert evaluate('heardLine[1]===0.9')
    page.fill('#heard', 'Our trip was <img src=x>')
    tap('lineCheck')
    assert not page.locator('#comparison img').count()
    capture('listening')
    tap('lineMove:1')
    assert page.input_value('#heard')==''
    tap('lineMove:-1')
    assert page.input_value('#heard').endswith('<img src=x>')
    page.fill('#heard', evaluate('dictation.lines[0].toUpperCase()'))
    tap('lineCheck')
    assert '单词和顺序都正确' in page.inner_text('#comparison')
    assert evaluate("""() => {
        const diff = lineMatch('See you at school.', 'See at school today!');
        const lines=studySentences('Dr. Bell pays 2.50 pounds. What next?');
        return diff.missing.join()==='you' && diff.extra.join()==='today' && lines.length===2;
    }""")
    tap('close')
    tap('back')
    tap('back')
    print('OK dictation controls, draft, word differences, safe output')

    tap('tab:4')
    tap('xopen:2')
    tap('xbegin:2')
    tap('paperSpeed')
    tap('xplay')
    assert evaluate('heardLine[1]===1.2')
    tap('xflag:0')
    tap('back')
    tap('tab:0')
    capture('active')
    tap('xopen:2')
    evaluate("""() => {
        getPaper().questions.forEach((q,i)=>{
            if (![20,28,41,46].includes(i)) session.picks[i]=q.answer.split('/')[0];
        });
        session.picks[1]='incorrect';
        handIn();
    }""")
    initial = evaluate('JSON.stringify([session,data.records])')
    capture('skills')
    tap('xskill:1')
    assert evaluate('redo.ids.length===1 && redo.ids[0]===20')
    page.fill('#redoText',evaluate('getPaper().questions[20].answer.split("/")[0]'))
    tap('xredoCheck')
    page.reload()
    tap('tab:2')
    page.locator('.paperReview summary').click()
    capture('review')
    tap('xopen:2')
    assert evaluate('JSON.stringify([session,data.records])')==initial
    assert page.locator('button[data-act=xpending]').inner_text().find('4 题')!=-1
    assert page.locator('button[data-act="xskill:1"]').is_disabled()
    tap('xmarked')
    assert evaluate('redo.ids.join()==="0"')
    tap('dictate:0')
    tap('linePlay')
    assert evaluate('heardLine[0]===dictation.lines[0] && heardLine[1]===1.2')
    tap('close')
    tap('back')
    tap('xpending')
    assert evaluate('redo.ids.join()==="1,28,41,46"')
    tap('back')
    tap('xagain')
    tap('xbegin:2')
    assert evaluate('!data.corrections[2]')
    evaluate("""() => {
        session.start=Date.now()-93000000;
        session.deadline=session.start+6000000;
        session.picks[0]='any';
        save();
    }""")
    previous = evaluate('data.history[day(0,new Date(session.deadline))]||0')
    page.reload()
    page.reload()
    assert evaluate('data.records[2].length===2 && data.papers[2].submitted===data.papers[2].deadline')
    assert evaluate('data.history[data.records[2][1].date]')==previous+1
    print('OK timer, tagged and partial retries, immutable results, offline expiry deduplication')
    for width in [320,360,412,768]:
        page.set_viewport_size({'width':width,'height':810})
        tap('tab:3')
        tap('report')
        capture('stats'+str(width))
        tap('xopen:2')
        capture('recap'+str(width))
        tap('back')
        tap('back')
        tap('tab:0')
        capture('front'+str(width))
    assert not errors, errors
    print('OK report drilldown and phone layouts')
    evaluate("localStorage.state='{broken'")
    page.reload()
    assert evaluate("storageError")
    tap('level:1')
    assert evaluate("localStorage.state==='{broken'")
    assert not errors, errors
    print('OK first launch and invalid local records preserved')
    browser.close()
