"""Local advisory measurements. Never replace or automatically reject a recording."""
from difflib import SequenceMatcher
from pathlib import Path
import re

from clone_audio import samples, RATE


def reference_for(code):
    from production import VOICES
    if code in VOICES:return Path(__file__).parent/"collection"/(code+".wav")


def monitor(path,text,reference=None,*,tone=None,english=True,speech_edges=False):
    import numpy as np
    import regional
    y=samples(path)
    warnings=[]
    peak=float(np.max(np.abs(y),initial=0))
    clipped=int(np.sum(abs(y)>=.9999))
    def db(x):return round(float(20*np.log10(max(1e-6,float(x)))),1)
    frames=y[:len(y)//480*480].reshape(-1,480)
    energy=np.sqrt(np.mean(frames**2,axis=1)) if len(frames) else np.zeros(1)
    floor,loud=np.percentile(energy,[12,93])
    if clipped:warnings.append("Possible clipping. Reduce projection or shouting.")
    if loud<.006:warnings.append("Very quiet or silent recording.")
    elif db(floor)>-39 and db(loud)-db(floor)<16:
        warnings.append("Little separation between quiet and loud frames. Check background noise.")
    result=dict(peak=db(peak),clipped=clipped,floor=db(floor),warnings=warnings,
                match=None,similarity=None,pronunciation="Unavailable" if english else "English only")
    # Separate a low, isolated initial sound from the body. A breath or a dramatic
    # pause can produce the same pattern, so never cut the generated recording.
    strong=np.flatnonzero(energy>max(.003,loud*.36))
    if len(strong) and strong[0]>=20:
        i=strong[0]
        if np.max(energy[:i-12],initial=0)>loud*.08 and np.max(energy[i-12:i])<loud*.04:
            warnings.append("Possible false start or breath. Listen to the opening.")
    # Bound inference cost. Long takes use a short identity sample and skip word scoring.
    if english and len(y)<=RATE*25 and len(y)>RATE*.45 and loud>.006:
        try:
            actual=regional.listen(y,words=True)
            spellings={"harbour":"harbor","colour":"color","colours":"colors","favourite":"favorite",
                       "neighbour":"neighbor","theatre":"theater","centre":"center","honour":"honor",
                       "behaviour":"behavior","rumour":"rumor","flavour":"flavor","grey":"gray"}
            def words(s):
                return [spellings.get(w,w) for w in re.findall(r"[a-z]+",s.lower().replace("'","").replace("’",""))]
            expected,heard=words(text),words(actual)
            if speech_edges and expected and SequenceMatcher(None,expected,heard,autojunk=False).ratio()<.7:
                # The quantized recognizer can collapse to blanks on quiet margins.
                # Recheck the same samples with 50 ms of context on either side.
                from human import edges
                margin=edges((np.clip(y,-1,.99996)*32768).astype("<i2").tobytes())
                start=max(0,margin["lead"]-1200)
                stop=min(len(y),len(y)-margin["trail"]+1200)
                if start or stop<len(y):
                    try:
                        retry=words(regional.listen(y[start:stop],words=True))
                        if SequenceMatcher(None,expected,retry,autojunk=False).ratio()>SequenceMatcher(None,expected,heard,autojunk=False).ratio():
                            heard=retry
                    except Exception:
                        pass
            if expected and len(heard)<len(expected)/2 and len(strong) and strong[0]>10:
                # A quiet lead-in can destabilize the local recognizer's normalization.
                retry=words(regional.listen(y[(strong[0]-4)*480:],words=True))
                if len(retry)>len(heard):heard=retry
            if expected and heard:
                seq=SequenceMatcher(None,expected,heard,autojunk=False)
                ops=seq.get_opcodes()
                missed=[w for tag,i,j,_,_ in ops if tag!="equal" for w in expected[i:j]]
                extra=[w for tag,_,_,a,b in ops if tag=="insert" for w in heard[a:b]]
                if extra:warnings.append("Possible extra or repeated words · "+" ".join(extra[:6]))
                if missed and seq.ratio()>=.75:warnings.append("Check omitted or misheard words · "+" ".join(missed[:6]))
                result.update(match=round(100*seq.ratio()),pronunciation=" ".join(missed[:8]) or
                              ("Extra words detected" if expected!=heard else "All words recognized"))
                if seq.ratio()<.75:warnings.append("Review pronunciation or omitted words. Recognition can mishear accents.")
        except Exception:
            # Optional recognition files can be absent on a standard installation.
            pass
    elif len(y)>RATE*25:result["pronunciation"]="Over 25 seconds"
    if len(y)>RATE and loud>.006 and (reference is not None or tone is not None):
        try:
            def vector(audio):return regional.embedding(regional.spectrum(audio[:RATE*10])).ravel()
            a=vector(y)
            b=np.asarray(tone).ravel() if tone is not None else vector(samples(reference))
            score=float(a@b/max(1e-9,np.linalg.norm(a)*np.linalg.norm(b)))
            if np.isfinite(score):
                result["similarity"]=round(score,3)
                if score<.48:warnings.append("Possible change of speaker tone. Compare with the starting voice.")
        except Exception:pass
    return result


def summary(report):
    if not report:return ""
    parts=[str(report["peak"])+" dBFS peak",str(report["clipped"])+" clipped samples",
           str(report["floor"])+" dBFS quiet frames"]
    if report["match"] is not None:parts.append(str(report["match"])+"% word match")
    parts.append("Word check · "+report["pronunciation"])
    parts.append("Voice similarity · "+(str(report["similarity"]) if report["similarity"] is not None else "Unavailable"))
    if "quality" in report:parts.append(f"Acoustic & word check · {report['quality']}/100")
    if report.get("hz"):parts.append(f"Median pitch · {report['hz']} Hz")
    if report.get("attempts",1)>1:parts.append(f"Selected from {report['attempts']} attempts")
    return " · ".join(parts)+". "+" ".join(report["warnings"])
