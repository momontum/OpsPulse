"""Exercise the iOS-specific JS interface and adaptive layouts under WebKit.
Tests use a mock message receiver. Hardware and the Objective-C host require Xcode.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[1]/'Web/index.html').as_uri()
seed="""window.shijieSeed={state:JSON.stringify({level:1,freeEssay:'This chart show the changes.'}),cached:['201909']};
window.testMessages=[];
window.webkit={messageHandlers:{study:{postMessage:o=>testMessages.push(o)}}};"""
def go(p,action):
    p.locator('[data-act="'+action+'"]').first.evaluate("el=>el.click()")

def fit(p,mode):
    p.wait_for_function("document.documentElement.clientWidth===window.innerWidth")
    layout=p.evaluate("""() => [window.innerWidth,document.documentElement.scrollWidth,
      [...document.querySelectorAll("main button,main textarea,main select")].filter(el=>{
        if(el.closest('details:not([open])'))return false;
        const b=el.getBoundingClientRect();
        return b.width && (b.left< -2||b.right>window.innerWidth+2);
      }).map(x=>x.dataset.act||x.id)]""")
    assert layout[1]<=layout[0] and not layout[2],(mode,layout)

def panels(p,left,right,wide):
    a=p.locator(left).first.bounding_box()
    b=p.locator(right).first.bounding_box()
    assert a and b,(a,b)
    if wide:
        assert a['x']+a['width']<=b['x']+1 and abs(a['y']-b['y'])<100,(a,b)
    else:
        assert b['y']>=a['y']+a['height']-2,(a,b)

def messages(p,cmd):
    return p.evaluate("cmd=>testMessages.filter(m=>m.cmd===cmd).map(m=>m.args)",cmd)

with sync_playwright() as w:
    browser=w.webkit.launch(executable_path=os.environ.get("WEBKIT") or None)
    # A brand-new installation and an unreadable existing file both have no
    # initial JSON. Only the first one should be able to save progress.
    for read_failed in (False,True):
        blank=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        blank.add_init_script("""
          window.shijieSeed={state:'',cached:[],readFailed:%s};
          window.testMessages=[];
          window.webkit={messageHandlers:{study:{postMessage:o=>testMessages.push(o)}}};
        """ % str(read_failed).lower())
        blank.goto(url)
        assert blank.evaluate("!storageError && level===0 && !document.querySelector('#toast.show')")
        go(blank,'level:2')
        saved=messages(blank,'save')
        if read_failed:
            assert not saved
        else:
            assert saved and blank.evaluate("JSON.parse(Pets.load()).level===2")
        blank.close()
    print('OK first launch, initial selection and write protection on read failure')
    p=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    p.set_default_timeout(9000)
    errors=[]
    p.on('pageerror',lambda ex:errors.append(str(ex)))
    p.add_init_script(seed)
    p.goto(url)
    assert p.evaluate("level===1 && Study.cached('201909') && typeof window.shijieSeed==='undefined'")
    go(p,"path");go(p,"style:1")
    assert p.evaluate("JSON.parse(testMessages.filter(m=>m.cmd==='save').pop().args[0]).style===1")
    go(p,'daily');go(p,'listen')
    assert messages(p,'speak')[-1][1]==0.9
    go(p,'back');go(p,'cat:s');go(p,'single:s1_0');go(p,'record')
    assert messages(p,'record')
    p.evaluate("audioEvent('recording','')")
    go(p,'stopRecord');p.evaluate("audioEvent('ready','')")
    go(p,'replay');p.evaluate("audioEvent('playing','')")
    go(p,'stopPlay');p.evaluate("audioEvent('ready','')")
    assert messages(p,'endRecord') and messages(p,'replay') and messages(p,'stopPlay')
    go(p,'back');go(p,'back')
    go(p,'xeditor');go(p,'xai-run')
    job,parts=messages(p,'review')[-1]
    assert parts==['This chart show the changes.']
    p.evaluate("""id=>{receiveCorrection(id,0,'This chart shows the changes.');receiveCorrection(id,-1,'')}""",job)
    go(p,'xai-apply:0')
    assert p.input_value('#draft')=='This chart shows the changes.'
    go(p,'back')
    for width,height in [(320,680),(375,812),(390,844),(430,932),(507,744),(699,850),(700,900),(744,1133),(768,1024),(820,1180),(1024,768),(1194,834),(1366,1024),(852,393)]:
        p.set_viewport_size({'width':width,'height':height})
        p.wait_for_function('width=>innerWidth===width',arg=width)
        wide=width>=700
        go(p,'tab:0')
        fit(p,'home')
        if wide:panels(p,'.hero','.word',True)
        go(p,'xeditor');fit(p,'editor');panels(p,'.editorGrid>section:first-child','.editorGrid>section:last-child',wide);go(p,'back')
        go(p,'xarchive');go(p,'xa-open:201909');fit(p,'reader')
        panels(p,'.paperPane','.cardPane',wide)
        assert messages(p,'showPage')[-1][1:]==['201909',0]
        go(p,'back');go(p,'back');go(p,'tab:4');fit(p,'hub')
        p.evaluate("beginPaper(0);showGroup(6)")
        fit(p,'exam')
        panels(p,'.studyGrid>.passage','#examQs',wide)
        p.evaluate("showGroup(11)")
        fit(p,'essay')
        panels(p,'.studyGrid>section:first-child','.studyGrid>section:last-child',wide)
        p.evaluate('leaveDesk()')
        print('OK',width,height,flush=True)
    p.evaluate("openPaper(0);showGroup(6)")
    go(p,'xpick:25-0')
    deadline=p.evaluate('session.deadline')
    for width,height in [(1024,768),(390,844),(744,1133),(375,812)]:
        p.set_viewport_size({'width':width,'height':height})
        p.wait_for_function('width=>innerWidth===width',arg=width)
        panels(p,'.studyGrid>.passage','#examQs',width>=700)
        assert p.evaluate('session.deadline')==deadline and p.evaluate('!!session.picks[25]')
    assert not errors,errors
    print('OK iOS web bridge, in-progress resizing, iPhone and iPad layouts')
    browser.close()
