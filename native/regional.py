"""Offline English pronunciation learning and phoneme-controlled synthesis."""
from collections import Counter, defaultdict
from functools import lru_cache
from itertools import groupby
from pathlib import Path
import json
import re

from production import AUDIO, VOICES
from clone_audio import RATE, samples

MODELS=AUDIO/"AccentTransfer"


@lru_cache(maxsize=4)
def session(name):
    import onnxruntime as rt
    options=rt.SessionOptions()
    options.intra_op_num_threads=4
    options.log_severity_level=3
    path=MODELS/(name+".onnx")
    if not path.is_file():
        raise ValueError("Missing regional speech models. Run Setup Accent Transfer.cmd or select Classic.")
    return rt.InferenceSession(str(path),options,providers=["CPUExecutionProvider"])


def resample(y,source,target):
    """Windowed sinc interpolation with a low-pass cutoff for downsampling."""
    import numpy as np
    rate=target/source
    out=np.empty(round(len(y)*rate),dtype=np.float32)
    cutoff=min(rate,1)*.96
    for start in range(0,len(out),8192):
        block=out[start:start+8192]
        x=(np.arange(len(block))+start)/rate
        idx=x.astype(int)[:,None]+np.arange(-15,17)
        d=x[:,None]-idx
        kernel=np.sinc(d*cutoff)*(.5+.5*np.cos(np.pi*d/16))
        block[:]=(y[idx.clip(0,len(y)-1)]*kernel).sum(axis=1)/kernel.sum(axis=1)
    return out


@lru_cache(maxsize=2)
def vocab(name):
    path=MODELS/(name+".json")
    if not path.is_file():raise ValueError("Run Setup Accent Transfer.cmd to install the pronunciation dictionaries.")
    return {v:k for k,v in json.loads(path.read_text("utf8")).items()}


def listen(y,words=False,timed=False):
    """Greedy CTC decoding. Word and phone networks operate independently."""
    import numpy as np
    x=resample(y,RATE,16000)
    x=(x-x.mean())/np.sqrt(x.var()+1e-7)
    model=session("english" if words else "model_int8")
    symbols=vocab("words" if words else "vocab")
    args={"input_values":x[None].astype(np.float32)}
    if len(model.get_inputs())==2:args["attention_mask"]=np.ones((1,len(x)),dtype=np.int64)
    logits=model.run(None,args)[0][0]
    if timed:
        indices=logits.argmax(axis=1)
        peaks=np.flatnonzero((indices>3)&(indices!=np.r_[0,indices[:-1]]))
        return [symbols[indices[i]] for i in peaks],peaks*.02+.0125
    units=[symbols[i] for i,_ in groupby(logits.argmax(axis=1)) if i>3]
    if words and not units:
        # Some clips collapse to blanks under unsigned activation quantization.
        logits=session("words").run(None,args)[0][0]
        units=[symbols[i] for i,_ in groupby(logits.argmax(axis=1)) if i>3]
    return "".join(units).replace("|"," ").lower().strip() if words else units


@lru_cache(maxsize=1)
def tokenizer():
    from kokoro_onnx.tokenizer import Tokenizer
    return Tokenizer()


@lru_cache(maxsize=1)
def synth():
    import verified26
    verified26.verify(AUDIO)
    from kokoro_onnx import Kokoro
    return Kokoro(str(AUDIO/"kokoro-v1.0.onnx"),str(AUDIO/"voices-v1.0.bin"))


