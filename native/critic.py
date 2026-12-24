"""Advisory acoustic fit to a direction. Does not classify feelings or rewrite speech."""
import numpy as np
from clone_audio import RATE, samples
from natural import track


def overlap(tail,data):
    # A short reply can start at most half of its own duration early.
    n=min(len(tail)//2,len(data)//4)
    if not n:return tail+data
    a=np.frombuffer(tail[-2*n:],dtype="<i2").astype(np.int32)
    b=np.frombuffer(data[:2*n],dtype="<i2")
    mixed=a+b
    factor=min(1,32000/max(1,int(abs(mixed).max())))
    return tail[:-2*n]+np.trunc(mixed*factor).astype("<i2").tobytes()+data[2*n:]


def review(path,req,report):
    import performance
    p=performance.checked(req.get("performance")) or performance.checked({})
    y=samples(path)
    if len(y)<1200:raise ValueError("Take too short to review.")
    level,hz=track(y[:RATE*25])
    db=float(20*np.log10(max(.00001,np.sqrt(np.mean(y*y)))))
    target=p.get("projection",-24)
    voiced=hz[hz>0]
    spread=None
    if len(voiced)>=8:
        low,high=np.percentile(voiced,[10,90])
        spread=round(float(12*np.log2(high/low)),1)
    words=len(performance.WORDS.findall(req["text"]))
    active=np.flatnonzero(level>max(.001,np.percentile(level,95)*.09))
    duration=(active[-1]-active[0]+1)*.02 if len(active)>1 else len(y)/RATE
    rate=round(float(words*60/max(.25,duration)))
    expected=160*performance.tempo(p)*float(req.get("speed",1))
    pace_error=max(0,abs(rate-expected)/expected-.27) if words>=4 else 0
    values=p.get("natural",{}).get("values",{})
    pitch_error=max(0,abs(spread-(3+values.get("pitch",50)*.08))-4) if spread is not None else 0
    notes=[]
    if abs(db-target)>4:notes.append("Too forceful" if db>target else "Quieter than directed")
    if pace_error>.12:notes.append("Rushed" if rate>expected else "Slow for this direction")
    if pitch_error>1:notes.append("Check pitch movement")
    if report["warnings"]:notes.append(report["warnings"][0])
    def clamp(x):return round(max(0,min(100,float(x))))
    fit=clamp(100-5*abs(db-target)-40*pace_error-4*pitch_error)
    timing=clamp(100-90*pace_error)
    quality=report["quality"]
    similarity=report.get("similarity")
    identity=None if similarity is None else clamp(similarity*100)
    # No emotion probabilities. Avoid treating unavailable word or identity checks as failures.
    metrics=[(fit,.40),(quality,.25),(timing,.08),(identity,.15),(report["match"],.12)]
    score=sum(v*w for v,w in metrics if v is not None)/sum(w for v,w in metrics if v is not None)
    if report["clipped"] or report["peak"]<-42:score-=40
    return dict(score=clamp(score),fit=fit,level=round(db,1),target=target,pitch=spread,
                rate=rate,identity=identity,quality=quality,words=report["match"],timing=timing,
                notes=notes, retry=bool(report["retry"] or fit<78 or score<82))


def motion_review(clip,req,result):
    """Additional descriptive checks on a rendered take. No learned emotion labels."""
    import performance
    p=performance.checked(req.get("intended") or req.get("performance") or {})
    values=p.get("natural",{}).get("values",{})
    y=samples(clip)[:25*RATE]
    level,hz=track(y)
    if len(level)<5:return
    active=level>max(.001,np.percentile(level,95)*.09)
    speech=np.flatnonzero(active)
    voiced=hz[active & (hz>0)]
    words=len(performance.WORDS.findall(req["text"]))
    def score(cost):return max(0,round(100-min(100,float(cost))))
    breath=transition=rhythm=timing=None
    if len(speech)>10 and words>=4:
        gaps=np.diff(speech)-1
        pauses=gaps[gaps>=5]*20
        lengths=np.diff(np.r_[0,np.flatnonzero(gaps>=5)+1,len(speech)])
        if len(lengths)>1:
            rhythm=score(max(0,np.std(lengths)/np.mean(lengths)-.65)*75)
        timing=score(abs(float(np.mean(pauses))-(80+values.get("pauses",50)*3))*.12) if len(pauses) else result["timing"]
        weak=(level[speech]<np.median(level[speech])*.6)&(hz[speech]==0)
        breath=score(abs(np.mean(weak)-.002*values.get("breathing",50))*220)
    if len(voiced)>=12:
        # Compare consecutive windows, excluding unvoiced gaps to avoid spurious jumps.
        pair=(hz[1:]>0)&(hz[:-1]>0)&active[1:]&active[:-1]
        if pair.sum()>=8:
            jumps=abs(12*np.log2(hz[1:][pair]/hz[:-1][pair]))
            transition=score(max(0,np.percentile(jumps,90)-2.2)*7)
    pitch=result["pitch"]
    range_fit=score(abs(pitch-(3+.08*values.get("pitch",50)))*6) if pitch is not None else None
    metrics={"Delivery":result["fit"],"Rhythm":rhythm,"Voice":result.get("identity"),
        "Breath proxy":breath,"Pitch fit":range_fit,"Timing":timing,
        "Signal":result["quality"],"Transitions":transition}
    result["motion25"]=metrics
    valid=[(v,k) for k,v in metrics.items() if v is not None]
    result["score"]=round(.78*result["score"]+.22*sum(v for v,k in valid)/len(valid))
    value,weakest=min(valid)
    fixes={"Voice":("identity","Check whether the voice changed."),
        "Signal":("clarity","Listen for distortion or missing consonants."),
        "Breath proxy":("gentler","Check the quieter, unvoiced sounds by ear."),
        "Transitions":("transition","Listen for sudden changes of pitch."),
        "Timing":("slow" if result["rate"]>160 else "pace","Check the space between phrases."),
        "Rhythm":("pace","Balance short and long groups of words."),
        "Pitch fit":("softer" if pitch and pitch>8 else "energy","Compare pitch movement with the direction."),
        "Delivery":("softer" if result["level"]>result["target"] else "energy","Check projection against the cue.")}
    fix,note=fixes[weakest]
    if value<75 or result["retry"]:
        result["notes"].append(note)
        result["retry"]=True
        if result.get("fix") in (None,"alternate"):result["fix"]=fix
