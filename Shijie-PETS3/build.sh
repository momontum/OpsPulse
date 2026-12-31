#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
if [[ "${OFFLINE:-0}" == 1 ]]; then
 python3 prepare_deps.py --offline
else
 python3 prepare_deps.py
fi
B="${TOOLS:-${ANDROID_HOME:-}/build-tools/35.0.0}"
J="${PLATFORM:-${ANDROID_HOME:-}/platforms/android-35/android.jar}"
O="$PWD/build"
A=app/src/main
for tool in aapt2 apksigner d8 zipalign; do
 [[ -x "$B/$tool" ]] || { echo "Set ANDROID_HOME or TOOLS to a valid Android SDK build tools directory" >&2; exit 1; }
done
[[ -r "$J" ]] || { echo "Android platform JAR not found at $J" >&2; exit 1; }
mkdir -p "$O/classes" "$O/dex" "$O/jni"
find "$O/classes" -name '*.class' -delete
unzip -op deps/runtime.aar classes.jar >"$O/runtime.jar"
unzip -qo deps/runtime.aar 'jni/*/*.so' -d "$O/jni"
mkdir -p "$O/apklibs"
for arch in arm64-v8a x86_64 armeabi-v7a x86; do
 mkdir -p "$O/apklibs/lib/$arch"
 cp "$O/jni/jni/$arch/"*.so "$O/apklibs/lib/$arch/"
done
"$B/aapt2" compile --dir "$A/res" -o "$O/res.zip"
"$B/aapt2" link -I "$J" --manifest "$A/AndroidManifest.xml" -A "$A/assets" -A deps/assets -0 onnx -o "$O/base.apk" "$O/res.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -bootclasspath "$B/core-lambda-stubs.jar:$J" -cp "$O/runtime.jar" -d "$O/classes" "$A"/java/cn/shijie/pets3/*.java
"$B/d8" --min-api 26 --lib "$J" --output "$O/dex" "$O/runtime.jar" "$O"/classes/cn/shijie/pets3/*.class
(cd "$O/dex" && zip -q ../base.apk classes.dex)
(cd "$O/apklibs" && zip -q ../base.apk lib/*/*.so)
"$B/zipalign" -f 4 "$O/base.apk" "$O/aligned.apk"
if [ ! -f "$O/test.p12" ]; then
 keytool -genkeypair -alias pets -dname "CN=Shijie Practice Local Test" -keystore "$O/test.p12" -keyalg RSA -keysize 3072 -validity 7000 -storepass android -keypass android
fi
"$B/apksigner" sign --ks "$O/test.p12" --ks-pass pass:android --out "$O/Shijie-PETS3-1.5.0.apk" "$O/aligned.apk"
"$B/apksigner" verify --verbose "$O/Shijie-PETS3-1.5.0.apk"
