"""Prepare public, attributed V19.19 destination photos for the isolated Lab APK."""
import io, json, pathlib, urllib.request, urllib.parse
from PIL import Image, ImageOps
from concurrent.futures import ThreadPoolExecutor
ROOT=pathlib.Path(__file__).resolve().parents[1]
ASSETS=ROOT/'app/src/main/assets/lab'
MANIFEST=json.loads((ROOT/'lab/public-photos-v1919.json').read_text(encoding='utf-8'))
LIMIT=8_000_000
Image.MAX_IMAGE_PIXELS=40_000_000
def approved(url):
    u=urllib.parse.urlsplit(url)
    return u.scheme=='https' and u.netloc in ('upload.wikimedia.org','thumb.wikimedia.org') and u.path.startswith('/wikipedia/commons/') and not u.query and not u.fragment
class RestrictRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not approved(newurl): raise ValueError('Unapproved redirect')
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def prepare(item):
    key, p=item
    path=ASSETS/p['local']
    if path.parent!=ASSETS/'photos' or path.suffix!='.jpg': raise ValueError('Invalid photo path')
    path.parent.mkdir(parents=True,exist_ok=True)
    for url in p['alternatives']:
        if not approved(url): raise ValueError('Unapproved photo URL')
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'EvasionLab/20.69 (https://github.com/Darkshade13/thailande-insolite; public licensed photo preparation)'})
            with urllib.request.build_opener(RestrictRedirect()).open(req,timeout=8) as r:
                if not approved(r.geturl()) or not r.headers.get('Content-Type','').startswith('image/'): continue
                data=r.read(LIMIT+1)
            if len(data)>LIMIT: continue
            with Image.open(io.BytesIO(data)) as im:
                im=ImageOps.exif_transpose(im)
                if im.width<280 or im.height<160 or im.width*im.height>40_000_000: continue
                if key in ("las vegas","san sebastian","florence","dubai") and (im.width<960 or im.height<550 or im.width/im.height<1.25): continue
                im.thumbnail((1280,1280))
                im.convert('RGB').save(path,format='JPEG',quality=87,optimize=True)
            return key,True
        except Exception as e:
            print(f'Photo {key}: source unavailable ({type(e).__name__})',flush=True)
    return key,False
if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(prepare,MANIFEST.items()))
    print('Public destination photos packaged:',sum(ok for _,ok in results),'/',len(results))
    for key,ok in results:
        if not ok: print(f'::warning::Public photo unavailable for {key}; runtime approved fallbacks remain enabled.')
