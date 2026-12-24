"""Exercise the actual offline VoxCPM2 continuation path with a built-in voice."""
import os,sys,tempfile
from pathlib import Path
sys.path.insert(0,"native")
out=Path(".test-output/human")
out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as home:
    os.environ.update(STORY_READER_HOME=home,STORY_SPINDLE_DATA=home)
    import production,reader,regional,human
    prod=production.Production(lambda t,v,s:reader.render(regional.synth(),t,v,s))
    try:
        a=dict(text="Did you hear that noise outside the station?",voice="bf_isabella",engine="vox",human=dict(scope="train"))
        b=dict(a,text="It's only the last train.",human=dict(scope="train",prior=a))
        for name,req in [("first",a),("continued",b),("independent",dict(b,human=dict(scope="train")))]:
            audio=prod.render(req)
            (out/(name+".wav")).write_bytes(audio)
            print(name,human.details(audio,prod.lastHuman),flush=True)
        prod.render(b)
        assert prod.lastHuman.startswith("Continued"),prod.lastHuman
    finally:prod.close()
