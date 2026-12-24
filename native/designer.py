"""Voice Designer v2.6. Shared, path-free protocol for Chrome and Studio."""
import rights
import base64
import json
import math
from pathlib import Path
import re
import secrets
import shutil
import sys
import time
import uuid
import wave

from production import DATA, LIBRARY, Production, convert
import clone_audio as cloning
import accents
import regional
import performance
import quality
import advanced_clone as advanced
import identity
import natural

CONFIG = json.loads((Path(__file__).resolve().parents[1] / "extension/voice-data.json").read_text("utf8"))
TRAITS = CONFIG["traits"]
DRAFTS = DATA / "Auditions"
PROFILES = DATA / "Profiles"
TOKEN = re.compile(r"[a-f0-9]{32}")
TTL = 86400
COLLECTION=Path(__file__).parent/"collection"
CHARACTERS={row[0]:row for row in CONFIG["collection"]}
QUALITIES=("original","fidelity","character")


def field(obj, key, maximum, required=True):
    value = obj.get(key, "")
    if not isinstance(value, str) or len(value)>maximum or (required and not value.strip()):
        raise ValueError(f"Check {key}. Use up to {maximum} characters.")
    return " ".join(value.split())


def profile(data):
    if not isinstance(data, dict):
        raise ValueError("Missing voice settings.")
    result = {}
    if "performance" in data:
        result["performance"]=performance.checked(data["performance"])
    if "quality" in data:
        if data["quality"] not in QUALITIES:
            raise ValueError("Choose Original, High Fidelity or Character.")
        result["quality"]=data["quality"]
    if data.get("preset") in {row[0] for row in CONFIG["presets"]}:
        result["preset"]=data["preset"]
    for key, allowed in (("gender","genders"), ("accent","accents"), ("strength","strengths")):
        if data.get(key) not in CONFIG[allowed]:
            raise ValueError("Choose a supported " + key + ".")
        result[key] = data[key]
    values = data.get("values")
    if not isinstance(values,dict):
        raise ValueError("Missing voice controls.")
    result["values"] = {}
    for key, *_ in TRAITS:
        lo,hi = (1,120) if key=="age" else (0,100)
        n = values.get(key)
        if type(n) is not int or not lo<=n<=hi:
            raise ValueError(f"Invalid {key} setting.")
        result["values"][key]=n
    result["notes"]=field(data,"notes",140,False)
    if "dialect" in data:
        d=data["dialect"]
        if (not isinstance(d,dict) or d.get("language") not in CONFIG["languages"]
                or d.get("secondary") not in CONFIG["accents"]):
            raise ValueError("Choose a supported language and accent.")
        controls={"language":d["language"],"secondary":d["secondary"]}
        for key in ["mix"]+[row[0] for row in CONFIG["accentControls"]]:
            if type(d.get(key)) is not int or not 0<=d[key]<=100:
                raise ValueError("Invalid accent control.")
            controls[key]=d[key]
        result["dialect"]=controls
    if "transform" in data:
        t=data["transform"]
        if not isinstance(t,dict) or type(t.get("ageEnabled")) is not bool:
            raise ValueError("Invalid transformation settings.")
        result["transform"]={key:cloning.number(t,key) for key in
                             ("identity","amount","preserveAccent","freedom")}
        result["transform"]["ageEnabled"]=t["ageEnabled"]
        if "analysisId" in t:
            result["transform"]["analysisId"]=token_id(t["analysisId"])
            locks=t.get("locks",[])
            if not isinstance(locks,list) or any(not isinstance(k,str) or k not in result["values"] for k in locks):
                raise ValueError("Invalid slider locks.")
            result["transform"]["locks"]=list(dict.fromkeys(locks))
    if "clone" in data:
        if "transform" not in result:raise ValueError("Select an imported voice for Advanced cloning.")
        result["clone"]=advanced.settings(data["clone"])
    if "transfer" in data:
        if "transform" not in result:
            raise ValueError("Choose a starting voice for accent application.")
        result["transfer"]=accents.transfer(data["transfer"])
    result["text"]=field(data,"text",220)
    if not any(c.isalnum() for c in result["text"]):
        raise ValueError("Enter a spoken line.")
    return result


