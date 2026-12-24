"""Closed synthetic corpus and harmonic source training. Run from the project root."""
from train32 import (Path, torch, np, sys, subprocess, json, root, log, digest,
                     network, fit, device, weights)

folder = root / ".test-output/performance33"
folder.mkdir(parents=True,exist_ok=True)
torch.manual_seed(330173)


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
            wave.add_((torch.sin(6.2831853*phase*harmonic)+.25*torch.sin(6.2831853*phase*(harmonic+1)))/(band+1)**1.25)
        fric = x[:,9:10]
        wave = wave*(1-fric)+fric*(torch.rand_like(wave)-.5)
        env = ((sizes-1-idx)/110).clamp(0,1)*(idx/110).clamp(0,1)
        power = ((wave*env).square().sum(1,keepdim=True)/sizes).sqrt()
        block[:,36:37] += .18*(.73-power)
        samples += int(sizes.sum().item())
    return samples


def train():
    log("device",device)
    result = subprocess.run(["node","tests/corpus33.cjs"],cwd=root,capture_output=True,check=True)
    info = json.loads(result.stderr)
    log(info)
    data = torch.from_numpy(np.frombuffer(result.stdout,dtype="<f4").reshape(-1,43).copy()).to(device)
    info["planSHA256"] = digest(result.stdout)
    del result
    if not (info["lines"]==50000 and info["styles"]==48 and info["sevenPhoneSequences"]>=5000 and 100<=info["hours"]<=180):
        raise ValueError("corpus coverage")
    info["streamedActiveSamples"] = stream(data)
    log("streamed active hours",info["streamedActiveSamples"]/86400000)
    if not 100 <= info["streamedActiveSamples"]/86400000 <= 150:
        raise ValueError("Insufficient active sound or corpus too large")
    mask = data[:,42]==0
    x,y = data[mask,:32],data[mask,32:41]
    valid = data[~mask,:32],data[~mask,32:41]
    del data, mask
    # Dense context teacher, distilled to a small continuous control model for Chrome.
    teacher = network([32]+[1344]*7+[9])
    detail = fit(teacher,x,y,valid,5,8192,.00038)
    with torch.no_grad():
        targets = torch.cat([teacher(a) for a in x.split(4096)])*.65+.35*y
    acoustic = network([32,128,128,9])
    compact = fit(acoustic,x,targets,valid,7,4096,.002)
    # Independent neural excitation. Sample both opening and closing lobes
    # of a synthetic glottal cycle at continuous positions and pressures.
    inputs = torch.rand(245760,5,device=device)
    u,closing,pressure,softness,complexity = inputs.T
    closing.round_()
    curve = (u+.092*(1-2*closing)*pressure*torch.sin(3.14159265*u)).clamp(0,1)
    pulse = torch.sin(curve*3.14159265).clamp(min=0)**(1.75+softness*.68)
    pulse *= (1+.09*complexity*torch.sin(6.2831853*curve))*(.88+.2*pressure)
    source = network([5,48,48,1])
    excitation = fit(source,inputs[:-16384],pulse[:-16384,None],(inputs[-16384:],pulse[-16384:,None]),38,1024,.005)
    if compact["validationMSE"]>.01 or excitation["validationMSE"]>.002:
        raise ValueError("held-out error above safety limit")
    sources = {f:digest((root/f).read_bytes().replace(b"\r\n",b"\n")) for f in
               ["tests/train32.py","tests/train33.py","tests/corpus33.cjs","extension/context32.js","extension/english26.js",
                "extension/speech26.js","extension/speech27.js","extension/neural28.js","extension/engine29.js"]}
    report = dict(id="independent-33.1",corpus=info,teacher=detail,acoustic=compact,excitation=excitation,
                  sourceFiles=sources,device=device,torch=str(torch.__version__),humanRecordings=0,externalWeights=0,
                  manuscriptTraining=False,benchmarkTraining=False,
                  split="Hold out every tenth exercise with all three readings. Selection uses validation MSE.")
    model = dict(acoustic=weights(acoustic),excitation=weights(source))
    np.savez(folder/"teacher33.npz", **{k:p.detach().cpu().numpy() for k,p in teacher.named_parameters()})
    # Single immutable resource for a packaged extension. No runtime model loader.
    bundle = "globalThis.SpindleWeights33="+json.dumps(dict(report=report,**model),separators=(",",":"),allow_nan=False)+";\n"
    path = folder/"weights33.js"
    path.write_bytes(bundle.encode())
    (folder/"training.json").write_text(json.dumps(report,indent=2),encoding="utf8")
    log("validated candidate",path,digest(bundle.encode()))
    if "--install" in sys.argv:
        active = root/"extension/weights33.js"
        if active.exists():
            (folder/("prior-"+digest(active.read_bytes())[:12]+".js")).write_bytes(active.read_bytes())
        candidate = active.with_suffix(".js.tmp")
        candidate.write_bytes(bundle.encode())
        candidate.replace(active)
        log("installed local candidate, restart open pages")


if __name__ == "__main__":
    train()
