"""Use disposable generated recordings, a local helper and an isolated feedback DB."""
import os,sys,tempfile,json,base64,wave
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,"native")
with tempfile.TemporaryDirectory() as home:
    os.environ.update(STORY_READER_HOME=home,STORY_SPINDLE_DATA=home)
    import production,reader,regional,listener,emotion,critic_memory as mem
    prod=production.Production(lambda t,v,s:reader.render(regional.synth(),t,v,s))
    try:
        data=Path("docs/acting-v2.1.wav").read_bytes()
        line="It’s only the last train."
        req=dict(op="monitor",text=line,voice="bf_isabella",engine="kokoro",critique=True,
          evaluation="professional",personalize=True,performance={"mix":{"relief":60},"projection":-26},
          context={"intent":"calm Ellis","underlying":"fear","subtext":"trying to reassure","previous":[.5,.5,.5]})
        def take(**kw):return prod.handle({**req,**kw})["monitor"]["critic"]
        std=take(evaluation="standard")
        with patch("listener.installed",return_value=False):
            assert take()["score"]==std["score"]
        sample=dict(op="vd.ingest",purpose="emotion",media=base64.b64encode(data).decode(),name="Station")
        try:prod.handle(sample);raise AssertionError("authorization missing")
        except ValueError:pass
        ex=prod.handle(dict(sample,authorized=True))
        assert not (prod.folder/"source.wav").exists()
        print("Reference",ex["vad"],len(ex["trajectory"]),flush=True)
        r=take()
        assert set(r["panel"])==set(mem.PANEL) and 1<=len(r["trace"])<=12,r
        print("Panel",r["panel"],r["fix"],flush=True)
        other=take(performance=dict(mix=dict(excitement=60)),context=dict(reference=ex["id"]),evaluation="advanced")
        assert other["evaluation"]=="advanced" and len(other["panel"])==3
        print("Advanced",other["panel"],flush=True)
        with mem.database() as db:
            def vote(scene,key,choice=0):
                return mem.vote(db,dict(scene=scene,key=key*64,axis="final",pair=[r,other],choice=choice))
            assert vote(0,"a")["trained"]==1
            old=mem.weights(db)[0]
            assert vote(80,"b")["held"]==1
            assert (mem.weights(db)[0]==old).all()
            assert vote(2,"c",2)["trained"]==1
            assert vote(0,"a",1)["trained"]==1
            assert (mem.weights(db)[0]==-old).all()
        print("Blind training, holdout protection, rejections and changed vote passed.")
    finally:prod.close()