def accent_direction(p):
    primary=p["accent"]
    d=p.get("dialect")
    if "transfer" in p and p["transfer"]["power"]:
        language=d.get("language") if d else None
        return ([f"speak in {language}"] if language and language!="English"
                and p["transform"]["amount"] else [])+accents.apply(p)
    if not d:
        return [] if primary=="Unspecified" else [p["strength"].lower()+" "+primary+" accent"]
    t=p.get("transform",{})
    if not t.get("amount",100):
        return []
    parts=[] if d["language"]=="English" else ["speak in "+d["language"]]
    if primary=="Unspecified" or t.get("preserveAccent")==100:
        return parts
    amount=round(d["strength"]*(1-t.get("preserveAccent",0)/100)*t.get("amount",100)/100)
    if amount==0:
        return parts
    if not parts:parts.append("speak English")
    intensity="subtle" if amount<35 else "natural" if amount<75 else "pronounced"
    other,mix=d["secondary"],d["mix"]
    if other not in ("Unspecified",primary) and mix:
        primary=other if mix==100 else f"{primary} {100-mix}% and {other} {mix}% blended"
    parts.append(f"{intensity} {primary} accent")
    for key,low,high in (("regional","general pronunciation","local regional pronunciation"),
                         ("vowels","neutral vowels","distinctive regional vowels"),
                         ("consonants","neutral consonants","distinctive regional consonants"),
                         ("rhoticity","non-rhotic, soft final R","rhotic, pronounce final R"),
                         ("consistency","vary the accent slightly","keep the accent consistent throughout")):
        change=d[key]-50
        if change:
            parts.append(("slightly " if abs(change)<20 else "very " if abs(change)>=40 else "")+
                         (low if change<0 else high))
    return parts


def direction(p):
    v=p["values"]
    age=v["age"]
    stage=next(word for limit,word in [(2,"infant-like"),(4,"toddler"),(12,"child"),(19,"teenage"),
                (34,"young adult"),(49,"adult"),(64,"middle aged"),(79,"older adult"),(94,"elderly"),
                (120,"very elderly")] if age<=limit)
    parts=[f"{stage} voice, age {age}"] if p.get("transform",{}).get("ageEnabled",True) else []
    if p["gender"]!="Unspecified":
        parts.append(p["gender"].lower())
    parts.extend(accent_direction(p))
    # Lead with the user's most pronounced traits. Neutral omits a cue.
    traits=sorted(TRAITS[1:],key=lambda t:-abs(v[t[0]]-50))
    for key,_,_,_,low,high in traits:
        delta=v[key]-50
        if delta:
            prefix="very " if abs(delta)>=40 else "slightly " if abs(delta)<17 else ""
            parts.append(prefix+(low if delta<0 else high))
    if p["notes"]:
        parts.append(p["notes"])
    return ", ".join(parts)


def shape(p,original=None):
    """Weight changes relative to the recording. VoxCPM2 has no numeric identity knob."""
    if p.get("quality")=="original":
        return "",None
    t=p["transform"]
    amount=t["amount"]/100
    colour=amount*(1-.008*t["identity"])
    freedom=amount*t["freedom"]/100
    prompt={**p, "transform":dict(t), "values":{}}
    sound={**p,"values":{}}
    for i,(key,*_) in enumerate(TRAITS):
        weight=colour if i<12 else amount if i<18 else freedom
        delta=p["values"][key]-(original[key] if original else 50)
        sound["values"][key]=50+weight*delta
        # Only request a trait when its slider has moved from the reference.
        prompt["values"][key]=max(0,min(100,50+round(weight*delta)))
    prompt["values"]["age"]=p["values"]["age"]
    prompt["transform"]["ageEnabled"]=bool(t["ageEnabled"] and amount and
                                           (not original or p["values"]["age"]!=original["age"]))
    if not amount:
        prompt.update(gender="Unspecified", notes="")
    if not amount or t["preserveAccent"]==100:
        prompt["accent"]="Unspecified"
    elif prompt["accent"]!="Unspecified":
        if t["preserveAccent"]>=60:
            prompt["strength"]="Subtle"
        elif t["preserveAccent"]>=30 and prompt["strength"]=="Strong":
            prompt["strength"]="Natural"
    hint=direction(prompt)
    if hint and t["identity"]>=70:
        hint="retain the speaker's vocal identity, "+hint
    if hint and not p.get("transfer",{}).get("power") and t["preserveAccent"]>=80 and (not p.get("dialect") or t["preserveAccent"]==100):
        hint="keep the speaker's accent, "+hint
    pace=accents.timing(p)[0]
    if pace:
        sound["values"]["pace"]=max(0,min(100,sound["values"]["pace"]+pace*36))
    unchanged=original and not pace and not hint and all(p["values"][k]==n for k,n in original.items() if k!="age")
    return hint,sound if amount and not unchanged else None


