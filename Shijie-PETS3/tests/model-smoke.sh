#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
: "${ORT_JAR:?Set ORT_JAR to the absolute path of the desktop onnxruntime-1.20.0.jar}"
mkdir -p build/smoke
java -m jdk.compiler/com.sun.tools.javac.Main -d build/smoke -cp "$ORT_JAR" app/src/main/java/cn/shijie/pets3/EnglishModel.java tests/ModelSmoke.java
java -cp "build/smoke:$ORT_JAR" ModelSmoke deps/assets/model
