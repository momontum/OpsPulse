#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ORT_LIB:?set ORT_LIB to the directory containing a desktop ONNX Runtime 1.20.0 shared library}"
mkdir -p build
"${CXX:-c++}" -O2 -std=c++17 -IApp -IVendor/onnxruntime.xcframework/ios-arm64/onnxruntime.framework/Headers App/GrammarEngine.cpp Tests/GrammarTest.cpp -L"$ORT_LIB" -Wl,-rpath,"$ORT_LIB" -lonnxruntime -o build/check-grammar
build/check-grammar Resources/model
