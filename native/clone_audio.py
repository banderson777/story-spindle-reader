"""Only native live capture can start a clone family."""
import rights
import base64
import math
import shutil
import subprocess
import uuid
import wave

from production import DATA, LIBRARY, convert

ORIGINALS = DATA / "Originals"
RATE = 24000
LIMIT = 10 * 1024 * 1024


def number(obj, key, low=0, high=100):
    value = obj.get(key)
    if type(value) not in (int, float) or not low <= value <= high:
        raise ValueError(f"Check the {key} control.")
    return value


def samples(path):
    import numpy as np
    with wave.open(str(path), "rb") as f:
        if (f.getsampwidth(), f.getframerate(), f.getnchannels()) != (2, RATE, 1):
            raise ValueError("Unexpected sample format.")
        return np.frombuffer(f.readframes(f.getnframes()), "<i2").astype(float) / 32768


def analyse(path, require_signal=False):
    import numpy as np
    audio = samples(path)
    duration = len(audio) / RATE
    if require_signal and duration < 2:
        raise ValueError("Less than 2 seconds remain. Select more speech or turn off silence shortening.")
    if not 2 <= duration <= 60:
        raise ValueError("Choose audio between 2 and 60 seconds long.")
    levels = np.sqrt(np.mean(audio[:len(audio)//480*480].reshape(-1,480)**2, axis=1))
    peak = float(np.max(np.abs(audio)))
    active = float(np.sum(levels > max(.002, np.percentile(levels,95)*.08)) * .02)
    if require_signal and active < 1:
        raise ValueError("Very little usable audio. Select at least a second of clear speech.")
    warnings = []
    if active < 3:
        warnings.append("Try a longer section of speech.")
    if active < duration / 2:
        warnings.append("Long quiet sections detected.")
    if np.mean(np.abs(audio) >= .999) > .0005:
        warnings.append("Possible clipping. Try a lower recording level.")
    if peak < .08:
        warnings.append("Low recording level.")
    return dict(duration=duration, active=round(active,1),
                peak=round(20*math.log10(max(peak, .00001)),1), warnings=warnings)


def ingest(prod, req, drafts, write_meta):
    accent = req.get("purpose")=="accent"
    if req.get("authorized") is not True:
        raise ValueError("Confirm that you have permission to use this recording.")
    if req.get("purpose")=="live":
        if set(req)-{"op","purpose","authorized"}:
            raise ValueError(rights.BLOCK)
        import microphone
        from advanced_clone import recommend
        path = drafts / (uuid.uuid4().hex+".wav")
        try:
            microphone.record(path)
            report = analyse(path,True)
            report["recommended"]=recommend(path)
            write_meta(path,dict(kind="source",authorized=True,origin=rights.LIVE,
                                 sha256=rights.fingerprint(path),**report))
            return {"id":path.stem,**report}
        except Exception:
            path.unlink(missing_ok=True)
            raise
    if req.get("purpose") not in ("accent","academy","realism","emotion","delivery"):
        raise ValueError(rights.BLOCK)
    learning=req.get("purpose")=="academy"
    if learning:
        import academy
        academy.validate_input(req)
    encoded = req.get("media")
    if not isinstance(encoded,str) or len(encoded) > 4*((LIMIT+2)//3):
        raise ValueError("Choose a recording up to 10 MiB.")
    raw = base64.b64decode(encoded, validate=True)
    if not 0 < len(raw) <= LIMIT:
        raise ValueError("Choose a recording up to 10 MiB.")
    exe = shutil.which("ffmpeg")
    if not exe:
        raise ValueError("Add FFmpeg to PATH and restart the app.")
    incoming = prod.folder / "recording.bin"
    incoming.write_bytes(raw)
    decoded = prod.folder / "source.wav"
    try:
        subprocess.run([exe, "-nostdin","-v","error","-y","-protocol_whitelist","file",
                        "-format_whitelist","wav,mp3,mov,mp4,m4a,3gp,3g2,mj2,flac,ogg,matroska,webm,aac",
                        "-i",str(incoming),"-map","0:a:0","-vn","-map_metadata","-1",
                        "-t","601" if accent else "61","-ac","1","-ar",str(RATE),"-c:a","pcm_s16le",str(decoded)],
                       timeout=40, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                       creationflags=0x08000000)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as exc:
        if learning:decoded.unlink(missing_ok=True)
        raise ValueError("Cannot read the audio. Try an unprotected WAV, MP3, M4A, FLAC, OGG, WebM or MP4.") from exc
    finally:
        incoming.unlink(missing_ok=True)
    if learning:
        try:return academy.ingest(req,decoded)
        finally:decoded.unlink(missing_ok=True)
    if req.get("purpose")=="realism":
        try:
            if not .45<=len(samples(decoded))/RATE<=30:raise ValueError("Use 0.45 to 30 seconds of speech.")
            return decoded.read_bytes()
        finally:decoded.unlink(missing_ok=True)
    if req.get("purpose")=="emotion":
        import emotion
        try:return emotion.capture(prod,req,decoded)
        finally:decoded.unlink(missing_ok=True)
    if req.get("purpose")=="delivery":
        import natural,designer
        try:return natural.capture(decoded,designer.field(req,"text",2000))
        finally:decoded.unlink(missing_ok=True)
    if accent:
        with wave.open(str(decoded),"rb") as wav:
            seconds=wav.getnframes()/RATE
        if not 2<=seconds<=600:
            raise ValueError("Choose between 2 seconds and 10 minutes of audio.")
        report={"duration":seconds}
    else:
        raise ValueError(rights.BLOCK)
    token = uuid.uuid4().hex
    path = drafts / (token+".wav")
    decoded.replace(path)
    write_meta(path, {"kind":"accent-source", "authorized":True, **report})
    return {"id":token, **report}


def prepare(prod, req, drafts, path_for, read_meta, write_meta):
    path = path_for(drafts, req.get("id"))
    source = read_meta(path)
    rights.captured(path,source,"source")
    start, end = (number(req,k,0,source["duration"]+.001) for k in ("start","end"))
    if not 1.9999 <= end-start <= 15.0001:
        raise ValueError("Select between 2 and 15 seconds of speech.")
    cleanup = number(req, "cleanup")
    fx = [f"atrim=start={start}:end={end}", "asetpts=PTS-STARTPTS"]
    if cleanup:
        fx.extend(["highpass=f=65",f"afftdn=nr={1+cleanup*.19:.2f}:nf=-42:tn=1"])
    trim = req.get("trim") is True
    normalize = req.get("normalize") is True
    if trim:
        fx.append("silenceremove=start_periods=1:start_duration=0.04:start_threshold=-52dB:"
                  "start_silence=0.08:stop_periods=-1:stop_duration=0.6:stop_threshold=-52dB:stop_silence=0.25")
    target = prod.folder / "prepared.wav"
    convert(path,target,"-af",",".join(fx),"-c:a","pcm_s16le")
    report = analyse(target,True)
    if normalize:
        import numpy as np
        audio = samples(target)
        gain = min(16, .89 / np.max(np.abs(audio)))
        with wave.open(str(target), "wb") as f:
            f.setparams((1,2,RATE,0,"NONE",""))
            f.writeframes(np.rint(audio * gain * 32768).astype("<i2").tobytes())
        report = analyse(target,True)
    token = uuid.uuid4().hex
    clip = drafts / (token+".wav")
    target.replace(clip)
    write_meta(clip, {"kind":"prepared","source":path.stem,"start":start,"end":end,
                      "authorized":True,"origin":rights.LIVE,"sha256":rights.fingerprint(clip),
                      "sourceHash":source["sha256"],
                      "cleanup":cleanup,"normalize":normalize,"trim":trim,**report})
    return {"id":token,**report}


def create_family(req, drafts, path_for, read_meta, write_meta, name):
    prepared = path_for(drafts,req.get("id"))
    meta = read_meta(prepared)
    rights.captured(prepared,meta,"prepared")
    source = path_for(drafts, meta["source"])
    rights.captured(source,read_meta(source),"source")
    if meta.get("sourceHash") != rights.fingerprint(source):raise ValueError(rights.BLOCK)
    token = uuid.uuid4().hex
    target = LIBRARY / (token+".wav")
    ORIGINALS.mkdir(exist_ok=True)
    original = ORIGINALS / target.name
    try:
        shutil.copyfile(source,original)
        shutil.copyfile(prepared,target)
        write_meta(target, {**meta,"kind":"import","name":name,"authorized":True,
                            "family":token, "version":3,"advanced":req.get("advanced") is True})
    except Exception:
        target.unlink(missing_ok=True)
        original.unlink(missing_ok=True)
        raise
    return {"id":token,"name":name}
