"""Local quality regressions, real George and Isabella, isolated library and export."""
import io
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch
import wave

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
with tempfile.TemporaryDirectory() as home:
    os.environ.update(STORY_READER_HOME=home,STORY_READER_EXPORTS=home)
    import numpy as np
    import accents,designer as d,production,reader,regional,studio_dialogue as studio

    out=root/".test-output"/"quality"
    out.mkdir(exist_ok=True,parents=True)
    text="At half past four, we parked the car beside the old stone bridge."
    accent=dict(format=accents.FORMAT,primary="Irish",region="Ireland",name="West coast",
                values=dict(dict.fromkeys(accents.KEYS,50),strength=100),phones={"start":"aɹ","goat":"oː"})
    p=studio.from_accent(accent,"bm_george",out)["profile"]
    p.update(notes="",text=text)
    p["transfer"]["only"]=True
    legacy={k:v for k,v in p.items() if k!="quality"}
    assert d.profile(legacy)==legacy
    for bad in ["bad",True,[],None]:
        try:d.profile(dict(p,quality=bad))
        except ValueError:pass
        else:raise AssertionError("Invalid quality accepted")
    def read(data):
        with wave.open(io.BytesIO(data)) as w:
            assert w.getparams()[:3]==(1,2,24000)
            return np.frombuffer(w.readframes(w.getnframes()),"<i2").astype(float)/32768
    def check_master(data):
        with wave.open(io.BytesIO(data)) as w:
            assert w.getparams()[:3]==(1,3,48000)
            assert w.getnframes()>96000
    prod=production.Production(None)
    def vd(op,**kw):return prod.handle(dict(op="vd."+op,**kw))
    def listen(item):return vd("preview",id=item["id"],draft=True)
    def save(item):return vd("save",id=item["id"],name="Quality test")["id"]
    try:
        for key in ("bm_george","bf_isabella"):
            ref=vd("collect",key=key,name=key)["id"]
            stock=vd("sample",key=key,text=text)
            snapshots={}
            for mode in d.QUALITIES:
                settings=dict(p,quality=mode)
                if mode=="original":
                    settings=dict(settings,values=dict(p["values"],pitch=95,brightness=80,pace=15))
                with patch.object(prod,"perform",side_effect=AssertionError("Unexpected fallback")):
                    result=vd("render",profile=settings,reference=ref,compare=True,compareOriginal=True,count=1)
                take=result["takes"][0]
                data=listen(take)
                y=read(data)
                assert .01<np.sqrt(np.mean(y**2))<.5 and np.max(abs(y))<1
                phones=result["regional"]["phones"]
                if mode=="original":
                    assert not result["baseline"] and not result["regional"]["changes"]
                    assert np.corrcoef(y,read(stock))[0,1]>.995
                else:
                    assert np.corrcoef(read(listen(result["baseline"])),read(stock))[0,1]>.995
                    assert ("ɑːɹ" in phones if mode=="fidelity" else "aɹ" in phones)
                snapshots[mode]=data
                (out/(key+"-"+mode+".wav")).write_bytes(data)
                print(key,mode,round(len(y)/24000,3),"s",round(20*np.log10(max(abs(y))),2),"dB peak",flush=True)
                saved=save(take)
                assert vd("load",id=saved)["profile"]==settings
                if mode!="fidelity":continue
                check_master(vd("preview",id=take["id"],draft=True,master=True))
                prod.handle(dict(op="voices"))
                args=dict(voice="custom-"+saved,text=text,speed=.95)
                with patch.object(regional.synth(),"create",wraps=regional.synth().create) as synth:
                    rendered=prod.handle(dict(op="render",**args))
                    assert synth.call_args.kwargs["speed"]==.95 and synth.call_count==1
                    recipe=studio.pack(saved)["recipe"]
                    request=dict(recipe=recipe,text=text,speed=.95,amount=100,timing="saved")
                    studio.speak(request,prod.folder)
                    assert synth.call_args.kwargs["speed"]==.95 and synth.call_count==2
                    assert np.corrcoef(read(rendered),read((prod.folder/"performance.wav").read_bytes()))[0,1]>.995
                prod.handle(dict(op="begin"))
                prod.handle(dict(op="append",**args))
                check_master(Path(prod.handle(dict(op="finish",format="master",title=key))["path"]).read_bytes())
            assert len(set(snapshots.values()))==3
            plain={k:v for k,v in p.items() if k!="transfer"}
            clean=vd("render",profile=plain,reference=ref,count=1)["takes"][0]
            assert np.corrcoef(read(listen(clean)),read(stock))[0,1]>.995
            recipe=studio.pack(save(clean))["recipe"]
            result=studio.speak(dict(recipe=recipe,accent=accent,text=text,amount=100,timing="only"),prod.folder)
            assert result["changes"]
        shaped=dict(p,values=dict(p["values"],pitch=96,brightness=95,pace=25))
        fx=d.filters(d.shape(shaped)[1],native=True,correction=1.04)
        assert fx.count("rubberband")==1 and "tempo=1.000000" in fx
        assert d.transform(dict(shaped,quality="original"))==("","anull")
        assert d.transform(shaped)!=d.transform(dict(shaped,quality="character"))
        assert accents.timing(dict(p,transfer=dict(p["transfer"],only=False,first=dict(accent,values=dict(accent["values"],length=99)))))[2]==0
        print("PASS: stock voice preservation, quality modes, native pace, cross-app recall and 24-bit masters.")
    finally:prod.close()
