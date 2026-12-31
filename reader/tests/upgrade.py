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
PREVIOUS = HERE.parents[1] / "v3" / "JMComic-3.apk"
PREVIOUS_SHA = "a7436676d781c9f7b4e68433d7cd4eccd566276de8c0be2223544ec38a1e9989"
REPO = "zhenglezhengl-cmd/JM-Reader"


def check_identity(old, new):
    if old["package"] != PACKAGE or new["package"] != PACKAGE or STABLE != PACKAGE:
        raise ValueError("Application ID does not match the signed release")
    if int(new["versionCode"]) <= int(old["versionCode"]):
        raise ValueError("versionCode must increase for an Android update")
    if new["versionName"] != str(new["versionCode"]) or not 1 <= new["versionCode"] <= 999999999:
        raise ValueError("versionName must increase for the in-app updater")



def check_upgrade(candidate, *, unsigned=False):
    if hashlib.sha256(PREVIOUS.read_bytes()).hexdigest() != PREVIOUS_SHA:
        raise ValueError("Unexpected JMComic 3 baseline")
    if not unsigned:
        verify(candidate, VERSION, VERSION_CODE)
    with ZipFile(PREVIOUS) as previous, ZipFile(candidate) as current:
        old, new = (manifest(apk.read("AndroidManifest.xml"))[0][1] for apk in (previous, current))
        if new["versionCode"] != VERSION_CODE or new["versionName"] != VERSION:
            raise ValueError("Unexpected candidate version")
        if VERSION_CODE == 1:
            if old != new or new["package"] != PACKAGE or VERSION != "1":
                raise ValueError("First version must have the signed baseline identity")
            next_code = 2
            check_identity(old, dict(new, versionCode=next_code, versionName=str(next_code)))
        else:
            check_identity(old, new)
            next_code = VERSION_CODE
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
    name = f"JMComic-{next_code}.apk"
    tag = f"v{next_code}"
    data = {"draft": False, "prerelease": False, "tag_name": tag, "assets": [
        {"name": name, "state": "uploaded", "size": candidate.stat().st_size,
         "browser_download_url": f"https://github.com/{REPO}/releases/download/{tag}/{name}"}]}
    with tempfile.TemporaryDirectory() as tmp:
        src, info = Path(tmp) / "previous.js", Path(tmp) / "simulated.json"
        src.write_bytes(updater)
        info.write_text(json.dumps(data), encoding="utf-8")
        for test in ("upgrade.cjs", "fallback.cjs"):
            subprocess.run(["node", HERE / test, src, info, str(next_code)], check=True)
    state = "UNSIGNED simulation only" if unsigned else "APK signature and identity verified"
    print(f"{state}. Simulated update {old['versionName']} -> {next_code}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("--unsigned", action="store_true", help="Only simulate discovery. Never sign, upload or release.")
    args = parser.parse_args()
    check_upgrade(args.apk, unsigned=args.unsigned)
