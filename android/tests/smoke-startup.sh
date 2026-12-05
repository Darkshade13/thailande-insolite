#!/usr/bin/env bash
set -euo pipefail
APK="${1:?APK required}"
PKG=fr.evasion.carnet
adb install "$APK"
check_start() {
  local mode="$1"
  adb shell am force-stop "$PKG"
  adb shell cmd uimode night "$mode"
  adb logcat -c
  adb shell am start -W -n "$PKG/.MainActivity" | tee /tmp/evasion-start.txt
  grep -q 'Status: ok' /tmp/evasion-start.txt
  for i in $(seq 1 30); do
    if adb logcat -d -s EvasionStartup:I '*:S' | grep -q 'webview-ready'; then break; fi
    sleep 1
  done
  sleep 5
  adb shell pidof "$PKG"
  adb shell dumpsys activity activities | grep -E 'mResumedActivity|topResumedActivity' | grep -F "$PKG"
  adb logcat -d -s EvasionStartup:I '*:S' | tee /tmp/evasion-app-start.txt
  grep -q 'webview-ready' /tmp/evasion-app-start.txt
  if grep -q 'startup-error:' /tmp/evasion-app-start.txt; then exit 1; fi
  adb logcat -d -b crash > /tmp/evasion-crash.txt
  if grep -Fq "Process: $PKG" /tmp/evasion-crash.txt; then cat /tmp/evasion-crash.txt; exit 1; fi
  echo "Android 16 startup passed: $mode"
}
check_start no
check_start yes