def transform(p,original=None):
    hint,sound=shape(p,original)
    return hint,filters(sound)


def pace(sound):
    if not sound:return 1.
    scale=.18 if sound.get("quality")=="fidelity" else .28
    return 2**(max(-1,min(1,(sound["values"]["pace"]-50)/50))*scale)


def filters(p, base=None, *, native=False, correction=1.):
    # When reusing an audition, the reference already contains its timbre.
    # Apply relative rather than cumulative processing to that voice.
    if p and p.get("quality")=="original":return "anull"
    gentle=p and p.get("quality")=="fidelity"
    def diff(key):
        if not p:return 0
        delta=(p["values"][key]-(base["values"][key] if base else 50))/50
        return .6*max(-1,min(1,delta)) if gentle else delta
    pitch=correction*2**(max(-1,min(1,diff("pitch")))*3/12)
    tempo=1 if native else 2**(max(-1,min(1,diff("pace")))*0.28)
    if gentle and abs(pitch-1)<.008:pitch=1
    chain=[]
    if pitch!=1 or tempo!=1:
        chain.append(f"rubberband=pitch={pitch:.6f}:tempo={tempo:.6f}:formant=preserved:pitchq=quality")
    for key,freq,gain,width in [("weight",175,3,1),("brightness",4600,3.5,1),
                                ("nasality",1050,3,0.65),("throat",480,2,0.85),("edge",3000,2.5,1)]:
        if diff(key):
            chain.append(f"equalizer=f={freq}:t=o:w={width}:g={gain*diff(key):.2f}")
    if diff("tremor")>0:
        chain.append(f"tremolo=f=5:d={min(.28,.16*diff('tremor')):.3f}")
    if diff("projection"):
        chain.append(f"volume={3*diff('projection'):.2f}dB")
    if not chain and (gentle or not p):return "anull"
    chain.append("alimiter=limit=0.94:level=false:latency=true")
    return ",".join(chain)


def token_id(token):
    if not isinstance(token,str) or not TOKEN.fullmatch(token):
        raise ValueError("Invalid voice ID.")
    return token


def path_for(folder, token):
    token_id(token)
    path=folder/(token+".wav")
    if path.is_symlink() or path.with_suffix(".json").is_symlink() or not path.is_file():
        raise ValueError("Voice unavailable. Refresh the library or generate another take.")
    if folder == LIBRARY:rights.verify(path)
    return path


def read_meta(path):
    item=json.loads(path.with_suffix(".json").read_text("utf8"))
    if not isinstance(item,dict):
        raise ValueError("Invalid voice entry.")
    return item


def write_meta(path, data):
    temp=path.with_suffix("."+uuid.uuid4().hex+".tmp")
    temp.write_text(json.dumps(data,ensure_ascii=False,indent=2),"utf8")
    temp.replace(path.with_suffix(".json"))


def profile_folder(key):
    folder=PROFILES/token_id(key)
    if PROFILES.is_symlink() or folder.is_symlink():
        raise ValueError("Invalid profile folder.")
    return folder


def report_for(key,analysis_id):
    path=profile_folder(key)/(token_id(analysis_id)+".json")
    if not path.is_file() or path.is_symlink():
        raise ValueError("This analysis is unavailable. Analyze the starting voice again.")
    report=read_meta(path)
    if report["sources"][0]!=key or report["id"]!=analysis_id:
        raise ValueError("The profile belongs to a different voice.")
    return report


