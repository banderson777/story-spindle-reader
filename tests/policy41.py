"""Isolated test documents, simulated licensed bridge and test PCM. Never modifies real grants."""
import io
import json
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch, Mock
import wave

sys.path.insert(0,str(Path("native").resolve()))
import rights41 as r
import manager41 as m
import training41 as training
import library40 as lib


def blocked(fn,*args):
    try:fn(*args)
    except ValueError:return
    raise AssertionError(f"Unexpected permission for {fn}")


def tone(rate=22050):
    buf=io.BytesIO()
    with wave.open(buf,"wb") as f:
        f.setparams((1,2,rate,0,"NONE",""))
        f.writeframes(b"\x00\x10\x00\xf0"*rate)
    return buf.getvalue()


def evidence(key):
    folder=r.review_dir(key)
    folder.mkdir(parents=True,exist_ok=True)
    for name in ("licence","performer","sources","training"):
        (folder/(name+".pdf")).write_bytes(b"%PDF-TEST-ONLY-"+name.encode())


def grant(key,scopes,expiry="2099-03-01",confirmed=True):
    return m.approve(key,scopes,"test-only","test edition","example credit",expiry,confirmed)


with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp)
    os.environ.update(STORY_READER_HOME=tmp,STORY_READER_EXPORTS=tmp)
    import output28 as out
    r.ROOT=root/"sandbox"
    assert lib.rights is r and out.library40 is lib
    assert len(r.voices())==40
    assert [r.identity(f"south{i:02}")[1] for i in range(1,29)]==list(range(28))
    with patch.object(r,"PIN","bad"):
        blocked(r.registry)
    blocked(r.identity,"../northern")
    blocked(r.permission,"northern","training")
    blocked(r.permission,"south28","publication")
    blocked(r.permission,"rs-alfie","private")
    blocked(lib.authorize,"joe","commercial",False)
    blocked(training.capture,"studio-male","Test.",True)
    blocked(training.prepare,"northern")
    assert not any(row["ready"] for row in r.catalogue()["voices"].values())
    commercial=["private","commercial"]
    publish=commercial+["publication"]
    blocked(grant,"northern",publish)
    evidence("northern")
    evidence("south01")
    blocked(grant,"northern",publish,"2001-01-01")
    blocked(grant,"northern",publish,"2099-03-01",False)
    blocked(grant,"northern",["training"])
    blocked(grant,"northern",["private","publication"])
    blocked(grant,"northern",publish)  # missing installed model
    with patch.object(r,"asset_hashes",return_value=["test-digest"]):
        grant("northern",publish)
        blocked(r.permission,"northern","commercial",True)
        g=r.review_dir("northern")/"grant.json"
        row=r.unseal(g)
        g.write_text(json.dumps({**row,"rights":publish+["direction"]}))
        blocked(r.permission,"northern")
        g.write_text(r.sealed({**row,"expiry":"2000-01-01"}))
        blocked(r.permission,"northern")
        grant("northern",publish)
        (g.parent/"sources.pdf").write_bytes(b"%PDF-altered")
        blocked(r.permission,"northern")
        evidence("northern")
        start=dict(op="start28",source="piper40",key=out.token(out.destination()),approved=True,
                   name="exercise",format="wav",scope41="publication",cast41=["northern","south01"],
                   reviewed41=True,directed41=False)
        blocked(out.Writer,start)
        grant("south01",commercial)
        blocked(out.Writer,start)
        blocked(out.Writer,dict(start,cast41=[]))
        blocked(out.Writer,dict(start,reviewed41=False))
        blocked(out.Writer,dict(start,cast41=["northern","mike"]))
        grant("south01",publish)
        blocked(out.Writer,dict(start,directed41=True))
        part=dict(op="part28",index=0,voice="northern",text="A quiet afternoon.",cue="Original",speed=1)
        with patch.object(lib,"render",return_value=tone()):
            for use in ("commercial","publication","revoke"):
                w=out.Writer(dict(start,scope41="commercial" if use=="commercial" else "publication"))
                try:
                    blocked(w.append,dict(part,voice="south02"),None)
                    blocked(w.append,dict(part,cue="Anger"),None)
                    w.append(part,None)
                    w.append(dict(part,index=1,voice="south01"),None)
                    end=dict(op="finish28",count=2)
                    if use=="revoke":
                        m.suspend("south01")
                        blocked(w.finish,end)
                        blocked(r.permission,"south01")
                        assert len(list(root.glob("*.wav")))==2
                    else:
                        saved=w.finish(end)
                        report=Path(saved["credits"]).read_text("utf8")
                        assert all(x in report for x in (use,"Northern","Southern","example credit","CC BY-SA"))
                        assert "afternoon" not in report and "performer.pdf" not in report
                finally:w.close()
    # Only synthetic, inert fixtures. The bridge never runs.
    key="rs-alfie"
    evidence(key)
    for path in r.assets(key):
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(b"inert fixture")
    grant(key,publish+["direction"])
    req=dict(op="speak40",voice=key,approved=True,privateOnly=True,text="<tag> & one",speed=1,cue="Joy")
    with patch.object(r.subprocess,"run",return_value=Mock(stdout=tone())) as run:
        assert lib.render(req)==tone()
        payload=json.loads(run.call_args.kwargs["input"])
        assert payload["offline"] and "&lt;tag&gt; &amp;" in payload["text"] and "prosody" in payload["text"]
        lib.render(dict(req,cue="Original"))
        assert json.loads(run.call_args.kwargs["input"])["text"]==req["text"]
        r.assets(key)[1].write_bytes(b"replacement")
        blocked(lib.render,req)
        assert run.call_count==2
    key="studio-female"
    evidence(key)
    grant(key,["training"])
    blocked(r.permission,key,"private")
    blocked(training.prepare,key)
    blocked(training.capture,key,"Bad|text",True)
    blocked(training.capture,key,"test",False)
    with patch.object(training.microphone,"record",side_effect=lambda p,parent:p.write_bytes(tone(24000))):
        assert training.capture(key,"Example test line.",True)==2
    assert training.prepare(key)==1
    folder=training.project(key)
    assert "ckpt" not in (folder/"piper-arguments.json").read_text()
    training.verify_dataset(key)
    for p in r.assets(key)[:2]:
        p.parent.mkdir(exist_ok=True)
        p.write_bytes(b"inert fixture")
    grant(key,publish+["training"])
    assert r.policy(key)["ready"]
    (folder/"metadata.csv").write_text("modified")
    blocked(training.verify_dataset,key)
    blocked(r.permission,key)
    next((folder/"captures").glob("*.wav")).write_bytes(b"replaced")
    blocked(training.prepare,key)
    m.suspend(key)
    blocked(training.capture,key,"Another test.",True)
    assert "suspended" in (r.ROOT/"history.jsonl").read_text()
print("4.1 policy passed: isolated grants, expiry, cast, suspension, credits, bridge protocol and live-capture preparation.")
