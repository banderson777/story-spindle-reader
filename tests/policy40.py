"""Local library policy, integrity, native audio and export regression checks."""
import io
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch
import wave

sys.path.insert(0, str(Path("native").resolve()))
import library40 as lib

def reject(fn):
    try:
        fn()
    except ValueError:
        return
    raise AssertionError("Invalid request passed validation")

req = dict(op="speak40",voice="joe",text="A glass of cold water.",approved=True,
           privateOnly=True,cue="Original",speed=1)
with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    os.environ.update(STORY_READER_HOME=tmp,STORY_READER_EXPORTS=tmp)
    import output28 as out
    for patch_req in [dict(approved=1),dict(privateOnly=False),dict(voice="rowan"),
                      dict(voice="../mike"),dict(reference="fake"),dict(url="unused"),
                      dict(recording=True),dict(speed=1.1),dict(speed=True),
                      dict(cue="clone"),dict(text=""),dict(text="a"*321),dict(text="[[x]]")]:
        reject(lambda:lib.render(dict(req,**patch_req)))
    with patch.object(lib,"PIN","0"*64):
        reject(lib.status)
    assert set(lib.status()["voices"])=={"joe","mike"}
    real=lib.files("joe")
    for i in range(3):
        modified = real.copy()
        substitute = work/"changed"
        substitute.write_bytes(b"invalid")
        modified[i] = substitute,real[i][1]
        with patch.object(lib,"files",return_value=modified):
            reject(lambda:lib.verify("joe"))
            reject(lambda:lib.render(req))
    for key in ("joe","mike"):
        assert lib.status()["voices"][key]["ready"]
        sound = lib.render(dict(req,voice=key))
        with wave.open(io.BytesIO(sound)) as wav:
            assert wav.getparams()[:3]==(1,2,22050)
            assert wav.getnframes()>6000
    start=dict(op="start28",approved=True,source="piper40",key=out.token(out.destination()),
               name="local",format="wav")
    reject(lambda:out.Writer(start))
    reject(lambda:out.Writer(dict(start,privateOnly=True,approved=False)))
    writer=out.Writer(dict(start,privateOnly=True))
    block=dict(op="part28",text="A quiet room.",voice="mike",speed=.9,cue="Paced",index=0)
    try:
        for bad in [dict(voice="bm_george"),dict(pcm="samples"),dict(index=1),dict(cue="impersonate")]:
            reject(lambda:writer.append(dict(block,**bad),None))
        writer.append(block,None)
        reject(lambda:writer.finish(dict(op="finish28",count=2)))
        result=writer.finish(dict(op="finish28",count=1))
        credits=Path(result["credits"]).read_text("utf8")
        assert "Mike" in credits and "Paced" in credits and "quiet room" not in credits
        assert lib.registry()["voices"]["mike"]["model"] in credits
    finally:
        writer.close()
print("Verified consent, input isolation, registry, model, config, card, Joe, Mike, WAV and credits.")
