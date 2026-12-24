"""Offline checks for the 1.3 voice collection, dialect profiles and legacy directions."""
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import wave

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
with tempfile.TemporaryDirectory() as home:
    os.environ["STORY_READER_HOME"]=home
    import designer as d
    import production,profiling,reader
    cfg=d.CONFIG
    assert len(reader.VOICES)==len(set(reader.VOICES))==28
    assert sum(k.startswith("a") for k in reader.VOICES)==20
    assert len(cfg["languages"])==30
    assert len(cfg["accents"])==len(set(cfg["accents"]))==79
    assert [x for group in cfg["accentGroups"].values() for x in group]+["Unspecified"]==cfg["accents"]
    assert all(row[3] in cfg["accents"] for row in cfg["collection"])
    assert len(cfg["accentControls"])==6 and len(cfg["traits"])==24
    p=dict(preset="Neutral",gender="Unspecified",accent="Irish",strength="Natural",text="We are almost home.",
           notes="",values={t[0]:50 for t in d.TRAITS})
    assert d.profile(p)==p and "natural Irish accent" in d.direction(p)
    dialect=dict(language="English",secondary="Boston",mix=30,**{k:initial for k,_,_,_,initial in cfg["accentControls"]})
    p=d.profile({**p,"dialect":dialect})
    original=d.direction(p)
    assert "Irish 70% and Boston 30%" in original
    for k,*_ in cfg["accentControls"]:
        for v in [0,100]:
            alt=d.profile({**p,"dialect":{**dialect,k:v}})
            assert d.direction(alt)!=original
    for changes in [{"secondary":"Neverland"},{"language":"Unknown"},{"mix":101},{"rhoticity":-1},{"strength":False}]:
        try:d.profile({**p,"dialect":{**dialect,**changes}})
        except ValueError:pass
        else:raise AssertionError("bad accent option accepted")
    p["transform"]=dict(amount=100,identity=35,freedom=100,ageEnabled=False,preserveAccent=100)
    assert d.transform(p,p["values"])==("","anull")
    p["transform"]["preserveAccent"]=0
    assert "Boston" in d.transform(p)[0]
    p["dialect"]["language"]="French"
    assert "speak in French" in d.transform(p)[0]
    p["transform"]["amount"]=0
    assert d.transform(p)==("","anull")
    suggestion=dict(primary="Irish",secondary="Boston",intensity=75,confidence="Medium")
    assert profiling.accent_suggestion(suggestion)==suggestion
    matching=profiling.samples(d.COLLECTION/"maeve.wav")
    hint=profiling.casting_hint([matching],None)
    assert hint["primary"]=="Irish" and hint["basis"]=="Exact collection match"
    influenced=profiling.casting_hint([matching*.8],suggestion)
    assert influenced["confidence"]=="Low" and influenced["secondary"]=="Boston"
    assert profiling.casting_hint([matching*.8],dict(suggestion,primary="American"))["basis"]=="Closest library sound"
    for val in [None,{},dict(suggestion,primary="Unspecified"),dict(suggestion,intensity=200),dict(suggestion,confidence="Undetermined")]:
        assert profiling.accent_suggestion(val) is None
    prod=production.Production(None)
    try:
        for code in [*reader.VOICES,*d.CHARACTERS]:
            buf=prod.handle(dict(op="vd.sample",key=code))
            with wave.open(io.BytesIO(buf)) as w:
                assert w.getframerate()==24000 and w.getsampwidth()==2 and w.getnchannels()==1
                assert 2<w.getnframes()/24000<15 and any(w.readframes(w.getnframes()))
            saved=prod.handle(dict(op="vd.collect",key=code,name=code))
            assert buf==prod.handle(dict(op="vd.preview",id=saved["id"]))
        assert len(prod.handle({"op":"vd.list"})["voices"])==40
        assert len([k for k in production.library() if k.startswith("custom-")])==40
        for bad in ["../outside",None,[], "maeve.wav","missing"]:
            try:prod.handle(dict(op="vd.sample",key=bad))
            except ValueError:pass
            else:raise AssertionError("invalid key")
    finally:prod.close()
    print("40 local voices, preview/import integrity, 6 accent sliders, blends, suggestions, legacy and validation passed.")
    if "--ai" in sys.argv:
        for key in ["af_heart","tess","tara"]:
            clip=profiling.samples(d.COLLECTION/(key+".wav"))
            response=profiling.listen([clip],d.TRAITS)
            print(key,response.get("accent"),flush=True)
