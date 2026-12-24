"""Offline performance directions, speaker-independent presets and audio processing."""
import re
import uuid

from production import DATA
from clone_audio import RATE, samples

ROOT=DATA/"Performances"
STYLES={"Restrained":.52,"Natural":.84,"Dramatic":1.12,"Cinematic":1.32,"Custom":1.}
# Target pace change, dynamic level (dB), brightness and tremor, at full strength.
COLORS={
    "happiness":(.07,1.1,.12,0),"sadness":(-.12,-1.8,-.18,.02),
    "anger":(.09,2.6,.25,0),"fear":(.12,-1,.08,.10),
    "excitement":(.15,2,.2,.02),"surprise":(.05,1.6,.22,0),
    "disbelief":(-.09,.2,.1,0),"sarcasm":(-.08,.4,.07,0),
    "contempt":(-.07,-.4,-.09,0),"frustration":(.06,1.8,.16,.03),
    "affection":(-.07,-1.1,-.1,0),"tenderness":(-.1,-2,-.15,0),
    "vulnerability":(-.09,-2.2,-.08,.07),"confidence":(-.03,1.5,.04,0),
    "hesitation":(-.14,-1.3,-.05,.04),"nervousness":(.13,-.6,.07,.09),
    "exhaustion":(-.17,-2.1,-.24,0),"pain":(-.06,.9,.06,.1),
    "distress":(.11,1.5,.19,.13),"relief":(-.08,-1.3,-.09,0),
    "whisper":(-.07,-5,.32,0),"shout":(.05,3,.33,0),
    "laugh":(.08,.6,.1,.16),"cry":(-.07,-1.6,-.09,.18),
    "breath":(-.05,-1,.04,0),"sigh":(-.09,-1.2,-.13,0),
    "stutter":(-.06,0,0,0),"tremble":(0,0,0,.22)}
EMOTIONS=tuple(COLORS)[:20]
CUES={"whisper":"whisper softly","shout":"project a shout","laugh":"laugh while speaking",
      "cry":"speak through tears","breath":"audible breathing","sigh":"sigh on the release",
      "stutter":"a hesitant stammer","tremble":"a trembling voice"}
WORDS=re.compile(r"[\w]+(?:[’'-][\w]+)*",re.UNICODE)


def checked(value):
    if value is None:return None
    if not isinstance(value,dict):raise ValueError("Invalid performance.")
    style=value.get("style","Natural")
    end=value.get("end","")
    if style not in tuple(STYLES) or end not in ("",*EMOTIONS):
        raise ValueError("Unknown interpretation or transition.")
    mix=value.get("mix",{})
    if not isinstance(mix,dict) or any(k not in COLORS or type(v)!=int or not 0<=v<=100 for k,v in mix.items()):
        raise ValueError("Check emotion and delivery levels.")
    out=dict(style=style,end=end,mix={k:v for k,v in mix.items() if v})
    for key,default,lo,hi in (("pace",100,65,140),("turn",60,5,95),("emphasis",0,0,2000),
                              ("pauseAfter",0,0,2000),("pauseMs",250,0,2000)):
        n=value.get(key,default)
        if type(n)!=int or not lo<=n<=hi:raise ValueError("Check performance timing.")
        out[key]=n
    notes=value.get("notes","")
    if not isinstance(notes,str) or len(notes)>140:raise ValueError("Use up to 140 characters for acting notes.")
    out["notes"]=" ".join(notes.split())
    if "projection" in value:
        level=value["projection"]
        if type(level)!=int or not -42<=level<=-13:raise ValueError("Check projection target.")
        out["projection"]=level
    if "natural" in value:
        import natural
        out["natural"]=natural.checked(value["natural"])
    return out


def library(req,prod):
    import designer,director
    action=req.get("action")
    if action=="academy":
        import academy
        return academy.library(req)
    if action=="systemVoice":
        import human
        return human.system_voice(prod,{**req,"action":req.get("operation")})
    if action=="critic":
        import emotion
        return emotion.library(prod,req)
    if action=="scene":
        import actor
        return actor.direct(prod,req)
    if action=="stage":
        import actor
        return actor.stage(prod,req)
    if action=="suggest":
        text=designer.field(req,"text",2000)
        before=designer.field(req,"before",1600,False)
        after=designer.field(req,"after",1600,False)
        rows=([[0,"N",before]] if before else [])
        index=len(rows)
        rows.append([index,"D",text])
        if after:rows.append([index+1,"N",after])
        cue={}
        if req.get("ai") is True:
            prod.reserve()
            try:
                prod.stop_voice()
                prod.analysing=True
                cues=director.direct(rows,[],[],True)["cues"]
                cue=next((c for c in cues if isinstance(c,dict) and c.get("index")==index),{})
            except (ValueError,KeyError,TypeError):
                cue={}
            finally:
                try:prod.release()
                except ValueError:prod.analysing=False
                prod.unlock()
        return dict(performance=interpret(text,cue,before,after),source="Gemma + delivery cues" if cue else "Local text cues")
    if ROOT.is_symlink():raise ValueError("Invalid performance library.")
    if action=="save":
        item=dict(name=designer.field(req,"name",64),character=designer.field(req,"character",64,False),
                  performance=checked(req.get("performance")))
        if not item["performance"]:raise ValueError("Enable a performance first.")
        ROOT.mkdir(parents=True,exist_ok=True)
        key=uuid.uuid4().hex
        designer.write_meta(ROOT/(key+".json"),item)
        return dict(id=key)
    if action!="list":raise ValueError("Unknown performance operation.")
    items=[]
    for path in ROOT.glob("*.json"):
        try:
            if path.is_symlink() or path.stat().st_size>16384:continue
            raw=designer.read_meta(path)
            p=checked(raw["performance"])
            if p:items.append(dict(id=designer.token_id(path.stem),name=designer.field(raw,"name",64),
                              character=designer.field(raw,"character",64,False),performance=p))
        except (ValueError,KeyError,TypeError,OSError):continue
    return dict(items=sorted(items,key=lambda x:(x["character"].lower(),x["name"].lower())))


