"""Windows-local export destinations and streaming Reader audio export."""
from pathlib import Path
import base64
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import tempfile
import uuid
import wave

if __name__=="<run_path>":
    # Load the local policy and voice modules by absolute path.
    import runpy
    from types import SimpleNamespace
    library40=SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("library40.py"))))
    policy=runpy.run_path(str(Path(__file__).with_name("verified26.py")))
    verified26=SimpleNamespace(**{name:policy[name] for name in ("registry","notice","handle")})
else:
    import verified26
    import library40

DATA = Path(os.environ.get("STORY_READER_HOME", Path(os.environ["LOCALAPPDATA"])/"StorySpindleReader"))
DEFAULT = Path(os.environ.get("STORY_READER_EXPORTS", Path.home()/"Music"/"Story Spindle Reader"))
PREFERENCE = DATA/"export-folder.json"
FORMATS = {"mp3-128", "mp3-192", "mp3-320", "wav", "master"}


def local(folder):
    if not folder.is_absolute() or str(folder).startswith("\\\\"):
        raise ValueError("Choose a folder on a local drive.")
    folder = folder.resolve()
    if os.name=="nt":
        import ctypes
        if ctypes.windll.kernel32.GetDriveTypeW(str(folder.anchor)) not in (2,3,6):
            raise ValueError("Choose a local drive, not a network share.")
    return folder


def destination():
    if not PREFERENCE.exists():
        return local(DEFAULT)
    try:
        return local(Path(json.loads(PREFERENCE.read_text("utf8"))["folder"]))
    except (OSError,KeyError,TypeError,ValueError):
        raise ValueError("Saved folder unavailable. Change folder or restore the default.")


def ensure(folder):
    if folder==local(DEFAULT):
        folder.mkdir(parents=True,exist_ok=True)
    if not folder.is_dir() or not os.access(folder,os.W_OK):
        raise ValueError("Choose a writable local folder.")
    return folder


def picker(start):
    import tkinter as tk
    from tkinter import filedialog
    window=tk.Tk()
    try:
        window.withdraw()
        window.attributes("-topmost",True)
        return filedialog.askdirectory(parent=window,initialdir=str(start),
            title="Choose the local Story Spindle export folder",mustexist=True)
    finally:
        window.destroy()


def folder_action(req):
    if set(req)!={"op","action"} or req.get("action") not in ("get","choose","default"):
        raise ValueError("Select a folder using the local folder picker.")
    action=req["action"]
    cancelled=False
    if action=="default":
        PREFERENCE.unlink(missing_ok=True)
    if action=="choose":
        try:start=destination()
        except ValueError:start=DEFAULT
        selected=picker(start if start.is_dir() else Path.home())
        if selected:
            folder=ensure(local(Path(selected)))
            DATA.mkdir(parents=True,exist_ok=True)
            draft=DATA/("folder-"+uuid.uuid4().hex+".tmp")
            try:
                draft.write_text(json.dumps({"folder":str(folder)}),"utf8")
                draft.replace(PREFERENCE)
            finally:draft.unlink(missing_ok=True)
        else:cancelled=True
    path=destination()
    return {"folder":str(path),"cancelled":cancelled,"key":token(path)}


def token(path):
    return hashlib.sha256(str(path).encode("utf8")).hexdigest()


