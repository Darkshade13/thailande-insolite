from PIL import Image
from pathlib import Path
import hashlib
root=Path(__file__).resolve().parents[2]
res=root/'android/app/src/main/res'
assets=root/'android/app/src/main/assets/lab'
assets.mkdir(parents=True,exist_ok=True)
source=root/'private-carnet/evasion-icon-v1.png'
expected='5b81ad5611541c48ddd5caa28bed85257d284c7ec651e5a34c11b1fd455f9867'
if not source.is_file():
    raise SystemExit('Missing approved V1 PNG: private-carnet/evasion-icon-v1.png')
assert hashlib.sha256(source.read_bytes()).hexdigest()==expected, 'Wrong approved V1 variant; original bytes required'
original=Image.open(source).convert('RGBA')
assert original.size==(1254,1254)
# Preserve approved composition, aspect ratio and centered frame.
# 66dp foreground within 108dp adaptive layer; no asymmetric translation.
canvas=Image.new('RGBA',(432,432),(0,0,0,0))
size=264
canvas.alpha_composite(original.resize((size,size),Image.Resampling.LANCZOS),((432-size)//2,(432-size)//2))
(res/'drawable').mkdir(exist_ok=True)
canvas.save(res/'drawable/lab_icon_foreground.png')
original.resize((512,512),Image.Resampling.LANCZOS).save(res/'drawable/evasion_logo.png')
logo=Image.open(root/'private-carnet/evasion-logo-v0.png').convert('RGBA')
logo.save(assets/'logo.png')
print('Approved V1 checksum verified; centered 66dp foreground; horizontal logo V0 unchanged')
