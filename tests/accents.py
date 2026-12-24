"""Exercise local accent profiles without altering a real library or loading a model."""
import base64
import json
import os
from pathlib import Path
import sys
import tempfile

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))


def reject(fn):
    try:fn()
    except ValueError:return
    raise AssertionError("Expected rejection")


with tempfile.TemporaryDirectory() as home:
    os.environ["STORY_READER_HOME"]=home
    import designer as d
    import accents as a
    import profiling as vp
    import numpy as np
    prod=d.Production(None)
    def call(op,**kwargs):return prod.handle(dict(op="vd."+op,**kwargs))
    def accent(action,**kwargs):return call("accent",action=action,**kwargs)
    def ingest(audio):
        return call("ingest",purpose="accent",media=base64.b64encode(audio).decode(),authorized=True)
    try:
        reject(lambda:call("ingest",purpose="accent",authorized=False))
        reject(lambda:accent("preview",id="../Voices"))
        r=ingest(call("sample",key="maeve"))
        clip=dict(id=r["id"],start=0,end=r["duration"])
        assert accent("clip",clip=clip)[:4]==b"RIFF"
        reject(lambda:call("prepare",**clip))
        reject(lambda:call("save",name="wrong",id=r["id"]))
        reject(lambda:accent("analyze",clips=[clip]*12,level="quick"))
        reject(lambda:accent("analyze",clips=[dict(clip,end=.5)],level="quick"))
        reject(lambda:accent("analyze",clips=[clip]*13,level="comprehensive"))
        quiet=ingest(a.wav_bytes(np.zeros(3*a.RATE)))
        reject(lambda:accent("analyze",clips=[dict(id=quiet["id"],start=0,end=3)],level="quick"))
        quick=accent("analyze",level="quick",clips=[clip])
        assert quick["suggestion"]["primary"]=="Irish" and len(quick["values"])==14
        assert quick["values"]["rhoticity"]==50
        assert accent("analyze",level="detailed",clips=[clip,clip],clean=True)["windows"]==2
        long=ingest(a.wav_bytes(np.resize(vp.samples(d.COLLECTION/"maeve.wav"),(100*a.RATE,))))
        longclip=dict(id=long["id"],start=0,end=100)
        reject(lambda:accent("analyze",level="detailed",clips=[longclip]*2))
        multi=accent("analyze",level="comprehensive",clips=[longclip]*3)
        assert multi["windows"]==21 and multi["used"]==300
        p=dict(format=a.FORMAT,name="Harbour",region="Ireland",primary="Irish",values=quick["values"])
        for bad in [dict(p,format="wrong"),dict(p,primary="unknown"),dict(p,name=""),dict(p,values=dict(p["values"],glide=True))]:
            reject(lambda:accent("validate",profile=bad))
        assert accent("validate",profile=dict(p,audio="discard"))["profile"]==p
        reject(lambda:accent("save",profile=p,draft=r["id"]))
        saved=accent("save",profile=p,draft=quick["draft"])
        assert saved["preview"] and accent("preview",id=saved["id"])[:4]==b"RIFF"
        second=accent("save",profile=dict(p,primary="Boston"))
        assert not second["preview"] and call("list")["voices"]==[]
        assert len(accent("list")["items"])==2
        voice=call("collect",key="bm_george",name="George")
        t=dict(amount=100,identity=80,preserveAccent=100,freedom=80,ageEnabled=False)
        transfer=dict(first=p,second=second["profile"],mix=30,only=False,**dict.fromkeys(a.AMOUNTS,100))
        character=dict(preset="Neutral",gender="Unspecified",accent="Unspecified",strength="Natural",
                       notes="",text="The tide was low.",values={r[0]:50 for r in d.TRAITS})
        reject(lambda:d.profile(dict(character,transfer=transfer)))
        settings=d.profile(dict(character,transform=t,transfer=transfer))
        assert a.apply(dict(settings,transfer=dict(transfer,power=0)))==[]
        assert "Boston" not in " ".join(a.apply(dict(settings,transfer=dict(transfer,mix=0))))
        assert "Irish" not in " ".join(a.apply(dict(settings,transfer=dict(transfer,mix=100))))
        assert "unchanged rhythm" in " ".join(a.apply(dict(settings,transfer=dict(transfer,only=True))))
        # Timing controls must have an audible path independent of model interpretation.
        path=prod.folder/"timing.wav"
        raw=vp.samples(d.COLLECTION/"bm_george.wav")
        audio=np.concatenate([raw,np.zeros(a.RATE//2),raw])
        path.write_bytes(a.wav_bytes(audio))
        test=dict(p,values=dict(p["values"],strength=100,pace=100,length=100,pauses=100))
        mod=dict(settings,transfer=dict(transfer,first=test,second=None))
        assert "rubberband" in d.transform(mod)[1]
        a.retime(path,mod)
        assert len(vp.samples(path))>len(audio)
        for bypass in [dict(mod["transfer"],only=True),dict(mod["transfer"],power=0),dict(mod["transfer"],rhythm=0)]:
            neutral=dict(mod,transfer=bypass)
            assert a.timing(neutral)==(0,0,0)
            assert "rubberband" not in d.transform(neutral)[1]
        inputs=[]
        def fake(text,hint,seed,reference):
            inputs.append((text,seed,vp.samples(reference).tobytes(),hint))
            return reference
        prod.perform=fake
        result=call("render",profile=settings,reference=voice["id"],count=1,compare=True)
        assert inputs[0][:3]==inputs[1][:3]
        assert inputs[0][2]==vp.samples(d.COLLECTION/"bm_george.wav").tobytes()
        assert not inputs[0][-1] and "Irish 70% blended with Boston 30%" in inputs[1][-1]
        take=call("save",name="Trial",id=result["takes"][0]["id"])
        accent("save",profile=dict(p,name="New name"),replace=saved["id"])
        assert call("load",id=take["id"])["profile"]==settings
        print("Passed 3 capture levels including 5 min, consent, isolation, library, validation, paired voice references and snapshot recall.")
    finally:prod.close()
