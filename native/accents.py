"""Independent local accent profiles. No source voice enters the rendering path."""
import io
import json
import math
from pathlib import Path
import re
import time
import uuid
import wave

from clone_audio import RATE, number, samples
from production import DATA, convert
import regional

ROOT=DATA/"Accents"
DRAFTS=DATA/"Auditions"
CONFIG=json.loads((Path(__file__).resolve().parents[1]/"extension/voice-data.json").read_text("utf8"))
KEYS=("strength","regional","vowels","consonants","rhoticity","consistency",
      "glide","length","link","stress","rhythm","pace","intonation","pauses")
AMOUNTS=("power","pitch","timbre","age","rhythm","intonation","emotion","pronunciation")
FORMAT="Story Spindle Accent 1"
MODES={"quick":30,"detailed":180,"comprehensive":600}


def clean_name(s,size):
    if not isinstance(s,str) or not s.strip() or len(s)>size:
        raise ValueError("Enter a name and region within the displayed length limits.")
    return " ".join(s.split())


def check(obj):
    if not isinstance(obj,dict):
        raise ValueError("Invalid accent profile.")
    return obj


def controls(raw,keys):
    check(raw)
    if any(type(raw.get(k)) is not int or not 0<=raw[k]<=100 for k in keys):
        raise ValueError("Check the accent slider settings.")
    return {k:raw[k] for k in keys}


def profile(raw):
    check(raw)
    if raw.get("format")!=FORMAT or raw.get("primary") not in CONFIG["accents"]:
        raise ValueError("Choose a supported accent or import a Story Spindle accent JSON file.")
    return dict(format=FORMAT,name=clean_name(raw.get("name"),64),
                region=clean_name(raw.get("region"),48),primary=raw["primary"],
                values=controls(raw.get("values"),KEYS),
                **({"phones":regional.validate(raw["phones"])} if "phones" in raw else {}))


def transfer(raw):
    check(raw)
    if type(raw.get("only")) is not bool:
        raise ValueError("Choose the transfer mode.")
    if raw.get("engine","classic") not in ("classic","regional"):
        raise ValueError("Unknown pronunciation engine.")
    return dict(first=profile(raw.get("first")),second=profile(raw["second"]) if raw.get("second") is not None else None,
                **({"engine":"regional"} if regional.active({"transfer":raw}) else {}),
                only=raw["only"],**controls(raw,(*AMOUNTS,"mix")))


def blend(p):
    x=p["transfer"]
    gain=x["power"]*p["transform"]["amount"]/10000
    first,second=x["first"],x["second"]
    ratio=x["mix"]/100 if second else 0
    if ratio==1:first,second,ratio=second,None,0
    v={k:round(a*(1-ratio)+second["values"][k]*ratio) if ratio else a for k,a in first["values"].items()}
    return first,second,ratio,v,gain*v["strength"]/100


def apply(p):
    """Pronunciation and preservation cues use only the numeric profile and approved labels."""
    x=p["transfer"]
    first,second,ratio,v,strength=blend(p)
    if not strength:return []
    phonetic=strength*x["pronunciation"]/100
    parts=[]
    def cue(key,weight,low,high):
        delta=(v[key]-50)*weight
        if abs(delta)<1:return
        parts.append(("slightly " if abs(delta)<10 else "distinctly " if abs(delta)>29 else "")+(low if delta<0 else high))
    if phonetic:
        labels=[(first["primary"],100-round(100*ratio))]
        if ratio:labels.append((second["primary"],round(100*ratio)))
        labels=[(name,n) for name,n in labels if name!="Unspecified"]
        if len(labels)==2 and labels[0][0]!=labels[1][0]:
            accent=" blended with ".join(f"{name} {n}%" for name,n in labels)
        else:accent=labels[0][0] if labels else ""
        if accent:
            level="subtle" if phonetic<.35 else "natural" if phonetic<.72 else "pronounced"
            language=p.get("dialect",{}).get("language","English")
            parts.append(("speak English with a " if language=="English" else "")+f"{level} {accent} accent")
        for k,a,b in [
            ("regional","general pronunciation","regional pronunciation"),
            ("vowels","central vowels","clearly differentiated vowels"),
            ("consonants","light consonants","crisp consonants"),
            ("rhoticity","soften final R","pronounce final R"),
            ("consistency","vary the accent","consistent accent"),
            ("glide","steady vowels","gliding vowels"),
            ("length","short vowels","lengthened vowels"),
            ("link","separate words","link words smoothly")]:
            cue(k,phonetic,a,b)
    if not x["only"]:
        rhythm=strength*x["rhythm"]/100
        cue("rhythm",rhythm,"even timing","varied syllable timing")

        cue("stress",rhythm*(1-x["emotion"]/100),"even stress","contrastive stress")
        cue("intonation",strength*x["intonation"]/100,"level pitch contour","melodic inflection")
    if not parts:return []
    keep=[]
    for k,label in [("pitch","pitch register"),("timbre","timbre"),("age","vocal age"),("emotion","emotion")]:
        if x[k]>=35:keep.append(("same " if x[k]>=80 else "similar ")+label)
    if x["only"]:keep.append("unchanged rhythm and intonation")
    if keep:parts.append("preserve the target speaker's "+", ".join(keep))
    return parts


