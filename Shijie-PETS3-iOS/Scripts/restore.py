"""Restore exact external inputs for the iOS build. Only reads local files if cached."""
import argparse
import concurrent.futures
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
REV = "573e5a3a5a75113ec8e1250ea29233923301deff"
HF = f"https://huggingface.co/Xenova/grammar-synthesis-small/resolve/{REV}/"
ORT_URL = "https://api.nuget.org/v3-flatcontainer/microsoft.ml.onnxruntime/1.20.0/microsoft.ml.onnxruntime.1.20.0.nupkg"
ORT_SHA = "36dbafacb1bc532e92d02371bd70582a61105872561fc9982314854d1c7ebf72"
BINARY_HASHES = {
    'ios-arm64':'ed95bda3f7c5815ba311e38b7ccebce919486be95ebef6c0caf43aa620e88ba4',
    'ios-arm64_x86_64-simulator':'bdf0348f313f9a34a6e76aca60d07d8bdffeb986436c8e02ddc9b8b569871362',
}
TOKEN_HASH = "82c6421b2476baca67bf8df440570f0a38795e8cc47d46cc798d8f232fa3dbe3"
FILES = {
    "Resources/model/encoder.onnx": (HF + "onnx/encoder_model_quantized.onnx",
                                  "a9f454c3ea9d9e9851ba37b2c682db5feeb27bd5262ebce30dbbd59ade488862"),
    "Resources/model/decoder.onnx": (HF + "onnx/decoder_model_merged_quantized.onnx",
                                  "8be07aa351fca1375062fd7d04d5caeeab74f77942be937951c36ef83e42eacc"),
    "Resources/model/vocab.tsv": (HF + "tokenizer.json",
                               "9f5442b6cc61dc1dd12c0f5534d754bc507394da0a9f0b86ad7e3d337cb80977"),
}


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def check_framework(directory):
    framework = directory / "onnxruntime.xcframework"
    if not (framework / "Info.plist").is_file():
        return False
    for target, expected in BINARY_HASHES.items():
        base = framework / target / "onnxruntime.framework"
        if not (base / "Headers/onnxruntime_cxx_api.h").is_file():
            return False
        if not (base / "onnxruntime").is_file() or digest(base / "onnxruntime") != expected:
            return False
    return True


def restore_framework(offline):
    destination = ROOT / "Vendor"
    if check_framework(destination):
        print("OK ONNX Runtime iOS", flush=True)
        return
    if offline:
        raise RuntimeError("Missing or invalid iOS framework")
    destination.mkdir(exist_ok=True)
    if (destination / "onnxruntime.xcframework").exists():
        raise RuntimeError("Existing framework differs. Move Vendor/onnxruntime.xcframework aside before retrying.")
    with tempfile.TemporaryDirectory(dir=destination) as tmp:
        archive = Path(tmp) / "ort.zip"
        raw = Path(tmp) / "runtime.nupkg"
        print("Downloading ONNX Runtime iOS",flush=True)
        subprocess.run(["curl","-fsSL","--proto","=https","--proto-redir","=https","--retry","3",
                        "--connect-timeout","30","--max-time","480","--output",str(raw),ORT_URL],check=True)
        if digest(raw) != ORT_SHA:
            raise RuntimeError("Runtime package checksum mismatch")
        with zipfile.ZipFile(raw) as z:
            archive.write_bytes(z.read("runtimes/ios/native/onnxruntime.xcframework.zip"))
        subprocess.run(["unzip","-qo",str(archive),"-d",tmp],check=True)
        if not check_framework(Path(tmp)):
            raise RuntimeError("Invalid Apple framework")
        (Path(tmp)/"onnxruntime.xcframework").rename(destination/"onnxruntime.xcframework")
    print("Verified ONNX Runtime iOS", flush=True)


def restore(name, offline):
    dest = ROOT / name
    url, expected = FILES[name]
    if dest.is_file() and digest(dest) == expected:
        print("OK", name, flush=True)
        return
    if offline:
        raise RuntimeError("Missing or invalid dependency: " + name)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        download = Path(tmp) / "input"
        print("Downloading", name, flush=True)
        subprocess.run(["curl", "--fail", "--silent", "--show-error", "--location",
                        "--proto", "=https", "--proto-redir", "=https", "--retry", "3",
                        "--connect-timeout", "25", "--max-time", "480",
                        "--output", str(download), url], check=True)
        if name.endswith("vocab.tsv"):
            if digest(download) != TOKEN_HASH:
                raise RuntimeError("Tokenizer checksum mismatch")
            vocab = json.loads(download.read_text(encoding="utf-8"))["model"]["vocab"]
            download.write_bytes("".join(f"{k}\t{v}\n" for k, v in vocab).encode("utf-8"))
        if digest(download) != expected:
            raise RuntimeError("Dependency checksum mismatch: " + name)
        download.replace(dest)
    print("Verified", name, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true", help="Check cached files without downloading")
    options = parser.parse_args()
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        tasks = [pool.submit(restore, name, options.offline) for name in FILES]
        tasks.append(pool.submit(restore_framework,options.offline))
        for task in tasks:
            task.result()
