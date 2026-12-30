"""Touch UI, answer checking and persistence. Simulates native callbacks, not model accuracy."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
url=(Path(__file__).resolve().parents[1]/'app/src/main/assets/index.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
 p=b.new_page(viewport={'width':360,'height':770},is_mobile=True,has_touch=True)
 p.set_default_timeout(4500)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.add_init_script("""window.Study={
  review:(job,body)=>window.sent=[job,JSON.parse(body)],
  cancelReview:()=>{},source:(a,b)=>window.link=[a,b],
  showPage:(job,id,n)=>window.requested=[job,id,n],cancelPage:()=>{},
  cached:c=>false,removePaper:c=>window.removed=c
 }""")
 def click(action):p.locator('[data-act="'+action+'"]').first.click()
 def check(txt):assert txt in p.inner_text('body'),txt
 def fits():assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.inner_text('body')[:40]
 def capture(name):
  if os.environ.get("SCREENS"):p.screenshot(path=os.path.join(os.environ["SCREENS"],name+'.png'))
 e=p.evaluate
 p.goto(url)
 click('xhub');check('完整模拟试卷');capture('hub');fits()
 for idx in range(2):
  click('xopen:'+str(idx));click('xbegin:'+str(idx));fits()
  assert e('session.deadline-session.start')==6000000
  assert e('getPaper().questions.length===55 && getPaper().groups.length===11')
  assert e('getPaper().questions.every(q=>q.why && (!q.options || q.options.filter(x=>x===q.answer).length===1))')
  assert e('getPaper().groups.every(g=>!g.pool||g.count===new Set(getPaper().questions.slice(g.start,g.start+g.count).map(q=>q.answer)).size)')
  click('xflag:0');click('xreveal');click('xshow');click('xpick:0-1')
  deadline=e('session.deadline')
  click('back');p.reload();click('tab:4');click('xopen:'+str(idx))
  assert e('session.deadline')==deadline
  assert e('session.flags[0]&&session.revealed[0]&&session.picks[0]===getPaper().questions[0].options[1]')
  click('xgrid');assert p.locator('.flagged.filled').count()==1
  click('xgo:20');p.fill('[data-blank="20"]','hello <img onerror="1">')
  click('xgrid');click('xgo:20');assert not p.locator('img').count()
  click('xgrid');click('xgo:0')
  for group in range(11):
   assert e('session.group')==group
   fits()
   if group==0:capture('paper')
   if group==10:capture('cloze')
   questions=e('getPaper().questions.map((q,i)=>({...q,i})).filter(q=>q.group===session.group)')
   for q in questions:
    i=q['i'];a=q['answer']
    if q['options'] is None:p.fill('[data-blank="%d"]'%i,a.split('/')[0].upper()+' ')
    elif group>=9:p.select_option('[data-pool="%d"]'%i,str(q['options'].index(a)))
    else:click('xpick:%d-%d'%(i,q['options'].index(a)))
   click('xnext')
  fits();capture('chart')
  essay="This chart show the changes in travel habits."
  p.fill('#examDraft',essay);check('56/56')
  click('xsubmit');check('还剩 0 题未答');click('xhand');fits();check('听力 25/25');check('阅读 30/30')
  assert p.locator('.explain.pass').count()==55
  capture('result');click('xeditmock');click('xai-run')
  assert e('sent[1]')==[essay]
  e("""receiveCorrection(sent[0],0,'This chart shows the changes in travel habits.');receiveCorrection(sent[0],-1,null)""")
  check('主语与谓语');click('xai-apply:0');assert e('session.text!==session.revision')
  click('back');assert e('session.text')==essay
  assert e('session.revision').startswith('This chart shows')
  click('xagain');click('xbegin:'+str(idx));click('xgrid');e('session.deadline=Date.now()-1;examTick()')
  check('时间到');assert e('data.records[paperIndex].length===2 && !overlay.innerHTML')
  click('back')
  print('OK full paper',idx+1,'55/55, original and revision, retake, timeout')
 click('xarchive');fits();capture('archive')
 assert p.locator('[data-act^="xa-open:"]').count()==19 and p.inner_text('body').count(' · 附听力')==16
 click('xa-open:201909');assert e('requested.slice(1)')==['201909',0]
 e('receivePaper(requested[0],0,0,"")');check('无法打开');click('xa-retry')
 e('receivePaper(requested[0],0,23,"/9j/2Q==")');click('xa-next')
 assert e('requested[2]')==1
 click('xa-jump');p.fill('#jump','21');click('xa-jumpTo');assert e('requested[2]')==20
 click('xa-zoom');click('xa-audio');assert e('link')==['201909','audio']
 click('xa-source');assert e('link')==['201909','paper']
 click('xa-remove');click('xa-clear');assert e('removed')=='201909'
 click('xa-flag');click('xa-select:A');click('xa-select:C');click('xa-key');p.fill('#keyEntry','ab');click('xa-check')
 check('已核对 2 题 · 答对 1 题');click('xa-length');p.fill('#paperSize','78');click('xa-applySize')
 p.fill('#pastNotes','<i>tests</i>');click('xa-write');p.fill('#draft','I like reading.');click('back');click('back');p.reload()
 click('xarchive');click('xa-open:201909');assert p.input_value('#pastNotes')=='<i>tests</i>'
 assert e('pastState().length===78 && pastState().flags[0] && pastState().writing==="I like reading."')
 click('back');click('xa-open:201009');check('本套暂无听力录音');click('back');click('back')
 print('OK 19 periods, pagination, network failure, answers, key, transcript notes and essay')
 click('xeditor');fits()
 orig="He don't like reading books.\nI am agree with you. The share rose to 25%. It is not clear."
 p.fill('#draft',orig);click('xai-run')
 e("""["He doesn't like reading books.","I am sure you agree.","The share rose to 30%.","It is clear."].forEach((x,i)=>receiveCorrection(sent[0],i,x));receiveCorrection(sent[0],-1,null)""")
 assert p.locator('.suggest').count()==2
 check('过滤 2 句');capture('advice')
 click('xai-apply:0');click('xai-apply:1')
 assert p.input_value('#draft').startswith("He doesn't like reading books.\nI agree with you.")
 click('xai-apply:0');assert p.input_value('#draft').startswith("He don't like reading books.\nI agree with you.")
 click('xai-reset');assert p.input_value('#draft')==orig
 click('xai-run');click('xai-stop');e('receiveCorrection(sent[0],-1,null)');check('已停止')
 click('xai-run');p.fill('#draft','Revised text.');e('receiveCorrection(sent[0],-1,null)');check('已编辑')
 click('back');click('cat:w');click('single:w0_0');p.fill('#draft','He are ill.');click('xai-run')
 e('receiveCorrection(sent[0],0,"He is ill.");receiveCorrection(sent[0],-1,null)')
 click('xai-apply:0');assert e('data.drafts.w0_0')=='He is ill.'
 click('back');click('back')
 for width in [320,393,768]:
  p.set_viewport_size({'width':width,'height':700});click('tab:4');fits();click('xeditor');fits();click('back');click('xarchive');fits()
  click('xa-open:201803');fits();click('back');click('back');click('xopen:0');fits();click('back')
 assert not errors,errors
 print('OK free and daily correction, semantic filters, apply/undo, cancellation and widths')
