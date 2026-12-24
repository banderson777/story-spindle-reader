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
            writer.append(frame,None)
            emitted=writer.finish(dict(op="finish28",count=1))
            p=Path(emitted["path"])
            assert p.parent.samefile(dest) and "Independent" in Path(emitted["credits"]).read_text("utf8")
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
