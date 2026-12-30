"""Verify the public release APK with Android SDK Build Tools. No keystore is needed."""
import argparse
import hashlib
from pathlib import Path
import re
import ssl
import subprocess

# Public identity pinned by the JMComic 1 release (independent application).
PACKAGE = "app.local.jmreader.glass"
CERT_SHA256 = "55c2cecb49badaf50f05a61a17db6d9b83ec04a2ac78765c7a6b4790a15a183a"


def check_signers(report, jar_certificate):
    # Delegate parsing and verification of all APK signing blocks to apksigner.
    for line in ("Verified using v1 scheme (JAR signing): true",
                 "Verified using v2 scheme (APK Signature Scheme v2): true",
                 "Number of signers: 1"):
        if line not in report.splitlines():
            raise ValueError("Missing apksigner verification: " + line)
    fingerprints = re.findall(
        r"^(?:V[0-9.]+ Signer:|Signer #\d+) certificate SHA-256 digest: ([0-9a-fA-F]{64})$",
        report, re.MULTILINE)
    if {value.lower() for value in fingerprints} != {CERT_SHA256}:
        raise ValueError("APK signing certificate missing or different from JMComic 1")
    if hashlib.sha256(jar_certificate).hexdigest() != CERT_SHA256:
        raise ValueError("JAR signing certificate differs from JMComic 1")


def verify(path, version=None, code=None):
    path = Path(path).resolve(strict=True)

    def output(*cmd):
        return subprocess.check_output([*cmd, path], text=True, encoding="utf-8")

    report = output("apksigner", "verify", "--verbose", "--print-certs")
    pem = output("keytool", "-printcert", "-rfc", "-jarfile")
    certificates = re.findall(r"-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----", pem, re.S)
    if len(certificates) != 1:
        raise ValueError("Expected one JAR signing certificate")
    check_signers(report, ssl.PEM_cert_to_DER_cert(certificates[0]))
    subprocess.run(["zipalign", "-c", "4", path], check=True)
    package = output("aapt", "dump", "badging").splitlines()[0]
    fields = dict(re.findall(r"(\w+)='([^']*)'", package))
    if not package.startswith("package: ") or fields.get("name") != PACKAGE:
        raise ValueError("Expected the JMComic 1 application ID")
    if version is not None and fields.get("versionName") != version:
        raise ValueError("Unexpected versionName")
    if code is not None and fields.get("versionCode") != str(code):
        raise ValueError("Unexpected versionCode")
    print("Verified", PACKAGE, fields["versionName"], fields["versionCode"], "alignment and Android signatures")
    print("Certificate SHA-256", CERT_SHA256)
    print("APK SHA-256", hashlib.sha256(path.read_bytes()).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("--version")
    parser.add_argument("--code", type=int)
    args = parser.parse_args()
    try:
        verify(args.apk, args.version, args.code)
    except FileNotFoundError as exc:
        parser.exit(1, f"Missing file or tool: {exc.filename}. Check the APK, Android SDK Build Tools and JDK on PATH.\n")
