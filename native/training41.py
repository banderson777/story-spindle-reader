"""Prepare offline Piper training from authorised, live microphone takes only."""
import array
import datetime as dt
import hashlib
import json
import os
import re
import uuid
import wave

import microphone
import rights41 as rights


def project(key):
    if rights.identity(key)[0] != "studio":
        raise ValueError("Only commissioned voices have a recording studio.")
    return rights.ROOT / "studio" / key


def transcript(text):
    if not 1 <= len(text.strip()) <= 320 or not text.isprintable() or "|" in text:
        raise ValueError("Enter one original spoken line, up to 320 characters, without a pipe.")
    return text.strip()


def inspect(wav):
    with wave.open(str(wav), "rb") as stream:
        frames = stream.getnframes()
        if stream.getparams()[:3] != (1, 2, 24000) or not 48000 <= frames <= 55*24000:
            raise ValueError("Record 2 to 55 seconds in the local microphone window.")
        pcm = array.array("h", stream.readframes(frames))
    if len(pcm) != frames or sum(x*x for x in pcm) < frames * 100**2:
        raise ValueError("Recording incomplete or too quiet. Move closer and try again.")
    if sum(abs(x) >= 32760 for x in pcm) > frames * .001:
        raise ValueError("Recording clipped. Reduce microphone gain and try again.")
    return frames


def capture(key, text, confirmed, parent=None):
    folder = project(key) / "captures"
    grant = rights.permission(key, "training")
    if confirmed is not True:
        raise ValueError("Confirm consent and original text for this take.")
    text = transcript(text)
    folder.mkdir(parents=True, exist_ok=True)
    wav = folder / (uuid.uuid4().hex + ".wav")
    try:
        microphone.record(wav, parent)
        row = {"voice":key, "device":"live-local", "proofs":grant["proofs"],
               "time":dt.datetime.now(dt.timezone.utc).isoformat(), "text":text,
               "frames":inspect(wav), "sha256":rights.digest(wav)}
        if rights.permission(key, "training") != grant:
            raise ValueError("Consent changed during recording.")
        with wav.with_suffix(".json").open("x", encoding="utf8") as f:
            f.write(rights.sealed(row))
        return row["frames"]/24000
    except Exception:
        wav.unlink(missing_ok=True)
        raise


def dataset(key, grant):
    folder = project(key) / "captures"
    lines, digests = [], {}
    for file in sorted(folder.glob("*.json")):
        wav = file.with_suffix(".wav")
        if not re.fullmatch("[0-9a-f]{32}", file.stem) or file.is_symlink() or wav.is_symlink():
            raise ValueError("Unexpected capture path.")
        row = rights.unseal(file)
        if (row["voice"] != key or row["device"] != "live-local" or row["proofs"] != grant["proofs"]
                or row["sha256"] != rights.digest(wav) or inspect(wav) != row["frames"]):
            raise ValueError("Recording or permission changed. Review the capture session.")
        lines.append(wav.name + "|" + transcript(row["text"]) + "\n")
        digests[wav.name] = row["sha256"]
    if not lines:
        raise ValueError("Record commissioned speech before preparing a dataset.")
    csv = "".join(lines).encode("utf8")
    return csv, {"voice":key, "proofs":grant["proofs"], "captures":digests,
                 "metadata":hashlib.sha256(csv).hexdigest()}


def prepare(key):
    grant = rights.permission(key, "training")
    folder = project(key)
    csv, manifest = dataset(key, grant)
    args = ["-m","piper_tts.train","fit","--data.voice_name",key,
            "--data.csv_path","metadata.csv","--data.audio_dir","captures",
            "--model.sample_rate","22050","--data.espeak_voice","en-gb",
            "--data.cache_dir","cache-"+manifest["metadata"][:16],
            "--data.config_path","config.json","--data.batch_size","8"]
    if rights.permission(key, "training") != grant:
        raise ValueError("Permissions changed while preparing the dataset.")
    for name, data in [("metadata.csv", csv), ("piper-arguments.json", json.dumps(args).encode()),
                       ("dataset.json", json.dumps(manifest, indent=2).encode())]:
        tmp = folder / (uuid.uuid4().hex + ".tmp")
        tmp.write_bytes(data)
        os.replace(tmp, folder / name)
    return len(manifest["captures"])


def verify_dataset(key):
    grant = rights.permission(key, "training")
    folder = project(key)
    csv, manifest = dataset(key, grant)
    if (json.loads((folder/"dataset.json").read_text("utf8")) != manifest
            or (folder/"metadata.csv").read_bytes() != csv):
        raise ValueError("Prepare and review this dataset again.")
    return manifest
