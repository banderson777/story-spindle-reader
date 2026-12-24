"""Optional offline calibration with synthetic readings only. No user library access."""
from pathlib import Path
import sys,json
import numpy as np
from collections import defaultdict
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"native"))
import regional as r
from contrasts import features
out=Path(".test-output/calibration")
out.mkdir(parents=True,exist_ok=True)
train="Mark left the car by the farm. Start the dark red cart. Four short horns by the door. Go home by the old road in a slow boat. Half the class took the last path past the glass."
test="We parked in a large yard, far from the barn. More horses crossed the north shore. They showed us a cold stone and a broken rose. After the bath, they asked for a dance."
voices=["bm_lewis","af_bella","am_michael","bf_emma","am_adam","bf_alice","bm_daniel","af_heart","bm_george","af_sarah","am_echo","bf_lily"]
keys=["start","north","goat","bath"]
def read(v,kind,line):
    target=out/(v+kind+("-v2" if line==test else "")+".json")
    if target.is_file():return json.loads(target.read_text())
    pr=dict(primary=kind,values=dict(strength=100,rhoticity=50))
    p=dict(transfer=dict(first=pr,second=None,pronunciation=100,power=100),transform=dict(amount=100))
    seq=r.pronounce(line,p,False)[0]
    y=r.synth().create(seq,voice=v,is_phonemes=True)[0]
    heard,times=r.listen(y,timed=True)
    tokens,groups=r.canonical(line)[2:]
    links,quality=r.align(tokens,heard)
    if quality<.5:raise ValueError((heard,quality))
    X=features(y,times)
    data=[(groups[i],X[j].tolist()) for i,j in links.items() if groups[i] in keys]
    target.write_text(json.dumps(data))
    print(v,kind,len(data),flush=True)
    return data
rows=defaultdict(list)
for i,v in enumerate(voices):
    for label,kind in enumerate(["British English","American"]):
        for key,row in read(v,kind,train if i<8 else test):
            rows[key].append((i,label,row))
params={}
for key,values in rows.items():
    x=np.array([row for i,label,row in values if i<8])
    y=np.array([label*2-1 for i,label,row in values if i<8])
    mean=x.mean(axis=0)
    centered=x-mean
    scale=centered.std(axis=0)+.02
    z=centered/scale
    weight=np.linalg.solve(z.T@z+len(x)*.45*np.eye(z.shape[1]),z.T@y)/scale
    params[key]=dict(bias=round(float(-mean@weight),6),weights=weight.round(6).tolist())
    results=[(voices[i],label,round((row-mean)@weight,2).item()) for i,label,row in values if i>=8]
    confident=[(label,score) for _,label,score in results if abs(score)>.25]
    print(key,"correct",sum((s>0)==label for _,label,s in results),"/",len(results),"confident",sum((s>0)==label for label,s in confident),"/",len(confident),flush=True)
    for v in voices[8:]:
        print(v,[round(float(np.mean([s for name,label,s in results if name==v and label==c])),2) for c in (0,1)])
# Only BATH separated well enough for automatic voting in the held-out checks.
(out/"bath.json").write_text(json.dumps(params["bath"],indent=2)+"\n")