def stock(text,voice,speed):
    """Keep the unedited control identical across benchmark and audition requests."""
    from reader import render
    from production import CACHE,digest,prune
    import uuid
    if speed!=1.:return render(synth(),text,voice,speed)
    version=[(AUDIO/name).stat().st_mtime_ns for name in ("kokoro-v1.0.onnx","voices-v1.0.bin")]
    key=digest(["stock-control-1",version,voice,text])
    path=CACHE/(key+".wav")
    if path.is_file():return path.read_bytes()
    data=render(synth(),text,voice,speed)
    CACHE.mkdir(exist_ok=True,parents=True)
    tmp=CACHE/(uuid.uuid4().hex+".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)
    prune(1500*1024*1024)
    return data


def spectrum(y):
    import numpy as np
    x=resample(y,RATE,22050)
    x=np.pad(x,(384,384),mode="reflect")
    windows=np.lib.stride_tricks.sliding_window_view(x,1024)[::256]
    fft=np.fft.rfft(windows*np.hanning(1025)[:-1],axis=1)
    return np.sqrt(np.abs(fft)**2+1e-6).astype(np.float32)[None]


def embedding(spec):
    return session("ref_encoder").run(None,{"spec":spec})[0][:,:,None]


def convert_voice(source,reference,seed,*,tone=None):
    import numpy as np
    guide=spectrum(source)
    ref=embedding(spectrum(reference)) if tone is None else tone
    noise=np.random.default_rng(seed).standard_normal((1,192,guide.shape[1]),dtype=np.float32)
    audio=session("converter").run(None,dict(spec=guide.transpose(0,2,1),src_se=embedding(guide),
                                               tgt_se=ref,noise=noise))[0].ravel()
    if not np.isfinite(audio).all() or np.max(np.abs(audio))<.005:
        raise ValueError("Voice conversion produced unusable audio. Try another reference.")
    return resample(audio,22050,RATE)


# Keys are examples of English sound classes. The renderer only accepts these
# short IPA alternatives. No free-form prompt, path or sample enters a map.
CHOICES={
    "trap":["æ","a","ɛ","æː"], "bath":["æ","a","ɑː","aː"],
    "lot":["ɑː","ɒ","ɔ","ɔː","a"], "thought":["ɔː","ɔ","ɑː","ɒ","oː"],
    "kit":["ɪ","ə","i","ɨ"], "dress":["ɛ","e","ɪ","æ"],
    "strut":["ʌ","ʊ","ɐ","ə"], "foot":["ʊ","u","ʌ"],
    "goose":["uː","u","ʊ"], "fleece":["iː","i","ɪi"],
    "face":["eɪ","eː","ɛɪ","aɪ"], "goat":["oʊ","əʊ","oː","ɐʊ","ɔː"],
    "price":["aɪ","ɑɪ","əɪ","aː","ʌɪ"], "mouth":["aʊ","æʊ","əʊ","ʌʊ"],
    "start":["ɑːɹ","ɑː","aɹ","aːɹ","ɑɹ","aː"],
    "north":["ɔːɹ","ɔː","oɹ","ɔɹ","oːɹ","oː"],
    "nurse":["ɜː","ɜːɹ","ɚ","əɹ"], "letter":["ɚ","ə","əɹ"],
    "water (t)":["ɾ","t","ʔ"], "thin (th)":["θ","t","f"], "this (th)":["ð","d","v"]
}
KEYS={"æ":"trap","ɔː":"thought","ɪ":"kit","ɛ":"dress","ʌ":"strut","ʊ":"foot",
      "uː":"goose","iː":"fleece","eɪ":"face","oʊ":"goat","aɪ":"price","aʊ":"mouth",
      "ɑːɹ":"start","ɔːɹ":"north","ɜː":"nurse","ɚ":"letter","ɾ":"water (t)",
      "θ":"thin (th)","ð":"this (th)"}
GROUPS=json.loads((Path(__file__).resolve().parents[1]/"extension/voice-data.json").read_text("utf8"))["accentGroups"]
REGIONS={v:k for k,variants in GROUPS.items() if k in ("United States","United Kingdom","Ireland",
        "Australia","New Zealand","Canada") for v in variants}
PATTERN=re.compile(r"ɑːɹ|ɔːɹ|aɪ|aʊ|eɪ|ɛɪ|oʊ|əʊ|ɔɪ|tʃ|dʒ|əl|.ː|.",re.S)
SILENT=" .,;:!?—…“”()ˈˌ"
VOWELS="aɑæɐɒɔeɛɜiɪoʊuʌəɚᵻɨ"


def validate(raw):
    if not isinstance(raw,dict) or any(k not in CHOICES or v not in CHOICES[k] for k,v in raw.items()):
        raise ValueError("Unknown speech sound. Review the English pronunciation map.")
    return dict(raw)


def parts(phones):
    return [("ɪ" if p=="ᵻ" else p) for p in PATTERN.findall(phones) if p not in SILENT]


def align(a,b):
    """Minimum-cost phone alignment with gaps, favouring equivalent vowel positions."""
    if not a or not b or max(len(a),len(b))>900:return {},0
    cost=list(range(0,4*(len(b)+1),4))
    trace=[]
    for i,left in enumerate(a):
        row=[(i+1)*4];steps=bytearray()
        for j,right in enumerate(b):
            penalty=0 if left==right else 2 if left[0] in VOWELS and right[0] in VOWELS else 3 if {left,right}<={"t","ɾ","ʔ"} else 6
            choices=(cost[j]+penalty,cost[j+1]+4,row[-1]+4)
            best=min(choices)
            row.append(best);steps.append(choices.index(best))
        trace.append(steps);cost=row
    i,j=len(a),len(b);links={}
    while i and j:
        step=trace[i-1][j-1]
        if step==0:links[i-1]=j-1
        if step!=2:i-=1
        if step!=1:j-=1
    return links,1-cost[-1]/(4*max(len(a),len(b)))


def canonical(text):
    t=tokenizer()
    us=t.phonemize(text,"en-us")
    gb=t.phonemize(text,"en-gb")
    tokens=parts(us);other=parts(gb)
    pairs,_=align(tokens,other)
    keys=[]
    for i,p in enumerate(tokens):
        british=other[pairs[i]] if i in pairs else None
        key=KEYS.get(p)
        if p=="ɑː" and british=="ɒ":key="lot"
        if p=="æ" and british in ("ɑː","aː"):key="bath"
        keys.append(key)
    # Split BATH from TRAP where the bundled British lexicon uses short /a/.
    # Function words may be merged ("from the"), so align phones instead of
    # assuming that the spelling and phoneme strings have the same word count.
    words=re.findall(r"[a-z']+",text.lower())
    affected={i for i,w in enumerate(words) if re.fullmatch(
        r"(?:past|last|fast|glass|grass|class|after|ask|bath|path|dance|chance|castle|laugh|aunt)(?:s|es|ed|ing)?",w)}
    if affected:
        isolated=t.phonemize(". ".join(words)+".","en-us").split(".")
        if len(isolated)==len(words)+1:
            seq=[];vowels=[]
            for i,word in enumerate(isolated):
                sounds=parts(word)
                if i in affected and "æ" in sounds:vowels.append(len(seq)+sounds.index("æ"))
                seq.extend(sounds)
            mapping=align(seq,tokens)[0]
            for pos in vowels:
                if pos in mapping and keys[mapping[pos]]=="trap":keys[mapping[pos]]="bath"
    return us,gb,tokens,keys


def learn(examples):
    """Aggregate observations, keeping the transcript and the recording out of saved rules."""
    votes=defaultdict(Counter);matched=0
    for y,script in examples:
        text=script or listen(y,True)
        if not text:continue
        expected,keys=canonical(text)[2:]
        heard,times=listen(y,timed=True)
        links,quality=align(expected,heard)
        if quality<.56 or len(links)<6:continue
        matched+=1
        if "bath" in keys:
            from contrasts import bath
            bath_sounds=bath(y,times)
        for i,j in links.items():
            k=keys[i]
            if not k:continue
            sound=bath_sounds[j] if k=="bath" and heard[j][0] in VOWELS else heard[j]
            if sound not in CHOICES[k]:continue
            # Require an adjacent matching anchor rather than trusting isolated substitutions.
            if not any(0<=i+d<len(expected) and links.get(i+d)==j+d and expected[i+d]==heard[j+d] for d in (-1,1)):
                continue
            votes[k][sound]+=1
    observations={};rules={}
    for k,v in votes.items():
        sound,count=v.most_common(1)[0]
        total=sum(v.values())
        observations[k]=dict(sound=sound,count=count,total=total)
        # The recognizer often normalizes rhotic vowels and GOAT to American
        # spellings even in non-rhotic speech. Leave those for review.
        if count>=2 and count/total>=.7 and k not in {"start","north","nurse","letter","goat"}:
            rules[k]=sound
    return dict(rules=rules,observations=observations,matched=matched,sections=len(examples))


def regional_map(profile):
    name=profile["primary"]
    region=REGIONS.get(name)
    # Start conservatively with the closest local English pronunciation dictionary.
    british=region in ("United Kingdom","Australia","New Zealand") or name=="Boston"
    rules={}
    if british:
        rules.update(start="ɑː",north="ɔː",letter="ə",lot="ɒ",goat="əʊ",bath="ɑː",trap="a")
        rules["water (t)"]="t"
    if name in ("Yorkshire","Northern English"):
        rules.update(strut="ʊ",bath="a",face="eː",goat="oː")
    if name in ("Scottish","West Country","Southland"):
        rules.update(start="aɹ",north="ɔɹ",letter="əɹ",nurse="ɜːɹ")
    if region=="Ireland" or name in ("Northern Irish","Belfast","Derry","Scottish"):
        rules.update(face="eː",goat="oː",trap="a",bath="a",start="aɹ",north="oɹ",
                     letter="əɹ",nurse="ɜːɹ",price="əɪ",lot="ɒ")
        rules["water (t)"]="t"
    if region in ("Australia","New Zealand"):
        rules.update(face="ɛɪ",mouth="æʊ",goat="ɐʊ",price="ɑɪ",strut="ɐ")
        if region=="New Zealand":rules.update(kit="ə",dress="ɪ",trap="ɛ")
    if name in ("Southern US","Texan","Appalachian"):rules.update(price="aː")
    if name=="Boston":rules.update(trap="æ",goat="oʊ")
    rules.update(profile.get("phones",{}))
    r=profile["values"]["rhoticity"]
    if r>=70:rules.update(start="ɑɹ",north="ɔɹ",letter="ɚ",nurse="ɜːɹ")
    if r<=30:rules.update(start="ɑː",north="ɔː",letter="ə",nurse="ɜː")
    return rules


def pronounce(text,p,british):
    """Select whole sound classes so the same pronunciation persists across a book."""
    import accents
    us,gb,units,keys=canonical(text)
    base=gb if british else us
    if not p.get("transfer") or p.get("quality")=="original":return base,[]
    x=p["transfer"]
    first,second,ratio,_,gain=accents.blend(p)
    power=gain*x["pronunciation"]/100
    if not power:return base,[]
    if p.get("dialect",{}).get("language","English")!="English":
        raise ValueError("Regional phonemes currently support English. Select Classic for other languages.")
    for item in [first]+([second] if ratio else []):
        if item["primary"] not in REGIONS and not item.get("phones"):
            raise ValueError("Choose an English regional guide or set individual sounds in the accent editor.")
    from production import digest
    mapping=regional_map(first)
    other=regional_map(second) if ratio else {}
    target=parts(base)
    links=align(units,target)[0] if british else {i:i for i in range(len(units))}
    updates={};changes=[]
    for i,key in enumerate(keys):
        if not key or i not in links:continue
        j=links[i]
        # Do not replace consonants misaligned to vowels or vice versa.
        if (target[j][0] in VOWELS)!=(units[i][0] in VOWELS):continue
        order=("start","north","bath","goat","face","letter","price","trap","lot","water (t)",
               "kit","dress","nurse","mouth","strut","thin (th)","this (th)","thought","foot","fleece","goose")
        priority=(order.index(key)+.5)/len(order)
        if key in first.get("phones",{}):priority*=.5
        if priority>power:continue
        group=other if ratio and int(digest(["blend",key])[:8],16)/2**32<ratio else mapping
        selected=second if group is other else first
        if selected["primary"] not in REGIONS and key not in group:continue
        phone=group.get(key,units[i])
        if p.get("quality")=="fidelity":
            # Retain the source vowel in the most disruptive shifts heard in
            # George/Isabella tests. Keep the requested R and other regional cues.
            if key in ("start","north") and phone in ("aɹ","oɹ","ɑɹ","ɔɹ"):
                phone={"start":"ɑːɹ","north":"ɔːɹ"}[key]
            elif key=="price" and phone in ("əɪ","ʌɪ","aː"):
                phone=target[j]
            elif power<.75 and key in ("kit","dress","trap","mouth") and phone!=target[j]:
                continue
        if phone.endswith("ɹ") and target[j+1:j+2]==["ɹ"]:phone=phone[:-1]
        if phone!=target[j]:
            updates[j]=phone
            change=f"{key} /{target[j]}/ → /{phone}/"
            if change not in changes:changes.append(change)
    out=[];idx=0
    for symbol in PATTERN.findall(base):
        if symbol in SILENT:out.append(symbol);continue
        out.append(updates.get(idx,symbol));idx+=1
    return "".join(out),changes

def active(p):
    return p.get("transfer",{}).get("engine")=="regional"


def saved(record):
    return record.get("native") is True or active(record.get("profile") or {})


def example(key,primary,phones,rhoticity):
    """Read one example twice with the same underlying voice for an A/B review."""
    from accents import wav_bytes
    if not isinstance(key,str) or key not in CHOICES:
        raise ValueError("Select a sound to hear.")
    profile=dict(primary=primary if isinstance(primary,str) and primary in REGIONS else "British English",
                 values=dict(strength=100,rhoticity=rhoticity),phones=validate(phones))
    p=dict(transfer=dict(first=profile,second=None,power=100,pronunciation=100),transform=dict(amount=100))
    word=key.split()[0]
    original=canonical(word)[1]
    changed=pronounce(word,p,True)[0]
    y=synth().create(original+". "+changed+".",voice="bm_george",is_phonemes=True,speed=.9)[0]
    return wav_bytes(y)


def pitch(y):
    import profiling
    try:return profiling.measure(y[:RATE*10])[2]["hz"]
    except (KeyError,ValueError):return None


def render(folder,text,p,ref,meta,seed,baseline=False,*,tone=None,speed=1.,alternate=False):
    """A native Kokoro style is exact. Other characters use a local tone embedding."""
    import numpy as np
    from accents import wav_bytes
    code=meta.get("collection")
    direct=code in VOICES
    y=samples(ref) if not direct and tone is None else None
    f0=pitch(y) if y is not None else meta.get("hz")
    british=code.startswith("b") if direct else meta.get("country") in ("United Kingdom","Australia","New Zealand")
    guide=code if direct else (("bf_emma" if british else "af_heart") if (f0 or 145)>=165
                               else ("bm_george" if british else "am_michael"))
    phones,changes=pronounce(text,{} if baseline else p,british)
    # The first high-fidelity take and Original use the exact requested pace.
    if alternate or p.get("quality","character")=="character":
        speed*=1+((seed%101)-50)/2500
    if direct and not changes:
        path=folder/"regional.wav"
        path.write_bytes(stock(text,guide,speed))
        return path,1.,dict(engine="Kokoro · "+guide,phones=phones,changes=[])
    source=synth().create(phones,voice=guide,speed=speed,is_phonemes=True)[0]
    output=source if direct else convert_voice(source,y,seed,tone=tone)
    correction=1.
    if not direct and f0 and p.get("quality")!="original":
        observed=pitch(output)
        if observed:
            strength=p.get("transfer",{}).get("pitch",95)/100
            correction=float(np.clip(f0/observed,.8,1.25))**strength
            if p.get("quality")=="fidelity":
                correction=float(np.clip(correction,.91,1.1))
    path=folder/"regional.wav"
    path.write_bytes(wav_bytes(output))
    engine="Kokoro · "+guide if direct else "Kokoro + local OpenVoice conversion"
    report=dict(engine=engine,phones=phones,changes=changes)
    return path,correction,report


def process(folder,target,text,p,ref,meta,seed,sound,baseline=False,*,tone=None,speed=1.,alternate=False):
    from production import convert
    import accents,designer
    raw,ratio,report=render(folder,text,p,ref,meta,seed,baseline,tone=tone,
                            speed=speed*designer.pace(sound),alternate=alternate)
    fx=designer.filters(sound,native=True,correction=ratio if abs(ratio-1)>.025 else 1.)
    if fx=="anull":raw.replace(target)
    else:convert(raw,target,"-af",fx,"-c:a","pcm_s16le")
    if not baseline:accents.retime(target,p)
    return report
