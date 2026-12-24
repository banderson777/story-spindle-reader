"""Offline-only build. Run from the project root with Python, torch, NumPy and Node.
No input paths, pickle deserialization, downloads, supplied manuscripts or recordings.
"""
import hashlib, json, subprocess, sys, time
from pathlib import Path
import numpy as np
import torch
from torch import nn

root = Path(__file__).resolve().parents[1]
folder = root / ".test-output/performance32"
folder.mkdir(parents=True, exist_ok=True)
device = "cuda" if torch.cuda.is_available() and "--cpu" not in sys.argv else "cpu"
torch.manual_seed(320170)
torch.set_num_threads(4)
torch.set_float32_matmul_precision("high")
start = time.monotonic()


def log(*a):
    print(round(time.monotonic()-start), *a, flush=True)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def network(widths):
    layers = []
    for a, b in zip(widths, widths[1:]):
        layers += [nn.Linear(a, b), nn.Tanh()]
    return nn.Sequential(*layers[:-1]).to(device)


def fit(model, x, y, valid, epochs, size, lr):
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr)
    vx, vy = valid
    best = float("inf")
    keep = None
    for epoch in range(epochs):
        if epoch in (epochs*2//3, epochs*9//10):
            for group in optimizer.param_groups:
                group["lr"] *= .25
        for idx in torch.randperm(len(x),device=device).split(size):
            optimizer.zero_grad(set_to_none=True)
            loss = (model(x[idx])-y[idx]).square().mean()
            loss.backward()
            optimizer.step()
        with torch.no_grad():
            error = sum((model(a)-b).square().sum().item() for a,b in
                        zip(vx.split(size),vy.split(size)))/vy.numel()
        if error < best:
            best = error
            keep = {k:v.detach().clone() for k,v in model.state_dict().items()}
        if epoch in (0,epochs//2,epochs-1):
            log("validation",epoch+1,error)
    if keep is None or best >= vy.square().mean().item():
        raise ValueError("failed to improve on uncorrected output")
    model.load_state_dict(keep)
    return dict(widths=[model[0].in_features]+[layer.out_features for layer in model if isinstance(layer,nn.Linear)],
                parameters=sum(p.numel() for p in model.parameters()),epochs=epochs,
                validationMSE=best,zeroMSE=vy.square().mean().item(),
                sha256=digest(b"".join(p.detach().cpu().numpy().astype("<f4").tobytes() for p in model.parameters())))


def weights(net):
    return [p.detach().cpu().numpy().tolist() for p in net.parameters()]


@torch.no_grad()
def stream(rows):
    """Stream every active phone as a synthetic 24 kHz resonator exercise.
    Silence is represented by durations. No corpus audio is written to disk.
    The acoustic energy measured here supervises one of the learned outputs.
    """
    samples = 0
    for block in rows.split(1024):
        x = block[:, :32]
        sizes = block[:,41:42]
        idx = torch.arange(int(sizes.max().item()),device=device)[None,:]
        t = idx / 24000
        phase = t*x[:,15:16]*300
        wave = torch.zeros_like(phase)
        for band in range(3):
            f = x[:,5+band:6+band]*[800,2400,3400][band]
            harmonic = (f/(300*x[:,15:16])).round().clamp(min=1)
            wave.add_(torch.sin(6.2831853*phase*harmonic)/(band+1))
        fric = x[:,9:10]
        wave = wave*(1-fric)+fric*(torch.rand_like(wave)-.5)
        env = ((sizes-1-idx)/110).clamp(0,1)*(idx/110).clamp(0,1)
        power = ((wave*env).square().sum(1,keepdim=True)/sizes).sqrt()
        block[:,36:37] += .18*(.73-power)
        samples += int(sizes.sum().item())
    return samples


def train():
    log("device",device)
    result = subprocess.run(["node","tests/corpus32.cjs"],cwd=root,capture_output=True,check=True)
    info = json.loads(result.stderr)
    log(info)
    data = torch.from_numpy(np.frombuffer(result.stdout,dtype="<f4").reshape(-1,43).copy()).to(device)
    info["planSHA256"] = digest(result.stdout)
    del result
    if not (info["lines"]==10000 and info["styles"]==24 and info["sevenPhoneSequences"]>=5000 and 20<=info["hours"]<=50):
        raise ValueError("corpus coverage")
    info["streamedActiveSamples"] = stream(data)
    log("streamed active hours",info["streamedActiveSamples"]/86400000)
    mask = data[:,42]==0
    x,y = data[mask,:32],data[mask,32:41]
    valid = data[~mask,:32],data[~mask,32:41]
    # Dense context teacher, distilled to a small continuous control model for Chrome.
    teacher = network([32]+[1024]*6+[9])
    detail = fit(teacher,x,y,valid,6,4096,.00045)
    with torch.no_grad():
        targets = torch.cat([teacher(a) for a in x.split(4096)])*.65+.35*y
    acoustic = network([32,96,96,9])
    compact = fit(acoustic,x,targets,valid,12,2048,.003)
    # Independent neural excitation. Sample both opening and closing lobes
    # of a synthetic glottal cycle at continuous positions and pressures.
    inputs = torch.rand(245760,5,device=device)
    u,closing,pressure,softness,complexity = inputs.T
    closing.round_()
    curve = (u+.092*(1-2*closing)*pressure*torch.sin(3.14159265*u)).clamp(0,1)
    pulse = torch.sin(curve*3.14159265).clamp(min=0)**(1.35+softness*.95)
    pulse *= (1+.13*complexity*torch.sin(6.2831853*curve))*(.88+.2*pressure)
    source = network([5,32,32,1])
    excitation = fit(source,inputs[:-16384],pulse[:-16384,None],(inputs[-16384:],pulse[-16384:,None]),38,1024,.005)
    if compact["validationMSE"]>.01 or excitation["validationMSE"]>.002:
        raise ValueError("held-out error above safety limit")
    sources = {f:digest((root/f).read_bytes().replace(b"\r\n",b"\n")) for f in
               ["tests/train32.py","tests/corpus32.cjs","extension/context32.js","extension/english26.js",
                "extension/speech26.js","extension/speech27.js","extension/neural28.js","extension/engine29.js"]}
    report = dict(id="independent-32.1",corpus=info,teacher=detail,acoustic=compact,excitation=excitation,
                  sourceFiles=sources,device=device,torch=str(torch.__version__),humanRecordings=0,externalWeights=0,
                  manuscriptTraining=False,benchmarkTraining=False,
                  split="Hold out every tenth exercise with all three readings. Selection uses validation MSE.")
    model = dict(acoustic=weights(acoustic),excitation=weights(source))
    np.savez(folder/"teacher32.npz", **{k:p.detach().cpu().numpy() for k,p in teacher.named_parameters()})
    # Single immutable resource for a packaged extension. No runtime model loader.
    bundle = "globalThis.SpindleWeights32="+json.dumps(dict(report=report,**model),separators=(",",":"),allow_nan=False)+";\n"
    path = folder/"weights32.js"
    path.write_bytes(bundle.encode())
    (folder/"training.json").write_text(json.dumps(report,indent=2),encoding="utf8")
    log("validated candidate",path,digest(bundle.encode()))
    if "--install" in sys.argv:
        active = root/"extension/weights32.js"
        if active.exists():
            (folder/("prior-"+digest(active.read_bytes())[:12]+".js")).write_bytes(active.read_bytes())
        candidate = active.with_suffix(".js.tmp")
        candidate.write_bytes(bundle.encode())
        candidate.replace(active)
        log("installed local candidate, restart open pages")


if __name__ == "__main__":
    train()
