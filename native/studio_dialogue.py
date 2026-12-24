"""Local Studio subprocess. Paths are supplied by the worker, never by a web request."""
import base64
import json
from pathlib import Path
import re
import sys

import accents
import designer
import regional
import performance
import quality
import identity
import natural
from clone_audio import RATE, samples
from production import LIBRARY, VOICES, digest

VERSION = 1


def target(meta, reference):
    """Freeze the target character once. Never export the accent donor or the original recording."""
    code = meta.get("collection")
    if code in VOICES:
        return {"collection": code}
    audio = samples(reference)[:RATE * 15]
    if len(audio) < RATE or abs(audio).max() < .002:
        raise ValueError("Select at least a second of clear speech for the character.")
    vector = regional.embedding(regional.spectrum(audio))
    return {"country": meta.get("country"), "hz": regional.pitch(audio),
            "tone": vector.ravel().tolist()}


def label(profile):
    if "transfer" not in profile:return "Native English"
    x = profile["transfer"]
    name = x["first"]["name"]
    if x["second"]:
        name += " + " + x["second"]["name"] + " (" + str(x["mix"]) + "%)"
    return name


def pack(identifier):
    take = designer.path_for(LIBRARY, identifier)
    record = designer.read_meta(take)
    p = designer.profile(record.get("profile"))
    if not regional.saved(record):
        if p.get("clone"):
            import advanced_clone
            advanced_clone.material(record.get("reference"),p["clone"])
            if take.stat().st_size>4*1024**2:raise ValueError("Voice Designer take is too large.")
            return dict(name=designer.field(record,"name",64),advanced=True,recipe={"advanced":identifier},
                        audio=base64.b64encode(take.read_bytes()).decode("ascii"))
        raise ValueError("Select a saved Regional take in Voice Designer.")
    if not regional.active(p):
        # An original native speaker may have an inactive Classic prompt in the editor.
        p.pop("transfer",None)
    ref = designer.path_for(LIBRARY, record.get("reference"))
    analysis_id = p["transform"].pop("analysisId", None)
    original = designer.report_for(ref.stem, analysis_id)["values"] if analysis_id else None
    config=p.pop("clone",None)
    p.pop("text")
    p.pop("notes")
    if config:
        import tempfile,advanced_clone
        with tempfile.TemporaryDirectory() as temp:
            combined=advanced_clone.reference(Path(temp),ref.stem,config)[0]
            speaker=target(designer.read_meta(ref),combined)
    else:speaker=target(designer.read_meta(ref), ref)
    recipe = dict(version=VERSION, profile=p, original=original, target=speaker,source25=identifier)
    if take.stat().st_size > 4 * 1024**2:
        raise ValueError("Voice Designer take is too large.")
    return dict(name=designer.field(record, "name", 64), label=label(p), recipe=recipe,
                audio=base64.b64encode(take.read_bytes()).decode("ascii"))


def transfer_for(accent):
    return dict(engine="regional", first=accent, second=None, mix=0, only=False,
                power=100, pronunciation=100, rhythm=75, intonation=75,
                pitch=95, timbre=95, age=95, emotion=85)


def from_accent(accent, speaker, folder, source=None):
    sound = {"collection": speaker} if speaker in VOICES else {}
    if not sound and speaker != "clone":
        raise ValueError("Choose a Kokoro voice or a character recording.")
    p = dict(preset="Neutral", quality="fidelity", gender="Unspecified", accent="Unspecified", strength="Natural",
             values={key: 50 for key, *_ in designer.TRAITS},
             transform=dict(amount=100, identity=100, preserveAccent=100, freedom=100, ageEnabled=False),
             transfer=transfer_for(accent))
    reference=designer.path_for(LIBRARY,source) if speaker=="clone" else None
    return dict(version=VERSION, profile=p, original=None, target=target(sound, reference),source25=source)


def passages(text):
    # Leave room for phoneme expansion in long Studio lines. Keep every word.
    while len(text) > 220:
        limit = text[:221]
        stops = [m.start() for m in re.finditer(r"(?<=[.!?;,:])\s", limit) if m.start() >= 70]
        pos = stops[-1] if stops else max((m.start() for m in re.finditer(r"\s", limit)), default=0)
        if pos <= 0:
            raise ValueError("Split the long word in this dialogue line.")
        yield text[:pos]
        text = text[pos:].lstrip()
    if text:
        yield text


