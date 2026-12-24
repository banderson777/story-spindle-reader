"""Offline tests for delivery transfer, reference locking, retries and persistence."""
import os,sys,tempfile,base64,json,shutil
from pathlib import Path
from unittest.mock import patch
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
out=root/".test-output/natural"
out.mkdir(exist_ok=True,parents=True)
with tempfile.TemporaryDirectory() as home:
    os.environ.update(STORY_READER_HOME=home,STORY_SPINDLE_DATA=home)
    import natural,identity,production,performance,quality,designer,regional,studio_dialogue,reader
    from clone_audio import samples
    from accents import wav_bytes
    import numpy as np
    prod=production.Production(lambda text,voice,speed:reader.render(regional.synth(),text,voice,speed))
    text="The rain had stopped. I could see the little red boat at the far end of the harbour."
    george=root/"native/collection/bm_george.wav"
    isabella=root/"native/collection/bf_isabella.wav"
    def vd(op,**args):return prod.handle(dict(op="vd."+op,**args))
    def invalid(fn,*args,**kw):
        try:fn(*args,**kw)
        except ValueError:return
        raise AssertionError(fn)
    try:
        data=dict(media=base64.b64encode(isabella.read_bytes()).decode(),purpose="delivery",text=text)
        invalid(vd,"ingest",**data)
        got=vd("ingest",**data,authorized=True)
        assert not list(designer.DRAFTS.iterdir()) and not (prod.folder/"source.wav").exists()
        guide=got["guide"]
        assert len(guide["rows"])==18 and guide["rows"][3][3]>180
        for bad in ({"strength":-1},{"retries":3},{"values":{"pitch":True}},{"guide":dict(guide,rows=[[0,0,0,0]])}):
            invalid(natural.checked,bad)
        tone=identity.fingerprint(george)
        assert len(tone["tone"])==256 and tone["hz"] and identity.fingerprint(george)==tone
        n=dict(guide=guide,amount=70,lock=True,strength=82,threshold=70,values=dict(pitch=65,rhythm=62,articulation=58))
        p=performance.checked(dict(natural=n))
        vd("performance",action="save",performance=p,name="From Isabella")
        assert vd("performance",action="list")["items"][0]["performance"]==p
        for name,opts in [("source",{}),("transfer",p)]:
            target=out/(name+".wav")
            shutil.copyfile(george,target)
            performance.apply(target,text,opts)
            print(name,identity.assess(target,text,george,p["natural"],base=tone),flush=True)
        assert (out/"source.wav").read_bytes()!=(out/"transfer.wav").read_bytes()
        for key in natural.AXES:
            change=performance.checked(dict(natural=dict(values={key:100})))
            assert performance.direction(change,text)!=performance.direction(performance.checked({}),text)
        q=dict(voice="bm_george",text=text,engine="kokoro",performance=p)
        result=prod.handle(dict(op="monitor",accentCheck=True,**q))
        assert "sounds" in result["monitor"] and result["monitor"]["similarity"]>.48
        assert prod.render(q)==prod.render(q)
        assert prod.render(dict(q,variant=1))!=prod.render(q)
        saved=vd("collect",key="bm_george",name="George")["id"]
        actor=studio_dialogue.from_accent({},"bm_george",out)["profile"]
        actor.pop("transfer")
        actor.update(text=text,notes="",performance=p)
        take=vd("render",profile=actor,reference=saved,count=1)["takes"][0]
        saved_take=vd("save",id=take["id"],name="George locked")["id"]
        recipe=studio_dialogue.pack(saved_take)["recipe"]
        result=studio_dialogue.speak(dict(recipe=recipe,text=text,amount=100,timing="saved"),prod.folder)
        assert "Voice similarity" in result["summary"]
        assert len(samples(prod.folder/"performance.wav"))>2*24000
        print("Locked Studio dialogue with the captured delivery passed.",flush=True)
        chosen=prod.folder/"choose.wav"
        def make(i):
            chosen.write_bytes((isabella if i==0 else george).read_bytes())
            return chosen
        trial=performance.checked(dict(natural=dict(lock=True,threshold=85,retries=2)))
        selected,report=identity.choose(make,text,trial,george)
        assert report["attempts"]==2 and selected.read_bytes()==george.read_bytes(),report
        print("Delivery, ten controls, fingerprint, passage cache and bounded retry passed.",flush=True)
        if "--real" in sys.argv:
            ref=vd("ingest",authorized=True,media=base64.b64encode(george.read_bytes()).decode())
            cleaned=vd("prepare",id=ref["id"],start=0,end=ref["duration"],cleanup=0)
            key=vd("family",id=cleaned["id"],name="George",advanced=True)["id"]
            profile=studio_dialogue.from_accent({},"bm_george",out)["profile"]
            profile.pop("transfer")
            profile.update(text=text,notes="",clone=dict(extras=[],transcript=""),performance=p)
            batch=vd("render",profile=profile,count=2,reference=key,monitor=True)
            for i,t in enumerate(batch["takes"]):
                print("Take",i+1,t["summary"],flush=True)
                (out/f"take{i+1}.wav").write_bytes(vd("preview",id=t["id"],draft=True))
            assert sum(bool(t.get("recommended")) for t in batch["takes"])==1
            print("Real local VoxCPM2 auditions passed.")
    finally:prod.close()
