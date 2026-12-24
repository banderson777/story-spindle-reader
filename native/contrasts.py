"""Acoustic evidence around aligned phone peaks, independent of transcript spelling."""
import numpy as np
import json
from pathlib import Path


def bath(y,times):
    """Compare BATH vowels against the local synthetic calibration, abstaining near zero."""
    model=json.loads(Path(__file__).with_name("bath.json").read_text("utf8"))
    scores=features(y,times)@np.array(model["weights"])+model["bias"]
    return ["æ" if s>.25 else "ɑː" if s<-.25 else None for s in scores]


def features(y,times):
    # Cepstral envelope over 40 ms windows. Remove overall level and average
    # channel colour before sampling temporal context around a phone peak.
    y=np.pad(y,480)
    windows=np.lib.stride_tricks.sliding_window_view(y,960)[::240]
    power=np.abs(np.fft.rfft(windows*np.hanning(960),axis=1))**2
    freq=np.arange(power.shape[1])*25
    points=np.expm1(np.linspace(np.log1p(120/700),np.log1p(5600/700),38))*700
    dist=(freq[None]-points[:,None])
    bands=np.maximum(0,np.minimum(dist[:-2]/np.diff(points)[:-1,None],-dist[2:]/np.diff(points)[1:,None]))
    log=np.log(1e-7+power@bands.T)
    dct=np.cos(np.pi/36*(np.arange(36)+.5)[:,None]*np.arange(1,18))
    coeff=log@dct/18
    coeff-=coeff.mean(axis=0)
    span=np.arange(-6,12,3)
    indices=np.rint(times*100).astype(int)[:,None,None]+span[None,:,None]+np.arange(-1,2)
    return coeff[indices.clip(0,len(coeff)-1)].mean(axis=2).reshape(len(times),len(span)*17)
