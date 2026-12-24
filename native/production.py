"""Local audiobook production. No manuscript or output paths are supplied by pages."""
import rights
import hashlib
import io
import json
import msvcrt
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time
import uuid
import wave

import director
from reader import VOICES

AUDIO = Path(os.environ.get("FRAMEFORGE_AUDIO_ROOT", "H:/Frameforge/audio"))
DATA = Path(os.environ.get("STORY_READER_HOME", Path(os.environ["LOCALAPPDATA"]) / "StorySpindleReader"))
LIBRARY = DATA / "Voices"
CACHE = DATA / "Cache"
BOOKS = Path(os.environ.get("STORY_READER_EXPORTS", Path.home() / "Music" / "Story Spindle Reader"))
STUDIOS = [Path(os.environ.get("STORY_SPINDLE_DATA", "H:/Frameforge/studio")),
           Path(__file__).resolve().parents[2] / "Local Image and Video Generation" / ".frameforge"]
if os.environ.get("STORY_SPINDLE_DATA"):STUDIOS=STUDIOS[:1]
SAMPLE = "The path beside the river wound through fields of green. By evening we would reach the village and find our way home."


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def convert(source, target, *args, rate=24000):
    exe = shutil.which("ffmpeg")
    if not exe:
        raise ValueError("Install FFmpeg on PATH, then restart Chrome.")
    run = subprocess.run([exe, "-nostdin", "-loglevel", "error", "-y", "-i", str(source),
                          "-vn", "-ac", "1", "-ar", str(rate), *args, str(target)],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000)
    if run.returncode:
        raise ValueError("FFmpeg could not convert the voice or audiobook. Check disk space and audio format.")


def master(source,target):
    # One high precision conversion at export. Keep library originals at model rate.
    convert(source,target,"-af","aresample=48000:filter_size=64:cutoff=0.97:osf=s32",
            "-c:a","pcm_s24le","-rf64","auto",rate=48000)
    return target


def library():
    voices = {}
    for file in LIBRARY.glob("*.json"):
        try:
            if file.with_suffix(".wav").is_file():
                rights.verify(file.with_suffix(".wav"))
                item = json.loads(file.read_text("utf8"))
                voices["custom-"+file.stem] = (item["name"], file.with_suffix(".wav"), "")
        except (ValueError, KeyError, OSError):
            continue
    for folder in STUDIOS:
        try:
            projects = json.loads((folder / "studio.json").read_text("utf8"))["projects"]
        except (ValueError, OSError, KeyError):
            continue
        media = (folder / "media").resolve()
        for project in projects:
            assets = {a["id"]:a["file"] for a in project["assets"] if a.get("kind") == "audio"}
            for actor in project["bible"]:
                if actor.get("kind") != "Character":
                    continue
                ref = assets.get(actor.get("voice"))
                hint = ", ".join(str(actor[k]) for k in ("accent","voice_direction") if actor.get(k))
                if not ref and not hint:
                    continue
                path = (media / ref).resolve() if ref else None
                if path and (path.parent != media or not path.is_file()):
                    continue
                if path:
                    try:path=rights.studio_source(path,LIBRARY)
                    except (ValueError,OSError):continue
                key = "studio-" + digest([project["id"],actor["id"]])[:24]
                voices[key] = (f"{actor['name']} · {project['title']}", path, hint[:240])
    return voices


def prune(limit):
    files = sorted(CACHE.glob("*.wav"), key=lambda f:f.stat().st_mtime, reverse=True)
    size = 0
    for path in files:
        try:
            size += path.stat().st_size
            if size > limit:
                path.unlink(missing_ok=True)
                path.with_suffix(".turn").unlink(missing_ok=True)
        except OSError:
            pass


