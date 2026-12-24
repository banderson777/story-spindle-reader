"""Audio continuity and the shared sample clock for the Human Performance Engine."""
import io,json,subprocess,wave,struct
from pathlib import Path
import numpy as np
from clone_audio import samples,RATE
from production import convert

def setup(req):
    config=req.get("human")
    if not config:return {}
    if not isinstance(config,dict) or not isinstance(config.get("scope"),str) or not 1<=len(config["scope"])<=240:
        raise ValueError("Invalid actor context.")
    prior=config.get("prior")
    depth=0
    while prior:
        if not isinstance(prior,dict) or depth>=2 or prior.get("engine")!="vox" or req.get("engine")!="vox":
            raise ValueError("Invalid continuation history.")
        if prior.get("voice")!=req["voice"] or prior.get("design")!=req.get("design") or (prior.get("human") or {}).get("scope")!=config["scope"]:
            raise ValueError("Continuation requires the same role, voice and scene.")
        depth+=1
        prior=prior["human"].get("prior")
    return config


def previous(prod,prior,reference):
    """Only a rendered line of the same role can become a prompt. Never accept a path."""
    import quality
    memory=prod.render(prior)
    prompt=prod.folder/"previous-turn.wav"
    prompt.write_bytes(memory)
    y=samples(prompt)
    if not .7<=len(y)/RATE<=10:return None,"Prior line outside 0.7–10 s"
    report=quality.monitor(prompt,prior["text"],reference,speech_edges=True)
    if report["clipped"] or report["peak"]<-43:return None,"Prior line too quiet or clipped"
    if report["match"] is not None and report["match"]<70:return None,"Prior words uncertain"
    if report["similarity"] is not None and report["similarity"]<.48:return None,"Prior voice differs"
    return prompt,"Continued from prior turn"


def drift(path,text,ref):
    import quality
    check=quality.monitor(path,text,ref,speech_edges=True)
    if check["clipped"]:return "clipping"
    if check["peak"]<-45:return "low level"
    if check["match"] is not None and check["match"]<65:return "word match"
    if check["similarity"] is not None and check["similarity"]<.45:return "voice match"


def edges(data):
    """Detect sustained speech edges on 10 ms windows relative to this take."""
    x=np.frombuffer(data,dtype="<i2").astype(np.float64)/32768
    n=len(x)//240
    if n<4:return dict(lead=0,trail=0)
    rms=np.sqrt((x[:n*240].reshape(n,240)**2).mean(axis=1))
    active=np.flatnonzero(rms>max(.00055,np.percentile(rms,95)*.055))
    if len(active)<3:return dict(lead=0,trail=0)
    return dict(lead=int(active[0]*240),trail=int(len(x)-(active[-1]+1)*240))


def details(audio,reason):
    with wave.open(io.BytesIO(audio)) as part:
        n=part.getnframes()
        return dict(frames=n,continuation=reason,**edges(part.readframes(n)))


def packet(audio,reason):
    # A private envelope for explicitly requested measured renders only.
    info=json.dumps(details(audio,reason)).encode()
    return struct.pack("<I",len(info))+info+audio


def write(prod,data,info,pause):
    """Delay the final half of each take until the next speech onset is known."""
    import critic
    if prod.pending:
        prev,ms=prod.pending
        gap=ms*24-prev["trail"]-info["lead"]
        if gap<0:
            n=min(-gap,len(prod.tail)//2,info["frames"]//2)
            if n:
                prod.book.writeframesraw(prod.tail[:-2*n])
                data=critic.overlap(prod.tail[-2*n:],data)
            else:prod.book.writeframesraw(prod.tail)
        else:
            prod.book.writeframesraw(prod.tail+b"\0\0"*gap)
    hold=info["frames"]//2*2
    prod.tail=data[-hold:] if hold else b""
    prod.book.writeframesraw(data[:-hold] if hold else data)
    prod.pending=info,pause


# The command is fixed. All job data, including manuscript text, is passed on stdin.
DESKTOP_SPEECH=r'''
$ErrorActionPreference="Stop"
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
$job=ConvertFrom-Json -InputObject ([Console]::In.ReadToEnd())
$reader=[System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
    $names=@($reader.GetInstalledVoices() | Where-Object Enabled | ForEach-Object { $_.VoiceInfo.Name })
    if($job.action -eq 'installed'){
        ConvertTo-Json -InputObject $names -Compress
    } elseif($job.action -eq 'speak' -and $names -contains $job.id){
        $reader.SelectVoice($job.id)
        $reader.SetOutputToWaveFile($job.target)
        $reader.Speak([string]$job.text)
    } else {throw "Choose an installed Windows voice."}
} finally {$reader.Dispose()}
'''

def system_voice(prod,req):
    """Windows desktop voices are an optional, local comparison baseline."""
    command=req.get("action")
    if command not in ("installed","speak"):raise ValueError("Unknown system voice operation.")
    text=req.get("text","")
    if not isinstance(text,str) or len(text)>320:raise ValueError("Use a short line.")
    target=prod.folder/"desktop.wav"
    job=dict(action=command,text=text,id=str(req.get("id",""))[:120],target=str(target))
    exe=Path(__import__("os").environ["SystemRoot"])/"System32/WindowsPowerShell/v1.0/powershell.exe"
    result=subprocess.run([str(exe),"-NoProfile","-NonInteractive","-Command",DESKTOP_SPEECH],
                input=json.dumps(job).encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,
                creationflags=subprocess.CREATE_NO_WINDOW,timeout=30)
    if result.returncode:raise ValueError("Local Windows speech is unavailable.")
    if command=="installed":return dict(voices=json.loads(result.stdout))
    converted=prod.folder/"desktop-24.wav"
    convert(target,converted,"-c:a","pcm_s16le")
    return converted.read_bytes()
