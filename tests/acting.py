"""End-to-end local director and quality checks with a disposable library."""
import os,sys,tempfile
from pathlib import Path

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
out=root/".test-output"/"acting"
out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as home:
    os.environ["STORY_READER_HOME"]=home
    import accents,designer,performance as perf,quality,production,studio_dialogue
    import numpy as np
    prod=production.Production(None)
    def vd(op,**fields):return prod.handle(dict(op="vd."+op,**fields))
    text="I thought you were dead."
    after="Mara whispered, struggling to hold back tears."
    try:
        assert len(perf.EMOTIONS)==20 and len(perf.COLORS)==28
        for bad in [{"style":"other"},{"mix":{"sadness":True}},{"mix":{"whisper":101}},{"pace":999},{"end":"Code"}]:
            try:perf.checked(bad)
            except ValueError:continue
            raise AssertionError(bad)
        for k in perf.COLORS:
            p=perf.checked(dict(mix={k:100}))
            assert perf.direction(p,text)!=perf.direction(perf.checked({}),text)
        fallback=vd("performance",action="suggest",text=text,after=after)["performance"]
        assert fallback["mix"]["whisper"] and fallback["pauseAfter"]==2
        inferred=perf.interpret(text,dict(blend=[],direction="Quiet, with a tremor of disbelief."),"",after)
        assert inferred["mix"]["disbelief"] and inferred["mix"]["tremble"]
        vd("performance",action="save",name="Disbelief",character="Mara",performance=fallback)
        entries=vd("performance",action="list")["items"]
        assert entries[0]["performance"]==fallback and text not in str(entries)
        file=out/"noise.wav"
        file.write_bytes(accents.wav_bytes(np.random.default_rng(5).uniform(-1.2,1.2,24000)))
        report=quality.monitor(file,text,english=False)
        assert len(report["warnings"])>=2 and report["clipped"]>100
        sample=np.sin(np.arange(48000)*.055)*.12
        file=out/"test.wav"
        for k in perf.COLORS:
            file.write_bytes(accents.wav_bytes(sample))
            perf.apply(file,text,perf.checked(dict(mix={k:100},emphasis=1,pauseAfter=2,end="anger")))
            y=accents.samples(file)
            assert len(y)>=len(sample)+6000 and max(abs(y))<1
        print("All controls, fallback direction, presets, timing, clipping and noise checks passed.",flush=True)
        if "--real" in sys.argv:
            scene=prod.handle(dict(op="direct",acting=True,rows=[[0,"D",text],[1,"N",after]]))
            prod.handle(dict(op="release"))
            acting=scene["performances"][0]
            assert "blend" in scene["cues"][0] and len(scene["performances"])==2 and acting["mix"]
            print("Local Gemma",acting,flush=True)
            ref=vd("collect",key="bf_isabella",name="Isabella")["id"]
            config=studio_dialogue.from_accent({}, "bf_isabella",out)["profile"]
            config.pop("transfer")
            config.update(performance=acting,notes="Keep the original British voice.",text=text)
            batch=vd("render",profile=config,count=1,styles=list(perf.STYLES),compare=True,compareOriginal=True,
                     reference=ref,monitor=True)
            assert not batch.get("regional") and len(batch["takes"])==5
            import json
            (out/"cue.json").write_text(json.dumps(acting),"utf8")
            for item in [batch["baseline"],*batch["takes"]]:
                data=vd("preview",draft=True,id=item["id"])
                (out/((item["style"] or "original")+".wav")).write_bytes(data)
                print(item["style"],item["summary"],flush=True)
            assert batch["takes"][0]["monitor"]["clipped"]==0
    finally:prod.close()
