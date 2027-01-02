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
# An unresponsive runner must fail its check, never silently skip the install.
test -s v8/JMComic-8.apk && test -s v9/JMComic-9.apk || { echo "Missing signed release"; exit 1; }
run_adb(){ timeout -k 5s 45s "$ANDROID_HOME/platform-tools/adb" "$@"; }
trap 'timeout -k 3s 10s adb emu kill >/dev/null 2>&1 || :; tail -8 "$tmp/emu.log" || :' EXIT
sudo chmod g+rw /dev/kvm
sudo chgrp "$(id -gn)" /dev/kvm
command -v sdkmanager || { ls "$ANDROID_HOME/cmdline-tools"; exit 1; }
echo "Setting up Android 11"
timeout -k 5s 180s sdkmanager --install 'emulator' "$image" >/dev/null
echo "Preparing clean emulator"
echo no | timeout -k 5s 60s avdmanager create avd -f -n jmblank -k "$image" --device pixel_2
emulator -list-avds | grep jmblank
emulator -avd jmblank -port 5554 -no-window -noaudio -gpu swiftshader_indirect -no-boot-anim -no-snapshot -wipe-data >"$tmp/emu.log" 2>&1 &
echo "Waiting for Android to boot"
timeout -k 5s 65s adb wait-for-device
for n in {1..100}; do if run_adb shell getprop sys.boot_completed | grep -q 1;then break;fi;sleep 2;done
test "$(run_adb shell getprop sys.boot_completed | tr -d '\r')" = "1"
run_adb shell input keyevent 82
run_adb shell svc wifi disable
run_adb shell svc data disable
app=app.local.jmreader.glass
main="$app/com.a7m3p9xv.t6qk2z8.app.MainActivity"
# MainActivity can immediately redirect to Challenge. Waiting for MainActivity
# to draw (-W) can time out even though a different activity has taken focus.
# Wait for the actual resumed component of this package after every launch.
start(){ run_adb shell am start -n "$main"; }
resumed(){ run_adb shell dumpsys activity activities | awk '/mResumedActivity|topResumedActivity/ && !found {print; found=1}'; }
expect_away(){
 local current
 for n in {1..25}; do
   current=$(resumed)
   if [[ "$current" == *"/"* && "$current" != *"$app/"* ]]; then
     echo 'PASS Android JMComic left the foreground'
     return
   fi
   sleep 1
 done
 echo "App did not leave foreground: $current"
 exit 1
}
expect(){
 for n in {1..25}; do if resumed | grep -Fq "$1";then echo "PASS Android $1";return;fi;sleep 1;done
 resumed || true
 run_adb logcat -b crash -d | tail -32
 run_adb logcat -d | grep -E 'Capacitor/Console|JM_TEST|app.jm.ui|ERR_|ConfirmLock|ConfirmDevice' | tail -24 || :
 run_adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || :
 run_adb shell uiautomator dump /sdcard/view.xml >/dev/null && run_adb shell cat /sdcard/view.xml | grep -oE 'text="[^"]{1,80}"' | head -20 || :
 exit 1
}
echo "Checking the signed 8 to 9 upgrade"
run_adb install v8/JMComic-8.apk
start
sleep 3
expect "$main"
run_adb install -r v9/JMComic-9.apk
run_adb shell dumpsys package "$app" | grep 'versionCode=9 '
start
sleep 5
expect "$main"
run_adb logcat -b crash -d > "$tmp/crashes"
if grep -F "$app" "$tmp/crashes"; then exit 1; fi
echo 'PASS Android signed upgrade 8 -> 9'
run_adb uninstall "$app"
echo "Checking native lock transitions"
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
run_adb install --no-incremental "$tmp/fixture.apk"
run_adb shell locksettings set-pin 693146 >/dev/null
run_adb shell svc power stayon true
run_adb logcat -c
start
expect 'Confirm'
sleep 1
run_adb shell input text 693146
run_adb shell input keyevent 66
expect "$main"
sleep 2
echo "Checking lock on resume"
run_adb shell input keyevent 3
expect_away
start
expect "$app/app.jm.ui.Challenge"
echo "Checking lock on cold start"
run_adb shell am force-stop "$app"
expect_away
start
expect "$app/app.jm.ui.Challenge"
run_adb shell dumpsys window windows | grep -F "$app" | head -4 || true
run_adb logcat -b crash -d > "$tmp/lock-crashes"
if grep -F "$app" "$tmp/lock-crashes"; then exit 1; fi
echo 'PASS Android system confirmation, background lock and cold start'
