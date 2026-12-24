"""Run with the Reader audio environment. Local Gemma can be tested with --ai."""
import os
from pathlib import Path
import shutil
import sys
import tempfile
from unittest.mock import patch
import uuid

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
import numpy as np

with tempfile.TemporaryDirectory() as base:
    os.environ["STORY_READER_HOME"]=base
    import designer as d
    import profiling as vp
    prod=d.Production(None)
    def call(op,**req):
        return prod.handle({"op":"vd."+op,**req})
    def reject(op,**req):
        try:call(op,**req)
        except ValueError:return
        raise AssertionError("unexpected success "+op)
    try:
        keys={t[0] for t in d.TRAITS}
        t=np.arange(vp.RATE*5)/vp.RATE
        for hz in [95,165,270]:
            y=np.sin(2*np.pi*t*hz)*.25
            y[(t>2)&(t<2.5)]=0
            v,c,m=vp.measure(y)
            assert abs(m["hz"]-hz)<4 and m["pauses"]==1
            assert set(v)==keys==set(c)
        for y in [np.zeros(vp.RATE*2),np.ones(10)]:
            try:vp.measure(y)
            except ValueError:pass
            else:raise AssertionError("silence accepted")
        _,c,_=vp.measure(np.random.default_rng(13).normal(0,.05,len(t)))
        assert c["pitch"]=="Undetermined"
        ids=[]
        for name in ["gentle-storyteller","retired-captain","willow-clone","willow-later"]:
            key=uuid.uuid4().hex
            path=d.LIBRARY/(key+".wav")
            shutil.copyfile(root/"docs"/(name+".wav"),path)
            d.write_meta(path,{"name":name})
            ids.append(key)
        key=ids[0]
        assert call("analysis",id=key)=={"analysis":None}
        reject("analyze",id=key,extras=[key])
        reject("analyze",id=key,extras=ids)
        reject("analyze",id=key,extras=["../malformed"])
        reject("analysis",id=key,analysisId="../malformed")
        with patch("profiling.listen",side_effect=OSError("offline")):
            result=call("analyze",id=key,ai=True)["analysis"]
        assert result["engine"]=="Acoustic" and result["warning"] and not prod.gpu
        assert result["confidence"]["age"]=="Undetermined"
        scores=result["values"]
        assert set(scores)==keys and all(type(n) is int and 0<=n<=100 for n in scores.values())
        p=d.profile(dict(preset="Neutral",gender="Unspecified",accent="Unspecified",strength="Natural",
                         values=scores,notes="",text="A blue bird crossed the river.",
                         transform=dict(amount=100,freedom=100,identity=35,preserveAccent=100,
                                        ageEnabled=False,analysisId=result["id"],locks=["pitch"])))
        assert d.transform(p,scores)==("","anull")
        for k in keys:
            value=85 if scores[k]<60 else 15
            edited={**p,"values":{**scores,k:value},"transform":{**p["transform"],"ageEnabled":k=="age"}}
            hint,fx=d.transform(edited,scores)
            assert hint,k
            if k=="pitch":assert "rubberband" in fx
        assert call("store",id=key,profile=p)["saved"]
        reject("store",id=ids[1],profile=p)
        reject("render",reference=ids[1],profile=p,count=1)
        reject("store",id=key,profile={**p,"transform":{**p["transform"],"locks":["bogus"]}})
        multi=call("analyze",id=key,extras=ids[1:])["analysis"]
        assert len(multi["metrics"])==4 and call("analysis",id=key)["analysis"]==multi
        assert call("analysis",id=key,saved=True)==dict(analysis=result,profile=p)
        assert d.LIBRARY.joinpath(key+".wav").read_bytes()==(root/"docs/gentle-storyteller.wav").read_bytes()
        assert len(call("list")["voices"])==4
        print("Known pitch, pauses, silence, noise, all 24 relative controls, locks, offline fallback, multi-recording and historical restore passed.")
        if "--ai" in sys.argv:
            report=call("analyze",id=key,ai=True)["analysis"]
            assert report["enhanced"] and report["summary"] and not prod.gpu
            print(report["summary"])
    finally:
        prod.close()
