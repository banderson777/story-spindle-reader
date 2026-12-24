"""All samples and authorisations are synthetic and exist only inside a disposable test home."""
import os,sys,tempfile,base64,hashlib,io,wave
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,"native")
with tempfile.TemporaryDirectory() as root:
    os.environ.update(STORY_READER_HOME=root,STORY_SPINDLE_DATA=root,STORY_READER_EXPORTS=root)
    import production,reader,regional,academy,technique as t
    p=production.Production(lambda text,voice,speed:reader.render(regional.synth(),text,voice,speed))
    def call(op,**values):return p.handle(dict(op="vd.performance",action="academy",operation=op,**values))
    def blocked(fn):
        try:fn()
        except ValueError:return
        raise AssertionError("Should have been blocked")
    def registration(i):
        return dict(holder="Test only",performer="Synthetic "+str(i),agreement="TEST "+str(i),source="Own performance",
          proof=hashlib.sha256(str(i).encode()).hexdigest(),until="2099-01-01",**dict.fromkeys(academy.REQUIRED,True))
    try:
        assert not call("list")["selected"]
        curriculum=call("curriculum")["scripts"]
        assert len(curriculum)==80 and sum(len(r["briefs"]) for r in curriculum)==800
        assert sum(r["reserved"] for r in curriculum)==16
        for key in academy.REQUIRED:blocked(lambda:call("register",**dict(registration(1),**{key:False})))
        blocked(lambda:call("register",**dict(registration(1),until="2020-01-01")))
        ids=[call("register",**registration(i))["grants"][0]["id"] for i in (1,2)]
        labels=dict(style=t.STYLES[0],surface="fear",hidden="anger",strength=60)
        script=["The gardener hid behind the empty shed.","We should have left for home by now.",
                "You could see the distant lights below us.","He had packed everything but the window key."]
        inputs=[]
        out=Path(".test-output/academy")
        out.mkdir(exist_ok=True,parents=True)
        for i,line in enumerate(script):
            media=p.standard(line,"bf_isabella" if i<2 else "bf_emma",1)
            (out/f"test{i}.wav").write_bytes(media)
            req=dict(op="vd.ingest",purpose="academy",authorized=True,cleared=True,permission=ids[i//2],
                     media=base64.b64encode(media).decode(),name=f"Test {i}",**labels)
            if not i:
                blocked(lambda:p.handle(dict(req,cleared=False)))
                blocked(lambda:p.handle(dict(req,permission="missing")))
            p.handle(req)
            assert not (p.folder/"source.wav").exists()
            blocked(lambda:p.handle(req))
            key=call("list")["clips"][0]["id"]
            r=call("view",id=key)
            assert len(r["features"])==50 and "imprint" not in r
            if i==0:
                reserved=next(row["text"] for row in curriculum if row["reserved"])
                blocked(lambda:call("approve",id=key,text=reserved,reviewed=True,**labels))
                blocked(lambda:call("approve",id=key,text=line,reviewed=False,**labels))
            blocked(lambda:call("train",confirm=True)) if i<2 else None
            call("approve",id=key,text=line,reviewed=True,holdout=i==3,**labels)
            inputs.append(key)
        stream=io.BytesIO()
        with wave.open(stream,"wb") as f:
            f.setparams((1,2,24000,0,"NONE",""))
            f.writeframes((out/"test0.wav").read_bytes()[44:]+bytes(36000)+(out/"test2.wav").read_bytes()[44:])
        result=p.handle(dict(req,media=base64.b64encode(stream.getvalue()).decode(),split=True))
        assert result["count"]>=2
        print("Split recording",result,flush=True)
        for part in call("list")["clips"]:
            if not part["approved"]:call("remove",id=part["id"],confirm=True)
        state=call("train",confirm=True)
        model=state["selected"]
        assert state["versions"][0]["validation"]==1 and state["versions"][0]["training"]==3
        spec=dict(id=model,role="demo",turn=1,preferences=True,**labels)
        original=dict(op="render",voice="bm_george",engine="kokoro",text="I could hear them on the other side of the door.")
        req=dict(original,learning=spec)
        first=p.handle(original)
        trained=p.handle(req)
        assert trained!=first and trained==p.handle(req)
        report=p.handle(dict(req,op="monitor",critique=True))["monitor"]["critic"]
        print("Fit",report["technique"],flush=True)
        assert len(report["technique"])==5
        if "--vox" in sys.argv:
            vox=p.handle(dict(req,engine="vox"))
            (out/"vox.wav").write_bytes(vox)
            print("Offline expressive render",len(vox),flush=True)
        with patch("technique.similarity",return_value=.96):
            blocked(lambda:p.handle(dict(req,variant=7)))
        nextid=call("feedback",choice="Too mechanical",target="demo",scope="role",id=model,metrics=report["technique"])["selected"]
        assert nextid!=model
        blocked(lambda:p.handle(req))
        assert p.handle(dict(req,learning=dict(spec,id=nextid)))!=trained
        rated=p.handle(dict(req,op="monitor",critique=True,learning=dict(spec,id=nextid)))["monitor"]["critic"]
        assert rated["preferenceAdjustment"]<0
        call("restore",id=model)
        assert trained==p.handle(req)
        call("trial",id=model,baseline="v2.3",winner="learned")
        p.handle(dict(op="begin"));p.handle(dict(req,op="append"))
        rebuilt=call("revoke",id=ids[1],confirm=True)
        assert len(rebuilt["clips"])==2 and rebuilt["selected"] and len(rebuilt["versions"])==1
        blocked(lambda:p.handle(dict(op="finish",title="Test")))
        blocked(lambda:call("restore",id=nextid))
        blocked(lambda:p.handle(req))
        assert not list(production.CACHE.glob("learned-*"))
        with patch("academy.today",return_value="2100-01-01"):
            assert not call("list")["selected"]
        assert not call("list")["clips"]
        assert p.handle(original)==first
        print("Permissions, transcription, duplicate rejection, model, guard, critic, feedback, rollback, revocation and expiry passed.")
    finally:p.close()
