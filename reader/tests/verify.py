"""Verify the public release APK with Android SDK Build Tools. No keystore is needed."""
import argparse
import hashlib
from pathlib import Path
import re
import ssl
import subprocess

# Public identity pinned by the v2.2.2 release workflow (the books application).
PACKAGE = "app.local.jmreader.books"
CERT_SHA256 = "878b0d9c677bb52e0d4224007beb863e627993cee24b81101399fa67fe42864e"


def check_signers(report, jar_certificate):
    # Delegate parsing and verification of all APK signing blocks to apksigner.
    # v2.2.2 also carries a v3 signer and its v2 signed attributes are nonempty.
    for line in ("Verified using v1 scheme (JAR signing): true",
                 "Verified using v2 scheme (APK Signature Scheme v2): true",
                 "Number of signers: 1"):
        if line not in report.splitlines():
            raise ValueError("Missing apksigner verification: " + line)
    fingerprints = re.findall(
        r"^(?:V[0-9.]+ Signer:|Signer #\d+) certificate SHA-256 digest: ([0-9a-fA-F]{64})$",
        report, re.MULTILINE)
    if {value.lower() for value in fingerprints} != {CERT_SHA256}:
        raise ValueError("APK signing certificate missing or different from v2.2.2")
    if hashlib.sha256(jar_certificate).hexdigest() != CERT_SHA256:
        raise ValueError("JAR signing certificate differs from v2.2.2")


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
        raise ValueError("Expected the v2.2.2 application ID")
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
