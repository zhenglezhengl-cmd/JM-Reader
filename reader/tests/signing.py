"""Offline release guard tests. Only public certificates and synthetic listing text."""
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sign_release import matching_alias
from upgrade import check_identity, PREVIOUS
from verify import CERT_SHA256, PACKAGE
from build import VERSION, VERSION_CODE
from check import manifest
from zipfile import ZipFile


class SigningTests(unittest.TestCase):
    def test_identity(self):
        with ZipFile(PREVIOUS) as apk:
            old = manifest(apk.read("AndroidManifest.xml"))[0][1]
        new = dict(old, package=PACKAGE, versionCode=VERSION_CODE, versionName=VERSION)
        check_identity(old, new)
        for field, bad in (("package", "app.local.jmreader.trial"),
                           ("versionCode", old["versionCode"]), ("versionName", old["versionName"])):
            with self.subTest(field=field), self.assertRaises(ValueError):
                check_identity(old, dict(new, **{field: bad}))

    def test_key_selection(self):
        fingerprint = bytes.fromhex(CERT_SHA256).hex(":").upper()
        matching = f"Alias name: fixture\nEntry type: PrivateKeyEntry\n SHA256: {fingerprint}\n"
        other = matching.replace(fingerprint, "00:" * 31 + "00").replace("fixture", "other")
        self.assertEqual(matching_alias(other + matching), "fixture")
        for bad in ("", other, matching + matching, matching.replace("PrivateKeyEntry", "trustedCertEntry"),
                    other + f"Certificate[2]:\n SHA256: {fingerprint}\n"):
            with self.subTest(), self.assertRaises(ValueError):
                matching_alias(bad)


if __name__ == "__main__":
    unittest.main()
