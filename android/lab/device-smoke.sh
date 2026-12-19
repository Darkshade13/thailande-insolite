#!/usr/bin/env bash
# Smoke test of a real, signed Lab APK in Android; no personal account or credentials.
set -euo pipefail
APK="$1"
OUT="$2"
mkdir -p "$OUT"
PKG="${3:-com.evasion.lab}"
PREVIOUS_APK="${4:-}"
PREVIOUS_CODE="${5:-}"
EXPECTED_CODE="${6:-}"
ACTIVITY="$PKG/fr.evasion.carnet.MainActivity"
adb wait-for-device
adb shell getprop ro.build.version.release > "$OUT/android-version.txt"
adb shell getprop ro.build.version.sdk >> "$OUT/android-version.txt"
if [[ -n "$PREVIOUS_APK" ]]; then
  adb install "$PREVIOUS_APK"
  adb shell dumpsys package "$PKG" | grep -E 'versionCode=|versionName=' > "$OUT/previous-package-version.txt"
  grep -Fq "versionCode=$PREVIOUS_CODE " "$OUT/previous-package-version.txt"
fi
adb install -r "$APK"
adb shell dumpsys package "$PKG" | grep -E 'versionCode=|versionName=' > "$OUT/package-version.txt"
if [[ -n "$EXPECTED_CODE" ]]; then
  grep -Fq "versionCode=$EXPECTED_CODE " "$OUT/package-version.txt"
fi
adb shell logcat -b crash -c
adb shell input keyevent 82 || true

open_and_check() {
  local label="$1"
  adb shell am force-stop "$PKG"
  adb shell am start -W -n "$ACTIVITY" | tee "$OUT/$label-start.txt"
  grep -q 'Status: ok' "$OUT/$label-start.txt"
  local found=0
  local launcher_recovered=0
  for attempt in $(seq 1 12); do
    adb shell rm -f /sdcard/evasion-window.xml
    adb shell uiautomator dump /sdcard/evasion-window.xml >/dev/null 2>&1 || true
    if adb pull /sdcard/evasion-window.xml "$OUT/$label-ui.xml" >/dev/null 2>&1; then
      if python3 - "$OUT/$label-ui.xml" "$PKG" <<'PY'
import sys
import xml.etree.ElementTree as ET
try:
    nodes = list(ET.parse(sys.argv[1]).iter("node"))
    if any(n.get("package") == "android" and n.get("text") == "Pixel Launcher isn't responding" for n in nodes):
        sys.exit(42)
    text = " ".join(n.get("text", "") + " " + n.get("content-desc", "")
                    for n in nodes if n.get("package") == sys.argv[2])
    assert "Se connecter" in text and ("Adresse e-mail" in text or "Mot de passe" in text)
except (AssertionError, OSError, ET.ParseError):
    sys.exit(1)
PY
      then
        found=1
        break
      else
        local view_status=$?
        if [ "$view_status" = 42 ] && [ "$launcher_recovered" = 0 ] &&
           [ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" = 1 ]; then
          launcher_recovered=1
          cp "$OUT/$label-ui.xml" "$OUT/$label-launcher-anr.xml"
          echo "::warning::Pixel Launcher ANR on the emulator. Stopping the launcher and foregrounding Lab."
          adb shell am force-stop com.google.android.apps.nexuslauncher
          adb shell am start -W -n "$ACTIVITY" | tee "$OUT/$label-foreground.txt"
        fi
      fi
    fi
    sleep 2
  done
  adb exec-out screencap -p > "$OUT/$label-screen.png"
  adb shell pidof "$PKG" | tee "$OUT/$label-pid.txt"
  test -s "$OUT/$label-pid.txt"
  if [ "$found" != 1 ]; then
    echo "::error::Lab login UI not found in Android accessibility tree"
    return 1
  fi
}
check_exit_prompt() {
  adb shell input keyevent KEYCODE_BACK
  adb shell uiautomator dump /sdcard/evasion-exit.xml >/dev/null
  adb pull /sdcard/evasion-exit.xml "$OUT/root-exit-ui.xml" >/dev/null
  python3 - "$OUT/root-exit-ui.xml" "$PKG" <<'PYTHON'
import sys
import xml.etree.ElementTree as ET

nodes = [node for node in ET.parse(sys.argv[1]).iter("node") if node.get("package") == sys.argv[2]]
assert any(node.get("text") == "Quitter Évasion ?" for node in nodes)
buttons = {node.get("text", "").casefold() for node in nodes
           if node.get("class") == "android.widget.Button" and node.get("enabled") == "true"}
assert {"annuler", "quitter"} <= buttons, buttons
PYTHON
  adb shell input keyevent KEYCODE_BACK
  adb shell uiautomator dump /sdcard/evasion-cancel-exit.xml >/dev/null
  adb pull /sdcard/evasion-cancel-exit.xml "$OUT/root-exit-cancelled-ui.xml" >/dev/null
  python3 - "$OUT/root-exit-cancelled-ui.xml" "$PKG" <<'PYTHON'
import sys
import xml.etree.ElementTree as ET

nodes = list(ET.parse(sys.argv[1]).iter("node"))
assert any(node.get("package") == sys.argv[2] and
           "Se connecter" in (node.get("text"), node.get("content-desc")) for node in nodes)
assert all(node.get("text") != "Quitter Évasion ?" for node in nodes)
PYTHON
  echo "PASS: Android KEYCODE_BACK shows the exit confirmation at login; dismissing it returns to login."
}
open_and_check first-open
check_exit_prompt
open_and_check cold-reopen
adb shell logcat -b crash -d > "$OUT/crash-log.txt"
if grep -Fq "Process: $PKG" "$OUT/crash-log.txt"; then
  echo "::error::Lab Android process crashed"
  exit 1
fi
echo "PASS: signed Lab installed, real Android WebView login UI visible, cold reopen successful, no detected app crash. No authenticated feature or biometric sensor validation."