def profiling_action(prod,req):
    path=path_for(LIBRARY,req.get("id"))
    folder=profile_folder(path.stem)
    current=folder/"current.json"
    edits=folder/"edits.json"
    if req["op"]=="vd.analyze":
        import profiling
        extras=req.get("extras",[])
        if not isinstance(extras,list) or len(extras)>3:
            raise ValueError("Choose up to three additional recordings.")
        paths=[path]+[path_for(LIBRARY,k) for k in extras]
        if len(set(paths))!=len(paths):
            raise ValueError("Choose distinct recordings.")
        report=profiling.analyze(prod,paths,TRAITS,req.get("ai") is True)
        report.update(id=uuid.uuid4().hex,version=1,created=int(time.time()))
        # Every take keeps its own immutable baseline, even after reanalysis.
        folder.mkdir(exist_ok=True,parents=True)
        write_meta(folder/(report["id"]+".json"),report)
        write_meta(current,{"id":report["id"]})
        return {"analysis":report}
    if req["op"]=="vd.store":
        p=profile(req.get("profile"))
        report_for(path.stem,p.get("transform",{}).get("analysisId"))
        write_meta(edits,{"profile":p})
        return {"saved":True}
    p=None
    if req.get("saved") is True:
        if not edits.is_file():
            raise ValueError("No saved edits for this starting voice.")
        p=profile(read_meta(edits)["profile"])
        code=p["transform"]["analysisId"]
    elif req.get("analysisId"):
        code=req["analysisId"]
    elif current.is_file():
        code=read_meta(current)["id"]
    else:
        return {"analysis":None}
    return {"analysis":report_for(path.stem,code),"profile":p}


def catalogue():
    items=[]
    for path in LIBRARY.glob("*.wav"):
        try:
            meta=read_meta(path_for(LIBRARY,path.stem))
            items.append({"id":path.stem,"name":field(meta,"name",64),
                          "regional":regional.saved(meta),
                          "quality":(meta.get("profile") or {}).get("quality","character") if meta.get("profile") else None,
                          "family":meta.get("family",path.stem),"parent":meta.get("reference"),
                          "imported":meta.get("kind")=="import",
                          "advanced":meta.get("advanced") is True or bool((meta.get("profile") or {}).get("clone")),
                          "analyzed":(profile_folder(path.stem)/"current.json").is_file(),
                          "hasEdits":(profile_folder(path.stem)/"edits.json").is_file(),
                          "editable":bool(meta.get("profile")),"created":int(path.stat().st_mtime)})
        except (OSError,ValueError):
            continue
    return sorted(items,key=lambda item:-item["created"])


def expire():
    DRAFTS.mkdir(parents=True,exist_ok=True)
    for path in DRAFTS.glob("*"):
        if TOKEN.fullmatch(path.stem) and path.suffix in (".wav",".tmp",".json"):
            try:
                if path.stat().st_mtime<time.time()-TTL:
                    path.unlink()
            except OSError:
                pass