def timing(p):
    """Modest adjustments around the character's own timing. No donor audio."""
    if not p.get("transfer") or p["transfer"]["only"] or p.get("quality")=="original":return 0,0,0
    _,_,_,v,strength=blend(p)
    x=p["transfer"]
    rhythm=strength*x["rhythm"]/100
    pace=(v["pace"]-50)*rhythm/50
    pauses=(v["pauses"]-50)*rhythm/50
    length=(v["length"]-50)*rhythm*x["pronunciation"]/5000
    # In High Fidelity preserve voiced cycles and soften edits inside silence.
    return (pace,pauses*.5,0) if p.get("quality")=="fidelity" else (pace,pauses,length)


def retime(path,p):
    """Cross-fade at quiet intervals and matching cycles within sustained voicing."""
    _,pauses,length=timing(p)
    if abs(pauses)<.01 and abs(length)<.01:return
    import numpy as np
    import profiling as vp
    y=samples(path)
    if len(y)<RATE//4:return
    hop=RATE//100
    frames=np.lib.stride_tricks.sliding_window_view(y,5*hop)[::hop]
    rms=np.sqrt(np.mean(frames**2,axis=1))
    active=rms>max(.001,np.percentile(rms,95)*.025)
    if not active.any():return
    edits=[]
    if abs(pauses)>=.01:
        for a,b in vp.runs(~active):
            if a==0 or b==len(active) or b-a<10:continue
            # Shorten only the quiet middle, away from consonant attacks.
            mid=((a+b)//2+2)*hop
            delta=round(min(.16*RATE,(b-a)*hop*.32)*pauses)
            if abs(delta)<hop:continue
            left=mid+delta//2
            edits.append((left,left-delta,hop))
    if abs(length)>=.01:
        pitch,quality=vp.pitch_track(frames,active)
        for a,b in vp.runs(quality>.8):
            if b-a<9:continue
            # Match complete cycles, skipping transients and unstable pitch.
            duration=min(.035*RATE,(b-a)*hop*.14)*length
            center=(a+b)//2
            period=round(RATE/pitch[center])
            shift=round(duration/period)*period
            if not shift:continue
            width=2*period
            left=(center+2)*hop-period
            first=y[left:left+width]
            offsets=np.arange(left-shift-period//3,left-shift+period//3+1)
            if offsets[0]<a*hop or offsets[-1]+width>b*hop:continue
            options=np.lib.stride_tricks.sliding_window_view(y,width)[offsets]
            distance=np.sum((options-first)**2,axis=1)/max(np.sum(first**2),1e-9)
            best=np.argmin(distance)
            if distance[best]<.22:edits.append((left,offsets[best],width))
    if not edits:return
    chunks=[];start=0
    for left,right,width in sorted(edits):
        if min(left,right)<start or max(left,right)+width>len(y):continue
        fade=np.linspace(0,1,width)
        chunks.extend([y[start:left],(1-fade)*y[left:left+width]+fade*y[right:right+width]])
        start=right+width
    chunks.append(y[start:])
    path.write_bytes(wav_bytes(np.concatenate(chunks)))


def safe(root,code,suffix=".json"):
    if not isinstance(code,str) or not re.fullmatch("[a-f0-9]{32}",code):
        raise ValueError("Invalid accent ID.")
    path=root/(code+suffix)
    if root.is_symlink() or path.is_symlink():
        raise ValueError("Invalid accent path.")
    return path


def load(code):
    record=json.loads(safe(ROOT,code).read_text("utf8"))
    return dict(id=code,profile=profile(record["profile"]),created=record["created"],
                preview=safe(ROOT,code,".wav").is_file())


def write(path,data):
    temp=path.with_suffix("."+uuid.uuid4().hex+".tmp")
    temp.write_bytes(data)
    temp.replace(path)


def wav_bytes(audio):
    import numpy as np
    buf=io.BytesIO()
    with wave.open(buf,"wb") as w:
        w.setparams((1,2,RATE,0,"NONE",""))
        w.writeframes(np.rint(np.clip(audio*32768,-32768,32767)).astype("<i2").tobytes())
    return buf.getvalue()


def snippet(prod,row,cleanup,preview=False):
    check(row)
    meta=json.loads(safe(DRAFTS,row.get("id")).read_text("utf8"))
    if meta.get("kind")!="accent-source" or meta.get("authorized") is not True:
        raise ValueError("Please recapture the authorized accent sample.")
    a,b=(number(row,k,0,meta["duration"]+.001) for k in ("start","end"))
    if b-a<1.9999:raise ValueError("Select at least two seconds per recording.")
    if preview:b=min(b,a+15)
    raw=safe(DRAFTS,row["id"],".wav")
    if cleanup:
        target=prod.folder/"accent-clean.wav"
        convert(raw,target,"-ss",str(a),"-t",str(b-a),"-af","highpass=f=65,afftdn=nf=-42:nr=7:tn=1",
                "-c:a","pcm_s16le")
        return samples(target)
    with wave.open(str(raw),"rb") as f:
        import numpy as np
        f.setpos(round(a*RATE))
        return np.frombuffer(f.readframes(round((b-a)*RATE)),"<i2").astype(float)/32768


def phonetics(audio):
    """Estimate broad resonance movement and timing from voiced sections."""
    import numpy as np
    import profiling as vp
    frames=np.lib.stride_tricks.sliding_window_view(audio,1200)[::240]
    frames=frames-frames.mean(axis=1,keepdims=True)
    rms=np.sqrt(np.mean(frames**2,axis=1))
    active=rms>max(.001,np.percentile(rms,95)*.08)
    pitch,_=vp.pitch_track(frames,active)
    spans=[(a,b) for a,b in vp.runs(pitch>0) if b-a>=6]
    if not spans:return None
    # Peaks in two broad bands are proxies for vowel resonances. No phoneme
    # labels or inferred transcript are required for this local analysis.
    power=np.abs(np.fft.rfft(frames*np.hanning(1200),axis=1))**2
    def centre(start,end):
        bins=np.arange(start,end,20)
        p=power[:,start//20:end//20]
        return (p@bins)/np.maximum(p.sum(axis=1),1e-10)
    resonances=np.column_stack((centre(280,960),centre(980,3100)))
    lengths=[];shifts=[];positions=[]
    for a,b in spans:
        lengths.append((b-a)*10)
        width=max(2,(b-a)//3)
        shifts.append(np.linalg.norm(resonances[a:a+width].mean(axis=0)-resonances[b-width:b].mean(axis=0)))
        positions.append(np.median(resonances[a:b],axis=0))
    positions=np.array(positions)
    spread=np.linalg.norm(np.percentile(positions,80,axis=0)-np.percentile(positions,20,axis=0))
    gaps=np.diff(np.array([a for a,b in spans]))*10
    rhythm=np.std(gaps)/np.mean(gaps) if len(gaps)>2 else None
    between=[(c-b)*10 for (_,b),(c,_) in zip(spans,spans[1:])]
    return dict(duration=round(float(np.median(lengths))),glide=round(float(np.median(shifts))),
                spread=round(float(spread)),rhythm=None if rhythm is None else round(float(rhythm),2),
                gap=round(float(np.median(between))) if between else None)


def analyze(prod,req):
    import numpy as np
    import profiling as vp
    items=req.get("clips")
    mode=req.get("level")
    if not isinstance(items,list) or not 1<=len(items)<=12 or mode not in MODES:
        raise ValueError("Select a capture level and 1–12 clips.")
    limit=MODES[mode]
    elapsed=0;rows=[];features=[];examples=[];used=0
    learn=req.get("learn") is True
    scripted=[];automatic=[]
    for item in items:
        clip=snippet(prod,item,req.get("clean") is True)
        elapsed+=len(clip)/RATE
        if elapsed>limit+.01:raise ValueError(f"This capture level accepts up to {limit} seconds in total.")
        script=item.get("script","")
        if learn and (not isinstance(script,str) or len(script)>500):
            raise ValueError("Use at most 500 characters per excerpt.")
        if learn and script.strip():
            if len(clip)>20*RATE:
                raise ValueError("For a typed transcript, trim the recording to 20 seconds or less.")
            scripted.append((clip,script.strip()))
        # Split long passages into balanced windows. Skip silent sections.
        for window in np.array_split(clip,math.ceil(len(clip)/(15*RATE))):
            try:values,_,metrics=vp.measure(window)
            except ValueError:continue
            if metrics["voiced"]<.45:continue
            f=phonetics(window)
            if not f:continue
            rows.append(values);features.append(f);used+=len(window)/RATE
            examples.append((metrics["voiced"],window.copy()))
            if learn and not script.strip():automatic.append(window)
    if not examples:raise ValueError("Too little voiced speech. Choose a clear passage from a single speaker.")
    best=max(examples,key=lambda e:e[0])[1]
    # Include different positions instead of only the first seconds.
    subset=[examples[int(i)][1] for i in np.linspace(0,len(examples)-1,min(4,len(examples)))]
    model=None
    method="Local measurements"
    if req.get("ai") is True:
        try:
            prod.reserve()
            try:model=vp.accent_suggestion(vp.listen(subset,CONFIG["traits"]).get("accent"))
            finally:prod.unlock()
            method+=" and Gemma"
        except (OSError,ValueError,KeyError,TypeError):
            method+=" · Gemma unavailable"
    suggestion=vp.casting_hint(subset,model)
    def median(seq,key):
        ns=[row[key] for row in seq if row[key] is not None]
        return float(np.median(ns)) if ns else None
    def trait(key):return round(median(rows,key))
    m={k:median(features,k) for k in features[0]}
    values=dict(strength=suggestion["intensity"] if suggestion else 55,regional=50,rhoticity=50,
                vowels=vp.score(m["spread"],70,570),consonants=trait("diction"),
                consistency=50 if len(rows)<2 else vp.score(np.std([r["pace"] for r in rows]),30,0),
                glide=vp.score(m["glide"],40,360),length=vp.score(m["duration"],70,280),
                link=vp.score(m["gap"],200,20) if m["gap"] is not None else 50,
                stress=trait("emphasis"),rhythm=vp.score(m["rhythm"],.15,.95) if m["rhythm"] is not None else 50,
                pace=trait("pace"),intonation=trait("intonation"),pauses=trait("pauses"))
    extra={}
    if learn:
        indices=np.linspace(0,len(automatic)-1,min(8,len(automatic)),dtype=int)
        extra["learning"]=regional.learn(scripted+[(automatic[i],None) for i in indices])
    draft=uuid.uuid4().hex
    write(safe(DRAFTS,draft,".wav"),wav_bytes(best))
    write(safe(DRAFTS,draft),b'{"kind":"accent-excerpt"}')
    return dict(draft=draft,values=values,method=method,suggestion=suggestion,measures=m,
                clips=len(items),seconds=round(elapsed,1),used=round(used,1),windows=len(rows),**extra)


def handle(prod,req):
    op=req.get("action")
    if op=="example":
        return regional.example(req.get("key"),req.get("primary"),req.get("phones"),number(req,"rhoticity"))
    if op=="clip":
        return wav_bytes(snippet(prod,req.get("clip"),req.get("clean") is True,True))
    if op=="analyze":return analyze(prod,req)
    if op=="validate":return {"profile":profile(req.get("profile"))}
    if op=="list":
        items=[]
        for path in ROOT.glob("*.json"):
            try:items.append(load(path.stem))
            except (KeyError,OSError,TypeError,ValueError):continue
        return {"items":sorted(items,key=lambda item:item["created"],reverse=True),
                "sounds":regional.CHOICES,"guides":list(regional.REGIONS)}
    if op=="preview":
        path=safe(ROOT,req.get("id"),".wav")
        if not path.exists() or path.stat().st_size>800000:raise ValueError("No saved accent excerpt.")
        return path.read_bytes()
    if op=="save":
        p=profile(req.get("profile"))
        ROOT.mkdir(exist_ok=True,parents=True)
        code=req.get("replace")
        if code:
            load(code)
        else:code=uuid.uuid4().hex
        preview=None
        if req.get("draft"):
            draft=req["draft"]
            if json.loads(safe(DRAFTS,draft).read_text("utf8")).get("kind")!="accent-excerpt":
                raise ValueError("Invalid preview.")
            preview=safe(DRAFTS,draft,".wav").read_bytes()
        record=dict(profile=p,created=time.time())
        if preview:write(safe(ROOT,code,".wav"),preview)
        write(safe(ROOT,code),json.dumps(record,ensure_ascii=False).encode("utf8"))
        return load(code)
    raise ValueError("Unknown accent action.")
