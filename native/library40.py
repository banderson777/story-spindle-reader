"""Allowlisted local Piper stock voices. No sample, URL, custom model or training input."""
from pathlib import Path
import base64
import io
import subprocess
import wave
import hashlib
import json
import os
import sys

if __name__=="<run_path>":
    import runpy
    from types import SimpleNamespace
    rights=SimpleNamespace(**runpy.run_path(str(Path(__file__).with_name("rights41.py"))))
else:
    import rights41 as rights

ROOT = Path(os.environ.get("FRAMEFORGE_AUDIO_ROOT", "H:/Frameforge/audio")) / "spindle40"
PIN = "bf814ab68d4f6984c4ecd3e6bf99447bcce7af442bef2e04dca92854a6982ff1"

def registry():
    raw = Path(__file__).with_name("registry40.json").read_bytes().replace(b"\r\n", b"\n")
    if hashlib.sha256(raw).hexdigest() != PIN:
        raise ValueError("Voice registry changed. Restore the reviewed registry.")
    return json.loads(raw)

def files(voice, root=ROOT):
    if voice not in ("joe", "mike"):
        raise ValueError("Choose Joe or Mike.")
    entry = registry()["voices"][voice]
    if entry["policy"] != "private-stock":
        raise ValueError("Voice disabled.")
    folder = root / voice
    model = folder / f"en_US-{voice}-medium.onnx"
    return [(model, entry["model"]), (model.with_suffix(".onnx.json"), entry["config"]),
            (folder / "MODEL_CARD", entry["card"])]

def verify(voice):
    for file, expected in files(voice):
        if not file.is_file():
            raise ValueError("Missing Piper voice. Run Setup Neural Library.cmd.")
        with file.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        if digest != expected:
            raise ValueError("Voice file changed. Restore the verified local package.")


_MODELS = {}
_STAMPS = {}
RATE = 22050
CUES = {"Original": (1, 1, 0), "Paced": (1, 1, .14),
        "Neutral": (1, 1, .16), "Joy": (1.06, 1, .13),
        "Fear": (1.08, .91, .21), "Anger": (1.05, 1, .12),
        "Sadness": (.89, .86, .29), "Relief": (.94, .94, .25),
        "Whisper": (.93, .69, .22), "Question": (.96, 1, .24),
        "Affection": (.95, .91, .18), "Suspicion": (.92, .92, .24)}

def validate(req):
    if set(req) != {"op","voice","approved","privateOnly","text","speed","cue"} or req["op"]!="speak40":
        raise ValueError("Only local library speech is supported.")
    if req["approved"] is not True or req["privateOnly"] is not True:
        raise ValueError("Confirm text rights and private local use.")
    text, speed, cue = req["text"], req["speed"], req["cue"]
    if req["voice"] in ("joe","mike"):
        files(req["voice"])
    else:
        rights.permission(req["voice"],direction=cue!="Original")
    if (not isinstance(text, str) or not text.strip() or len(text)>320 or "[[" in text or
        "\x00" in text or not isinstance(cue,str) or cue not in CUES or
        type(speed) not in (float,int) or not .7<=speed<=1.5 or (cue=="Original" and speed!=1)):
        raise ValueError("Use 1–320 characters of plain text and valid delivery settings.")

def inspect_voice(voice, *, force=False):
    paths = files(voice)
    if not (ROOT / "runtime/piper_tts/__init__.py").is_file():
        raise ValueError("Run Setup Neural Library.cmd to install Piper.")
    try:
        stamp = [(s.st_size,s.st_mtime_ns,s.st_ino) for s in (p.stat() for p,_ in paths)]
        if force or stamp != _STAMPS.get(voice):
            _MODELS.pop(voice,None)
            verify(voice)
            _STAMPS[voice] = stamp
    except OSError as exc:
        raise ValueError("Piper files missing or unreadable. Check the local installation.") from exc

def status():
    info = registry()
    for voice,entry in info["voices"].items():
        try:
            inspect_voice(voice, force=True)
            entry["ready"] = True
        except ValueError as exc:
            entry.update(ready=False, error=str(exc))
    return info

