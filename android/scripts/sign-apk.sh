#!/usr/bin/env bash
# Re-sign an existing, verified Évasion Android candidate with the owner-controlled update key.
set -euo pipefail
umask 077
die() { printf '%s\n' "$*" >&2; exit 1; }

[[ $# -ge 2 && $# -le 3 ]] || die 'Usage: sign-apk.sh INPUT.apk OUTPUT.apk [last-stable.apk]'
: "${ANDROID_HOME:?SDK path required}" "${EVASION_KEYSTORE:?keystore file required}" \
  "${EVASION_STORE_PASSWORD:?keystore password required}" "${EVASION_KEY_PASSWORD:?key password required}" \
  "${EVASION_CERT_SHA256:?expected public certificate SHA-256 required}"
export EVASION_STORE_PASSWORD EVASION_KEY_PASSWORD
input=$1 output=$2 previous=${3:-}
tools="$ANDROID_HOME/build-tools/35.0.0"
apksigner="$tools/apksigner"
aapt="$tools/aapt"
[[ -x $apksigner && -x $aapt ]] || die 'Android build-tools 35.0.0 are required.'
[[ -f $input && -f $EVASION_KEYSTORE ]] || die 'Candidate or keystore missing.'
[[ ! -e $output && ! -L $output && -d $(dirname -- "$output") ]] || die 'Output already exists or its directory is missing.'
expected=$(printf '%s' "$EVASION_CERT_SHA256" | tr -d ':' | tr '[:upper:]' '[:lower:]')
[[ $expected =~ ^[0-9a-f]{64}$ ]] || die 'Invalid expected SHA-256 fingerprint.'

fingerprint() {
  local result
  result=$("$apksigner" verify --print-certs "$1") || return 1
  [[ $(grep -cE '^Signer #[0-9]+ certificate SHA-256 digest:' <<< "$result") -eq 1 ]] || return 1
  awk '/^Signer #1 certificate SHA-256 digest:/{print tolower($NF)}' <<< "$result"
}
version_code() {
  local metadata code
  metadata=$("$aapt" dump badging "$1") || return 1
  grep -q "^package: name='fr.evasion.carnet' " <<< "$metadata" || return 1
  ! grep -q '^application-debuggable' <<< "$metadata" || return 1
  code=$(sed -n "s/^package:.* versionCode='\([0-9][0-9]*\)'.*/\1/p" <<< "$metadata")
  [[ $code =~ ^[1-9][0-9]{0,8}$ ]] || return 1
  printf '%s\n' "$code"
}
fingerprint "$input" >/dev/null || die 'Candidate must already have one valid Android signature.'
version=$(version_code "$input") || die 'Candidate is not a non-debuggable fr.evasion.carnet APK.'
(( version >= 6 )) || die 'Candidate predates the verified official-icon build.'
if [[ -n $previous ]]; then
  old_version=$(version_code "$previous") || die 'Previous APK package/version invalid.'
  [[ $(fingerprint "$previous") == "$expected" ]] || die 'Previous APK uses a different signing key; in-place update is not possible.'
  (( version > old_version )) || die 'An update must have a higher versionCode than the last stable APK.'
fi
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
"$apksigner" sign --ks "$EVASION_KEYSTORE" --ks-key-alias "${EVASION_KEY_ALIAS:-evasion}" \
  --ks-pass env:EVASION_STORE_PASSWORD --key-pass env:EVASION_KEY_PASSWORD \
  --out "$work/signed.apk" "$input"
actual=$(fingerprint "$work/signed.apk") || die 'The new Android signature did not verify.'
[[ $actual == "$expected" ]] || die 'Signing key differs from the expected update certificate.'
[[ $(version_code "$work/signed.apk") == "$version" ]] || die 'APK package or version changed during signing.'
if "$apksigner" verify --print-certs "$work/signed.apk" | grep -q 'CN=Android Debug'; then
  die 'Temporary debug certificates cannot be used for stable signing.'
fi
mv -n -- "$work/signed.apk" "$output"
[[ ! -e $work/signed.apk ]] || die 'Output was created by another process.'
printf 'Signed and verified: fr.evasion.carnet versionCode=%s; SHA-256 certificate=%s\n' "$version" "$actual"