class Production:
    def __init__(self, standard):
        self.standard = standard
        self.worker = self.book = self.draft = None
        self.analysing = False
        self.gpu = None
        self.voices = library()
        for directory in (LIBRARY, CACHE):
            directory.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=DATA)
        self.folder = Path(self.temp.name)
        self.renders = 0

    def reserve(self):
        # Multiple editor tabs each have a native host. Serialise model use
        # across hosts, even if a previous tab is still holding a warm model.
        if self.gpu:
            return
        handle = (DATA / "gpu.lock").open("a+b")
        try:
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError as exc:
            handle.close()
            raise ValueError("Another reader or designer is using the GPU. Finish the audition or close the other studio tab.") from exc
        self.gpu = handle

    def unlock(self):
        if self.gpu:
            self.gpu.close()
            self.gpu = None

    def stop_voice(self):
        if self.worker:
            self.worker.stdin.close()
            try:
                self.worker.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.worker.kill()
                self.worker.wait()
            self.worker = None

    def release(self):
        if self.analysing:
            director.unload()
            self.analysing = False

    def perform(self, text, hint, seed, reference=None, *, advanced=False, prompt=None, transcript=""):
        self.reserve()
        self.release()
        if not self.worker:
            exe = AUDIO / "voice-env/Scripts/python.exe"
            if not exe.exists() or not (AUDIO/"VoxCPM2/model.safetensors").exists():
                raise ValueError("Story Spindle's VoxCPM2 voice environment is missing.")
            self.worker = subprocess.Popen([str(exe), "-B", str(Path(__file__).with_name("perform.py").resolve())],
                    cwd=AUDIO, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                    creationflags=0x08000000)
        output = self.folder / "take.wav"
        job = {"text":text,"hint":hint,"seed":seed,"reference":str(reference) if reference else None,
               "output":str(output),"advanced":advanced,"prompt":str(prompt) if prompt else None,
               "transcript":transcript}
        self.worker.stdin.write(json.dumps(job).encode() + b"\n")
        self.worker.stdin.flush()
        result = self.worker.stdout.readline().strip()
        if result != b"ok":
            self.stop_voice()
            raise ValueError("VoxCPM2 could not generate speech. Check GPU memory and the local voice environment.")
        return output

    def reference(self, voice, design):
        path = None
        if voice in self.voices:
            _, path, design = self.voices[voice]
            if path:rights.verify(path)
        elif voice not in VOICES and voice != "design":
            raise ValueError("That voice is unavailable. Select another voice in Cast.")
        elif voice == "design" and not design:
            raise ValueError("Describe the character's voice first.")
        identity = digest([voice,design,str(path),path.stat().st_mtime_ns if path else None])
        ref = self.folder / (identity+".wav")
        if not ref.exists():
            if voice in VOICES:
                ref.write_bytes(self.standard(SAMPLE,voice,1.0))
            else:
                source = path or self.perform(SAMPLE, design, int(identity[:8],16))
                convert(source,ref,"-t","15","-c:a","pcm_s16le")
        return ref, identity

    def render(self, request):
        import human
        prior=human.setup(request).get("prior")
        self.lastHuman="Independent"
        import performance
        import identity as speaker
        import natural
        text = request["text"].strip()
        voice = request["voice"]
        speed = float(request.get("speed",1))
        if not 0 < len(text) <= 320 or not 0.7 <= speed <= 1.5:
            raise ValueError("Unsupported passage length or speed.")
        hint = request.get("hint","")[:500]
        design = request.get("design","")[:300]
        draft=request.get("engine") == "kokoro"
        if draft:
            if voice not in VOICES:
                raise ValueError("Choose a standard voice for Kokoro.")
        if voice in VOICES:
            import verified26
            verified26.verify(AUDIO)
        regional_record=None
        profile={}
        if voice.startswith("custom-") and voice in self.voices:
            from designer import read_meta, regional_take
            from regional import saved
            rights.verify(self.voices[voice][1])
            record=read_meta(self.voices[voice][1])
            profile=record.get("profile") or {}
            if saved(record):
                regional_record=record
        acting=performance.checked(request.get("performance",profile.get("performance")))
        if acting and not acting.get("natural") and (profile.get("performance") or {}).get("natural"):
            acting=dict(acting,natural=profile["performance"]["natural"])
        if acting and request.get("inheritNatural") and (profile.get("performance") or {}).get("natural"):
            saved=natural.checked(profile["performance"]["natural"])
            for key,value in natural.settings(acting).get("values",{}).items():
                saved["values"][key]=max(0,min(100,saved["values"][key]+value-50))
            acting=dict(acting,natural=saved)
            if request.get("human") and (request.get("performance") or {}).get("natural",{}).get("guide"):
                supplied=natural.checked(request["performance"]["natural"])
                saved.update({k:supplied[k] for k in ("guide","transfer","amount") if k in supplied})
        if request.get("singleAttempt") and natural.settings(acting):
            acting=dict(acting,natural=dict(acting["natural"],retries=0))
        if profile.get("quality")=="original":acting=None
        lesson=None
        if request.get("learning") and profile.get("quality")!="original":
            import academy
            lesson=academy.direct(request["learning"],acting)
            acting=lesson["p"]
        self.lastLesson=lesson
        speed*=performance.tempo(acting)
        variant=request.get("variant",0)
        if type(variant)!=int or not 0<=variant<=1000000:raise ValueError("Invalid passage take.")
        n=natural.settings(acting)
        clone=profile.get("clone")
        if draft:
            import quality
            ref=quality.reference_for(voice)
            key=digest(["natural-kokoro-1",voice,text,speed,acting])
        elif clone:
            from advanced_clone import fingerprint
            from designer import advanced_take
            hint=", ".join(filter(None,[performance.direction(acting,text),hint]))
            key=digest(["advanced-1",voice,record,text,speed,hint,acting,fingerprint(record["reference"],clone)])
        elif regional_record:
            key=digest(["regional-3",voice,regional_record,text,speed,acting])
        else:
            if n.get("lock") and voice in VOICES:
                import quality
                ref=quality.reference_for(voice)
                identity=digest(["locked",voice,ref.stat().st_mtime_ns])
            else:ref, identity = self.reference(voice,design)
            hint=", ".join(filter(None,[performance.direction(acting,text),hint]))
            key = digest(["vox-3",identity,text,hint,speed,acting])
        if prior and (clone or regional_record or profile.get("quality")=="original"):
            prior=None
            self.lastHuman="Preserved saved voice recipe"
        if prior:key=digest(["conversation4",key,prior,bool(request.get("singleAttempt"))])
        if variant:key=digest([key,variant])
        if lesson:key="learned-"+lesson["key"]+"-"+key
        cached = CACHE / (key+".wav")
        turn=cached.with_suffix(".turn")
        if cached.exists():
            if prior:self.lastHuman=turn.read_text("utf8") if turn.exists() else "Cached"
            cached.touch()
            return cached.read_bytes()
        prompt=None
        if prior:
            try:prompt,self.lastHuman=human.previous(self,prior,ref)
            except (ValueError,RuntimeError,OSError):
                self.lastHuman="Prior unavailable, reset"
            self.lastLesson=lesson
        def generate(attempt):
            nonlocal prompt
            seed=(int(key.split("-")[-1][:8],16)+attempt)%2**32
            pace=speed*(1+.004*((variant+attempt)%6))
            if draft:
                cooked=self.folder/"draft.wav"
                cooked.write_bytes(self.standard(text,voice,pace))
            elif regional_record:
                cooked=regional_take(self.folder,regional_record,text,seed,pace)
            elif clone:
                cooked=advanced_take(self,record,text,seed,hint,speed)
            else:
                cooked=self.folder/"line.wav"
                def synth(direction=hint,number=seed,**options):
                    raw=self.perform(text,direction,number,ref,**options)
                    convert(raw,cooked,"-af","anull" if speed==1 else f"atempo={speed}","-c:a","pcm_s16le")
                if prompt:
                    try:
                        # Try concise direction first. On drift, allow one clean
                        # transcript-only attempt before reverting to the anchor.
                        options=dict(advanced=True,prompt=prompt,transcript=prior["text"])
                        synth(hint.split(".")[0][:115],**options)
                        reason=human.drift(cooked,text,ref)
                        if reason and hint and not request.get("singleAttempt"):
                            synth("",(seed+104729)%2**32,**options)
                            reason=human.drift(cooked,text,ref)
                        if reason:
                            prompt=None
                            self.lastHuman="Quality guard reset · "+reason
                    except (ValueError,RuntimeError,OSError):
                        prompt=None
                        self.lastHuman="Continuation unavailable, reset"
                if not prompt:synth()
            performance.apply(cooked,text,acting)
            return cooked
        if n:
            from designer import path_for
            against=path_for(LIBRARY,record["reference"]) if clone or regional_record else ref
            cooked,_=speaker.choose(generate,text,acting,against,english=profile.get("dialect",{}).get("language","English")=="English")
        else:cooked=generate(0)
        audio = cooked.read_bytes()
        if len(audio)<1000:
            raise ValueError("Empty voice take. Change the delivery and retry.")
        if lesson:academy.guard(lesson,cooked)
        if prior:turn.write_text(self.lastHuman,"utf8")
        cooked.replace(cached)
        self.renders += 1
        if self.renders % 20 == 1:
            prune(1500*1024*1024)
        return audio

    def handle(self, req):
        op = req["op"]
        if op.startswith("vd."):
            from designer import handle
            return handle(self, req)
        if op == "voices":
            self.voices = library()
            return {"voices":[[k,v[0]] for k,v in self.voices.items()]}
        if op == "direct":
            self.reserve()
            self.stop_voice()
            self.analysing = True
            rows=req["rows"]
            result=director.direct(rows,req.get("known",[]),req.get("previous",[]),req.get("acting") is True)
            if req.get("acting") is True:
                import performance
                result["performances"]=[]
                for i,(_,kind,text) in enumerate(rows):
                    cue=next((c for c in result["cues"] if isinstance(c,dict) and c.get("index")==i),{})
                    left=rows[i-1][2] if i and kind=="D" and rows[i-1][1]=="N" else ""
                    right=rows[i+1][2] if i+1<len(rows) and kind=="D" and rows[i+1][1]=="N" else ""
                    result["performances"].append(performance.interpret(text,cue,left,right))
            return result
        if op=="monitor":
            import quality
            import identity,natural,performance
            clip=self.folder/"review.wav"
            clip.write_bytes(self.render(req))
            voice=req["voice"]
            ref=self.voices[voice][1] if voice in self.voices else quality.reference_for(voice)
            profile={}
            if voice.startswith("custom-") and ref:
                from designer import read_meta,path_for
                record=read_meta(ref)
                profile=record.get("profile") or {}
                if profile.get("clone") or record.get("native"):ref=path_for(LIBRARY,record["reference"])
            elif voice.startswith("studio-") and ref:
                ref=self.reference(voice,"")[0]
            elif voice=="design" and req.get("design"):
                ref=self.reference(voice,req["design"])[0]
            n=natural.settings(performance.checked(req.get("performance",profile.get("performance"))))
            if self.lastLesson:n=self.lastLesson["p"]["natural"]
            if not n and req.get("performance"):n=natural.settings(profile.get("performance"))
            if profile.get("quality")=="original":n={}
            report=identity.assess(clip,req["text"],ref,n,base=identity.anchor(ref,n),
                    english=profile.get("dialect",{}).get("language","English")=="English",accent=req.get("accentCheck") is True)
            if req.get("critique"):
                import critic
                if self.lastLesson:
                    import academy
                    intended=academy.direct(req["learning"],req["intended"])["p"] if req.get("intended") else self.lastLesson["p"]
                    req=dict(req,performance=self.lastLesson["p"],intended=intended)
                report["critic"]=critic.review(clip,req,report)
                if req.get("evaluation") in ("advanced","professional"):
                    import emotion
                    emotion.evaluate(self,clip,req,report["critic"],ref)
                if self.lastLesson:
                    import academy
                    academy.review(self.lastLesson,clip,req,report["critic"])
                if req.get("motion25") and profile.get("quality")!="original":
                    critic.motion_review(clip,req,report["critic"])
            return dict(monitor=report,summary=quality.summary(report))
        if op == "release":
            import listener
            listener.close(self)
            self.release()
            self.stop_voice()
            self.unlock()
        elif op == "clear":
            prune(0)
        elif op == "design":
            hint = req["hint"].strip()[:300]
            if not hint:
                raise ValueError("Enter a voice description.")
            self.draft = None
            raw = self.perform(SAMPLE,hint,int.from_bytes(os.urandom(4),"little"))
            path = self.folder/"audition.wav"
            convert(raw,path,"-c:a","pcm_s16le")
            self.draft = path
            return path.read_bytes()
        elif op == "save":
            name = req["name"].strip()[:64]
            if not self.draft or not name:
                raise ValueError("Audition a design and enter a name before saving.")
            code = uuid.uuid4().hex
            self.draft.replace(LIBRARY/(code+".wav"))
            self.draft = None
            (LIBRARY/(code+".json")).write_text(json.dumps({"name":name,"kind":"design","sha256":rights.fingerprint(LIBRARY/(code+".wav"))}),"utf8")
            self.voices = library()
            return {"id":"custom-"+code,"folder":str(LIBRARY)}
        elif op == "render":
            audio=self.render(req)
            if req.get("measureHuman"):
                import human
                return human.packet(audio,self.lastHuman)
            return audio
        elif op == "begin":
            if self.book:
                self.book.close()
            self.book = wave.open(str(self.folder/"book.wav"),"wb")
            self.book.setparams((1,2,24000,0,"NONE",""))
            self.tail=b""
            self.pending=None
            self.learnedKeys=set()
            self.stock26=set()
            import output28
            self.start_folder28=output28.destination()
        elif op == "append":
            if not self.book:
                raise ValueError("No open export.")
            with wave.open(io.BytesIO(self.render(req)),"rb") as part:
                if req["voice"] in VOICES:self.stock26.add(req["voice"])
                if self.lastLesson:self.learnedKeys.add(self.lastLesson["key"])
                if part.getparams()[:3] != (1,2,24000):
                    raise ValueError("Unexpected audio format.")
                count = part.getnframes()
                if self.book.getnframes()+count > 2100000000:
                    raise ValueError("Export this long book in chapters to stay within WAV size limits.")
                data=part.readframes(count)
                if req.get("human"):
                    import human
                    info=dict(frames=count,continuation=self.lastHuman,**human.edges(data))
                    human.write(self,data,info,min(5000,max(-1200,int(req.get("pause",120)))))
                    return dict(ok=True,**info)
                if self.tail:
                    import critic
                    data=critic.overlap(self.tail,data)
                gap=min(5000,max(-1200,int(req.get("pause",120))))*24
                hold=min(count//2,max(0,-gap))*2
                self.tail=data[-hold:] if hold else b""
                self.book.writeframesraw(data[:-hold] if hold else data)
                self.book.writeframesraw(b"\0\0"*max(0,gap))
                return {"ok":True,"frames":count}
        elif op == "finish":
            if not self.book or not self.book.getnframes():
                raise ValueError("The export has no audio.")
            if self.tail:self.book.writeframesraw(self.tail)
            if self.pending:
                self.book.writeframesraw(b"\0\0"*max(0,self.pending[1]*24))
                self.pending=None
            self.book.close()
            self.book = None
            title = re.sub(r'[^\w -]'," ",req["title"])[:80].strip() or "Book"
            name = f"{title} - {time.strftime('%Y%m%d-%H%M%S')}-{uuid.uuid4().hex[:5]}"
            import output28
            selected_folder=output28.ensure(output28.destination())
            if self.start_folder28!=selected_folder:
                raise ValueError("Export destination changed. Review the new folder and export again.")
            path = self.folder/"book.wav"
            if req.get("format") == "master":
                path=master(path,self.folder/"master.wav")
            elif req.get("format") in ("mp3","mp3-192","mp3-320"):
                bitrate={"mp3":"128k","mp3-192":"192k","mp3-320":"320k"}[req["format"]]
                convert(path,self.folder/"book.mp3","-b:a",bitrate,rate=24000 if bitrate=="128k" else 48000)
                path = self.folder/"book.mp3"
            dest = selected_folder/(name + path.suffix)
            if self.learnedKeys:
                import academy
                for key in self.learnedKeys:academy.validate(key)
            credits=None
            if self.stock26:
                import verified26
                credits=dest.with_suffix(".credits.txt")
                credits.write_text(verified26.notice(self.stock26),"utf8")
            shutil.move(path,dest)
            return {"path":str(dest),"credits":str(credits) if credits else None}
        elif op == "abort":
            if self.book:
                self.book.close()
                self.book = None
            (self.folder/"book.wav").unlink(missing_ok=True)
        else:
            raise ValueError("Unknown studio operation.")
        return {"ok":True}

    def close(self):
        import listener
        listener.close(self)
        self.stop_voice()
        if self.book:
            self.book.close()
        self.temp.cleanup()
        if self.analysing:
            try:
                self.release()
            except ValueError:
                pass
        self.unlock()
