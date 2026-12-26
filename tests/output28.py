"""Real encoding, with only a disposable folder preference and synthetic test tone."""
from pathlib import Path
import base64, os, sys, tempfile, subprocess, json, math, array
from unittest.mock import patch
sys.path.insert(0,str(Path("native").resolve()))
with tempfile.TemporaryDirectory() as d:
    root=Path(d)
    os.environ.update(STORY_READER_HOME=d,STORY_READER_EXPORTS=str(root/"Music"))
    import output28 as out
    def blocked(fn):
        try:fn()
        except ValueError:return
        raise AssertionError("Unexpected acceptance")
    def act(name):return out.folder_action({"op":"folder28","action":name})
    dest=root/"Test output 28"
    dest.mkdir()
    original=act("get")
    with patch.object(out,"picker",return_value=str(dest)):
        selected=act("choose")
    assert Path(act("get")["folder"]).samefile(dest)
    with patch.object(out,"picker",return_value=""):
        assert act("choose")["cancelled"] and act("get")==selected
    blocked(lambda:out.folder_action(dict(op="folder28",action="choose",path=str(root))))
    start=dict(op="start28",name="../../../test",approved=True,key=selected["key"],source="independent",format="wav")
    blocked(lambda:out.Writer(dict(start,approved=False)))
    blocked(lambda:out.Writer(dict(start,key=original["key"])))
    blocked(lambda:out.Writer(dict(start,format="bad")))
    data=array.array("h",(round(math.sin(i*.055)*8800) for i in range(24000)))
    frame=dict(op="part28",pcm=base64.b64encode(data).decode(),index=0,engine="2.8",voice="Reed",epochs=4)
    for fmt in sorted(out.FORMATS):
        writer=out.Writer(dict(start,format=fmt))
        try:
            blocked(lambda:writer.append(dict(frame,index=1),None))
            blocked(lambda:writer.append(dict(frame,voice="bm_george"),None))
            blocked(lambda:writer.append(dict(frame,voice="Rowan"),None))
            blocked(lambda:writer.append(dict(frame,engine="2.9",voice="bm_george"),None))
            blocked(lambda:writer.append(dict(frame,engine="2.9",epochs=0),None))
            candidate=dict(frame,engine="3.0",voice="Rowan",mode="Neural Master")
            blocked(lambda:writer.append(dict(frame,engine="3.0"),None))
            blocked(lambda:writer.append(dict(candidate,mode="stock"),None))
            blocked(lambda:writer.append(dict(candidate,voice="bf_isabella"),None))
            blocked(lambda:writer.append(dict(candidate,epochs=1),None))
            clean=dict(candidate,engine="3.1",treatment="Studio Clean")
            for extra in [dict(treatment="unknown"),dict(mode="stock"),dict(voice="bm_george"),dict(epochs=2),dict(recording="x")]:
                blocked(lambda:writer.append(dict(clean,**extra),None))
            blocked(lambda:writer.append(dict(candidate,engine="3.1"),None))
            blocked(lambda:writer.append(dict(clean,engine="3.0"),None))
            trial=dict(clean,engine="3.2",treatment="Neural Studio")
            for extra in [dict(treatment="other"),dict(mode="Classic"),dict(voice="bm_george"),dict(epochs=1),dict(recording="x")]:
                blocked(lambda:writer.append(dict(trial,**extra),None))
            blocked(lambda:writer.append(dict(trial,engine="3.1"),None))
            resonance=dict(trial,engine="3.3",treatment="Studio Resonance")
            for extra in [dict(mode="Classic"),dict(voice="bm_george"),dict(epochs=2),dict(engine="3.2"),dict(treatment="Unverified")]:
                blocked(lambda:writer.append(dict(resonance,**extra),None))
            phrasing=dict(resonance,engine="3.4",director="Auto")
            for extra in [dict(director="unknown"),dict(treatment="Original"),dict(voice="bm_george"),dict(recording="x"),dict(text="x")]:
                blocked(lambda:writer.append(dict(phrasing,**extra),None))
            clarity=dict(phrasing,engine="3.5",reconstruction="Crystal Clear")
            blocked(lambda:writer.append(dict(phrasing,engine="3.5"),None))
            for extra in [dict(reconstruction="unknown"),dict(treatment="Original"),dict(voice="bm_george"),dict(recording="x"),dict(text="x")]:
                blocked(lambda:writer.append(dict(clarity,**extra),None))
            writer.append(candidate if fmt=="master" else resonance if fmt=="mp3-320" else clean if fmt.startswith("mp3") else clarity,None)
            emitted=writer.finish(dict(op="finish28",count=1))
            p=Path(emitted["path"])
            assert p.parent.samefile(dest) and "Independent" in Path(emitted["credits"]).read_text("utf8")
            if fmt=="master":assert "3.0 Neural Master Rowan" in Path(emitted["credits"]).read_text("utf8")
            if fmt=="wav":
                credits=Path(emitted["credits"]).read_text("utf8")
                for tag in ["independent-33.1","independent-34.1","independent-35.1","Crystal Clear"]:
                    assert tag in credits,tag
            if fmt.startswith("mp3"):
                credits=Path(emitted["credits"]).read_text("utf8")
                if fmt=="mp3-320":
                    assert "3.3 Neural Master / Studio Resonance Rowan" in credits and "independent-33.1" in credits
                else:
                    assert "3.1 Neural Master / Studio Clean Rowan" in credits and "waveform-31.1" in credits
            stream=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(p)]))["streams"][0]
            assert int(stream["channels"])==1
            if fmt.startswith("mp3"):
                assert stream["codec_name"]=="mp3" and int(stream["bit_rate"])==1000*int(fmt[4:])
            else:
                assert stream["codec_name"]==("pcm_s24le" if fmt=="master" else "pcm_s16le")
            print(fmt,stream["sample_rate"],stream["bit_rate"])
        finally:writer.close()
    writer=out.Writer(start)
    try:
        writer.append(frame,None)
        assert act("default")==original
        blocked(lambda:writer.finish(dict(op="finish28",count=1)))
    finally:writer.close()
    assert len(list(dest.glob("*")))==10
    print("Picker simulation, restore, path isolation, framing, cancellation, changes and five real formats passed.")
