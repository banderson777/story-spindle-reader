"""Relative performance descriptors and a small, speaker-balanced local predictor."""
import math
import numpy as np
from clone_audio import RATE
from profiling import runs
from natural import track

STYLES=("British audiobook","Contemporary conversation","Cinematic realism","Intimate storytelling",
        "Psychological thriller","Romantic drama","Historical drama","Fantasy and adventure",
        "Children’s storytelling","Dry comedy","Documentary narration","Radio drama",
        "Understated naturalism","Theatrical performance")
MOODS=("neutral","happiness","sadness","anger","fear","relief","surprise","affection","hesitation",
       "confidence","sarcasm","exhaustion","pain","disbelief","frustration","tenderness","distress")
CONTROLS=("influence","identity","authenticity","restraint","irregularity","subtext","physical","consistency")
DEFAULTS=(65,85,70,50,50,65,50,80)
FEEDBACK=("Excellent performance","Too theatrical","Too mechanical","Insufficient emotion","Excessive emotion",
          "Incorrect emotional interpretation","Unnatural breathing","Poor conversational timing",
          "Character sounds different","Generate another interpretation")
# Five groups of ten. All pitch and energy trajectories are relative to the speaker.
FEATURES=("pace","active_fraction","voiced_fraction","lead","tail","pause_rate","pause_mean","pause_max",
          "phrase_mean","phrase_variation","pitch_span","pitch_variation","pitch_motion","pitch_irregularity",
          "pitch_rise","pitch_fall","pitch_open","pitch_end","pitch_peak_time","pitch_drift",
          "dynamic_span","level_variation","level_motion","level_irregularity","attack","release",
          "energy_peak_time","energy_drift","quiet_ratio","unvoiced_ratio",
          "brightness","brightness_variation","zero_crossing","crossing_variation","noise_ratio",
          "low_band","mid_band","high_band","spectral_flux","breath_proxy",
          "pitch_1","pitch_2","pitch_3","pitch_4","pitch_5","stress_1","stress_2","stress_3","stress_4","stress_5")
def features(y,words):
    if len(y)<RATE*.18:raise ValueError("Too short to measure a performance.")
    e,h=track(y)
    active=e>max(.001,np.percentile(e,93)*.065)
    ix=np.flatnonzero(active)
    if len(ix)<5:raise ValueError("Too little audible speech.")
    first,last=ix[0],ix[-1]+1
    span=(last-first)*.02
    gaps=np.diff(runs(~active[first:last]),axis=1).ravel()*.02
    gaps=gaps[gaps>=.10]
    lengths=np.diff(runs(active[first:last]),axis=1).ravel()*.02
    voiced=h[active]
    valid=voiced>0
    pitch=voiced[valid]
    notes=12*np.log2(pitch/np.median(pitch)) if len(pitch) else np.zeros(1)
    notes=np.clip(notes,-12,12)
    db=20*np.log10(e[active]/np.median(e[active]))
    def shape(x):
        d=np.diff(x) if len(x)>1 else np.zeros(1)
        return [np.ptp(np.percentile(x,[10,90])),x.std(),np.mean(abs(d)),d.std()]
    def fifths(x):
        return np.interp(np.linspace(.1,.9,5),np.linspace(0,1,len(x)),x) if len(x)<10 else [np.mean(a) for a in np.array_split(x,5)]
    levels=fifths(db)
    contour=fifths(notes)
    z=np.lib.stride_tricks.sliding_window_view(y,1200)[::480][active]
    flux=np.abs(np.fft.rfft(z*np.hanning(1200),axis=1))
    flux/=np.maximum(flux.sum(axis=1,keepdims=True),1e-9)
    center=flux@np.linspace(0,1,flux.shape[1])
    crossing=np.mean(np.diff(np.signbit(z),axis=1),axis=1)
    values=[60*words/max(.25,span),len(ix)*.02/span,np.mean(valid),first*.02,(len(e)-last)*.02,
            len(gaps)/span,np.mean(gaps) if len(gaps) else 0,max(gaps,default=0),lengths.mean(),lengths.std(),
            *shape(notes),np.mean(np.diff(notes)>0) if len(notes)>1 else 0,np.mean(np.diff(notes)<0) if len(notes)>1 else 0,
            contour[0],contour[-1],np.argmax(notes)/len(notes),contour[-1]-contour[0],
            *shape(db),levels[0],levels[-1],np.argmax(db)/len(db),levels[-1]-levels[0],np.mean(db<-8),np.mean(~valid),
            center.mean(),center.std(),crossing.mean(),crossing.std(),np.mean(crossing>.22),
            *[a.sum()/len(flux) for a in (flux[:,:30],flux[:,30:180],flux[:,180:])],
            np.mean(np.abs(np.diff(flux,axis=0)).sum(axis=1)),np.mean((~valid)&(db<-5)&(crossing>.07)),
            *contour,*levels]
    if len(values)!=50 or not np.isfinite(values).all():raise ValueError("Unusable measurements.")
    return np.round(values,5).tolist()


def sketch(y):
    """Comparison only. Retain a coarse sign sketch, never a synthesis embedding."""
    import regional
    v=regional.embedding(regional.spectrum(y[:10*RATE])).ravel()
    if not np.isfinite(v).all() or np.linalg.norm(v)<1e-8:raise ValueError("Cannot check speaker similarity.")
    projection=np.random.default_rng(24043).standard_normal((192,len(v)))
    return np.packbits(projection@v>0).tobytes().hex()


