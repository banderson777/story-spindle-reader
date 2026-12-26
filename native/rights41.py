"""Local catalogue and document-bound review checks. No approvals over HTTP or Chrome."""
from pathlib import Path
import datetime as dt
import hashlib
import json
import os
from functools import lru_cache
import subprocess
from xml.sax.saxutils import escape

ROOT = Path(os.environ.get("FRAMEFORGE_AUDIO_ROOT","H:/Frameforge/audio")) / "spindle41"
PIN = "78c1f6a3634461784433961a109b61a4b3068bcd9f9ec27d7e7110304b7699c6"

def registry():
    raw = Path(__file__).with_name("registry41.json").read_bytes().replace(b"\r\n",b"\n")
    if hashlib.sha256(raw).hexdigest()!=PIN:
        raise ValueError("Restore the reviewed 4.1 registry.")
    return json.loads(raw)

def digest(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source,"sha256").hexdigest()

def package(key, root=None):
    if key not in ("northern","southern"):
        raise ValueError("Unknown British voice package.")
    row=registry()[key]
    model=(root or ROOT/"models")/key/("en_GB-"+row["package"]+"-medium.onnx")
    return [(model,row["model"]), (model.with_suffix(".onnx.json"),row["config"]),
            (model.with_name("MODEL_CARD"),row["card"])]


@lru_cache(maxsize=1)
def voices():
    reg=registry()
    rows={"northern":("northern",0,reg["northern"]["name"])}
    for i in range(reg["southern"]["speakers"]):
        rows[f"south{i+1:02}"]=("southern",i,reg["southern"]["name"]+f" {i+1:02}")
    for gender in ("male","female"):
        for name in reg["licensed"][gender]:
            rows["rs-"+name.lower()]=("licensed",None,name+" · "+gender.title())
        rows["studio-"+gender]=("studio",0,"Commissioned · "+gender.title())
    return rows

def identity(key):
    if not isinstance(key,str) or key not in voices():
        raise ValueError("Unknown British voice.")
    return voices()[key]

def check_local():
    import ctypes
    if not ROOT.is_absolute() or str(ROOT).startswith("\\\\"):
        raise ValueError("Use a local drive for speech and rights data.")
    root = ROOT.resolve()
    if os.name=="nt" and ctypes.windll.kernel32.GetDriveTypeW(root.anchor) not in (2,3,6):
        raise ValueError("Use a local drive for speech and rights data.")
    for name in ("OneDrive","OneDriveConsumer","OneDriveCommercial"):
        if os.environ.get(name) and root.is_relative_to(Path(os.environ[name]).resolve()):
            raise ValueError("Move the voice data outside OneDrive.")

def review_dir(key):
    identity(key)
    check_local()
    return ROOT/"reviews"/key

def evidence(key):
    kind,_,_=identity(key)
    folder=review_dir(key)
    names=["licence","performer","sources"]
    if kind=="studio":
        names+=["training"]
    proofs={}
    for name in names:
        file=folder/(name+".pdf")
        if not file.is_file() or file.is_symlink():
            raise ValueError("Missing reviewed evidence: "+name+".pdf")
        with file.open("rb") as stream:
            if stream.read(5)!=b"%PDF-":
                raise ValueError("Expected PDF evidence for "+name+".")
        proofs[name]=digest(file)
    if len(set(proofs.values()))!=len(names):
        raise ValueError("Supply separate licence, performer and source evidence.")
    return proofs

def assets(key):
    kind,_,_=identity(key)
    if kind=="licensed":
        folder=ROOT/"professional"
        return [folder/"ReadSpeakerBridge.exe",folder/(key+".lic"),folder/(key+".voice")]
    if kind=="studio":
        folder=ROOT/"studio"/key/"release"
        return [folder/"model.onnx",folder/"model.onnx.json",folder.parent/"dataset.json",folder.parent/"metadata.csv"]
    return [p for p,_ in package(kind)]

