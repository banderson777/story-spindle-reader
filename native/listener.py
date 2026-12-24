"""Local process boundary. Only audio we have already decoded enters WavLM."""
import json,subprocess,threading
from pathlib import Path
from production import AUDIO

WEIGHTS=AUDIO/"EmotionCritic/wavlm.safetensors"
PYTHON=AUDIO/"voice-env/Scripts/python.exe"


def installed():
    return PYTHON.is_file() and WEIGHTS.is_file() and WEIGHTS.stat().st_size==1274490516


def close(prod):
    worker=getattr(prod,"listener",None)
    prod.listener=None
    if worker:
        worker.stdin.close()
        try:worker.wait(timeout=4)
        except subprocess.TimeoutExpired:
            worker.kill()
            worker.wait()
        worker.stdout.close()


def hear(prod,path):
    if not installed():raise ValueError("WavLM is unavailable. Run Setup Emotional Critic.ps1.")
    w=getattr(prod,"listener",None)
    if not w or w.poll() is not None:
        close(prod)
        w=prod.listener=subprocess.Popen([str(PYTHON),"-B",str(Path(__file__).with_name("wavlm_worker.py").resolve()),str(WEIGHTS)],
            cwd=AUDIO,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW)
    timer=threading.Timer(180,w.kill)
    timer.start()
    try:
        w.stdin.write(json.dumps(str(path.resolve())).encode()+b"\n")
        w.stdin.flush()
        data=json.loads(w.stdout.readline())
    except (ValueError,OSError):
        close(prod)
        raise ValueError("Emotion analysis unavailable. Check local weights and voice environment.") from None
    finally:timer.cancel()
    if "error" in data:raise ValueError(data["error"])
    return data
