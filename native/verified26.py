"""Stock speech only. Never load an unverified bundle or fall back to a voice library."""
from pathlib import Path
import hashlib
import json
import os

ROOT = Path(os.environ.get("FRAMEFORGE_AUDIO_ROOT", "H:/Frameforge/audio"))
REGISTER = Path(__file__).resolve().parents[1]/"extension/register26.js"
PIN = "ae535d0555cc9338a1d13fe152f4fe8c037c13b826be925da2e804b6327023d5"
last = None


def registry():
    raw = REGISTER.read_bytes().replace(b"\r\n", b"\n")
    if hashlib.sha256(raw).hexdigest() != PIN:
        raise ValueError("The source register changed. Restore the reviewed v2.6 release.")
    return json.loads(raw.decode("utf8").split(" = ",1)[1].strip().removesuffix(";"))


def verify(root=None, full=False):
    global last
    source = registry()
    paths = [(root or ROOT)/name for name in source["checksums"]]
    def stamp():
        result=[]
        for path in paths:
            if not path.is_file() or path.is_symlink():
                raise ValueError("Missing or linked Kokoro file. Restore the reviewed v1.0 bundle.")
            s=path.stat()
            result.append((str(path),s.st_ino,s.st_size,s.st_mtime_ns,s.st_ctime_ns))
        return tuple(result)
    current=stamp()
    if full or last != current:
        for path in paths:
            digest=hashlib.sha256()
            with path.open("rb") as f:
                for block in iter(lambda:f.read(2**20),b""):
                    digest.update(block)
            if digest.hexdigest()!=source["checksums"][path.name]:
                raise ValueError("Kokoro file differs from the reviewed release. Speech and export blocked.")
        if stamp()!=current:
            raise ValueError("Kokoro files changed during verification.")
        last=current
    return source


def handle(request,standard):
    if set(request)-{"op","action","operation","voice","text","speed","approved"} or request.get("approved") is not True:
        raise ValueError("Use a reviewed voice and confirm the input rights first.")
    op=request.get("operation")
    if op not in ("verify","speak"):
        raise ValueError("Unsupported licensed voice operation.")
    source=verify(full=op=="verify")
    if request.get("voice") not in source["voices"]:
        raise ValueError("Only the reviewed English stock voices are eligible.")
    if op=="verify":
        return dict(verified=True,files=source["checksums"],version=source["version"],pin=PIN)
    text=request.get("text")
    speed=request.get("speed")
    if not isinstance(text,str) or not 0<len(text.strip())<=320 or type(speed) not in (float,int) or not .7<=speed<=1.5:
        raise ValueError("Check the text and speed.")
    return standard(text,request["voice"],speed)


def notice(voices):
    source=verify(full=True)
    if not voices or set(voices)-set(source["voices"]):
        raise ValueError("An unknown Kokoro voice was requested.")
    return "\n\n".join(["Story Spindle • Kokoro component only • "+", ".join(sorted(voices)),
        "Other inputs and engines in a legacy project require separate review.",
        source["credits"],json.dumps(source["checksums"],indent=2),source["apache"],source["mit"]])
