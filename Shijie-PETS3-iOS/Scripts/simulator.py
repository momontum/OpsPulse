"""Optional smoke check for the Debug simulator build. Uses disposable simulator devices."""
import json, subprocess, sys, os, time
from pathlib import Path

def ctl(*args):
    return subprocess.check_output(['xcrun','simctl',*map(str,args)],text=True).strip()

def version(r):
    return tuple(int(x) for x in r['version'].split('.'))

def check(family,runtime):
    types=[d for d in runtime.get("supportedDeviceTypes",[]) if d["name"].startswith(family)]
    if not types:
        types=[d for d in json.loads(ctl("list","devicetypes","--json"))["devicetypes"] if d["name"].startswith(family)]
    if not types: raise RuntimeError("Install an iOS simulator in Xcode for "+family)
    dev=ctl("create","Shijie "+family,types[0]['identifier'],runtime["identifier"])
    try:
        ctl('boot',dev)
        ctl('bootstatus',dev,'-b')
        ctl('install',dev,app)
        ctl('launch',dev,bundle,'--check-ui')
        data=Path(ctl('get_app_container',dev,bundle,'data'))
        result=data/'Documents/ui-test.json'
        for _ in range(60):
            if result.exists(): break
            time.sleep(1)
        actual=json.loads(result.read_text())
        if actual!=[True,True,605,6,19,True]: raise AssertionError(actual)
        print(family,types[0]['name'],actual,flush=True)
        time.sleep(1)
        ctl('io',dev,'screenshot',root/'build'/f'{family}.png')
    finally:
        subprocess.run(['xcrun','simctl','shutdown',dev], check=False)
        subprocess.run(['xcrun','simctl','delete',dev], check=False)

root=Path(__file__).resolve().parents[1]
app=root/'build/Derived/Build/Products/Debug-iphonesimulator/Shijie.app'
bundle='cn.shijie.pets3.ios'
runtimes=[r for r in json.loads(ctl('list','runtimes','--json'))['runtimes'] if r.get('isAvailable') and '.iOS-' in r['identifier'] and version(r)>=(16,)]
if not runtimes: sys.exit("Install an iOS simulator in Xcode.")
for family in ['iPhone','iPad']: check(family,max(runtimes,key=version))