def design(prod,req):
    p=profile(req.get("profile"))
    count=req.get("count")
    if type(count) is not int or count not in (1,2,3):
        raise ValueError("Choose one, two or three takes.")
    styles=req.get("styles")
    if styles is not None:
        if (not isinstance(styles,list) or not 1<=len(styles)<=5 or
                any(s not in tuple(performance.STYLES) for s in styles) or len(set(styles))!=len(styles)
                or not p.get("performance") or p.get("quality")=="original"):
            raise ValueError("Enable performance and choose distinct interpretations.")
        count=len(styles)
    ref=base=family=None
    feedback=[]
    meta={}
    if req.get("reference"):
        source=path_for(LIBRARY,req["reference"])
        meta=read_meta(source)
        saved=meta.get("profile")
        family=meta.get("family",source.stem)
        base=profile(saved) if saved else None
        if p.get("clone"):
            ref,feedback=advanced.reference(prod.folder,source.stem,p["clone"])
        else:
            ref=prod.folder/"locked.wav"
            convert(source,ref,"-t","15","-c:a","pcm_s16le")
    original=None
    if "transform" in p:
        if not ref:
            raise ValueError("Choose a reference for voice transformation.")
        code=p["transform"].get("analysisId")
        original=report_for(source.stem,code)["values"] if code else None
        hint,sound=shape(p,original)
        effects=filters(sound)
    else:
        hint,effects=("" if p.get("quality")=="original" else direction(p)),filters(p,base)
        sound=None
    native=regional.active(p) or use_native(p,meta,original)
    compare="transform" in p and req.get("compare") is True and p.get("quality")!="original"
    before_hint,before_effects="", "anull"
    before=None
    before_sound=None
    classic=compare and "clone" in p and not native and req.get("classic") is True
    if classic:
        before={k:v for k,v in p.items() if k!="clone"}
        before_hint,before_effects=hint,effects
    elif compare and "transfer" in p and req.get("compareOriginal") is not True:
        before={k:v for k,v in p.items() if k!="transfer"}
        before_hint,before_sound=shape(before,original)
        before_effects=filters(before_sound)
    elif compare:
        before=dict(p,quality="original")
    takes=[]
    report=None
    options=natural.settings(p.get("performance")) if p.get("quality")!="original" else {}
    retries=options.get("retries",0) if not styles else 0
    first_seed=secrets.randbits(32)
    try:
        # Anchor a new text-only character before varying the acting prompt.
        if (styles or options.get("lock")) and not ref:
            from production import SAMPLE
            ref=prod.folder/"cast.wav"
            convert(prod.perform(SAMPLE,hint,first_seed),ref,"-t","15","-c:a","pcm_s16le")
        anchor=source if p.get("clone") else ref
        fingerprint=identity.anchor(anchor,options)
        for index in range(-1 if compare else 0,count+retries):
            if index>=count and any(not t["monitor"]["retry"] for t in takes[int(compare):]):break
            seed=first_seed if index<=0 or styles else secrets.randbits(32)
            baseline=index<0
            target=prod.folder/"take-24.wav"
            fx=before_effects if baseline else effects
            current=dict(before if baseline else p)
            if styles and current.get("performance"):
                current["performance"]=dict(current["performance"],style=styles[max(index,0)])
            acting=current.get("performance") if current.get("quality")!="original" else None
            cue=performance.direction(acting,p["text"])
            tempo=performance.tempo(acting)
            direct=native or (baseline and current.get("quality")=="original" and use_native(current,meta,original))
            if direct:
                info=regional.process(prod.folder,target,p["text"],current,ref,meta,seed,
                                      before_sound if baseline else sound,baseline,speed=tempo,alternate=index>0 and not styles)
                detail=info["engine"]+" · "+info["phones"]
                if baseline:before_hint=detail
                else:hint=detail;report=info
            else:
                detail=", ".join(filter(None,[cue,before_hint if baseline else hint]))
                if current.get("clone"):
                    raw=advanced.synthesize(prod,p["text"],detail,seed,ref,source,current["clone"])
                    advanced.finish(raw,target,fx,tempo)
                else:
                    raw=prod.perform(p["text"],detail,seed,source if classic else ref)
                    if tempo!=1:fx+=f",atempo={tempo:.5f}"
                    convert(raw,target,"-af",fx,"-c:a","pcm_s16le")
                if not baseline or classic:accents.retime(target,p)
            performance.apply(target,p["text"],acting)
            check=None
            if not baseline:identity.correct(target,options,fingerprint)
            if req.get("monitor") is True or options.get("lock") or retries:
                against=anchor or (DRAFTS/(takes[0]["id"]+".wav") if takes else None)
                check=identity.assess(target,p["text"],against,options,base=fingerprint,
                    english=p.get("dialect",{}).get("language","English")=="English")
            with wave.open(str(target)) as clip:
                seconds=clip.getnframes()/clip.getframerate()
            if not math.isfinite(seconds) or seconds<.25 or seconds>65:
                raise ValueError("Unexpected take length. Try another line or a shorter prompt.")
            token=uuid.uuid4().hex
            path=DRAFTS/(token+".wav")
            target.replace(path)
            write_meta(path,{"version":2,"sha256":rights.fingerprint(path),"kind":"baseline" if baseline else "take",
                             "native":direct,
                             **({"family":family} if family else {}),
                             "profile":current,"direction":detail,"seed":seed,"monitor":check,
                             "reference":req.get("reference") or None,"duration":round(seconds,2)})
            takes.append({"id":token,"duration":round(seconds,2),"style":acting["style"] if acting else "",
                          "monitor":check,"summary":quality.summary(check)})
    finally:
        # A batch shares one warm model, then releases the GPU for the reader.
        prod.stop_voice()
        prod.unlock()
    baseline=takes.pop(0) if compare else None
    if len(takes)>1 and not styles and all(t["monitor"] for t in takes):
        scores=[identity.rank(t["monitor"],options) for t in takes]
        takes[scores.index(max(scores))]["recommended"]=True
        if len(takes)>count:feedback.append(f"Generated {len(takes)-count} extra take(s) after quality checks.")
    return {"baseline":baseline,"takes":takes,"direction":detail,"feedback":feedback,
            **({"regional":report} if report else {})}


