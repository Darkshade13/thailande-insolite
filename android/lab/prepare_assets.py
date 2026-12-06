from PIL import Image
from pathlib import Path
import math
root=Path(__file__).resolve().parents[2]
res=root/'android/app/src/main/res'
assets=root/'android/app/src/main/assets/lab'
assets.mkdir(parents=True,exist_ok=True)
original=Image.open(root/'private-carnet/evasion-icon-512.png').convert('RGBA')
assert original.size==(512,512)
# Letter body centre measured on original artwork, not whole square.
cx,cy=256,225
# Fit all nontransparent art safely inside the adaptive mask's inner circle.
radius=max(math.hypot(x-cx,y-cy) for y in range(512) for x in range(512) if original.getpixel((x,y))[3]>32)
scale=min(240/512,140/radius)
size=round(512*scale)
canvas=Image.new('RGBA',(432,432),(0,0,0,0))
canvas.alpha_composite(original.resize((size,size),Image.Resampling.LANCZOS),(round(216-cx*size/512),round(216-cy*size/512)))
(res/'drawable').mkdir(exist_ok=True)
canvas.save(res/'drawable/lab_icon_foreground.png')
# Existing notification class still references this resource, although Lab does not register reminders.
original.save(res/'drawable/evasion_logo.png')
logo=Image.open(root/'private-carnet/evasion-logo-v0.png').convert('RGBA')
logo.save(assets/'logo.png')
print('Icon foreground',size,'px; word centre',216,216)