PATTERNS={
 "sadness":"sad|sorrow|grief|mourn|tear|heartbro|dead","whisper":"whisper|hush|under (?:his|her|their) breath",
 "anger":"angr|furious|rage|fury|snarl","fear":"fear|afraid|terrifi|scared|panic",
 "cry":"crying|cried|sob|tear|weep","tremble":"shak|trembl|quiver|tremor","relief":"relie|safe at last|thank goodness",
 "happiness":"happy|happi|smil|joy|delight","excitement":"excit|thrill|eager","surprise":"surpris|astonish|gasp",
 "disbelief":"disbelief|incredul|can.t believe|thought you were dead","sarcasm":"sarcas|wry|mocking",
 "contempt":"contempt|sneer|scorn","frustration":"frustrat|exasperat|irritat","affection":"affection|loving|fondly",
 "tenderness":"gentl|tender|softly","vulnerability":"vulnerab|fragile","confidence":"confiden|assured|firmly",
 "hesitation":"hesita|unsure|uncertain|halting","nervousness":"nervous|anxious|worried","exhaustion":"exhaust|weary|tired",
 "pain":"pain|wince|agony","distress":"distress|desperat|anguish","shout":"shout|scream|yell|bellow",
 "laugh":"laugh|chuckl|giggl","breath":"breath|panting","sigh":"sigh","stutter":"stutter|stammer"}


def interpret(text,cue,before="",after=""):
    note=str(cue.get("direction",""))[:140]
    p=suggest(text,note,before,after)
    if not isinstance(cue.get("blend"),list):return p
    levels={}
    for item in cue["blend"][:4]:
        if (isinstance(item,dict) and item.get("feeling") in tuple(COLORS)
                and type(item.get("level"))==int and 1<=item["level"]<=100):
            levels[item["feeling"]]=item["level"]
    # Gemma sometimes describes feelings in its note while returning an empty blend.
    # Preserve explicit acting tags when the structured answer misses them.
    if levels:
        for key,value in p["mix"].items():
            if key in CUES:levels.setdefault(key,value)
        p["mix"]=levels
    count=len(WORDS.findall(text))
    for k,lo,hi in (("pace",65,140),("emphasis",0,count),("pauseAfter",0,count),("pauseMs",0,2000)):
        if type(cue.get(k))==int and lo<=cue[k]<=hi:
            if k in ("pauseAfter","pauseMs") and not cue[k] and p["pauseAfter"]:continue
            p[k]=cue[k]
    if cue.get("end") in EMOTIONS:p["end"]=cue["end"]
    return checked(p)


def suggest(text,note="",before="",after=""):
    context=(before[-200:]+" "+after[:200]).lower()
    lead=(text+" "+note).lower()
    mix={}
    for key,pattern in PATTERNS.items():
        if re.search(r"\b(?:"+pattern+")",lead):mix[key]=75
        elif re.search(r"\b(?:"+pattern+")",context):mix[key]=55
    if "!" in text and not mix:mix["excitement"]=40
    if "…" in text or "..." in text:mix.setdefault("hesitation",60)
    words=WORDS.findall(text)
    stress=next((i+1 for i,w in enumerate(words) if len(w)>1 and w.isupper()),0)
    beat=re.search(r"…|\.\.\.|—",text)
    pause=len(WORDS.findall(text[:beat.start()])) if beat else 0
    if "whisper" in mix and "tear" in context:mix.update(sadness=85,whisper=80,tremble=35)
    if re.search(r"\b(thought|believed|feared)\b.*\b(dead|gone|lost)\b",lead):
        mix.update(relief=65,disbelief=70)
        pause=next((i+1 for i,w in enumerate(words) if w.lower() in ("thought","believed","feared")),pause)
    return checked(dict(mix=mix,notes=note[:140],emphasis=stress,pauseAfter=pause,pace=92 if "slow" in note.lower() else 100))


