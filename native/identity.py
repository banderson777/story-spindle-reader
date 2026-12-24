"""Local voice anchors, advisory quality estimates and bounded takes."""
import hashlib,json,uuid
import numpy as np
from clone_audio import RATE,samples
from production import DATA,convert
from natural import settings,track

ROOT=DATA/"Fingerprints"


def fingerprint(path):
    """Content-addressed speaker embedding. Stored locally without a name or transcript."""
    import regional
    key=hashlib.sha256(path.read_bytes()).hexdigest()
    target=ROOT/(key+".json")
    if ROOT.is_symlink() or target.is_symlink():raise ValueError("Invalid fingerprint location.")
    if target.is_file():
        try:
            saved=json.loads(target.read_text("utf8"))
            if saved["version"]==1 and len(saved["tone"])==256 and np.isfinite(saved["tone"]).all():return saved
        except (ValueError,KeyError,TypeError):pass
    y=samples(path)[:RATE*10]
    vector=regional.embedding(regional.spectrum(y)).ravel()
    _,pitch=track(y)
    info=dict(version=1,tone=vector.tolist(),hz=round(float(np.median(pitch[pitch>0])),1) if np.any(pitch) else None)
    ROOT.mkdir(exist_ok=True,parents=True)
    temp=ROOT/(uuid.uuid4().hex+".tmp")
    temp.write_text(json.dumps(info,allow_nan=False),"utf8")
    temp.replace(target)
    return info


def anchor(path,n):
    if not path or not n.get("lock"):return None
    try:return fingerprint(path)
    except Exception:return None


def correct(path,n,base):
    # Restrict global changes to 1.25 semitones so local intonation survives.
    if not base or not base["hz"] or not n["strength"]:return
    audio=samples(path)[:RATE*12]
    if len(audio)<RATE*.6:return
    _,pitch=track(audio)
    good=pitch[pitch>0]
    if len(good)<16:return
    offset=12*np.log2(base["hz"]/np.median(good))
    if not .65<abs(offset)<7:return
    ratio=2**(np.clip(offset*.52,-1.25,1.25)*n["strength"]/1200)
    changed=path.with_name("locked-pitch.wav")
    convert(path,changed,"-af",f"rubberband=pitch={ratio:.6f}:formant=preserved:pitchq=quality","-c:a","pcm_s16le")
    changed.replace(path)


def acoustics(y,result):
    from profiling import runs
    if len(y)<RATE*.45:return
    energy,pitch=track(y[:RATE*25])
    voiced=pitch[pitch>0]
    if len(voiced)>=10:result["hz"]=round(float(np.median(voiced)),1)
    active=energy>max(.001,np.percentile(energy,95)*.055)
    warnings=result["warnings"]
    if active.any():
        a,b=np.flatnonzero(active)[[0,-1]]
        longest=max([0]+[int(j-i)*20 for i,j in runs(~active[a:b])])
        if longest>=1150:warnings.append(f"Long internal pause ({longest/1000:.1f} s).")
    # High, irregular energy in otherwise periodic frames can indicate grain.
    frames=np.lib.stride_tricks.sliding_window_view(y[:RATE*25],1200)[::480]
    voiced=frames[(pitch>0)&active]
    if len(voiced)>12:
        spec=abs(np.fft.rfft(voiced*np.hanning(1200),axis=1))**2
        hiss=float(np.median(spec[:,260:].sum(1)/np.maximum(1e-9,spec.sum(1))))
        if hiss>.042:warnings.append("Possible grain or hiss in voiced sounds.")
    if np.mean(np.abs(y)>.97)>.003:warnings.append("Sustained near-peak level. Check for distortion.")


def assess(path,text,reference,n,*,base=None,tone=None,english=True,accent=False):
    import quality,regional
    report=quality.monitor(path,text,reference,tone=base["tone"] if base else tone,english=english)
    warnings=report["warnings"]
    y=samples(path)
    acoustics(y,report)
    if n.get("lock"):
        if report["similarity"] is None:warnings.append("No reliable speaker match available.")
        elif report["similarity"]<n["threshold"]/100:
            warnings.append(f"Speaker below lock threshold {n['threshold']/100:.2f}.")
        if base and base["hz"] and report.get("hz") and abs(12*np.log2(report["hz"]/base["hz"]))>4:
            warnings.append("Pitch differs substantially from the reference.")
    if accent and english and .7*RATE<len(y)<25*RATE:
        try:report["sounds"]=regional.learn([(y,text)])["rules"]
        except Exception:report["sounds"]={}
    penalty=18*len(warnings)+(40 if report["clipped"] else 0)
    if report["match"] is not None:penalty+=(100-report["match"])*.35
    report["quality"]=max(0,round(100-penalty))
    report["retry"]=bool(report["clipped"] or report["peak"]<-35 or
        (report["match"] is not None and report["match"]<75) or
        any(w.startswith(("Possible","Speaker below","Long internal","Sustained","Pitch differs")) for w in warnings))
    return report


def rank(report,n):
    if not report:return -1
    weight=.25+.35*n["strength"]/100 if n.get("lock") else .25
    score=report["quality"]/100
    if report["similarity"] is not None:
        score=(1-weight)*score+weight*report["similarity"]
    return score-(.6 if report["clipped"] or report["peak"]<-35 else 0)-(.18 if report["retry"] else 0)


def choose(generate,text,p,ref,*,english=True,monitor=False,tone=None):
    """Keep the highest-ranked completed take. Retry only when explicitly enabled."""
    n=settings(p)
    base=anchor(ref,n)
    best=None
    for attempt in range(1+n.get("retries",0)):
        path=generate(attempt)
        correct(path,n,base)
        if not (monitor or n.get("lock") or n.get("retries")):return path,None
        report=assess(path,text,ref,n,base=base,tone=tone,english=english)
        score=rank(report,n)
        if best is None or score>best[0]:best=(score,path.read_bytes(),report)
        if not report["retry"]:break
    if attempt:path.write_bytes(best[1])
    best[2]["attempts"]=attempt+1
    return path,best[2]
