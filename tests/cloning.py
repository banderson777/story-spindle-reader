"""Use synthetic fixtures and a disposable library. Pass --render to run VoxCPM2."""
import base64
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import wave

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
out=root/".test-output"/"cloning"
out.mkdir(parents=True,exist_ok=True)
home=Path(tempfile.mkdtemp(dir=out))
os.environ["STORY_READER_HOME"]=str(home)
import designer as d
import production
prod=production.Production(None)
def call(op,**fields):
    return prod.handle({"op":"vd."+op,**fields})
def fail(op,**fields):
    try:call(op,**fields)
    except ValueError:return
    raise AssertionError(op)
def media(path):
    return base64.b64encode(path.read_bytes()).decode()
fixture=root/"docs"/"gentle-storyteller.wav"
try:
    fail("ingest",media=media(fixture))
    fail("ingest",authorized=True,media="bad data")
    fail("ingest",authorized=True,media="YQ==")
    for ext in ("mp3","m4a","flac","ogg","mp4","webm","wav"):
        target=home/("media."+ext)
        video=["-f","lavfi","-i","color=c=gray:s=96x96:r=5","-shortest"] if ext=="mp4" else []
        subprocess.run(["ffmpeg","-nostdin","-v","error","-i",str(fixture),*video,str(target)],check=True)
        source=call("ingest",media=media(target),authorized=True)
        assert source["duration"]>2 and source["active"]>1
        print(ext,source["duration"],flush=True)
    sid=source["id"]
    fail("save",id=sid,name="No")
    fail("family",id=sid,name="No")
    for start,end in [(-1,3),(0,100),(1,1.1)]:
        fail("prepare",id=sid,start=start,end=end,cleanup=50)
    clip=call("prepare",id=sid,start=.05,end=source["duration"],cleanup=30,trim=True,normalize=True)
    fail("save",id=clip["id"],name="No")
    family=call("family",id=clip["id"],name="Willow")
    fid=family["id"]
    assert call("preview",id=fid,original=True)==call("preview",id=sid,draft=True)
    assert call("preview",id=fid)==call("preview",id=clip["id"],draft=True)
    assert call("preview",id=fid)!=call("preview",id=fid,original=True)
    assert call("list")["voices"][0]["imported"]
    assert "custom-"+fid in production.library()
    p=dict(preset="Neutral",gender="Unspecified",accent="Unspecified",strength="Natural",notes="",
           text="By the time we reached the river, the last boat had gone.",
           transform=dict(ageEnabled=False,identity=70,amount=100,preserveAccent=100,freedom=100),
           values={t[0]:50 for t in d.TRAITS})
    assert not d.transform(p)[0]
    for key in p["values"]:
        changed={**p,"values":{**p["values"],key:85},"transform":{**p["transform"],"ageEnabled":key=="age"}}
        assert d.transform(changed)[0]
    p["values"].update(age=78,pace=35,pitch=24,gravel=92,warmth=87)
    p["transform"].update(ageEnabled=True,identity=35)
    assert d.transform({**p,"transform":{**p["transform"],"amount":0}})==("","anull")
    fail("render",profile=p,count=1)
    fail("render",profile={**p,"transform":{**p["transform"],"identity":101}},reference=fid,count=1)
    print("Import, validation, reference preservation and transformations passed.",flush=True)
    if "--render" in sys.argv:
        result=call("render",profile=p,reference=fid,count=3,compare=True)
        assert len(result["takes"])==3
        audio=set()
        for i,take in enumerate([result["baseline"],*result["takes"]]):
            saved=call("save",id=take["id"],name="Willow "+str(i))
            buf=call("preview",id=saved["id"])
            audio.add(buf)
            (out/f"clone-{i}.wav").write_bytes(buf)
            if i: assert call("load",id=saved["id"])==dict(profile=p,reference=fid)
        assert len(audio)==4
        assert {v["family"] for v in call("list")["voices"]}=={fid}
        assert call("preview",id=fid,original=True)==call("preview",id=sid,draft=True)
        print("Real baseline, three unique variants and family recall passed.")
finally:
    prod.close()
