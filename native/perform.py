"""Resident VoxCPM2 worker, isolated in Story Spindle's voice environment."""
import json
import os
import sys
from pathlib import Path

out = os.fdopen(os.dup(sys.stdout.fileno()), "w", encoding="ascii")
os.dup2(sys.stderr.fileno(), sys.stdout.fileno())
os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1")
import soundfile
import torch
torch.set_num_threads(4)
from voxcpm import VoxCPM

model = VoxCPM.from_pretrained(str(Path("VoxCPM2").resolve()), load_denoiser=False, optimize=False)
for line in sys.stdin.buffer:
    job = json.loads(line)
    try:
        torch.manual_seed(job["seed"])
        hint = job["hint"].replace("(", "").replace(")", "")
        prompt = f"({hint}){job['text']}" if hint else job["text"]
        advanced=job.get("advanced",False)
        continuation={}
        if advanced and job.get("prompt") and job.get("transcript"):
            continuation=dict(prompt_wav_path=job["prompt"],prompt_text=job["transcript"])
        audio = model.generate(text=prompt, reference_wav_path=job.get("reference"),**continuation,
                               normalize=False, denoise=False, inference_timesteps=16 if advanced else 10,
                               max_len=min(2400, 160 + len(job["text"]) * 6))
        soundfile.write(job["output"], audio, model.tts_model.sample_rate, subtype="PCM_24" if advanced else "PCM_16")
        print("ok", file=out, flush=True)
    except Exception as exc:
        print(type(exc).__name__, file=out, flush=True)
