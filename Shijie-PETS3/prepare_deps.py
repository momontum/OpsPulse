"""Restore exact external inputs for the Android build. Only reads local files if cached."""
import argparse
import concurrent.futures
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent / "deps"
REV = "573e5a3a5a75113ec8e1250ea29233923301deff"
HF = f"https://huggingface.co/Xenova/grammar-synthesis-small/resolve/{REV}/"
MAVEN = "https://repo.maven.apache.org/maven2/com/microsoft/onnxruntime/onnxruntime-android/1.20.0/"
TOKEN_HASH = "82c6421b2476baca67bf8df440570f0a38795e8cc47d46cc798d8f232fa3dbe3"
FILES = {
    "runtime.aar": (MAVEN + "onnxruntime-android-1.20.0.aar",
                    "07a8f71ef890afed8c6087a56220e6d558a492804276ee2dd7cb7f6262242027"),
    "assets/model/encoder.onnx": (HF + "onnx/encoder_model_quantized.onnx",
                                  "a9f454c3ea9d9e9851ba37b2c682db5feeb27bd5262ebce30dbbd59ade488862"),
    "assets/model/decoder.onnx": (HF + "onnx/decoder_model_merged_quantized.onnx",
                                  "8be07aa351fca1375062fd7d04d5caeeab74f77942be937951c36ef83e42eacc"),
    "assets/model/vocab.tsv": (HF + "tokenizer.json",
                               "9f5442b6cc61dc1dd12c0f5534d754bc507394da0a9f0b86ad7e3d337cb80977"),
}


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def restore(name, offline):
    dest = ROOT / name
    url, expected = FILES[name]
    if dest.is_file() and digest(dest) == expected:
        print("OK", name, flush=True)
        return
    if offline:
        raise RuntimeError("Missing or invalid dependency: " + name)
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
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
        for task in tasks:
            task.result()