def asset_hashes(key):
    paths=assets(key)
    if not all(p.is_file() and p.stat().st_size>0 and not p.is_symlink() for p in paths):
        raise ValueError("Required local engine, voice or licence file is missing.")
    result=[digest(p) for p in paths]
    kind=identity(key)[0]
    if kind in ("northern","southern") and result!=[expected for _,expected in package(kind)]:
        raise ValueError("British voice files changed. Reinstall the reviewed package.")
    return result

def seal(data, *, opening=False):
    """Windows user-bound integrity for reviews and capture notes. Never accept unsigned JSON."""
    import ctypes as c
    class Blob(c.Structure):
        _fields_=[("count",c.c_uint32),("ptr",c.c_void_p)]
    buf=c.create_string_buffer(data)
    src=Blob(len(data),c.addressof(buf))
    out=Blob()
    api=c.windll.crypt32
    call=api.CryptUnprotectData if opening else api.CryptProtectData
    if not call(c.byref(src),None,None,None,None,1,c.byref(out)):
        raise ValueError("Cannot verify the Windows account seal. Repeat the local review.")
    try:
        return c.string_at(out.ptr,out.count)
    finally:
        c.windll.kernel32.LocalFree(c.c_void_p(out.ptr))

def sealed(row):
    data=json.dumps(row,sort_keys=True).encode()
    return json.dumps(dict(row,seal=seal(hashlib.sha256(data).digest()).hex()),indent=2)

def unseal(file):
    row=json.loads(file.read_text("utf8"))
    if not isinstance(row,dict) or not isinstance(row.get("seal"),str):
        raise ValueError("Missing local review seal.")
    saved=bytes.fromhex(row.pop("seal"))
    if not saved or seal(saved,opening=True)!=hashlib.sha256(json.dumps(row,sort_keys=True).encode()).digest():
        raise ValueError("Local record changed after review.")
    return row

def read_record(key):
    file=review_dir(key)/"grant.json"
    if not file.exists():return None
    try:
        record=unseal(file)
        if not isinstance(record,dict) or record.get("voice")!=key or record.get("registry")!=PIN:
            raise ValueError()
        if not isinstance(record.get("rights"),list) or not all(
                x in ("private","commercial","publication","training","direction") for x in record["rights"]):
            raise ValueError()
        if not all(isinstance(record.get(k),str) and record[k].strip() for k in ("reference","conditions","credit","expiry")):
            raise ValueError()
        expiry=dt.date.fromisoformat(record["expiry"])
    except (ValueError,TypeError) as exc:
        raise ValueError("Invalid local review. Have it checked again.") from exc
    if expiry<dt.datetime.now(dt.timezone.utc).date():
        raise ValueError("The local rights review expired.")
    if record.get("proofs")!=evidence(key):
        raise ValueError("Evidence changed since the local review.")
    return record

def permission(key,scope="private",direction=False,*,check_assets=False):
    """A local operator's review, never an assertion of legal clearance."""
    kind,_,name=identity(key)
    if scope not in ("private","commercial","publication","training"):
        raise ValueError("Unknown intended use.")
    if (review_dir(key)/"revoked").exists():
        raise ValueError(name+" is suspended.")
    record=read_record(key)
    if scope=="training" and kind!="studio":
        raise ValueError("Stock and licensed voices cannot be used for training.")
    if record is None:
        if kind not in ("northern","southern") or scope!="private":
            raise ValueError(name+" needs documented permission for "+scope+".")
        if check_assets:asset_hashes(key)
        return None
    needed={"training"} if scope=="training" else {"private",scope}
    if scope=="publication":needed.add("commercial")
    if kind=="studio":needed.add("training")
    if direction:needed.add("direction")
    if not needed.issubset(record["rights"]):
        raise ValueError(name+" lacks permission for the selected use or direction.")
    if scope!="training" and (check_assets or kind in ("licensed","studio")):
        if asset_hashes(key)!=record.get("assets"):
            raise ValueError("Installed voice or engine differs from the reviewed version.")
    return record

