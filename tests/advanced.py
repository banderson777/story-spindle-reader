"""Disposable local voice families. No production library writes."""
import base64,os,sys,tempfile,json
from pathlib import Path
from unittest.mock import patch
import numpy as np

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
with tempfile.TemporaryDirectory() as home:
    os.environ["STORY_READER_HOME"]=home
    os.environ["STORY_SPINDLE_DATA"]=home
    import designer as d,production,advanced_clone as adv,studio_dialogue as studio,quality
    from clone_audio import samples,RATE
    prod=production.Production(None)
    def call(op,**kw):return prod.handle(dict(op="vd."+op,**kw))
    def invalid(fn,*args,**kw):
        try:fn(*args,**kw)
        except ValueError:return
        raise AssertionError(fn)
    def family(name,path):
        item=call("ingest",media=base64.b64encode(path.read_bytes()).decode(),authorized=True)
        clip=call("prepare",id=item["id"],start=0,end=min(10,item["duration"]),cleanup=0,trim=False,normalize=False)
        return call("family",name=name,id=clip["id"],advanced=True)["id"]
    try:
        g=root/"native/collection/bm_george.wav"
        i=root/"native/collection/bf_isabella.wav"
        y=samples(g)
        x=np.r_[np.ones(5*RATE),np.zeros(15*RATE),y,np.zeros(3*RATE)]
        best=adv.best_span(x)
        assert best["start"]>=19 and best["active"]>2 and not best["damaged"],best
        assert adv.best_span(y[:2*RATE])["end"]==2
        key=family("George",g)
        copy=family("Copy",g)
        support=family("Also George",root/"docs/george-v1.6.wav")
        other=family("Isabella",i)
        config=dict(transcript="The rain had stopped. I could see the little red boat at the far end of the harbour.",extras=[support,copy,other])
        for bad in (dict(extras=[key,key]),dict(extras=["../outside"]),dict(transcript=23),dict(transcript="a"*501),dict(extras=["a"*32]*4)):
            invalid(adv.settings,bad)
        invalid(adv.reference,prod.folder,key,dict(extras=[key]))
        combined,notes=adv.reference(prod.folder,key,config)
        print(best,notes,flush=True)
        assert "included" in notes[0] and "identical" in notes[1] and "weak" in notes[2],notes
        assert len(y)<len(samples(combined))<=15*RATE
        # Four distinct takes of one voice exercise the 15-second budget.
        more=[family("Bench "+mode,root/".test-output/clone_bench"/("bm_george-"+mode+".wav"))
              for mode in ("classic","guided") if (root/".test-output/clone_bench"/("bm_george-"+mode+".wav")).is_file()]
        if len(more)==2:
            four,feedback=adv.reference(prod.folder,key,dict(extras=[support,*more]))
            assert len(feedback)==3 and all("included" in message for message in feedback)
            assert len(y)<len(samples(four))<=15*RATE
        with patch.object(adv,"similarity",side_effect=RuntimeError):
            original,feedback=adv.reference(prod.folder,key,dict(extras=[support]))
            assert original.stem==key and "unavailable" in feedback[0]
        assert call("preview",id=key)==g.read_bytes() or np.array_equal(samples(adv.imported(key)[0]),y)
        p=dict(preset="Neutral",gender="Unspecified",accent="Unspecified",strength="Natural",notes="",quality="fidelity",
               text="We reached the station just before the last train left for London.",clone=config,
               transform=dict(ageEnabled=False,identity=75,amount=100,preserveAccent=100,freedom=100),
               values={t[0]:50 for t in d.TRAITS})
        p["values"].update(pitch=55,pace=48)
        calls=[]
        def record(self,text,hint,seed,ref,**kw):
            calls.append((ref,kw))
            return g
        with patch.object(production.Production,"perform",record):
            result=call("render",reference=key,profile=p,count=2,classic=True,compare=True,monitor=True)
            assert not calls[0][1] and calls[1][1]["prompt"].stem==key
            assert sum(bool(t.get("recommended")) for t in result["takes"])==1
            saved=call("save",id=result["takes"][0]["id"],name="Guided")["id"]
            old=call("save",id=result["baseline"]["id"],name="Classic")["id"]
            assert "clone" not in call("load",id=old)["profile"]
            assert call("load",id=saved)["profile"]["clone"]==config
            invalid(adv.imported,saved)
            prod.handle(dict(op="voices"))
            req=dict(voice="custom-"+saved,text="A second sentence.",speed=.94)
            first=prod.render(req)
            assert first.startswith(b"RIFF") and calls[-1][0]==combined and calls[-1][1]["transcript"]==config["transcript"]
            assert prod.render(req)==first and len(calls)==4
            pack=studio.pack(saved)
            assert pack["recipe"]=={"advanced":saved} and "transcript" not in json.dumps(pack)
            studio.clone(dict(advanced=saved,text="It was a quiet evening. "*13,speed=1.08),prod.folder)
            assert len(calls)==6 and calls[-1][1]["prompt"].stem==key
            assert 1.75*len(y)<len(samples(prod.folder/"acted.wav"))<2*len(y)  # two sections at 1.08×
            # Keep audition metadata and source authorization independent.
            meta=d.read_meta(adv.imported(key)[0])
            d.write_meta(adv.imported(key)[0],dict(meta,authorized=False))
            invalid(prod.render,req)
            invalid(studio.pack,saved)
        print("Advanced reference, guided reuse, recommendation, comparison, cache, authorization and Studio round-trip passed.")
    finally:prod.close()
