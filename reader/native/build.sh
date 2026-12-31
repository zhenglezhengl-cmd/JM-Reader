#!/bin/bash
set -eu
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:?set ANDROID_HOME}"
tools="$sdk/build-tools/35.0.0"
api="$sdk/platforms/android-35/android.jar"
build="$(mktemp -d)"
trap 'rm -rf "$build"' EXIT
mkdir "$build/classes"
javac -encoding UTF-8 -g:none --release 8 -classpath "$api" -d "$build/classes" Privacy.java Challenge.java
"$tools/d8" --release --min-api 23 --lib "$api" --output "$build" "$build"/classes/app/jm/ui/*.class
cp "$build/classes.dex" classes2.dex
sha256sum classes2.dex
