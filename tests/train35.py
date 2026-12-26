"""Rebuild the independent glottal closure network from equations only."""
import hashlib
import json
import os
from pathlib import Path

os.environ["OPENBLAS_NUM_THREADS"] = "1"
import numpy as np

SEED = 35021
ROOT = Path(__file__).resolve().parents[1]


def exercises():
    # The compact core of a closing pulse plus a wider flow recovery. Use
    # milliseconds rather than cycle fractions so pitch need not dictate colour.
    for width in range(9):
        for drive in range(9):
            soft, force = width/4-1, drive/4-1
            t = np.linspace(-1.6, 1.6, 193)
            sigma = .069 + .014*soft - .007*force
            side = sigma * (1 + .13*np.tanh(16*t))
            core = np.exp(-.5*(t/side)**2)
            recovery = np.exp(-.5*((t+.075*force)/(.38+.035*soft))**2)
            pulse = (recovery * (core.sum()/recovery.sum()) - core)*(1+.15*force)
            x = np.column_stack([np.arcsinh(t/.08)/3, np.full_like(t,soft), np.full_like(t,force)])
            yield (width+drive*3) % 7 == 3, x, pulse[:,None]


def fit():
    rng = np.random.default_rng(SEED)
    data = list(exercises())
    def samples(test):
        return [np.concatenate([row[i] for row in data if row[0]==test]) for i in (1,2)]
    x, y = samples(False)
    test_x, test_y = samples(True)
    # Fit a small continuous waveshaper. Complete settings are held out.
    weights = [rng.normal(0,.75,(3,24)),np.zeros(24),rng.normal(0,.32,(24,16)),
               np.zeros(16),rng.normal(0,.19,(16,1)),np.zeros(1)]
    a,b,c,d,e,f = weights
    m,v = [[np.zeros_like(w) for w in weights] for _ in range(2)]
    for step in range(1,5001):
        ix=rng.integers(len(x),size=256)
        h=np.tanh(x[ix]@a+b)
        g=np.tanh(h@c+d)
        err=(g@e+f-y[ix])/len(ix)
        middle=(err@e.T)*(1-g*g)
        first=(middle@c.T)*(1-h*h)
        for k,grad in enumerate([x[ix].T@first,first.sum(0),h.T@middle,middle.sum(0),g.T@err,err.sum(0)]):
            m[k]=.9*m[k]+.1*grad
            v[k]=.999*v[k]+.001*grad**2
            weights[k]-=(.009 if step<3500 else .002)*m[k]/(np.sqrt(v[k])+1e-8)
    for w in weights:
        np.round(w,7,out=w)
    pred=np.tanh(np.tanh(test_x@a+b)@c+d)@e+f
    error=float(np.mean((pred-test_y)**2)**.5)
    if not error < .014:
        raise ValueError(f"Validation failed ({error})")
    report=dict(id="independent-35.1",architecture=[3,24,16,1],seed=SEED,
                trainingSamples=len(y),validationSamples=len(test_y),validationRMSE=round(error,7),
                inputs="Numerical pressure, softness and time relative to closure",
                humanRecordings=0,externalWeights=0,benchmarkTraining=False,manuscriptTraining=False,
                parameterSHA256=hashlib.sha256(np.concatenate([w.ravel() for w in weights]).astype("<f4").tobytes()).hexdigest())
    print(report)
    return dict(report=report,params=[w.tolist() for w in weights])


if __name__=="__main__":
    model=fit()
    (ROOT/"extension"/"weights35.js").write_text("globalThis.SpindleWeights35="+json.dumps(model,separators=(",",":"))+";\n",encoding="utf8")