def use_native(p,meta,original):
    """Keep an English stock speaker native when no expressive prompt is needed."""
    if meta.get("collection") not in regional.VOICES or "transform" not in p:return False
    if p.get("dialect",{}).get("language","English")!="English":return False
    if p.get("quality")=="original":return True
    if p.get("quality")!="fidelity" or p.get("transfer"):return False
    if p["gender"]!="Unspecified" or p["notes"] or accent_direction(p):return False
    if p["transform"]["ageEnabled"] and (not original or p["values"]["age"]!=original["age"]):return False
    controls={"age","pitch","pace","weight","brightness","nasality","throat","edge","tremor","projection"}
    return all(k in controls or v==(original[k] if original else 50) for k,v in p["values"].items())


def regional_take(folder,record,text,seed,speed=1.):
    """Reapply the saved sound map to new Reader text, using its original target."""
    p=profile(record["profile"])
    ref=path_for(LIBRARY,record["reference"])
    code=p["transform"].get("analysisId")
    original=report_for(ref.stem,code)["values"] if code else None
    sound=shape(p,original)[1]
    target=folder/"regional-line.wav"
    audio=advanced.reference(folder,ref.stem,p["clone"])[0] if p.get("clone") else ref
    regional.process(folder,target,text,p,audio,read_meta(ref),seed,sound,speed=speed)
    return target


def advanced_take(prod,record,text,seed,hint,speed):
    """Always condition a new line on the authorized source. Apply saved edits once."""
    p=profile(record["profile"])
    key=record["reference"]
    primary=advanced.imported(key)[0]
    ref=advanced.reference(prod.folder,key,p["clone"])[0]
    code=p["transform"].get("analysisId")
    original=report_for(key,code)["values"] if code else None
    direction,fx=transform(p,original)
    detail="" if p.get("quality")=="original" else ", ".join(filter(None,[hint,direction]))
    raw=advanced.synthesize(prod,text,detail,seed,ref,primary,p["clone"])
    target=prod.folder/"clone-line.wav"
    advanced.finish(raw,target,fx,speed)
    accents.retime(target,p)
    return target


def collection_action(req):
    code=req.get("key")
    if not isinstance(code,str) or (code not in CHARACTERS and code not in CONFIG["standard"]):
        raise ValueError("Unknown collection voice.")
    if req["op"]=="vd.sample" and "text" in req:
        if code not in ("bm_george","bf_isabella"):raise ValueError("Choose George or Isabella.")
        text=field(req,"text",220)
        if not any(c.isalnum() for c in text):raise ValueError("Enter a spoken line.")
        return regional.stock(text,code,1.)
    source=COLLECTION/(code+".wav")
    if not source.is_file() or source.is_symlink() or source.stat().st_size>4*1024**2:
        raise ValueError("Collection audio is missing. Check the local installation.")
    if req["op"]=="vd.sample":
        return source.read_bytes()
    # Import as a new reference, never replace an existing family.
    name=field(req,"name",64)
    token=uuid.uuid4().hex
    target=LIBRARY/(token+".wav")
    if code in CHARACTERS:
        _,_,country,accent,gender,age,description=CHARACTERS[code]
    else:
        country,accent=("United States","American") if code[0]=="a" else ("United Kingdom","British English")
        gender="Feminine" if code[1]=="f" else "Masculine"
        age,description=None,"Kokoro"
    shutil.copyfile(source,target)
    write_meta(target,dict(name=name,kind="collection",version=3,collection=code,country=country,
                           accent=accent,gender=gender,age=age,description=description,family=token))
    return {"id":token,"name":name}


