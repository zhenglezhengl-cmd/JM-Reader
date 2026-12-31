#!/bin/bash
# Disposable GitHub runner only. No connected phones or release keys.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
export ANDROID_SERIAL=emulator-5554
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/build-tools/35.0.0:$PATH"
image='system-images;android-30;google_apis;x86_64'
tmp=$(mktemp -d)
export ANDROID_AVD_HOME="$tmp/avd"
mkdir -p "$ANDROID_AVD_HOME"
trap 'adb emu kill >/dev/null 2>&1 || :; tail -8 "$tmp/emu.log" || :' EXIT
sudo chmod g+rw /dev/kvm
sudo chgrp "$(id -gn)" /dev/kvm
command -v sdkmanager || { ls "$ANDROID_HOME/cmdline-tools"; exit 1; }
sdkmanager --install 'emulator' "$image" >/dev/null
echo no | avdmanager create avd -f -n jmblank -k "$image" --device pixel_2
emulator -list-avds | grep jmblank
emulator -avd jmblank -port 5554 -no-window -noaudio -gpu swiftshader_indirect -no-boot-anim -no-snapshot -wipe-data >"$tmp/emu.log" 2>&1 &
timeout 65 adb wait-for-device
for n in {1..100}; do if adb shell getprop sys.boot_completed | grep -q 1;then break;fi;sleep 2;done
test "$(adb shell getprop sys.boot_completed | tr -d '\r')" = "1"
adb shell input keyevent 82
adb shell svc wifi disable
adb shell svc data disable
app=app.local.jmreader.glass
main="$app/com.a7m3p9xv.t6qk2z8.app.MainActivity"
start(){ adb shell am start -W -n "$main" | grep -E 'Status: ok|Activity:|Warning:'; }
resumed(){ adb shell dumpsys activity activities | grep -E 'mResumedActivity|topResumedActivity' | head -1; }
expect(){
 for n in {1..25}; do if resumed | grep -Fq "$1";then echo "PASS Android $1";return;fi;sleep 1;done
 resumed || true
 adb logcat -b crash -d | tail -32
 adb logcat -d | grep -E 'Capacitor/Console|JM_TEST|app.jm.ui|ERR_|ConfirmLock|ConfirmDevice' | tail -24 || :
 adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || :
 adb shell uiautomator dump /sdcard/view.xml >/dev/null && adb shell cat /sdcard/view.xml | grep -oE 'text="[^"]{1,80}"' | head -20 || :
 exit 1
}
if [ -f v7/JMComic-7.apk ]; then
  adb install v6/JMComic-6.apk
  start
  sleep 3
  expect MainActivity
  adb install -r v7/JMComic-7.apk
  adb shell dumpsys package "$app" | grep 'versionCode=7 '
  start
  sleep 5
  expect MainActivity
  test -z "$(adb logcat -b crash -d | grep -F "$app" || true)"
  echo 'PASS Android signed upgrade 6 -> 7'
  adb uninstall "$app"
fi
# Use the same native modules, replacing only the WebView entry with a local test.
# A throw-away key signs this fixture and never leaves the temporary directory.
python3 reader/build.py v2.1.15/JM-Reader-2.1.15.apk "$tmp/base.apk"
PYTHONPATH=reader python3 - "$tmp" <<'PY'
from build import *
root=Path(sys.argv[1])
with ZipFile(root/'base.apk') as z:
    files={e.filename:(z.read(e),e.compress_type) for e in z.infolist()}
files["assets/public/index.html"]=(b"""<!doctype html><html><head><meta charset="utf-8"><title>Offline test</title></head>
<body>Fixture<script>
window.onerror=(msg)=>document.body.textContent=String(msg);
window.onunhandledrejection=e=>document.body.textContent=String(e.reason);
setTimeout(async function test(){
 const val=await Capacitor.nativePromise("Preferences","get",{key:"jm.privacy.state"});
 const state=val.value;
 document.body.textContent="JM_TEST "+state+" "+document.hasFocus();
 if(!document.hasFocus()){setTimeout(test,500);return}
 if(state==="off" && !localStorage.getItem("tested")){
   localStorage.setItem("tested","1");
   await Capacitor.nativePromise("Preferences","set",{key:"jm.privacy.request",value:"enable"});
   document.body.textContent+=" sent";
 }
},2000);
</script></body></html>""",ZIP_DEFLATED)
pack(root/'fixture.apk',files)
PY
keytool -genkeypair -keystore "$tmp/test.jks" -alias temp -keyalg RSA -keysize 2048 -dname 'CN=Temporary CI fixture' -validity 1 -storepass temporary -keypass temporary
apksigner sign --ks "$tmp/test.jks" --ks-pass pass:temporary "$tmp/fixture.apk"
adb install --no-incremental "$tmp/fixture.apk"
adb shell locksettings set-pin 693146 >/dev/null
adb shell svc power stayon true
adb logcat -c
start
expect 'Confirm'
sleep 1
adb shell input text 693146
adb shell input keyevent 66
expect MainActivity
sleep 2
adb shell input keyevent 3
sleep 2
start
expect 'app.jm.ui.Challenge'
adb shell am force-stop "$app"
start
expect 'app.jm.ui.Challenge'
adb shell dumpsys window windows | grep -F "$app" | head -4 || true
echo 'PASS Android system confirmation, background lock and cold start'
