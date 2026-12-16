"""Fetch the fixed browser runtime and model into this project only."""
from io import BytesIO
from pathlib import Path
import tarfile
from urllib.request import urlopen, Request

VERSION = "0.10.21"
VENDOR = Path(__file__).resolve().parent / "assets" / "vendor"

def download(url):
    with urlopen(Request(url, headers={"User-Agent": "LiveDraw asset setup"}), timeout=35) as r:
        return r.read(80 * 1024 * 1024 + 1)

def main():
    model = VENDOR / "hand_landmarker.task"
    bundle = VENDOR / "vision_bundle.mjs"
    ok = lambda: bundle.is_file() and model.is_file() and len(list((VENDOR / "wasm").glob("*.wasm"))) >= 2
    if ok():
        print("Local hand tracking assets are ready.")
        return
    data = download(f"https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-{VERSION}.tgz")
    with tarfile.open(fileobj=BytesIO(data), mode="r:gz") as package:
        for member in package.getmembers():
            _, _, name = member.name.partition("/")
            path = Path(name)
            if not member.isfile() or not (name in {"vision_bundle.mjs","LICENSE"} or
                    name.startswith("wasm/") and len(path.parts) == 2 and path.name.startswith("vision_wasm_") and path.suffix in {".js", ".wasm"}):
                continue
            target = VENDOR / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(package.extractfile(member).read())
    model.write_bytes(download("https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"))
    if not ok():
        raise RuntimeError("Missing expected MediaPipe files")
    print("Local hand tracking assets are ready.")

if __name__ == "__main__":
    main()
