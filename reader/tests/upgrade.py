"""Check the actual upgrade path from the pinned signed APK with simulated network replies."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile

from check import manifest
from build import STABLE, VERSION, VERSION_CODE
from verify import PACKAGE, verify

HERE = Path(__file__).resolve().parent
PREVIOUS = HERE.parents[1] / "v2.2.2" / "JMComic-2.2.2.apk"
PREVIOUS_SHA = "109c43e75075b327b030038ba6da9c7cedfe19ec51641db04e3f8a97357fad2e"
REPO = "zhenglezhengl-cmd/JM-Reader"


def check_identity(old, new):
    if old["package"] != PACKAGE or new["package"] != PACKAGE or STABLE != PACKAGE:
        raise ValueError("Application ID does not match the signed release")
    if int(new["versionCode"]) <= int(old["versionCode"]):
        raise ValueError("versionCode must increase for an Android update")
    if tuple(map(int, new["versionName"].split("."))) <= tuple(map(int, old["versionName"].split("."))):
        raise ValueError("versionName must increase for the in-app updater")
    if new["versionCode"] != VERSION_CODE or new["versionName"] != VERSION:
        raise ValueError("Unexpected candidate version")


def check_upgrade(candidate, *, unsigned=False):
    if hashlib.sha256(PREVIOUS.read_bytes()).hexdigest() != PREVIOUS_SHA:
        raise ValueError("Unexpected v2.2.2 baseline")
    if not unsigned:
        verify(candidate, VERSION, VERSION_CODE)
    with ZipFile(PREVIOUS) as previous, ZipFile(candidate) as current:
        old, new = (manifest(apk.read("AndroidManifest.xml"))[0][1] for apk in (previous, current))
        check_identity(old, new)
        if unsigned and "META-INF/MANIFEST.MF" in current.namelist():
            raise ValueError("Use full signature verification for a signed APK")
        shelf = "assets/public/jm-shelf.js"
        if ('VERSION="' + VERSION + '"').encode() not in current.read(shelf):
            raise ValueError("In-app updater version does not match Android")
        if ("offline-cache-v" + VERSION).encode() not in current.read("assets/public/service-worker.js"):
            raise ValueError("Unexpected service worker cache version")
        updater = previous.read(shelf)

    # This provisional manifest only lives in a temporary directory. The public
    # stable.json must always be built from the verified GitHub Latest response.
    name = f"JMComic-{VERSION}.apk"
    tag = f"v{VERSION}"
    data = {"draft": False, "prerelease": False, "tag_name": tag, "assets": [
        {"name": name, "state": "uploaded", "size": candidate.stat().st_size,
         "browser_download_url": f"https://github.com/{REPO}/releases/download/{tag}/{name}"}]}
    with tempfile.TemporaryDirectory() as tmp:
        src, info = Path(tmp) / "previous.js", Path(tmp) / "simulated.json"
        src.write_bytes(updater)
        info.write_text(json.dumps(data), encoding="utf-8")
        for test in ("upgrade.cjs", "fallback.cjs"):
            subprocess.run(["node", HERE / test, src, info, VERSION], check=True)
    state = "UNSIGNED simulation only" if unsigned else "APK signature and identity verified"
    print(f"{state}. Simulated update {old['versionName']} -> {VERSION} ({VERSION_CODE})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("--unsigned", action="store_true", help="Only simulate discovery. Never sign, upload or release.")
    args = parser.parse_args()
    check_upgrade(args.apk, unsigned=args.unsigned)
