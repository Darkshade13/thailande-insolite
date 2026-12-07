"""Prepare pinned, openly licensed Inter locally for offline Lab WebView use."""
from pathlib import Path
import hashlib
import urllib.request
from urllib.parse import quote

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'app/src/main/assets/lab/fonts'
OUT.mkdir(parents=True,exist_ok=True)
COMMIT="4662aa00aa3cbe69de11428b65ead922c2ab9683"
FILES={
    "Inter[opsz,wght].ttf":("Inter.ttf","047c92f6e2212473dc436020afed689527076d44"),
    "OFL.txt":("OFL-Inter.txt","21f6aff961064c2e429f570995e446bcdd555422"),
}
def git_blob(data):
    return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
for source,(target,sha) in FILES.items():
    path=OUT/target
    if path.exists() and git_blob(path.read_bytes())==sha:
        continue
    url="https://raw.githubusercontent.com/google/fonts/"+COMMIT+"/ofl/inter/"+quote(source)
    with urllib.request.urlopen(url,timeout=20) as response:
        if response.geturl()!=url:
            raise RuntimeError("Unexpected font source redirect")
        data=response.read(1500001)
    if len(data)>1500000 or git_blob(data)!=sha:
        raise RuntimeError("Font or license integrity mismatch: "+target)
    if target.endswith(".ttf") and data[:4]!=b"\x00\x01\x00\x00":
        raise RuntimeError("Unexpected font format")
    path.write_bytes(data)
print("Pinned Inter variable font and SIL OFL license verified for offline use")
