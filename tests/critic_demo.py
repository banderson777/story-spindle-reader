"""Review the same three previously rendered VoxCPM2 takes, with a common brief."""
from pathlib import Path
import tempfile,sys,os,base64,wave,json,io,re
from unittest.mock import patch
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
docs=root/"docs"
with tempfile.TemporaryDirectory() as temp:
    os.environ.update(STORY_READER_HOME=temp,STORY_SPINDLE_DATA=temp)
    from production import Production
    import listener
    example=(docs/"acting-v2.1.html").read_text("utf8")
    clips=json.loads(re.search(r'clips=(\[.*?\]),player=',example)[1])[1:]
    cues=json.loads((docs/"acting-v2.1.json").read_text("utf8"))["cues"]
    p=Production(None)
    results=[]
    try:
        with wave.open(str(docs/"acting-v2.1.wav")) as wav:
            c=cues[1]
            wav.setpos(c["startFrame"])
            prior=p.folder/"prior.wav"
            with wave.open(str(prior),"wb") as dst:
                dst.setparams(wav.getparams())
                dst.writeframes(wav.readframes(c["endFrame"]-c["startFrame"]))
        prev=listener.hear(p,prior)["vad"]
        for encoded in clips:
            last=cues[-1]
            req=dict(op="monitor",critique=True,evaluation="professional",voice=last["voice"],text=last["text"],
                performance=dict(mix=dict(relief=65),projection=-27,pace=99),
                context=dict(last["interpretation"],previous=prev,confidence=50,intent=last["intent"]))
            with patch.object(p,"render",return_value=base64.b64decode(encoded)):
                report=p.handle(req)["monitor"]["critic"]
            print(report["score"],report.get("panel"),report.get("confidence"),report.get("fix"),flush=True)
            assert len(report["panel"])==7
            results.append(report)
        (root/".test-output/critic/listening.json").write_text(json.dumps(results,indent=2),encoding="utf8")
        template=root/"tests/critic_demo.html"
        if template.is_file():
            html=template.read_text("utf8").replace("REPORTS_JSON",json.dumps(results)).replace("AUDIOS_JSON",json.dumps(clips))
            (docs/"critic-v2.2.html").write_text(html,encoding="utf8")
    finally:p.close()
