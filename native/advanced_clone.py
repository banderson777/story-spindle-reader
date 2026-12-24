"""Advanced clone references. Only locally authorized, prepared imports are eligible."""
import re
from clone_audio import RATE, samples
from production import LIBRARY, convert, digest

HOP=RATE//50


def best_span(audio, maximum=15.):
    """Score contiguous 20 ms windows. Prefer intact phrases over hard cuts."""
    import numpy as np
    frames=audio[:len(audio)//HOP*HOP].reshape(-1,HOP)
    rms=np.sqrt(np.mean(frames**2,axis=1))
    n=len(rms)
    if n<100:raise ValueError("Choose at least two seconds of audio.")
    clipped=(np.max(np.abs(frames),axis=1)>=.999).astype(float)
    # A saturated section should not set the activity threshold for the rest.
    clean=rms[clipped==0]
    threshold=max(.002,float(np.percentile(clean if len(clean) else rms,94))*.07)
    active=(rms>threshold).astype(float)
    runs=np.convolve(1-active,np.ones(31),mode="same")>=30
    def counts(x):
        total=np.r_[0,np.cumsum(x)]
        return total[width:]-total[:-width]
    best=None
    limit=min(n,int(maximum*50))
    for width in sorted(set([limit,*range(150,limit,15)]),reverse=True):
        live=counts(active)
        damage=counts(clipped)
        gaps=counts(runs)
        cut=np.r_[0,active[1:n-width+1]]+np.r_[active[width-1:n-1],0]
        score=(np.minimum(live,500)/500*32+live/width*38-110*damage/width
               -gaps/width*35-8*cut-np.maximum(0,live/width-.96)*110)
        i=int(np.argmax(score))
        if best is None or score[i]>best[0]:
            best=(score[i],i,i+width,int(live[i]),int(damage[i]))
    _,i,j,live,damage=best
    return dict(start=i/50,end=j/50,active=round(live/50,2),damaged=damage)


def recommend(path):
    import numpy as np
    audio=samples(path)
    span=best_span(audio)
    y=audio[round(span["start"]*RATE):round(span["end"]*RATE)]
    frames=y[:len(y)//HOP*HOP].reshape(-1,HOP)
    low,high=np.percentile(np.sqrt(np.mean(frames**2,axis=1)),[10,94])
    # Silence and clean sources need no spectral subtraction. Keep room tone reduction mild.
    cleanup=0 if low<.002 or high<.008 else 12 if low<.008 else 25
    return dict(**span,cleanup=cleanup)


def settings(raw):
    from designer import token_id,field
    if not isinstance(raw,dict):raise ValueError("Invalid clone settings.")
    extras=raw.get("extras",[])
    if not isinstance(extras,list) or len(extras)>3:raise ValueError("Add up to three other recordings.")
    extras=[token_id(x) for x in extras]
    if len(set(extras))!=len(extras):raise ValueError("Use each reference once.")
    transcript=field(raw,"transcript",500,False)
    if transcript and not any(c.isalnum() for c in transcript):
        raise ValueError("Check the reference transcript.")
    return dict(extras=extras,transcript=transcript)


def imported(key):
    from designer import path_for,read_meta
    path=path_for(LIBRARY,key)
    meta=read_meta(path)
    if meta.get("kind")!="import" or meta.get("authorized") is not True:
        raise ValueError("Choose a prepared, authorized recording in Clone a voice.")
    return path,meta


def material(key,config):
    ids=[key,*config["extras"]]
    if key in config["extras"]:raise ValueError("Choose a different supporting recording.")
    return [imported(i) for i in ids]


def fingerprint(key,config):
    return digest([(p.stem,p.stat().st_mtime_ns,p.stat().st_size) for p,_ in material(key,config)])


def similarity(a,b):
    import numpy as np
    import regional
    def vector(y):
        return regional.embedding(regional.spectrum(y[:RATE*15])).ravel()
    x,y=vector(a),vector(b)
    return float(x@y/max(1e-8,np.linalg.norm(x)*np.linalg.norm(y)))


def reference(folder,key,config):
    """Level-match distinct excerpts. Never superimpose voices or touch the originals."""
    import numpy as np
    from accents import wav_bytes
    files=material(key,config)
    primary=files[0][0]
    if len(files)==1:return primary,[]
    signature=fingerprint(key,config)
    target=folder/("combined-"+signature+".wav")
    if target.exists():return target,[]
    clips=[samples(primary)]
    feedback=[]
    for path,meta in files[1:]:
        y=samples(path)
        if any(np.array_equal(y,clip) for clip in clips):
            feedback.append(meta["name"]+" · identical audio skipped")
            continue
        try:score=similarity(clips[0],y)
        except Exception:
            feedback.append(meta["name"]+" · speaker check unavailable, skipped")
            continue
        if not np.isfinite(score) or score<.48:
            feedback.append(meta["name"]+" · weak match, skipped")
            continue
        clips.append(y)
        feedback.append(meta["name"]+f" · included, similarity {score:.2f}")
    if len(clips)==1:return primary,feedback
    gap=np.zeros(round(RATE*.12))
    budget=15*RATE-(len(clips)-1)*len(gap)
    sizes=[min(len(y),budget//len(clips)) for y in clips]
    for i,y in enumerate(clips):sizes[i]+=min(len(y)-sizes[i],budget-sum(sizes))
    combined=[]
    for y,n in zip(clips,sizes):
        if n<len(y):
            span=best_span(y,n/RATE)
            y=y[round(span["start"]*RATE):round(span["end"]*RATE)]
        y=y.copy()
        y*=min(.87/max(1e-6,np.max(np.abs(y))),.10/max(.001,np.sqrt(np.mean(y*y))),6.)
        fade=np.linspace(0,1,round(.012*RATE))
        y[:len(fade)]*=fade
        y[-len(fade):]*=fade[::-1]
        if combined:combined.append(gap)
        combined.append(y)
    target.write_bytes(wav_bytes(np.concatenate(combined)))
    return target,feedback


def inspect(prod,req):
    import regional
    primary=imported(req.get("id"))[0]
    if req["action"]=="transcribe":
        try:guess=regional.listen(samples(primary),words=True)
        except (OSError,ValueError,RuntimeError) as error:
            raise ValueError("English draft unavailable. Type the exact words or continue without guidance.") from error
        if not guess.strip():raise ValueError("No speech recognized. Enter the exact words manually.")
        return dict(transcript=guess[:500])
    if req["action"]!="blend":raise ValueError("Unknown reference operation.")
    path,feedback=reference(prod.folder,primary.stem,settings(req.get("clone")))
    return path.read_bytes() if req.get("listen") is True else dict(feedback=feedback,duration=len(samples(path))/RATE)


def synthesize(prod,text,hint,seed,ref,primary,config):
    """Use VoxCPM2 reference conditioning, plus optional transcript-guided continuation."""
    return prod.perform(text,hint,seed,ref,advanced=True,
                        prompt=primary if config["transcript"] else None,transcript=config["transcript"])


def finish(raw,target,fx,tempo):
    # Keep formants and combine any existing pitch shift with the pace adjustment.
    if abs(tempo-1)>.001:
        if "rubberband=" in fx and "tempo=" in fx:
            fx=re.sub(r"tempo=([0-9.]+)",lambda m:f"tempo={float(m[1])*tempo:.6f}",fx,count=1)
        else:
            fx=f"rubberband=tempo={tempo:.6f}:formant=preserved:pitchq=quality,"+fx
    convert(raw,target,"-af",fx+",aresample=24000:filter_size=64:cutoff=0.97","-c:a","pcm_s16le")


def rank(report):
    # Word agreement and waveform faults matter more than a small embedding difference.
    if not report or report["similarity"] is None:return None
    penalty=(.4 if report["clipped"] else 0)+(.5 if report["peak"]<-35 else 0)
    if any("false start" in w for w in report["warnings"]):penalty+=.16
    if report["match"] is not None:penalty+=(100-report["match"])/150
    return report["similarity"]-penalty