def policy(key, verified=None):
    kind,index,name=identity(key)
    item={"name":name,"kind":kind,"speaker":index,"ready":False,"rights":[]}
    try:
        if kind=="studio":
            try:
                permission(key,"training")
                item["rights"].append("training")
            except ValueError:
                pass
        shared=verified is not None and kind in verified
        record=permission(key,check_assets=not shared)
        if kind in ("northern","southern"):
            if shared and record and record.get("assets")!=[expected for _,expected in package(kind)]:
                raise ValueError("Installed voice differs from the reviewed version.")
            if verified is not None:verified.add(kind)
        item["ready"]=True
        if record:
            item.update(rights=record["rights"],expires=record["expiry"],conditions=record["conditions"],
                        credit=record["credit"],reference=record["reference"],status="Locally reviewed")
        else:
            item.update(rights=["private","direction"],status="Private only · releases unverified")
    except (ValueError,OSError) as exc:
        item["status"]=str(exc) if isinstance(exc,ValueError) else "Cannot read local evidence."
    return item

def catalogue():
    reg=registry()
    verified=set()
    return {"voices":{k:policy(k,verified) for k in voices()},"register":reg}

def credits(key,scope):
    kind,index,name=identity(key)
    info=registry()
    record=permission(key,scope,check_assets=True)
    lines=[name+" · "+key+" · "+scope]
    if kind in ("northern","southern"):
        package_info=info[kind]
        lines.extend([info["engine"],info["recordings"],package_info["base"],
                      f'{info["publisher"]}/blob/{info["revision"]}/en/en_GB/{package_info["package"]}/medium/MODEL_CARD',
                      "Unmodified stock model · speaker index "+str(index)+" · SHA-256 "+package_info["model"]])
    elif kind=="licensed":
        lines.append(info["licensed"]["provider"])
    else:
        lines.append("Local commissioned Piper voice · "+info["engine"])
    if record:
        lines.extend(["Local review "+record["reference"]+" · valid through "+record["expiry"],
                      record["conditions"],record["credit"],"Reviewed asset hashes "+" ".join(record["assets"])])
    else:
        lines.append("Private local use only. No commercial permission or publication clearance.")
    return "\n".join(lines)

def professional(req,controls):
    """Local vendor adapter protocol. Never select a path, command or SSML from the page."""
    voice=req["voice"]
    if identity(voice)[0]!="licensed":raise ValueError("Select a licensed SDK voice.")
    permission(voice,direction=req["cue"]!="Original",check_assets=True)
    executable,lic,pack=assets(voice)
    text=req["text"]
    payload={"voice":voice[3:],"license":lic.name,"package":pack.name,"rate":22050,
             "offline":True,"text":text,"format":"text"}
    if req["cue"]!="Original":
        speed,volume,gap=controls
        pitch={"Joy":4,"Sadness":-3,"Fear":3,"Question":3,"Suspicion":-2}.get(req["cue"],0)
        rate=round(100*speed*req["speed"])
        payload.update(format="ssml",text=(
            '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-GB">'
            f'<prosody rate="{rate}%" pitch="{pitch:+d}%" volume="{round(volume*100)}">'
            f'{escape(text)}</prosody><break time="{round(gap*1000)}ms"/></speak>'))
    try:
        proc=subprocess.run([str(executable),"--offline-stdio"],cwd=executable.parent,
            input=json.dumps(payload).encode(),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,
            timeout=90,creationflags=subprocess.CREATE_NO_WINDOW,check=True)
    except (OSError,subprocess.SubprocessError) as exc:
        raise ValueError("Licensed offline synthesis failed. Check the SDK, bridge and licence.") from exc
    permission(voice,direction=req["cue"]!="Original",check_assets=True)
    return proc.stdout
