"""Read-only local model inventory. No model loading, voice audio, network or personal library access."""
import ast
import hashlib
import json
import os
from pathlib import Path
import re
import zipfile

root = Path(__file__).resolve().parents[1]
audio = Path(os.environ.get("FRAMEFORGE_AUDIO_ROOT", "H:/Frameforge/audio"))
ollama = Path(os.environ.get("OLLAMA_MODELS",Path.home()/".ollama/models"))
rows = []
# Publisher snapshot. OpenVoice lists the first 12 hex digits only.
published = {
  "VoxCPM2/audiovae.pth": [
    "94b5d51e107e0507d4acc976cfdadb64edd6fd06d1f751dadbf2fd1594274bf1",
    "https://huggingface.co/openbmb/VoxCPM2/blob/main/audiovae.pth"
  ],
  "VoxCPM2/model.safetensors": [
    "f7f964cfa9da23653baec6e6f7750719977ad944ed9f95fe52fe3a620506891d",
    "https://huggingface.co/openbmb/VoxCPM2/blob/main/model.safetensors"
  ],
  "EmotionCritic/wavlm.safetensors": [
    "557ba9b4aa8461a60bc7f5c5bd2e34b4de34d4c8ccfa684c438b6cbdc1893c9d",
    "https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Multi-Attributes/blob/main/model.safetensors"
  ],
  "AccentTransfer/model_int8.onnx": [
    "74174710e34035bbb7f611601d016c32fc575de7a6f53b1078107dc10a84e7ae",
    "https://huggingface.co/onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX/blob/main/onnx/model_int8.onnx"
  ],
  "AccentTransfer/words.onnx": [
    "a4249bb7b7bcbe391be19980922b0523c0907e976a9e5d5aabfadb40fcea5058",
    "https://huggingface.co/Xenova/wav2vec2-base-960h/blob/main/onnx/model_int8.onnx"
  ],
  "AccentTransfer/english.onnx": [
    "cd5040c147381580ed73258143dd8e0c28e800a09e74ee42ee2b3e8cb4d760a3",
    "https://huggingface.co/Xenova/wav2vec2-base-960h/blob/main/onnx/model_quantized.onnx"
  ],
  "kokoro-v1.0.onnx": [
    "beb0d1848dee9a49da392cc3df26958d46cfa35d321edf434f52949153f0df3a",
    "https://github.com/thewh1teagle/kokoro-onnx/releases/expanded_assets/model-files-v1.1"
  ],
  "voices-v1.0.bin": [
    "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
    "https://github.com/thewh1teagle/kokoro-onnx/releases/expanded_assets/model-files-v1.1"
  ],
  "AccentTransfer/ref_encoder.onnx": [
    "50742432520f",
    "https://huggingface.co/moonbox-dev/OpenVoiceV2-ONNX"
  ],
  "AccentTransfer/converter.onnx": [
    "22a79ab872d1",
    "https://huggingface.co/moonbox-dev/OpenVoiceV2-ONNX"
  ]
}
def sha(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for part in iter(lambda:f.read(2**20),b""):
            h.update(part)
    return h.hexdigest()

def record(path, key, expected=None, source=None):
    item={"file":key}
    rows.append(item)
    if not path.is_file():
        item["status"]="absent"
        return
    actual=sha(path)
    item.update(bytes=path.stat().st_size,sha256=actual)
    if key in published:
        digest,url=published[key]
        item.update(publisher_page=url,publisher_digest=digest,
                    publisher_check=("full match" if len(digest)==64 else "prefix match only")
                    if actual.startswith(digest) else "MISMATCH")
    if source:item["compared_with"]=source
    if expected:
        item.update(expected_sha256=expected,status="match" if expected==actual else "MISMATCH")
    else:item.update(status="local fingerprint only")

def install_values():
    # Inspect literals and path concatenations, without invoking a downloader.
    values={}
    def literal(node):
        if isinstance(node,ast.Name):return values[node.id]
        if isinstance(node,ast.BinOp) and isinstance(node.op,ast.Add):return literal(node.left)+literal(node.right)
        if isinstance(node,ast.Tuple):return tuple(map(literal,node.elts))
        if isinstance(node,ast.Dict):return dict(zip(map(literal,node.keys),map(literal,node.values)))
        return ast.literal_eval(node)
    for n in ast.parse((root/"native/install_regional.py").read_text("utf8")).body:
        if isinstance(n,ast.Assign) and getattr(n.targets[0],"id","") in ("VOICE","WORDS","PHONES","FILES"):
            values[n.targets[0].id]=literal(n.value)
    return values["FILES"]

for name in ("kokoro-v1.0.onnx","voices-v1.0.bin"):
    record(audio/name,name)
with zipfile.ZipFile(audio/"voices-v1.0.bin") as z:
    styles=sorted(Path(name).stem for name in z.namelist())
for name,(url,digest) in install_values().items():
    record(audio/"AccentTransfer"/name,"AccentTransfer/"+name,digest,"native/install_regional.py • "+url)
ps=(root/"Setup Emotional Critic.ps1").read_text("utf8")
record(audio/"EmotionCritic/wavlm.safetensors","EmotionCritic/wavlm.safetensors",
       re.search(r'\$sha="([0-9a-f]{64})"',ps)[1],"Setup Emotional Critic.ps1")
vox=audio/"VoxCPM2"
for path in sorted(vox.glob("*")):
    if not path.is_file():continue
    meta=vox/".cache/huggingface/download"/(path.name+".metadata")
    fields=meta.read_text().splitlines() if meta.is_file() else []
    record(path,"VoxCPM2/"+path.name,fields[1] if len(fields)>1 and len(fields[1])==64 else None,
           "local Hugging Face metadata, revision "+fields[0] if fields else None)
tag=ollama/"manifests/registry.ollama.ai/library/gemma4/e4b"
if tag.is_file():
    record(tag,"Ollama/gemma4:e4b manifest")
    for part in json.loads(tag.read_text())["layers"]:
        if part["mediaType"].startswith("application/vnd.ollama.image."):
            name=part["mediaType"].split(".")[-1]
            record(ollama/"blobs"/part["digest"].replace(":","-"),"Ollama/gemma4:e4b "+name,
                   part["digest"].split(":")[1],"local Ollama manifest")
cal=root/".test-output/calibration/bath.json"
record(root/"native/bath.json","native/bath.json",sha(cal) if cal.exists() else None,"local calibration output")
config=json.loads((root/"extension/voice-data.json").read_text("utf8"))
stock=sorted(config["standard"])
chars=sorted(row[0] for row in config["collection"])
bundled=sorted(p.stem for p in (root/"native/collection").glob("*.wav"))
inventory=dict(scope="Story Spindle Reader 4.5 / Voice Designer 2.5. No model execution. Status compares local records. Publisher checks use a separate fixed reference. Neither establishes rights.",
               publisher_snapshot="2026-12-23",
               files=rows,kokoro_archive_keys=styles,reader_standard=stock,character_presets=chars,
               bundled_wav_count=len(bundled),collection_matches_config=sorted(stock+chars)==bundled,
               stock_missing_from_archive=sorted(set(stock)-set(styles)))
print(json.dumps(inventory,indent=2))
if any(x["status"] in ("absent","MISMATCH") or x.get("publisher_check")=="MISMATCH" for x in rows):
    raise SystemExit(1)
