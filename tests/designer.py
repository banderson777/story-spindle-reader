"""Check the 24 controls, audition audio, profile recall and native library sharing."""
import io
import json
import os
from pathlib import Path
import sys
import uuid
import wave

root=Path(__file__).resolve().parents[1]
out=root/".test-output"/"designer"
out.mkdir(parents=True,exist_ok=True)
os.environ["STORY_READER_HOME"]=str(out)
sys.path.insert(0,str(root/"native"))
from production import Production,library
import designer as d

config=d.CONFIG
assert len(d.TRAITS)==24 and len(set(t[0] for t in d.TRAITS))==24
def preset(row):
    name,gender,accent,*nums=row
    assert len(nums)==24
    return d.profile(dict(gender=gender,accent=accent,strength="Natural",notes="",
                          values={t[0]:n for t,n in zip(d.TRAITS,nums)},
                          text="The harbour lights were fading. We had just enough time to turn back."))
for row in config["presets"]:
    p=preset(row)
    assert d.direction(p)
neutral=d.direction(p)
for k in p["values"]:
    assert d.direction({**p,"values":{**p["values"],k:1}})!=neutral
for bad in ["../outside",None,"invalid", "f"*33]:
    try:d.path_for(out,bad)
    except ValueError:pass
    else:raise AssertionError("Invalid voice ID allowed")
prod=Production(None)
try:
    for op in ("export","vd.delete","render","save","clear"):
        try:d.handle(prod,{"op":op})
        except ValueError:pass
        else:raise AssertionError("invalid operation allowed")
    p=preset(config["presets"][1])
    for k in p["values"]:
        for n in (-1,121):
            try:d.profile({**p,"values":{**p["values"],k:n}})
            except ValueError:pass
            else:raise AssertionError("invalid control value")
    print("Profiles, 24 control mappings, validation and operation limits passed.",flush=True)
    if "--render" in sys.argv:
        samples=prod.handle({"op":"vd.render","profile":p,"count":3})["takes"]
        assert len(samples)==3
        audios=[]
        for i,sample in enumerate(samples):
            data=prod.handle({"op":"vd.preview","draft":True,"id":sample["id"]})
            with wave.open(io.BytesIO(data)) as wav:
                assert wav.getframerate()==24000 and wav.getnchannels()==1
                assert wav.getnframes()>6000 and any(wav.readframes(wav.getnframes()))
            (out/f"captain-{i+1}.wav").write_bytes(data)
            audios.append(data)
        assert len(set(audios))==3
        v=prod.handle({"op":"vd.save","id":samples[1]["id"],"name":"The captain"})
        assert prod.handle({"op":"vd.load","id":v["id"]})["profile"]==p
        assert prod.handle({"op":"vd.preview","id":v["id"]})==audios[1]
        assert library()["custom-"+v["id"]][1].read_bytes()==audios[1]
        print("Three distinct takes, selected WAV, saved profile and shared library passed.",flush=True)
finally:prod.close()