def render(req):
    validate(req)
    voice = req["voice"]
    if voice in ("joe","mike"):
        inspect_voice(voice)
        path=files(voice)[0][0]
        speaker=None
    else:
        kind,speaker,_=rights.identity(voice)
        if kind=="licensed":
            return check_wav(rights.professional(req,CUES[req["cue"]]))
        path=rights.assets(voice)[0]
        try:
            stamp=[(s.st_size,s.st_mtime_ns,s.st_ino) for s in (p.stat() for p in rights.assets(voice))]
            if stamp!=_STAMPS.get(path):
                _MODELS.pop(path,None)
                rights.asset_hashes(voice)
                _STAMPS[path]=stamp
        except OSError as exc:
            raise ValueError("Missing local model. Check the 4.1 library.") from exc
        if kind!="southern":speaker=None
    runtime = str(ROOT / "runtime")
    if runtime not in sys.path:
        sys.path.insert(0, runtime)
    from piper_tts import PiperVoice, SynthesisConfig
    cache=voice if voice in ("joe","mike") else path
    if cache not in _MODELS:
        _MODELS[cache]=PiperVoice.load(path)
    model=_MODELS[cache]
    cue = req["cue"]
    audio = io.BytesIO()
    with wave.open(audio, "wb") as wav:
        if cue == "Original":
            if speaker is None:model.synthesize_wav(req["text"], wav)
            else:model.synthesize_wav(req["text"],wav,syn_config=SynthesisConfig(speaker_id=speaker))
        else:
            rate,volume,gap = CUES[cue]
            cfg = SynthesisConfig(speaker_id=speaker,length_scale=1/(req["speed"] * rate),
                                  volume=volume, sentence_silence=gap)
            model.synthesize_wav(req["text"], wav, syn_config=cfg)
    validate(req)
    return check_wav(audio.getvalue())

def check_wav(data):
    if not data.startswith(b"RIFF") or len(data)>16000000:raise ValueError("Invalid local audio.")
    with wave.open(io.BytesIO(data),"rb") as wav:
        if wav.getparams()[:3] != (1,2,RATE) or not wav.getnframes():
            raise ValueError("No usable speech in this passage.")
    return data

def authorize(voice,scope,directed,full=False):
    if voice in ("joe","mike"):
        if scope!="private":raise ValueError("Joe and Mike remain private only.")
        if full:verify(voice)
        return None
    return rights.permission(voice,scope,directed,check_assets=full)

def notice(voices,controls,scope="private"):
    british=voices-{"joe","mike"}
    if british:
        lines=["Story Spindle 4.1 · "+scope+" · local speech"]
        for voice in sorted(british):lines.append(rights.credits(voice,scope))
        if voices-british:lines.append(notice(voices-british,set()))
        return "\n".join(lines+sorted(controls))
    info = registry()
    lines = ["Story Spindle Voice Designer 4.0 · private stock speech",
             info["scope"],info["review"],info["engine"],info["recordings"],info["base"],info["license"]]
    for voice in sorted(voices):
        verify(voice)
        entry = info["voices"][voice]
        lines.extend([entry["name"]+" · en_US medium · "+entry["model"],
                      f'{info["repository"]}/blob/{info["revision"]}/en/en_US/{voice}/medium/MODEL_CARD'])
    return "\n".join(lines+sorted(controls))

class Worker:
    """Studio may use a different Python. Keep inference in the audio environment."""
    def __init__(self, python):
        self.proc = subprocess.Popen([str(python),"-B",str(Path(__file__).resolve()),"--worker"],
            stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,
            creationflags=subprocess.CREATE_NO_WINDOW)

    def speak(self,req):
        validate(req)
        self.proc.stdin.write(json.dumps(req).encode()+b"\n")
        self.proc.stdin.flush()
        line = self.proc.stdout.readline()
        if not line:
            raise ValueError("Piper unavailable. Check the local audio installation.")
        result = json.loads(line)
        if "error" in result:
            raise ValueError(result["error"])
        return base64.b64decode(result["wav"],validate=True)

    def close(self):
        self.proc.stdin.close()
        try:
            self.proc.wait(timeout=2)
        except subprocess.TimeoutExpired:
            self.proc.kill()
            self.proc.wait()
        self.proc.stdout.close()

if __name__ == "__main__" and sys.argv[1:]==["--worker"]:
    output = os.fdopen(os.dup(sys.stdout.fileno()),"wb")
    os.dup2(sys.stderr.fileno(),sys.stdout.fileno())
    for line in sys.stdin.buffer:
        try:
            result = {"wav":base64.b64encode(render(json.loads(line))).decode()}
        except ValueError as exc:
            result = {"error":str(exc)[:160]}
        except Exception:
            result = {"error":"Check the local Piper installation and text."}
        output.write(json.dumps(result).encode()+b"\n")
        output.flush()
