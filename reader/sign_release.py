"""Local signing only. SDK tools prompt for passwords. No upload or repository changes."""
import argparse
import hashlib
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "tests"))
from build import STABLE, VERSION, pack, payload
from upgrade import check_upgrade
from verify import CERT_SHA256


def matching_alias(report):
    # The first fingerprint belongs to the leaf, not an issuing certificate.
    matches = []
    for entry in re.split(r"(?m)^Alias name: ", report)[1:]:
        if "Entry type: PrivateKeyEntry" not in entry.splitlines():
            continue
        leaf = re.search(r"(?m)^\s*SHA256:\s*([0-9A-Fa-f:]+)\s*$", entry)
        if leaf and leaf.group(1).replace(":", "").lower() == CERT_SHA256:
            matches.append(entry.splitlines()[0])
    if len(matches) != 1 or not matches[0]:
        raise ValueError("Expected exactly one private signing entry matching JMComic 1")
    return matches[0]


def sign(keystore, dest):
    keystore = keystore.resolve(strict=True)
    if not keystore.is_file() or keystore.is_relative_to(ROOT.parent):
        raise ValueError("Use a local keystore file outside the repository")
    if dest.exists() or dest.is_symlink():
        raise FileExistsError("Refusing to replace existing release output")
    # Do not log keystore listings, passwords or aliases. Never select the first
    # key by default, and never generate a replacement when the signer is absent.
    listing = subprocess.run(
        ["keytool", "-J-Duser.language=en", "-J-Duser.country=US", "-list", "-v",
         "-keystore", keystore], text=True, stdout=subprocess.PIPE, check=True)
    alias = matching_alias(listing.stdout)
    base = ROOT.parent / "v2.1.15" / "JM-Reader-2.1.15.apk"
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as staging:
        tmp = Path(staging)
        unsigned = tmp / "unsigned.apk"
        files = payload(base, STABLE)
        pack(unsigned, files)
        subprocess.run([sys.executable, ROOT / "tests/check.py", base, unsigned], check=True)
        output = tmp / "verified"
        output.mkdir()
        signed = output / f"JMComic-{VERSION}.apk"
        subprocess.run(["apksigner", "sign", "--ks", keystore, "--ks-key-alias", alias,
                        "--v1-signer-name", "JMCOMIC", "--v1-signing-enabled", "true",
                        "--v2-signing-enabled", "true", "--v3-signing-enabled", "true",
                        "--v4-signing-enabled", "false", "--out", signed, unsigned], check=True)
        check_upgrade(signed)
        with ZipFile(signed) as apk:
            expected = set(files) | {"META-INF/MANIFEST.MF", "META-INF/JMCOMIC.RSA", "META-INF/JMCOMIC.SF"}
            if (len(apk.namelist()) != len(expected) or set(apk.namelist()) != expected or
                    any(apk.read(name) != content for name, (content, _) in files.items())):
                raise ValueError("Signed APK payload differs from the tested build")
        backup = signed.with_suffix(".zip")
        with ZipFile(backup, "x", ZIP_DEFLATED) as archive:
            archive.write(signed, signed.name)
        with ZipFile(backup) as archive:
            if archive.namelist() != [signed.name] or archive.read(signed.name) != signed.read_bytes():
                raise ValueError("APK and ZIP differ")
        # A new destination prevents accidentally replacing a published build.
        dest.mkdir()
        for path in (signed, backup):
            shutil.move(path, dest / path.name)
            print(hashlib.sha256((dest / path.name).read_bytes()).hexdigest(), path.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("keystore", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        sign(args.keystore, args.output)
    except (ValueError, OSError, subprocess.CalledProcessError):
        parser.exit(1, "Signing stopped. Check the original signing entry, SDK and validation results.\n")