def similarity(a,b):
    return math.cos(math.pi*(int(a,16)^int(b,16)).bit_count()/192)


def fit(records):
    """Estimate conditional location and spread with equal weight for each performer."""
    cells={}
    for row in records:
        key=tuple(row[k] for k in ("style","surface","hidden","strength"))
        cells.setdefault(key,{}).setdefault(row["performer"].casefold(),[]).append(row["features"])
    model=[]
    for key,actors in cells.items():
        x=np.array([np.mean(group,axis=0) for group in actors.values()])
        model.append(dict(label=key,mean=np.median(x,axis=0).tolist(),n=len(x)))
    return model


def predict(model,scene,c):
    surface=scene["surface"]
    hidden=scene["hidden"]
    weights=[]
    for item in model:
        style,shown,under,strength=item["label"]
        dist=1.55*(style!=scene["style"])+(1+c["authenticity"]/55)*(shown!=surface)
        dist+=c["subtext"]*.027*(under!=hidden)+abs(strength-scene["strength"])/55
        weights.append(math.exp(-dist)*math.sqrt(min(6,item["n"])))
    weights=np.array(weights)
    x=np.array([row["mean"] for row in model])
    target=np.average(x,axis=0,weights=weights)
    spread=np.sqrt(np.average((x-target)**2,axis=0,weights=weights))
    return target,spread,min(1.,float(weights.max()))


def shape(acting,scene,target,c,bias,rewards):
    """Apply bounded, relative motion only. Source timbre is never a synthesis input."""
    from performance import checked
    from natural import checked as natural
    p=checked(acting or {})
    n=p["natural"]=natural(p.get("natural",{}))
    v=n["values"]
    def clip(x,low=0,high=100):return int(np.clip(round(x),low,high))
    amount=c["influence"]/100*(1-.34*c["identity"]/100)
    if not amount:return p
    def plus(k,d):v[k]=clip(v[k]+amount*d)
    strength=(scene["strength"]+c["authenticity"]-50)*.5
    restraint=(50-c["restraint"])*.56
    variation=(100-c["consistency"])*math.sin(scene["turn"]*1.714)*.14
    drive=restraint+bias.get("energy",0)+variation
    plus("pitch",np.clip((target[10]-6)*3,-25,25)+drive)
    plus("rhythm",np.clip((target[9]-.14)*60,-14,14)+(c["irregularity"]-50)*.52+variation)
    plus("pauses",target[5]*16+target[6]*20-10+bias.get("timing",0))
    plus("breathing",np.clip(target[39]*180,0,18)+(c["physical"]-50)*.5+bias.get("breath",0))
    plus("ending",target[19]*2+target[27])
    plus("stress",target[20]-10+drive*.6)
    plus("texture",(c["irregularity"]-50)*.36+bias.get("motion",0))
    plus("emotion",drive+strength*.22)
    plus("hesitation",(target[3]-.18)*18)
    plus("articulation",(target[1]-.8)*28)
    for key,factor in [(scene["surface"],1),(scene["hidden"],c["subtext"]*.006)]:
        if key!="neutral" and factor:
            current=p["mix"].get(key,0)
            p["mix"][key]=clip(current+amount*factor*(strength+drive-current*.48))
    p["pace"]=clip(p["pace"]+amount*(np.clip((target[0]-161)*.16,-12,12)-bias.get("timing",0)*.25+variation*.3),65,140)
    p["projection"]=clip(p.get("projection",-23)+amount*(drive*.09+np.clip(target[27]*.15,-2,2)),-42,-13)
    if c["identity"]>=50:n.update(lock=True,strength=max(c["identity"],n["strength"]))
    # A five-part aggregate envelope, never a donor's audio or word alignment.
    if not n.get("guide"):
        rows=[[300,clip(x*10,-45,45),clip(d*10,-65,65),0] for x,d in zip(target[40:45],target[45:50])]
        n.update(guide=dict(key="0"*64,rows=rows),amount=clip(amount*55),transfer=clip(amount*55))
    cue=("let the final phrase rise" if target[19]>1 else "let the final phrase fall" if target[19]<-1 else "keep a level finish")
    p["notes"]=(p["notes"]+", "+cue).strip(", ")[:140]
    for k,value in rewards.items():
        if k in v:plus(k,value)
    return checked(p)


def evaluate(y,words,target,spread):
    actual=np.array(features(y,words))
    floor=np.array([65,.22,.25,.3,.35,1,.24,.45,.24,.23,5,3,2,2,.3,.3,3,3,.4,4,
                    7,4,3,3,5,5,.4,6,.18,.32,.12,.12,.15,.10,.22,.32,.32,.3,.26,.09]+[4]*5+[5]*5)
    error=np.abs(target-actual)/np.maximum(spread,floor)
    groups={"Timing":slice(0,10),"Intonation":slice(10,20),"Dynamics":slice(20,30),
            "Texture":slice(30,40),"Phrasing":slice(40,50)}
    return {k:round(100*math.exp(-.55*float(np.mean(np.minimum(error[g],3))))) for k,g in groups.items()}
