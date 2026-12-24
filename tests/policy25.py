"""Isolated policy regression. All audio here is a mathematical tone."""
import json, os, sys, tempfile, wave
from pathlib import Path
from unittest.mock import patch
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"native"))

def denied(fn,*args):
    try:fn(*args)
    except ValueError:return
    raise AssertionError("Expected the request to be blocked")

def tone(path):
    t=np.arange(24000*4)/24000
    v=np.sin(2*np.pi*173*t)*.45*(np.sin(t*7)**2)
    with wave.open(str(path),"wb") as wav:
        wav.setparams((1,2,24000,0,"NONE",""))
        wav.writeframes((v*32767).astype("<i2").tobytes())

with tempfile.TemporaryDirectory() as base:
    os.environ.update(STORY_READER_HOME=base,STORY_SPINDLE_DATA=base)
    import designer as d, advanced_clone, microphone, rights, production, critic, academy, performance
    prod=production.Production(None)
    d.expire()
    def send(op,**args):return prod.handle(dict(op="vd."+op,**args))
    raw={"authorized":True,"media":"AQID"}
    for action in ("file","clone","source","basis","live","unknown",None):
        denied(lambda:send("ingest",purpose=action,**raw))
    denied(lambda:send("ingest",**raw))
    denied(lambda:send("ingest",authorized=True,purpose="live",origin=rights.LIVE))
    denied(lambda:send("ingest",authorized=False,purpose="live"))
    assert not list(d.DRAFTS.iterdir())
    assert microphone.inputs('"Physical Mic" (audio)\n"Virtual input" (audio)\n"Stereo Mix" (audio)\n"cam" (video)')==["Physical Mic"]
    with patch.object(microphone,"record",tone):
        src=send("ingest",purpose="live",authorized=True)
    def prepare(key):
        return send("prepare",id=key,start=0,end=3,cleanup=0,normalize=False,trim=False)
    clip=prepare(src["id"])
    key=send("family",id=clip["id"],name="Test")["id"]
    source=advanced_clone.imported(key)[0]
    assert rights.studio_source(source)==source
    old=d.LIBRARY/("e"*32+".wav")
    tone(old);d.write_meta(old,dict(name="Old",kind="import",authorized=True))
    denied(advanced_clone.imported,old.stem)
    denied(rights.studio_source,old)
    denied(advanced_clone.material,key,dict(extras=[old.stem]))
    child=d.LIBRARY/("d"*32+".wav")
    tone(child);d.write_meta(child,dict(name="Child",kind="take",reference=old.stem))
    denied(d.path_for,d.LIBRARY,child.stem)
    assert [v["id"] for v in d.catalogue()]==[key]
    assert list(production.library())==["custom-"+key]
    old_draft=d.DRAFTS/old.name
    tone(old_draft)
    for kind in ("source","accent-source","prepared"):
        d.write_meta(old_draft,dict(kind=kind,authorized=True))
        denied(prepare,old.stem)
        denied(lambda:send("family",id=old.stem,name="Test"))
    with source.open("ab") as fp:fp.write(b"changed")
    denied(advanced_clone.imported,key)
    denied(rights.studio_source,source)
    assert not d.catalogue()
    grant=dict.fromkeys(academy.REQUIRED,True)
    grant.update(holder="Synthetic",performer="Simulator",agreement="Test",source="Own performance",proof="a"*64,until="2099-01-01")
    academy.check_grant(grant)
    for value in ("Basis Global Emotions","basis-ai/basis-global-emotions","Basis","BASIS DATA LICENSE"):
        denied(academy.check_grant,dict(grant,holder=value))
    denied(academy.check_grant,dict(grant,source="Licensed collection"))
    with academy.database() as db:
        db.execute("INSERT INTO grants VALUES ('prior',?,'active')",(json.dumps(dict(grant,holder="Basis")),))
        db.execute("INSERT INTO clips VALUES ('old','prior','{}',1,'dummy')")
        db.execute("INSERT INTO versions VALUES ('model',?)",(json.dumps({"ids":["old"]}),))
        academy.select(db,"model")
    state=academy.library({"operation":"list"})
    assert not state["selected"] and not state["clips"] and not state["versions"]
    assert state["grants"][0]["state"]=="blocked"
    denied(academy.validate,"model")
    denied(academy.library,dict(operation="restore",id="model"))
    assert academy.library(dict(operation="revoke",id="prior",confirm=True))["grants"][0]["state"]=="revoked"
    import studio_dialogue
    denied(studio_dialogue.from_accent,{},"clone",prod.folder)
    denied(studio_dialogue.from_accent,{},"clone",prod.folder,old.stem)
    denied(studio_dialogue.speak,dict(text="a",recipe=dict(version=1,target={"tone":[0]*256})),prod.folder)
    req=dict(performance=performance.checked({}),text="a b c d e f g")
    report=dict(quality=87,retry=False,peak=-4,clipped=False,warnings=[],match=None)
    r=critic.review(old,req,report)
    critic.motion_review(old,req,r)
    assert len(r["motion25"])==8 and r["motion25"]["Voice"] is None
    json.dumps(r,allow_nan=False)
    prod.temp.cleanup()
print("Passed live-only policy, capture and family lifecycle, blocked re-use, Basis exclusion and acoustic checks.")
