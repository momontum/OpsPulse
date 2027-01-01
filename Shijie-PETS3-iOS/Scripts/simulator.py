"""Optional smoke check for the Debug simulator build. Uses disposable simulator devices."""
import json, subprocess, sys, time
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
        print("Booting",types[0]['name'],runtime['version'],flush=True)
        ctl('boot',dev)
        ctl('bootstatus',dev,'-b')
        ctl('install',dev,app)
        data=Path(ctl('get_app_container',dev,bundle,'data'))
        result=data/'Documents/ui-test.json'
        # A cold WebKit process on a shared Intel runner can take over a minute.
        # Retry one launch only when no result arrived. Never retry a bad result.
        for attempt in range(2):
            if attempt:
                subprocess.run(['xcrun','simctl','terminate',dev,bundle], check=False)
            print('Starting',family,attempt+1,ctl('launch',dev,bundle,'--check-ui'),flush=True)
            for elapsed in range(180):
                if result.is_file(): break
                if elapsed and elapsed%30==0: print(f'{family} waiting for startup check ({elapsed}s)',flush=True)
                time.sleep(1)
            if result.is_file(): break
            subprocess.run(['xcrun','simctl','io',dev,'screenshot',
                str(root/'build'/f'{family}-timeout-{attempt+1}.png')], check=False)
            subprocess.run(['xcrun','simctl','spawn',dev,'log','show','--style','compact',
                '--last','3m','--predicate','process == "Shijie" AND messageType == "Error"'],check=False)
        if not result.is_file():
            raise TimeoutError(f'{family} did not produce a startup result after two launches')
        actual=json.loads(result.read_text())
        if actual!=[True,True,605,6,19,True,81,3,True,True,60,True,12,True]: raise AssertionError(actual)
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
failures=[]
for family in ['iPhone','iPad']:
    try:
        check(family,max(runtimes,key=version))
    except Exception as error:
        print(f'{family} startup check failed: {error}',flush=True)
        failures.append(family)
if failures: sys.exit('Startup checks failed on '+', '.join(failures))
