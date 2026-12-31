#!/bin/bash
# Prépare les fichiers web et l'icône dans ios/build (mêmes étapes que la compilation Android).
# À lancer sur une copie jetable du dépôt (CI) : les scripts Android écrivent aussi sous android/.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 android/lab/prepare_assets.py
python3 android/lab/prepare_fonts.py
python3 android/lab/prepare_public_photos.py
LAB=android/app/src/main/assets/lab
git show 441748709d4e243de7885d3f0fa28e7643b91445:private-carnet/document-preview.mjs > "$LAB/document-preview.mjs"
mkdir -p "$LAB/vendor" ios/build/web/assets ios/build/Assets.xcassets/AppIcon.appiconset
cp -a private-carnet/vendor/pdfjs "$LAB/vendor/"
rm -rf ios/build/web/assets/lab
cp -a "$LAB" ios/build/web/assets/lab
python3 - <<'PY'
from PIL import Image
icon = Image.open("private-carnet/evasion-icon-v1.png").convert("RGBA")
flat = Image.new("RGB", icon.size, "#34252C")
flat.paste(icon, mask=icon.getchannel("A"))
flat.resize((1024, 1024), Image.Resampling.LANCZOS).save("ios/build/Assets.xcassets/AppIcon.appiconset/icon.png")
PY
cat > ios/build/Assets.xcassets/AppIcon.appiconset/Contents.json <<'J'
{"images":[{"filename":"icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}
J
