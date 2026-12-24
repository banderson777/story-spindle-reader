"""One-time local model install. This utility never reads the voice library."""
import hashlib
import os
from pathlib import Path
import shutil
import sys
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

ROOT=Path(os.environ.get("FRAMEFORGE_AUDIO_ROOT","H:/Frameforge/audio"))/"AccentTransfer"
PHONES="onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX/resolve/c69750f5043e5e1f8a71ab95dd3b98338c280c92"
WORDS="Xenova/wav2vec2-base-960h/resolve/a19f851b3d42865797e410752b4c570c871e4825"
VOICE="moonbox-dev/OpenVoiceV2-ONNX/resolve/1be2e319a10a88ff2d268eb1ec2977740df729f2"
FILES={
    "ref_encoder.onnx":(VOICE+"/fp16/ref_encoder.onnx","50742432520f98aabe70148674109fbe66a33f3a73fa5cd014edd600830b6321"),
    "converter.onnx":(VOICE+"/fp16/converter.onnx","22a79ab872d1fd3b9da5853f7725b97fddac1a6eee18f8478ea5d010973fa4c3"),
    "model_int8.onnx":(PHONES+"/onnx/model_int8.onnx","74174710e34035bbb7f611601d016c32fc575de7a6f53b1078107dc10a84e7ae"),
    "vocab.json":(PHONES+"/vocab.json","d732ab2456c0c017930001dc9af0b41b3b93d25b2eb9740bf9d925508d7d87d0"),
    "english.onnx":(WORDS+"/onnx/model_quantized.onnx","cd5040c147381580ed73258143dd8e0c28e800a09e74ee42ee2b3e8cb4d760a3"),
    "words.onnx":(WORDS+"/onnx/model_int8.onnx","a4249bb7b7bcbe391be19980922b0523c0907e976a9e5d5aabfadb40fcea5058"),
    "words.json":(WORDS+"/vocab.json","4178db26b3c7570f6a47f14ac6a1c7b32950b8c2800fb097287e53776934f1c5")
}


def valid(path,digest):
    if not path.is_file():return False
    h=hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda:f.read(1024*1024),b""):h.update(block)
    return h.hexdigest()==digest


if __name__=="__main__":
    check="--check" in sys.argv
    if not check:ROOT.mkdir(parents=True,exist_ok=True)
    for name,(link,digest) in FILES.items():
        file=ROOT/name
        if not valid(file,digest):
            if check:sys.exit(f"Missing or incorrect model file: {file}")
            print("Downloading",name,flush=True)
            with NamedTemporaryFile(dir=ROOT,delete=False) as tmp:
                path=Path(tmp.name)
            try:
                with urlopen("https://huggingface.co/"+link,timeout=180) as response,path.open("wb") as f:
                    shutil.copyfileobj(response,f)
                if not valid(path,digest):sys.exit("Download failed verification.")
                path.replace(file)
            finally:path.unlink(missing_ok=True)
        print("Verified",name)
    print("Regional speech models are installed locally.")
