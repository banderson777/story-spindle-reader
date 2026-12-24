"""Studio's local bridge to Story Spindle Voice Designer 1.9. No client-supplied paths."""
import base64
import copy
import json
import os
from pathlib import Path
import re
import subprocess
from uuid import uuid4

from .inference import StudioError
from .media import ffmpeg_run
from .samples import VOICE_PYTHON, finish_speech


def helper(action, data, folder=None):
    default = Path(__file__).resolve().parents[2] / "Voice Plugin for Google Chrome"
    script = Path(os.environ.get("STORY_SPINDLE_DESIGNER", default)) / "native" / "studio_dialogue.py"
    if not script.is_file() or not VOICE_PYTHON.is_file():
        raise StudioError("Dialogue direction requires the local Voice Designer 1.9 audio installation.")
    command = [str(VOICE_PYTHON), "-B", str(script), action]
    if folder is not None:
        command.append(str(folder.resolve()))
    try:
        run = subprocess.run(command, input=json.dumps(data).encode(), capture_output=True,
                             timeout=600, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        result = json.loads(run.stdout) if not run.returncode else {}
    except (OSError, ValueError, subprocess.TimeoutExpired) as error:
        raise StudioError("Could not run local Regional dialogue. Check the model installation.") from error
    if not result or result.get("error"):
        raise StudioError(result.get("error") or "Regional speech failed. Check the local voice environment.")
    return result


def import_voice(studio, data, find):
    """Import a saved Regional or Advanced take. Keep the recipe private."""
    identifier = data.get("id")
    if not isinstance(identifier, str) or not re.fullmatch("[0-9a-f]{32}", identifier):
        raise StudioError("Choose a saved Regional take.")
    with studio.lock:
        project = find(studio.state["projects"], data.get("project"), "Film")
    result = helper("pack", {"id": identifier})
    key = uuid4().hex
    name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", result["name"])
    asset = dict(id=key, kind="audio", name=name + ".wav", file=key + ".wav")
    if result.get("advanced"):asset["advanced"]=True
    else:asset["regional"]=result["label"]
    audio = base64.b64decode(result["audio"], validate=True)
    if not audio.startswith(b"RIFF"):
        raise StudioError("The saved audition is not a WAV file.")
    with studio.lock:
        if project is not find(studio.state["projects"], data.get("project"), "Film"):
            raise StudioError("Reload the project and try again.")
        path = studio.media / asset["file"]
        recipes = studio.state.setdefault("regional_voices", {})
        with path.open("xb") as stream:
            stream.write(audio)
        recipes[key] = result["recipe"]
        project["assets"].append(asset)
        try:
            studio.save()
        except Exception:
            project["assets"].remove(asset)
            recipes.pop(key)
            path.unlink(missing_ok=True)
            raise
    return asset


def accent_snapshot(identifier):
    # Read only a validated local accent profile. No model start while holding the queue lock.
    if not isinstance(identifier, str) or not re.fullmatch("[0-9a-f]{32}", identifier):
        raise StudioError("Choose an accent from the local library.")
    default = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "StorySpindleReader"
    folder = Path(os.environ.get("STORY_READER_HOME", default)) / "Accents"
    path = folder / (identifier + ".json")
    try:
        if folder.is_symlink() or path.is_symlink() or path.stat().st_size > 32768:
            raise ValueError()
        profile = json.loads(path.read_text("utf8"))["profile"]
        if not isinstance(profile, dict) or profile.get("format") != "Story Spindle Accent 1":
            raise ValueError()
        return profile
    except (OSError, KeyError, ValueError, TypeError) as error:
        raise StudioError("This accent is unavailable. Refresh the local accent list.") from error


def prepare(state, project, sample, payload, data):
    """Snapshot all inputs while the project lock is held. A recast cannot change queued lines."""
    if sample["lane"] != "Dialogue":return
    acting={}
    if data.get("performance"):
        try:
            raw=data["performance"]
            if not isinstance(raw,str) or len(raw)>4096:raise ValueError()
            value=json.loads(raw)
            if value is not None and not isinstance(value,dict):raise ValueError()
            acting["performance"]=value
        except (ValueError,TypeError) as error:
            raise StudioError("Check the selected performance.") from error
    if data.get("voice_monitor")=="on":acting["monitor"]=True
    if not (sample["voice"] == "regional" or data.get("regional_accent")):
        if sample["voice"]=="clone" and data.get("clone_source")!="saved":
            recipe=state.get("regional_voices",{}).get(sample.get("reference"),{})
            if recipe.get("advanced"):
                sample["advanced"]=True
                acting["advanced"]=recipe["advanced"]
                payload["acting"]=acting
                return
        if acting.get("performance") or acting.get("monitor"):payload["acting"]=acting
        return
    amount = data.get("regional_amount", 100)
    timing = data.get("regional_timing", "saved")
    if type(amount) is not int or not 0 <= amount <= 100 or timing not in ("saved", "only", "full"):
        raise StudioError("Choose a Regional strength of 0–100 and a valid timing option.")
    quality = data.get("regional_quality","saved")
    if quality not in ("saved","original","fidelity","character"):
        raise StudioError("Choose a supported voice quality.")
    request = {"amount": amount, "timing": timing, "speaker": sample["voice"], "quality": quality, **acting}
    if sample["voice"] == "regional":
        source = next((a for a in project["assets"] if a["id"] == data.get("regional_voice")
                       and a["kind"] == "audio" and a.get("regional")), None)
        if not source:
            raise StudioError("Select a Regional voice from this project's media library.")
        recipe = state.get("regional_voices", {}).get(source["id"])
        if not recipe:
            raise StudioError("Regional settings are missing. Recast this voice from the shared library.")
        request["recipe"] = copy.deepcopy(recipe)
        sample.update(reference=source["id"], speaker_name=source["name"], accent=source["regional"])
    if data.get("regional_accent"):
        profile = accent_snapshot(data["regional_accent"])
        if "transfer" in request.get("recipe",{}).get("profile",{}):
            request["recipe"]["profile"]["transfer"].update(first=profile, second=None, mix=0)
        else:
            request["accent"] = profile
        sample["accent"] = profile["name"]
    sample.update(regional=True, regional_amount=amount, regional_timing=timing, regional_quality=quality)
    payload["regional"] = request


def synthesize_directed(job, folder, reference):
    from .samples import synthesize
    sample=dict(job["sample"])
    acting=job["payload"]["acting"]
    request=dict(acting,text=sample["text"],voice=sample["voice"])
    if acting.get("advanced"):
        hint=", ".join(filter(None,[sample.get("accent"),str(sample.get("age") or ""),sample.get("direction")]))
        job["acting_result"]=helper("clone",dict(request,hint=hint,speed=sample["speed"]),folder)
        return finish_speech(dict(sample,speed=1),folder,folder/"acted.wav")
    guide=helper("guide",request)
    sample["speed"]*=guide["tempo"]
    if sample["voice"] in ("design","clone"):
        sample["direction"]=", ".join(filter(None,[guide["hint"],sample.get("direction")]))
    best=None
    for index in range(1+guide.get("retries",0)):
        work=folder/("audition-"+str(index))
        work.mkdir()
        candidate=dict(sample)
        if index and sample["voice"] in ("clone","design"):
            candidate["audition"]=sample.get("audition",1)+index
        elif index:candidate["speed"]*=1+.008*index
        output,duration=synthesize(candidate,work,reference)
        # Analyze a mono copy. Monitoring alone leaves Studio's original FLAC intact.
        source=work/"performance.wav"
        ffmpeg_run("ffmpeg",["-y","-nostdin","-v","error","-i",output,"-ac","1","-ar","24000","-c:a","pcm_s16le",source],
                   "prepare acting take")
        result=helper("act",request,work)
        if not acting.get("performance"):
            job["acting_result"]=result
            return output,duration
        if best is None or result["score"]>best[0]["score"]:best=result,work/"acted.wav"
        if not result["retry"]:break
    result,path=best
    if index:result["summary"]+=f" Selected from {index+1} attempts."
    job["acting_result"]=result
    return finish_speech(dict(sample,speed=1),folder,path)


def synthesize_regional(job, folder, reference):
    request = job["payload"]["regional"]
    if request["speaker"] == "clone":
        if not reference or not reference.is_file():
            raise StudioError("The character recording is missing. Choose a new reference.")
        ffmpeg_run("ffmpeg", ["-nostdin", "-v", "error", "-i", reference, "-t", "15", "-ac", "1",
                              "-ar", "24000", "-c:a", "pcm_s16le", folder / "reference.wav"],
                   "prepare the Regional character voice")
    result = helper("speak", dict(request, text=job["sample"]["text"], speed=job["sample"]["speed"]), folder)
    job["regional_result"] = result
    job["acting_result"]=dict(style=result.get("style"),summary=result.get("summary"))
    # Kokoro has already generated the requested pace. Preserve it in job history.
    return finish_speech(dict(job["sample"], speed=1), folder, folder / "performance.wav")


def attach(studio, job, assets):
    result = job["regional_result"]
    for item in assets:
        item["regional"] = result["label"]
        studio.state.setdefault("regional_voices", {})[item["id"]] = result["recipe"]
    quality=result["recipe"]["profile"].get("quality","character")
    job["sample"].update(regional_engine=result["engine"], changes=result["changes"], regional_quality=quality)
