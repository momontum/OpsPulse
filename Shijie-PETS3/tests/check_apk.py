"""Inspect the built app and run a local contract test of the JavaScript bridge."""
from pathlib import Path
import os,sys,zipfile,tempfile,hashlib
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
apk=Path(sys.argv[1]) if len(sys.argv)>1 else root/'build/Shijie-PETS3-1.1.1.apk'
assets=root/'app/src/main/assets'
with tempfile.TemporaryDirectory() as temp,zipfile.ZipFile(apk) as z:
 assert z.testzip() is None
 assert not any(n.lower().endswith(('.p12','.jks','.pem','.keystore','.idsig')) for n in z.namelist())
 for f in (root/'deps/assets').rglob('*'):
  if f.is_file():
   assert f.read_bytes()==z.read(f.relative_to(root/'deps').as_posix()),f.name
 assert b'Lcn/shijie/pets3/MainActivity;' in z.read('classes.dex')
 assert b'Lcn/shijie/pets3/EnglishModel;' in z.read('classes.dex')
 for name in ('encoder.onnx','decoder.onnx'):
  asset='assets/model/'+name
  assert z.getinfo(asset).compress_type==0

 for abi in ['arm64-v8a','armeabi-v7a','x86','x86_64']:
  for so in ('libonnxruntime.so','libonnxruntime4j_jni.so'):
   assert z.getinfo('lib/'+abi+'/'+so).file_size>12000
 for f in assets.iterdir():
  name='assets/'+f.name
  assert f.read_bytes()==z.read(name),name
  z.extract(name,temp)
 print('APK assets verified, sha256',hashlib.sha256(apk.read_bytes()).hexdigest())
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
  p=b.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
  p.set_default_timeout(4000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  # This stub tests the calls and UI response. It does not test hardware or Android services.
  p.add_init_script('''window.Pets={load:()=>localStorage.state||'',save:s=>localStorage.state=s,
  speak:(t,r)=>window.utterance=[t,r],silence:()=>{},clearAudio:()=>{},
  record:()=>window.audioEvent("recording",""),endRecord:()=>window.audioEvent("ready",""),
  replay:()=>window.audioEvent("playing",""),stopPlay:()=>window.audioEvent("ready",""),
  background:()=>window.backgrounded=true};''')
  p.goto((Path(temp)/'assets/index.html').as_uri())
  def click(a):p.locator('[data-act="'+a+'"]').first.click()
  click('level:1');click('path');click('style:1');click('daily');click('listen')
  assert p.evaluate('utterance[0]===bank[currentId].passage && utterance[1]===0.9')
  click('speed');assert p.evaluate('utterance[1]===1')
  click('pick:0');click('submit');p.reload()
  assert p.evaluate('level===1 && data.style===1 && plan().answers.length===1')
  click('cat:s');click('single:s1_1');click('record');click('stopRecord');click('replay')
  assert p.evaluate("recState==='playing'")
  click('stopPlay')
  for box in p.locator('input').all():box.check()
  click('complete');assert p.evaluate('!!data.self.s1_1')
  p.evaluate('goBack()');p.evaluate('goBack()');assert p.evaluate('window.backgrounded')
  assert not errors,errors
  print('OK APK content with mock Android bridge')
