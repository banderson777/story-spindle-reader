"""Synthetic unit checks for continuation, contour transfer and timing."""
import os,sys,tempfile,wave,io,json,base64,struct
from pathlib import Path
from unittest.mock import patch
import numpy as np
sys.path.insert(0,"native")
with tempfile.TemporaryDirectory() as home:
    os.environ.update(STORY_READER_HOME=home,STORY_SPINDLE_DATA=home,STORY_READER_EXPORTS=home)
    import production,human,natural
    voice="bf_isabella"
    def tone(n,a,b):
        stream=io.BytesIO()
        with wave.open(stream,"wb") as w:
            w.setparams((1,2,24000,0,"NONE",""))
            x=(3000*np.sin(np.arange(n-a-b)*.065)).astype("<i2")
            w.writeframes(bytes(a*2)+x.tobytes()+bytes(b*2))
        return stream.getvalue()
    first=tone(24000,240,1200)
    second=tone(31200,2400,480)
    prod=production.Production(lambda t,v,s:first)
    a=dict(text="First.",engine="vox",voice=voice,human=dict(scope="scene-one"))
    b=dict(a,text="Second.",human=dict(scope="scene-one",prior=a))
    def synth(text,hint,seed,ref,**opts):
        if opts:
            with wave.open(str(opts["prompt"])) as wav:
                assert wav.readframes(24000)==first[44:] and opts["transcript"]==a["text"]
            assert Path(ref).read_bytes()==first
        path=prod.folder/"fake.wav"
        path.write_bytes(first if text=="First." else second)
        return path
    try:
        for prior in (dict(a,voice="bm_george"),dict(a,human=dict(scope="scene-two")),dict(a,engine="kokoro"),dict(b,human=dict(scope="scene-one",prior=b))):
            try:human.setup(dict(b,human=dict(scope="scene-one",prior=prior)))
            except ValueError:pass
            else:raise AssertionError("Accepted invalid continuation")
        probe=dict(clipped=0,peak=-12,match=100,similarity=.87)
        with patch("quality.monitor",return_value=probe),patch.object(prod,"perform",side_effect=synth) as perf:
            audio=prod.handle(dict(b,op="render",measureHuman=True))
            length=struct.unpack("<I",audio[:4])[0]
            info=json.loads(audio[4:4+length])
            assert info["continuation"].startswith("Continued") and info["lead"]==2400 and perf.call_count==2
            assert prod.render(b)==audio[4+length:] and perf.call_count==2
            with patch("human.drift",return_value="voice match"):
                prod.render(dict(b,variant=1))
                assert perf.call_count==4 and prod.lastHuman=="Quality guard reset · voice match"
            with patch("quality.monitor",return_value=dict(probe,match=20)):
                prod.render(dict(b,variant=2))
                assert prod.lastHuman=="Prior words uncertain" and perf.call_count==5
            for gap in [-1200,-100,0,250]:
                prod.handle(dict(op="begin"))
                prod.handle(dict(a,op="append",pause=gap))
                prod.handle(dict(b,op="append",pause=180))
                file=prod.handle(dict(op="finish",format="wav",title="timing"))["path"]
                with wave.open(file) as w:assert w.getnframes()==24000+31200+max(-12000,gap*24-3600)+180*24
        mapped=natural.retarget([[200,-10,10,360],[300,20,-3,0]],[[130,0,0,0]]*4)
        assert mapped.shape==(4,4) and mapped[1,3]==360 and mapped[0,1]<mapped[-1,1]
        req=dict(op="vd.ingest",purpose="realism",media=base64.b64encode(first).decode())
        try:prod.handle(req)
        except ValueError:pass
        else:raise AssertionError("Consent required")
        assert prod.handle(dict(req,authorized=True))[:4]==b"RIFF"
        assert not (prod.folder/"source.wav").exists()
        import quality
        path=prod.folder/"edges.wav"
        path.write_bytes(tone(32000,4800,7200))
        before=path.read_bytes()
        with patch("regional.listen",side_effect=["tt","only the last train"]):
            assert quality.monitor(path,"Only the last train",speech_edges=True)["match"]==100
        assert path.read_bytes()==before
        print("Continuation validation, reuse, resets, signed timing, transfer and recording cleanup passed")
    finally:prod.close()