def direction(p,text):
    if not p:return ""
    cues=[p["style"].lower()+" delivery"]
    for key,n in sorted(p["mix"].items(),key=lambda pair:-pair[1]):
        cues.append(("slight " if n<35 else "strong " if n>=75 else "")+CUES.get(key,key))
    if p["end"]:cues.append("shift to "+p["end"]+" near "+str(p["turn"])+" percent")
    words=WORDS.findall(text)
    if 0<p["emphasis"]<=len(words):cues.append("stress "+words[p["emphasis"]-1])
    if p["notes"]:cues.append(p["notes"])
    if p.get("natural"):
        import natural
        cue=natural.direction(p["natural"],text)
        if cue:cues.append(cue)
    return ", ".join(cues)


def color(p):
    mix=p["mix"]
    weights=sum(mix.values())
    return [STYLES[p["style"]]*sum(COLORS[k][i]*v for k,v in mix.items())/max(100,weights*.65) for i in range(4)]


def tempo(p):
    if not p:return 1.
    offset={"Restrained":-.04,"Natural":0,"Dramatic":-.055,"Cinematic":-.09,"Custom":0}
    return min(1.5,max(.6,p["pace"]/100*(1+offset[p["style"]]+color(p)[0])))


def boundaries(y,words):
    """Locate likely word edges. Snap estimates to nearby low-energy frames."""
    import numpy as np
    energy=np.sqrt(np.mean(y[:len(y)//240*240].reshape(-1,240)**2,axis=1))
    voiced=np.flatnonzero(energy>max(.0005,energy.max()*.045))
    lo,hi=(voiced[0]*240,(voiced[-1]+1)*240) if len(voiced) else (0,len(y))
    weights=np.cumsum([0]+[len(w)**.67 for w in words])
    edges=lo+weights*(hi-lo)/weights[-1]
    for i in range(1,len(words)):
        span=min(15,int(min(edges[i]-edges[i-1],edges[i+1]-edges[i])/550))
        mid=int(edges[i]/240)
        if span>1:
            a=max(0,mid-span)
            edges[i]=(a+np.argmin(energy[a:mid+span]))*240+120
    return edges.astype(int)


def apply(path,text,p):
    """Use smooth gain curves, gentle spectral tilt and crossfades on 24 kHz mono."""
    if not p:return
    from accents import wav_bytes
    import numpy as np
    y=samples(path)
    if len(y)<1200:return
    words=WORDS.findall(text)
    if not words:return
    if p.get("natural"):
        import natural
        y=natural.process(path,y,text,p,words)
    edges=boundaries(y,words)
    t=np.arange(len(y))/RATE
    phase=t/t[-1]
    scale=STYLES[p["style"]]
    _,gain,tilt,tremor=color(p)
    mix=p["mix"]
    # A transition is continuous, including the gain and tone of the final emotion.
    blend=np.clip((phase-p["turn"]/100+.1)/.2,0,1) if p["end"] else 0.
    _,g2,b2,v2=COLORS.get(p["end"],(0,0,0,0))
    gain=gain*(1-blend)+g2*scale*blend
    tilt=tilt*(1-blend)+b2*scale*blend
    tremor=tremor*(1-blend)+v2*scale*blend
    y+=np.clip(tilt,-.38,.42)*np.diff(y,prepend=y[0])
    gain+=({"Cinematic":2.4,"Dramatic":1.6,"Restrained":-.65}.get(p["style"],0))*np.sin(np.pi*phase)**2
    gain-=mix.get("sigh",0)*phase**3*.06
    gain-=mix.get("breath",0)*.012*(1+np.cos(t*2*np.pi*1.5))
    if 0<p["emphasis"]<=len(words):
        a,b=edges[p["emphasis"]-1:p["emphasis"]+1]
        gain+=3.7*np.exp(-((t*RATE-(a+b)/2)/max(200,(b-a)*.45))**2)
    y*=10**(np.clip(gain,-10,6)/20)*(1+np.minimum(.25,tremor)*np.sin(t*2*np.pi*5.3))
    index=p["pauseAfter"]
    hesitation=mix.get("hesitation",0)
    if not index and hesitation and len(words)>1:index=1
    if 0<index<=len(words):
        cut=edges[index]
        gap=round(RATE*(p["pauseMs"] if p["pauseAfter"] else hesitation*2.5)/1000)
        if gap:
            n=min(160,cut,len(y)-cut)
            if n:
                y[cut-n:cut]*=np.linspace(1,0,n)
                y[cut:cut+n]*=np.linspace(0,1,n)
            y=np.concatenate((y[:cut],np.zeros(gap),y[cut:]))
    if mix.get("stutter"):
        a=edges[0]
        part=y[a:min(edges[1],a+int(RATE*.11))].copy()
        if len(part)>240:
            part[:120]*=np.linspace(0,1,120)
            part[-120:]*=np.linspace(1,0,120)
            count=1+int(mix["stutter"]>=70)
            y=np.concatenate([y[:a]]+[part*(.45+mix["stutter"]*.005),np.zeros(900)]*count+[y[a:]])
    if "projection" in p:
        # Bound the level correction. Preserve the shape of the whole utterance.
        level=20*np.log10(max(.00001,np.sqrt(np.mean(y*y))))
        y*=10**(np.clip(p["projection"]-level,-8,3)/20)
    y*=min(1,.97/max(1e-6,float(np.max(np.abs(y)))))
    path.write_bytes(wav_bytes(y))