def handle(prod,req):
    op=req.get("op")
    expire()
    if op=="vd.performance":
        return performance.library(req,prod)
    if op=="vd.accent":
        return accents.handle(prod,req)
    if op=="vd.list":
        return {"voices":catalogue()}
    if op in ("vd.sample","vd.collect"):
        return collection_action(req)
    if op in ("vd.analyze","vd.analysis","vd.store"):
        return profiling_action(prod,req)
    if op=="vd.ingest":
        return cloning.ingest(prod,req,DRAFTS,write_meta)
    if op=="vd.prepare":
        if "action" in req:return advanced.inspect(prod,req)
        return cloning.prepare(prod,req,DRAFTS,path_for,read_meta,write_meta)
    if op=="vd.family":
        return cloning.create_family(req,DRAFTS,path_for,read_meta,write_meta,field(req,"name",64))
    if op=="vd.render":
        return design(prod,req)
    if op=="vd.load":
        data=read_meta(path_for(LIBRARY,req.get("id")))
        return {"profile":profile(data["profile"]) if data.get("profile") else None,
                "reference":data.get("reference"),**({"monitor":data["monitor"]} if data.get("monitor") else {})}
    if op=="vd.preview":
        path=path_for(DRAFTS if req.get("draft") is True else LIBRARY,req.get("id"))
        if req.get("original") is True:
            if req.get("draft") or read_meta(path).get("kind")!="import":
                raise ValueError("No original recording for this voice.")
            path=path_for(cloning.ORIGINALS,path.stem)
        if path.stat().st_size>4*1024*1024:
            raise ValueError("Voice recording is too large.")
        if req.get("master") is True:
            from production import master
            return master(path,prod.folder/"master.wav").read_bytes()
        return path.read_bytes()
    if op=="vd.save":
        src=path_for(DRAFTS,req.get("id"))
        meta=read_meta(src)
        if meta.get("kind","take") not in ("take","baseline"):
            raise ValueError("Only an audition can be saved as a take.")
        if meta.get("sha256") != rights.fingerprint(src):raise ValueError(rights.BLOCK)
        if meta.get("reference"):path_for(LIBRARY,meta["reference"])
        name=field(req,"name",64)
        token=uuid.uuid4().hex
        dst=LIBRARY/(token+".wav")
        shutil.copyfile(src,dst)
        write_meta(dst,{**meta,"name":name})
        return {"id":token,"name":name}
    raise ValueError("Unsupported Voice Designer operation.")


if __name__=="__main__":
    # Studio uses the same operation allowlist as the extension.
    try:
        message=sys.stdin.buffer.read(15*1024**2+1)
        if len(message)>15*1024**2:
            raise ValueError("Recording too large.")
        request=json.loads(message)
        if not isinstance(request,dict):
            raise ValueError("Invalid designer request.")
        if len(message)>131072 and request.get("op")!="vd.ingest":
            raise ValueError("Voice settings too large.")
        if request.get("op")=="vd.performance" and request.get("action")=="licensed26":
            import verified26,reader
            reply=verified26.handle(request,lambda text,voice,speed:reader.render(regional.synth(),text,voice,speed))
        else:
            session=Production(None)
            try:
                reply=handle(session,request)
            finally:
                session.close()
        if isinstance(reply,bytes):
            reply={"audio":base64.b64encode(reply).decode("ascii")}
    except ValueError as exc:
        reply={"error":str(exc)[:240]}
    except Exception as exc:
        reply={"error":f"Voice Designer failed ({type(exc).__name__}). Check the local voice environment."}
    print(json.dumps(reply))
