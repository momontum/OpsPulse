#!/bin/bash
# Build from an unpacked Xcode project. Device installation uses your own Team in Xcode.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname)" = Darwin ]] || { echo "Use a Mac with Xcode for Apple targets." >&2; exit 1; }
if [[ "${OFFLINE:-0}" == "1" ]]; then python3 Scripts/restore.py --offline; else python3 Scripts/restore.py; fi
dest="$PWD/build/Derived"
args=(-project Shijie.xcodeproj -scheme Shijie -derivedDataPath "$dest" -quiet)
case "${1:-simulator}" in
 simulator)
   xcodebuild "${args[@]}" -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build
   product="$dest/Build/Products/Debug-iphonesimulator/Shijie.app"
   ;;
 device)
   xcodebuild "${args[@]}" -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
   product="$dest/Build/Products/Release-iphoneos/Shijie.app"
   ;;
 *) echo "Usage: bash Scripts/build.sh [simulator|device]" >&2; exit 2;;
esac
test -s "$product/Shijie"
test -s "$product/Web/index.html"
test -s "$product/model/decoder.onnx"
test -s "$product/model/encoder.onnx"
test -s "$product/model/vocab.tsv"
test -s "$product/licenses/NOTICE.txt"
python3 - "$product/Info.plist" <<'PY'
import sys,plistlib
with open(sys.argv[1],'rb') as f: d=plistlib.load(f)
assert set(d['UIDeviceFamily'])=={1,2},d.get('UIDeviceFamily')
assert d['CFBundleIdentifier']=='cn.shijie.pets3.ios'
print("Verified iPhone and iPad target",d['CFBundleShortVersionString'])
PY
echo "$product"