def speak(request, folder):
    import numpy as np
    text = designer.field(request, "text", 500)
    recipe = request.get("recipe")
    if recipe is None:
        recipe = from_accent(accents.profile(request["accent"]), request["speaker"], folder, request.get("source25"))
    if recipe.get("target",{}).get("collection") not in VOICES:
        if not recipe.get("source25"):
            raise ValueError("Recast this regional voice from a verified local family in Voice Designer.")
        designer.path_for(LIBRARY,recipe["source25"])
    if recipe.get("version") != VERSION:
        raise ValueError("Unsupported Regional settings. Recast this voice in Sound studio.")
    settings=dict(recipe["profile"], text="Studio", notes="")
    if "performance" in request:settings["performance"]=request["performance"]
    if request.get("quality","saved")!="saved":settings["quality"]=request["quality"]
    if "accent" in request and "transfer" not in settings:
        settings["transfer"]=transfer_for(accents.profile(request["accent"]))
    p = designer.profile(settings)
    if "transfer" in p and not regional.active(p):
        raise ValueError("The selected voice has no Regional pronunciation map.")
    x = p.get("transfer")
    speed = request.get("speed",1)
    if type(speed) not in (int,float) or not .6<=speed<=1.5:
        raise ValueError("Check the Studio dialogue speed.")
    amount = request["amount"]
    timing = request["timing"]
    if type(amount) is not int or not 0 <= amount <= 100 or timing not in ("saved", "only", "full"):
        raise ValueError("Check the regional pronunciation settings.")
    if x:
        x["power"] = round(x["power"] * amount / 100)
        if timing != "saved":
            x["only"] = timing == "only"
    meta = recipe["target"]
    tone = None
    if meta.get("collection") not in VOICES:
        tone = np.asarray(meta.get("tone"), dtype=np.float32)
        if tone.shape != (256,) or not np.isfinite(tone).all():
            raise ValueError("Missing target voice data. Recast this voice from the local library.")
        tone = tone.reshape(1, 256, 1)
    sound = designer.shape(p, recipe["original"])[1]
    acting=p.get("performance") if p.get("quality")!="original" else None
    speed*=performance.tempo(acting)
    changes,report=[],{}
    def generate(attempt):
        chunks=[]
        path=folder/"part.wav"
        for section in passages(text):
            if not any(c.isalnum() for c in section):continue
            seed=int(digest(["studio-regional-1",section])[:8],16)+attempt
            report.update(regional.process(folder,path,section,p,None,meta,seed,sound,tone=tone,speed=speed,alternate=attempt>0))
            if chunks:chunks.append(np.zeros(round(.12*RATE)))
            chunks.append(samples(path))
            changes.extend(report["changes"])
        if not chunks:raise ValueError("Enter words for the character to speak.")
        output=folder/"performance.wav"
        output.write_bytes(accents.wav_bytes(np.concatenate(chunks)))
        performance.apply(output,text,acting)
        return output
    _,review=identity.choose(generate,text,acting,quality.reference_for(meta.get("collection")),tone=tone,monitor=request.get("monitor"))
    p.pop("text")
    p.pop("notes")
    return dict(recipe=dict(recipe, profile=p), label=label(p), engine=report["engine"],
                changes=list(dict.fromkeys(changes)),summary=quality.summary(review),style=acting["style"] if acting else "")


def clone(request,folder):
    """Use the local Designer library by ID. Keep source audio and transcripts out of film data."""
    import numpy as np
    import advanced_clone
    from production import Production
    try:
        record=designer.read_meta(designer.path_for(LIBRARY,request["advanced"]))
        p=designer.profile(record["profile"])
        if not p.get("clone") or regional.saved(record):raise ValueError()
        ref=advanced_clone.material(record["reference"],p["clone"])[0][0]
    except (ValueError,KeyError,OSError) as error:
        raise ValueError("Advanced clone unavailable. Choose Saved audio or recast the voice.") from error
    text=designer.field(request,"text",500)
    speed=request.get("speed",1)
    if type(speed) not in (int,float) or not .6<=speed<=1.5:raise ValueError("Check dialogue speed.")
    acting=performance.checked(request.get("performance",p.get("performance"))) if p.get("quality")!="original" else None
    speed*=performance.tempo(acting)
    prod=Production(None)
    def generate(attempt):
        chunks=[]
        for section in passages(text):
            if not any(c.isalnum() for c in section):continue
            hint=", ".join(filter(None,[performance.direction(acting,section),request.get("hint","")[:500]]))
            seed=int(digest(["studio-clone-1",request["advanced"],section,hint])[:8],16)
            part=designer.advanced_take(prod,record,section,(seed+attempt)%2**32,hint,speed)
            if chunks:chunks.append(np.zeros(round(.12*RATE)))
            chunks.append(samples(part))
        if not chunks:raise ValueError("Enter words for the character to speak.")
        path=folder/"acted.wav"
        path.write_bytes(accents.wav_bytes(np.concatenate(chunks)))
        performance.apply(path,text,acting)
        return path
    try:
        english=p.get("dialect",{}).get("language","English")=="English"
        _,report=identity.choose(generate,text,acting,ref,english=english,monitor=request.get("monitor"))
    finally:prod.close()
    return dict(summary=quality.summary(report),style=acting["style"] if acting else "")


def act(request,folder):
    from production import convert
    text=designer.field(request,"text",2000)
    p=performance.checked(request.get("performance"))
    path=folder/"acted.wav"
    convert(folder/"performance.wav",path,"-c:a","pcm_s16le")
    performance.apply(path,text,p)
    ref=quality.reference_for(request["voice"])
    if request["voice"]=="clone" and (folder/"reference.wav").is_file():
        ref=folder/"comparison.wav"
        convert(folder/"reference.wav",ref,"-c:a","pcm_s16le")
    n=natural.settings(p)
    base=identity.anchor(ref,n)
    identity.correct(path,n,base)
    report=identity.assess(path,text,ref,n,base=base) if request.get("monitor") or n.get("lock") or n.get("retries") else None
    return dict(summary=quality.summary(report),style=p["style"] if p else "",
                retry=bool(report and report["retry"]),score=identity.rank(report,n))


if __name__ == "__main__":
    try:
        request = json.load(sys.stdin.buffer)
        if sys.argv[1] == "pack":
            result = pack(request["id"])
        elif sys.argv[1] == "speak":
            result = speak(request, Path(sys.argv[2]))
        elif sys.argv[1] == "clone":
            result=clone(request,Path(sys.argv[2]))
        elif sys.argv[1] == "act":
            result=act(request,Path(sys.argv[2]))
        elif sys.argv[1] == "guide":
            p=performance.checked(request.get("performance"))
            result=dict(tempo=performance.tempo(p),hint=performance.direction(p,designer.field(request,"text",2000)),
                        retries=natural.settings(p).get("retries",0))
        else:
            raise ValueError("Unknown Studio dialogue operation.")
        print(json.dumps(result, allow_nan=False))
    except (ValueError, OSError, KeyError, TypeError) as error:
        print(json.dumps({"error": str(error)[:300]}))
