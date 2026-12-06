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
# Adapt the launcher rendering only; preserve the checksum-locked master.
import math
def android_foreground(original):
    n=540
    im=original.resize((n,n),Image.Resampling.LANCZOS)
    alpha=im.getchannel('A')
    c=(n-1)/2
    count=720
    radii=[]
    for i in range(count):
        a=2*math.pi*i/count
        dx,dy=math.cos(a),math.sin(a)
        for k in range(1420,0,-3):
            r=k/1000
            x,y=round(c*(1+r*dx)),round(c*(1+r*dy))
            if 0<=x<n and 0<=y<n and alpha.getpixel((x,y))>=128:
                break
        radii.append(r)
    def src(x,y):
        dx,dy=(x-c)/c,(y-c)/c
        r=math.hypot(dx,dy)
        if r==0:
            return c,c
        theta=math.atan2(dy,dx)%(2*math.pi)
        pos=theta*count/(2*math.pi)
        j=int(pos)%count
        f=pos-int(pos)
        old=radii[j]*(1-f)+radii[(j+1)%count]*f
        ux,uy=dx/r,dy/r
        new=.985*(abs(ux)**2.7+abs(uy)**2.7)**(-1/2.7)
        # Central wordmark remains in place; rounding starts near the perimeter.
        inner=.80
        mapped=r if r<=inner else inner+(r-inner)*(old-inner)/(new-inner)
        return c*(1+ux*mapped),c*(1+uy*mapped)
    mesh=[]
    for y in range(0,n,10):
        for x in range(0,n,10):
            X,Y=min(x+10,n),min(y+10,n)
            quad=tuple(q for pt in [(x,y),(x,Y),(X,Y),(X,y)] for q in src(*pt))
            mesh.append(((x,y,X,Y),quad))
    warped=im.transform((n,n),Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
    size=276
    canvas=Image.new('RGBA',(432,432))
    canvas.alpha_composite(warped.resize((size,size),Image.Resampling.LANCZOS),((432-size)//2,(432-size)//2))
    assert canvas.size==(432,432)
    return canvas

canvas=android_foreground(original)
(res/'drawable').mkdir(exist_ok=True)
canvas.save(res/'drawable/lab_icon_foreground.png')
original.resize((512,512),Image.Resampling.LANCZOS).save(res/'drawable/evasion_logo.png')
logo=Image.open(root/'private-carnet/evasion-logo-v0.png').convert('RGBA')
logo.save(assets/'logo.png')
print('Approved V1 checksum verified; centered 69dp rounded foreground; Samsung-oriented superellipse 2.7; horizontal logo V0 unchanged')
