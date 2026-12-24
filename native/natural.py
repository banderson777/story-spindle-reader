"""Local relative prosody. Capture stores a phrase signature and numerical cues only."""
import re
import numpy as np
from clone_audio import RATE, samples
from production import convert

AXES=("breathing","pauses","pitch","rhythm","stress","hesitation","ending","emotion","texture","articulation")
CUES=(("quiet breathing","audible breaths"),("few pauses","thoughtful pauses"),("level intonation","animated pitch"),
      ("measured rhythm","conversational rhythm"),("even stress","expressive word stress"),
      ("assured","hesitant"),("understated endings","expressive endings"),("emotionally steady","dynamic emotions"),
      ("polished","spontaneous human delivery"),("casual diction","precise articulation"))


def checked(raw):
    if not isinstance(raw,dict):raise ValueError("Invalid natural performance.")
    def number(obj,k,default,maximum=100):
        v=obj.get(k,default)
        if type(v)!=int or not 0<=v<=maximum:raise ValueError("Check natural performance controls.")
        return v
    values=raw.get("values",{})
    if not isinstance(values,dict) or set(values)-set(AXES):raise ValueError("Unknown speech control.")
    out=dict(values={k:number(values,k,50) for k in AXES},lock=raw.get("lock") is True,
             strength=number(raw,"strength",80),threshold=number(raw,"threshold",68),
             retries=number(raw,"retries",0,2),amount=number(raw,"amount",70))
    if "guide" in raw:
        g=raw["guide"]
        if not isinstance(g,dict) or not isinstance(g.get("key"),str) or not re.fullmatch("[0-9a-f]{64}",g["key"]):
            raise ValueError("Invalid delivery guide.")
        rows=g.get("rows")
        if not isinstance(rows,list) or not 1<=len(rows)<=60:raise ValueError("Invalid delivery timing.")
        for row in rows:
            if not isinstance(row,list) or len(row)!=4 or any(type(v)!=int or not a<=v<=b
                    for v,(a,b) in zip(row,[(1,20000),(-60,60),(-90,90),(0,1200)])):
                raise ValueError("Invalid delivery contour.")
        out["guide"]=dict(key=g["key"],rows=rows)
        if "transfer" in raw:out["transfer"]=number(raw,"transfer",0)
    return out


def settings(p):
    return (p or {}).get("natural",{})


def signature(words):
    import hashlib
    return hashlib.sha256(" ".join(words).lower().replace("’","'").encode()).hexdigest()


def direction(n,text):
    if not n:return ""
    from performance import WORDS
    cues=[pair[int(n["values"][k]>50)] for k,pair in zip(AXES,CUES) if abs(n["values"][k]-50)>=20]
    if n["lock"] and n["strength"]>=50:cues.insert(0,"retain the speaker's tone and accent")
    g=n.get("guide")
    words=WORDS.findall(text)
    if g and n["amount"] and signature(words)==g["key"] and len(words)==len(g["rows"]):
        rows=g["rows"]
        if max(r[2] for r in rows)>15:cues.append("emphasize "+words[max(range(len(rows)),key=lambda i:rows[i][2])])
        if rows[-1][1]>14:cues.append("rising finish")
        if rows[-1][1]<-14:cues.append("falling finish")
    return ", ".join(cues)


def track(y):
    from profiling import pitch_track
    frames=np.lib.stride_tricks.sliding_window_view(y,1200)[::480]
    frames=frames-frames.mean(axis=1,keepdims=True)
    level=np.sqrt((frames**2).mean(axis=1))
    active=level>max(.001,np.percentile(level,93)*.07)
    pitch=pitch_track(frames,active)[0]
    return level,pitch


def aligned(y,words,energy):
    from performance import boundaries
    from difflib import SequenceMatcher
    import regional
    fallback=boundaries(y,words)
    if len(words)<2 or len(y)>20*RATE:return fallback
    try:
        tokens,times=regional.listen(y,words=True,timed=True)
        heard="".join(tokens).lower().strip("|").split("|")
        if len(heard)!=len(words) or SequenceMatcher(None," ".join(heard)," ".join(words).lower()).ratio()<.8:return fallback
        times=[t for token,t in zip(tokens,times) if token=="|"]
        edges=[fallback[0]]
        for idx,t in enumerate(times[:len(words)-1]):
            j=round(t*50)
            lo=max(0,j-2)
            end=min(len(energy),j+5)
            if end<=lo:return fallback
            k=lo+int(np.argmin(energy[lo:end]))
            # Place a cut at the centre of a contiguous pause after a word release.
            quiet=energy<max(.001,np.percentile(energy,93)*.045)
            a=b=k
            while a>0 and quiet[a-1]:a-=1
            while b<len(quiet) and quiet[b]:b+=1
            bound=(times[idx+1]+t)*RATE/2 if idx+1<len(times) else fallback[-1]-720
            edges.append(int(max(edges[-1]+720,min(bound,(a+b)*240+600))))
        edges.append(fallback[-1])
        if len(edges)==len(words)+1 and min(np.diff(edges))>=720:return np.array(edges)
    except Exception:pass
    return fallback