class Writer:
    def __init__(self,req,python=None):
        self.python=python
        self.worker=None
        req = req.copy()
        self.scope="private"
        self.cast=None
        self.directed=False
        self.reviews={}
        if req.get("source")=="piper40":
            self.scope=req.pop("scope41","private")
            self.cast=req.pop("cast41",None)
            self.directed=req.pop("directed41",False)
            if self.scope not in ("private","commercial","publication") or type(self.directed)!=bool:
                raise ValueError("Invalid intended use.")
            if self.scope=="private":
                if req.pop("privateOnly",None) is not True:raise ValueError("Confirm private local use for Piper.")
            elif req.pop("reviewed41",None) is not True or not self.cast:
                raise ValueError("Review all cast rights and scope before export.")
            if self.cast is not None:
                if not isinstance(self.cast,list) or not 1<=len(self.cast)<=50 or not all(isinstance(k,str) for k in self.cast):
                    raise ValueError("Invalid cast.")
                self.cast=set(self.cast)
                self.reviews={k:library40.authorize(k,self.scope,self.directed,True) for k in self.cast}
        self.audio=None
        self.temp=None
        if set(req)!={"op","name","format","approved","source","key"} or req["approved"] is not True:
            raise ValueError("Confirm the source and intended use.")
        if req["format"] not in FORMATS or req["source"] not in ("independent","kokoro","piper40"):
            raise ValueError("Unsupported audio source or format.")
        self.folder=ensure(destination())
        if token(self.folder)!=req["key"]:
            raise ValueError("Destination changed. Refresh the export window.")
        self.fmt=req["format"]
        self.source=req["source"]
        self.name=re.sub(r"[^\w -]"," ",req["name"]).strip()[:82] or "Story Spindle"
        self.stock=set()
        self.controls=set()
        self.count=0
        self.digest=hashlib.sha256()
        verified26.registry()
        self.temp=tempfile.TemporaryDirectory(prefix="spindle-export-")
        self.wav=Path(self.temp.name)/"track.wav"
        self.audio=wave.open(str(self.wav),"wb")
        self.audio.setparams((1,2,library40.RATE if self.source=="piper40" else 24000,0,"NONE",""))

    def append(self,req,standard):
        if not self.audio:raise ValueError("No active export.")
        if self.source=="piper40":
            if set(req)!={"op","index","voice","text","speed","cue"} or req["op"]!="part28" or req["index"]!=self.count:
                raise ValueError("Invalid library passage.")
            key=req["voice"]
            if self.cast is not None:
                if key not in self.cast or (req["cue"]!="Original" and not self.directed):
                    raise ValueError("Voice or direction outside reviewed cast.")
                if library40.authorize(key,self.scope,self.directed)!=self.reviews[key]:
                    raise ValueError("Rights changed. Recheck the cast.")
            request=dict(op="speak40",approved=True,privateOnly=True,voice=req["voice"],
                         text=req["text"],speed=req["speed"],cue=req["cue"])
            library40.validate(request)
            if self.python and not self.worker:self.worker=library40.Worker(self.python)
            audio=self.worker.speak(request) if self.worker else library40.render(request)
            with wave.open(io.BytesIO(audio),"rb") as part:
                data=part.readframes(part.getnframes())
            if self.count:
                gap=library40.CUES[req["cue"]][2] or .1
                data=bytes(2*round(library40.RATE*gap))+data
            self.stock.add(req["voice"])
            self.controls.add(f'{req["voice"]} · {req["cue"]} · {req["speed"]}x')
        elif self.source=="independent":
            fields={"op","pcm","engine","voice","epochs","index"}
            if req.get("engine") in ("3.1","3.2","3.3","3.4","3.5"):
                fields.add("treatment")
                allowed=("Original","Clean","Studio Clean")
                if req["engine"] in ("3.2","3.3","3.4","3.5") and req.get("mode") in ("Neural","Neural Master"):
                    allowed+=("Neural Natural","Neural Studio")
                    if req["engine"] in ("3.3","3.4","3.5"):
                        allowed+=("Smooth Resonance","Natural Resonance","Studio Resonance")
                if req.get("treatment") not in allowed:
                    raise ValueError("Unknown acoustic treatment.")
            if req.get("engine") in ("3.0","3.1","3.2","3.3","3.4","3.5"):
                fields.add("mode")
                if req.get("mode") not in ("Classic","Natural","Neural","Neural Master"):
                    raise ValueError("Unknown waveform mode.")
            if req.get("engine") in ("3.4","3.5"):
                fields.add("director")
                if req.get("director") not in ("Auto","Manual","Off") or (req["director"]!="Off" and not req["treatment"].endswith(" Resonance")):
                    raise ValueError("Invalid performance director.")
            if req.get("engine")=="3.5":
                fields.add("reconstruction")
                if req.get("reconstruction") not in ("Legacy","Crystal Clear","Natural Speech","Audiobook Master") or (req["reconstruction"]!="Legacy" and not req["treatment"].endswith(" Resonance")):
                    raise ValueError("Invalid acoustic reconstruction.")
            if set(req)!=fields or req["index"]!=self.count:
                raise ValueError("Invalid audio block or sequence.")
            engine=req["engine"]
            voices=("Reed","Fern","Flint","Wren")
            if engine in ("2.9","3.0","3.1","3.2","3.3","3.4","3.5"):
                voices+=("Rowan","Elowen","Sterling","Marlowe","Finn","Mae","Hudson","Adelaide")
            if engine not in ("2.6","2.7","2.8","2.9","3.0","3.1","3.2","3.3","3.4","3.5") or req["voice"] not in voices:
                raise ValueError("Unknown independent voice.")
            n=req["epochs"]
            if type(n)!=int or not (4<=n<=32 if engine in ("3.0","3.1","3.2","3.3","3.4","3.5") else 1<=n<=32 if engine in ("2.8","2.9") else n==0):
                raise ValueError("Invalid training checkpoint.")
            mode=" "+req["mode"] if engine in ("3.0","3.1","3.2","3.3","3.4","3.5") else ""
            if engine in ("3.1","3.2","3.3","3.4","3.5"):
                mode+=" / "+req["treatment"]
            if engine in ("3.4","3.5"):mode+=" / "+req["director"]
            if engine=="3.5":mode+=" / "+req["reconstruction"]
            self.controls.add(engine+mode+" "+req["voice"]+(" / epochs "+str(n) if n else ""))
            data=base64.b64decode(req["pcm"],validate=True)
            if not data or len(data)%2 or len(data)>90000:raise ValueError("Invalid audio block.")
        else:
            if set(req)!={"op","voice","text","speed","index"} or req["index"]!=self.count:
                raise ValueError("Licensed export requires verified stock speech only.")
            packet=verified26.handle(dict(operation="speak",approved=True,voice=req["voice"],
                text=req["text"],speed=req["speed"]),standard)
            with wave.open(io.BytesIO(packet),"rb") as part:
                if part.getparams()[:3]!=(1,2,24000):raise ValueError("Invalid stock audio.")
                data=part.readframes(part.getnframes())+bytes(4800)
            self.stock.add(req["voice"])
        # The 48 kHz master triples the number of bytes in the RIFF data chunk.
        limit=700000000 if self.fmt=="master" else 2100000000
        if self.audio.getnframes()+len(data)//2>limit:raise ValueError("Export in smaller chapters.")
        self.audio.writeframesraw(data)
        self.digest.update(data)
        self.count+=1
        return {"count":self.count}

    def finish(self,req):
        if not self.count or req!={"op":"finish28","count":self.count}:
            raise ValueError("Empty or incomplete export.")
        self.audio.close()
        self.audio=None
        if destination()!=self.folder:raise ValueError("Export folder changed during rendering.")
        ensure(self.folder)
        registered=verified26.registry()
        if self.source=="piper40":
            credit=library40.notice(self.stock,self.controls,self.scope)
        elif self.source=="kokoro":
            credit=verified26.notice(self.stock)
        else:
            credit="Independent numerical speech. No voice recordings or third-party speech weights.\n"+"\n".join(sorted(self.controls))
            if any(line.startswith("3.5 Neural") and " Resonance / " in line and " / Legacy " not in line for line in self.controls):
                credit+="\nIndependent acoustic reconstruction 3.5. Numerical glottal network independent-35.1."
            if any(line.startswith(("3.4 Neural","3.5 Neural")) and " Resonance / Off " not in line and " Resonance / " in line for line in self.controls):
                credit+="\nIndependent natural phrasing 3.4. Original numerical dialogue exercises, controller independent-34.1."
            if any(line.startswith(("3.3 Neural","3.4 Neural","3.5 Neural")) and " Resonance " in line for line in self.controls):
                credit+="\nIndependent natural resonance 3.3. Procedural acoustic and excitation models independent-33.1."
            if any(line.startswith(("3.2 Neural","3.3 Neural","3.4 Neural","3.5 Neural")) and " / Neural " in line for line in self.controls):
                credit+="\nIndependent neural voices 3.2. Procedural acoustic and excitation models independent-32.1."
            if any(line.startswith(("3.1 Neural","3.2 Neural","3.3 Neural","3.4 Neural","3.5 Neural")) and " / Original " not in line for line in self.controls):
                credit+="\nAcoustic restoration 3.1. Procedural sources 28.1, 29.1 and waveform-31.1."
            if any(line.startswith(("3.1 Natural","3.2 Natural","3.3 Natural","3.4 Natural","3.5 Natural")) for line in self.controls):
                credit+="\nIndependent natural voice. Procedural sources 28.1 and 29.1."
            if any(line.startswith("3.0 Neural") or (line.startswith(("3.1 Neural","3.2 Neural","3.3 Neural","3.4 Neural","3.5 Neural")) and " / Original " in line) for line in self.controls):
                credit+="\nIndependent waveform synthesis 3.0. Procedural sources 28.1, 29.1 and waveform-30.1."
            if any(line.startswith("2.9") for line in self.controls):
                credit+="\nIndependent Natural Voice 2.9. Original synthetic plans 28.1 and 29.1."
            if any(line.startswith("2.8") for line in self.controls):
                credit+="\nLocal neural controller trained on original synthetic plans 28.1."
        credit+="\nRegister "+registered["version"]+"\nInput PCM SHA-256 "+self.digest.hexdigest()
        chosen=self.wav
        if self.fmt!="wav":
            ff=shutil.which("ffmpeg")
            if not ff:raise ValueError("FFmpeg missing. Choose 24 kHz WAV or check Setup Reader.")
            master=self.fmt=="master"
            chosen=self.wav.with_name("converted.wav" if master else "converted.mp3")
            options=["-ar","48000","-c:a","pcm_s24le"] if master else [
                "-ar","48000" if self.fmt!="mp3-128" else "24000","-c:a","libmp3lame","-b:a",self.fmt[4:]+"k"]
            result=subprocess.run([ff,"-nostdin","-loglevel","error","-i",str(self.wav),"-ac","1",*options,str(chosen)],
              creationflags=subprocess.CREATE_NO_WINDOW,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            if result.returncode or not chosen.is_file():raise ValueError("Local encoding failed. Check the format and disk space.")
        if self.source=="piper40" and self.cast is not None:
            for key in self.cast:
                if library40.authorize(key,self.scope,self.directed,True)!=self.reviews[key]:
                    raise ValueError("Permissions changed before final write.")
        suffix=uuid.uuid4().hex[:10]
        path=self.folder/("SS - "+self.name+" - "+suffix+chosen.suffix)
        notice=path.with_suffix(".credits.txt")
        with notice.open("x",encoding="utf8") as f:f.write(credit+"\nOutput "+path.name+"\n")
        try:
            with path.open("xb") as dest:
                try:
                    with chosen.open("rb") as stream:shutil.copyfileobj(stream,dest,1024**2)
                    dest.flush()
                except Exception:
                    dest.close()
                    path.unlink(missing_ok=True)
                    raise
        except Exception:
            notice.unlink(missing_ok=True)
            raise
        return {"path":str(path),"credits":str(notice)}

    def close(self):
        if self.worker:self.worker.close()
        self.worker=None
        if self.audio:self.audio.close()
        self.audio=None
        if self.temp:self.temp.cleanup()
        self.temp=None

# Studio uses the existing loopback handler with its Host and X-Frameforge checks.
# A short-lived random session key binds the stream to one export. No filenames
# or arbitrary paths from a page are accepted as destinations.
import threading
import time

_sessions={}
_lock=threading.Lock()


def _expire(key):
    with _lock:
        entry=_sessions.get(key)
        if not entry:return
        if time.monotonic()-entry[1]>=180:
            _sessions.pop(key)[0].close()
            return
    timer=threading.Timer(180,_expire,args=(key,))
    timer.daemon=True
    timer.start()


def studio_request(req,python=None):
    if not isinstance(req,dict):raise ValueError("Invalid request.")
    op=req.get("op")
    if req=={"op":"catalogue41"}:return library40.rights.catalogue()
    if req=={"op":"library40"}:return library40.status()
    if op=="speak40":
        library40.validate(req)
        worker=library40.Worker(python) if python else None
        try:
            wav=worker.speak(req) if worker else library40.render(req)
            return {"wav":base64.b64encode(wav).decode()}
        finally:
            if worker:worker.close()
    if op=="folder28":
        if req=={"op":"folder28","action":"choose"} and python:
            res=subprocess.run([str(python),"-B",str(Path(__file__).resolve()),"--choose"],
              stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW)
            if res.returncode:raise ValueError("Unable to open the Windows folder picker.")
            return json.loads(res.stdout)
        return folder_action(req)
    with _lock:
        if op=="start28" and req.get("source") in ("independent","piper40"):
            if len(_sessions)>=4:raise ValueError("Wait for other exports to finish.")
            key=uuid.uuid4().hex
            _sessions[key]=[Writer(req,python),time.monotonic()]
            timer=threading.Timer(180,_expire,args=(key,))
            timer.daemon=True
            timer.start()
            return {"session":key}
        key=req.pop("session",None)
        if not isinstance(key,str) or key not in _sessions:raise ValueError("Start a new independent export.")
        writer=_sessions[key][0]
        if op=="part28":
            _sessions[key][1]=time.monotonic()
            return writer.append(req,None)
        _sessions.pop(key)
        try:
            if op=="finish28":return writer.finish(req)
            if op=="cancel28":return {"cancelled":True}
            raise ValueError("Unknown export action.")
        finally:writer.close()


if __name__=="__main__":
    import sys
    if sys.argv[1:]==["--choose"]:
        print(json.dumps(folder_action({"op":"folder28","action":"choose"})))