def contour(y,words):
    energy,pitch=track(y)
    base=np.median(pitch[pitch>0]) if np.any(pitch) else 0.
    quiet=energy<max(.001,np.percentile(energy,93)*.045)
    edges=aligned(y,words,energy)
    rows=[]
    for a,b in zip(edges,edges[1:]):
        i,j=int(a//480),min(len(energy),max(int(a//480)+1,int(b//480)))
        values=pitch[i:j]
        semi=12*np.log2(np.median(values[values>0])/base) if np.any(values) else 0
        db=20*np.log10(max(.0001,float(np.percentile(energy[i:j],85)))) if j>i else -80.
        l=r=j
        while l>i and quiet[l-1]:l-=1
        while r<len(quiet) and quiet[r]:r+=1
        gap=min(1200,(r-l)*20) if j<len(quiet) and l>i else 0
        rows.append([int(np.clip(round((b-a)/24),1,20000)),round(float(np.clip(semi*10,-60,60))),db,gap if gap>=120 else 0])
    middle=np.median([r[2] for r in rows])
    for row in rows:row[2]=int(np.clip(round(10*(row[2]-middle)),-90,90))
    rows[-1][3]=0
    return edges,rows,base


def capture(path,text):
    from performance import WORDS
    words=WORDS.findall(text)
    y=samples(path)
    if not 1<=len(words)<=60 or not .6*RATE<=len(y)<=20*RATE:
        raise ValueError("Use 1–60 words and a recording of 0.6–20 seconds.")
    if np.max(np.abs(y))<.01:raise ValueError("The performance is too quiet.")
    edges,rows,f0=contour(y,words)
    if not f0 or (edges[-1]-edges[0])<max(.4*RATE,len(words)*RATE*.08):
        raise ValueError("Record the complete line with clear, voiced speech.")
    peak=max(range(len(rows)),key=lambda i:rows[i][2])
    return dict(guide=dict(key=signature(words),rows=rows),seconds=round(len(y)/RATE,2),peak=peak+1,
                pauses=sum(r[3]>0 for r in rows))


def retarget(source,rows):
    """Map relative prominence and pacing to the recipient's word centres."""
    a=np.array(source,dtype=float)
    x=(np.arange(len(a))+.5)/len(a)
    t=(np.arange(len(rows))+.5)/len(rows)
    mapped=np.stack([np.interp(t,x,c) for c in a.T],axis=1)
    durations=np.array(rows)[:,0]
    rate=np.clip(np.median(a[:,0])/max(1,np.median(durations)),.88,1.14)
    mapped[:,0]=durations*np.clip(rate*mapped[:,0]/np.median(a[:,0]),.77,1.29)
    mapped[:,3]=0
    for i,gap in enumerate(a[:-1,3]):
        j=round((i+1)*len(rows)/len(a))-1
        if 0<=j<len(rows)-1:mapped[j,3]=max(mapped[j,3],min(450,gap))
    return mapped


def process(path,y,text,p,words):
    """Map relative word motion to the target's own pitch and loudness range."""
    from performance import boundaries
    n=p["natural"]
    v={k:(value-50)/50 for k,value in n["values"].items()}
    g=n.get("guide")
    use=bool(g and n["amount"] and len(g["rows"])==len(words) and signature(words)==g["key"])
    transfer=not use and g and n.get("transfer") and 0<len(words)<=60
    if len(y)<2400 or not (use or transfer or any(v.values())):return y
    preserve=1-.38*n["strength"]/100 if n["lock"] else 1
    mix=n["amount"]/100 if use else 0
    if len(words)<=60 and len(y)<=30*RATE:
        edges,rows,_=contour(y,words)
    else:
        edges=boundaries(y,words)
        rows=[[int((b-a)/24),0,0,0] for a,b in zip(edges,edges[1:])]
    if transfer:
        g={"rows":retarget(g["rows"],rows)}
        mix=.78*n["transfer"]/100
        use=True
    centers=(edges[:-1]+edges[1:])/2
    z=np.arange(len(y))/RATE
    gains=[];pitches=[];tempos=[];gaps=[]
    for i,(ms,pitch,db,gap) in enumerate(rows):
        target=g["rows"][i] if use else (ms,pitch,db,gap)
        tail=(i+1)/len(words)
        wave=np.sin(2.4*i+.8)
        gain=mix*(target[2]-db)*.075+v["stress"]*(db*.06+1.25*wave)
        gain+=v["emotion"]*1.8*np.sin(5*tail)+v["ending"]*2*tail**5
        shift=(target[1]-pitch)*.075*mix+v["pitch"]*(pitch*.045+.58*wave)
        shift+=v["ending"]*tail**6*(1.45 if text.rstrip().endswith("?") else -1.45)
        tempo=1+v["rhythm"]*.068*wave-.05*v["articulation"]-.085*v["hesitation"]*(i==0)
        tempo+=mix*(np.clip(ms/max(1,target[0]),.72,1.33)-1)
        gains.append(np.clip(gain,-4,4))
        pitches.append(float(np.clip(shift*preserve,-2.5,2.5)))
        tempos.append(float(np.clip(tempo,.72,1.34)))
        if i<len(rows)-1:
            delta=(target[3]-gap)*mix+v["pauses"]*(gap*.6+35)+max(0,v["hesitation"])*155*(i==0)
            if abs(delta)>18:gaps.append((i,int(np.clip(delta,-gap*.6,600))))
    t=np.arange(len(y))
    gain=np.interp(t,centers,gains)
    gain+=v["texture"]*(.45*np.sin(37*z)+.24*np.sin(59*z))
    # Adjust existing breath-level energy, never mix in donor audio.
    rms=np.sqrt(np.mean(y[:len(y)//240*240].reshape(-1,240)**2,axis=1))
    envelope=np.interp(t,np.arange(len(rms))*240+120,rms)
    gain+=v["breathing"]*4*np.exp(-envelope/max(.0001,np.percentile(rms,95)*.065))
    y+=np.diff(y,prepend=y[0])*(v["articulation"]*.19+v["texture"]*.035)
    y*=10**(gain/20)
    if max(map(abs,pitches))>.03 or max(abs(x-1) for x in tempos)>.002:
        from accents import wav_bytes
        import tempfile
        steps=np.linspace(0,len(y)-1,min(92,max(2,round(len(y)/RATE*8))))
        commands=[]
        for a,pitch,tempo in zip(steps,np.interp(steps,centers,pitches),np.interp(steps,centers,tempos)):
            commands.append(f"{a/RATE:.4f} rubberband pitch {2**(pitch/12):.6f}, rubberband tempo {tempo:.6f}")
        fx="asetnsamples=n=480:p=0,asendcmd=c='"+";".join(commands)+"',rubberband=formant=preserved:pitchq=quality"
        with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
            from pathlib import Path
            temp=Path(tmp)/"input.wav"
            output=Path(tmp)/"output.wav"
            temp.write_bytes(wav_bytes(y*min(1,.90/max(1e-6,np.max(np.abs(y))))))
            convert(temp,output,"-af",fx,"-c:a","pcm_s16le")
            y=samples(output)
        elapsed=np.cumsum(1/np.interp(t,centers,tempos))
        edges=np.rint(elapsed[np.clip(edges,0,len(t)-1)]/elapsed[-1]*len(y)).astype(int)
    for i,ms in reversed(gaps):
        cut=edges[i+1]
        if not 240<cut<len(y)-240:continue
        a,b=max(120,cut-1440),min(len(y)-120,cut+1440)
        candidates=np.arange(a,b,120)
        if not len(candidates):continue
        cut=min(candidates,key=lambda c:np.mean(y[c-120:c+120]**2)+1e-10*abs(c-cut))
        if ms<0:
            # Shorten only verified silence.
            left=right=cut
            threshold=max(.0005,np.percentile(rms,93)*.025)
            while left>240 and np.max(abs(y[left-240:left]))<threshold:left-=240
            while right+240<len(y) and np.max(abs(y[right:right+240]))<threshold:right+=240
            remove=min(-ms*24,right-left-480)
            if remove>0:y=np.r_[y[:left+240],y[left+240+remove:]]
        elif ms>0 and np.mean(y[cut-120:cut+120]**2)<max(.000001,np.percentile(rms,93)**2*.004):
            y[cut-120:cut]*=np.linspace(1,0,120)
            y[cut:cut+120]*=np.linspace(0,1,120)
            y=np.r_[y[:cut],np.zeros(ms*24),y[cut:]]
    return y
