"""Build the offline listening comparison from the December local test recordings."""
import base64,io,json,re,sys,shutil,wave,math
from array import array
from pathlib import Path

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
from actor import outward
out=root/".test-output/actor-vox-21"
docs=root/"docs"

def read(data):
    with wave.open(io.BytesIO(data)) as w:
        assert w.getparams()[:3]==(1,2,24000)
        return w.readframes(w.getnframes())

def wav(pcm):
    f=io.BytesIO()
    with wave.open(f,"wb") as w:
        w.setparams((1,2,24000,0,"NONE",""))
        w.writeframes(pcm)
    return f.getvalue()

def db(data):
    x=array("h",data)
    return round(10*math.log10(sum(v*v for v in x)/len(x)/32768**2),1)

def line(pcm,cue):
    return pcm[2*cue["startFrame"]:2*cue["endFrame"]]

old=(docs/"actor-vox-v2.0.html").read_text("utf8")
prior=json.loads((docs/"actor-vox-v2.0.json").read_text("utf8"))
original=read(base64.b64decode(re.search('base64,([^"]+)',old)[1]))
sheet=json.loads((out/"cues.json").read_text("utf8"))
sheet["format"]="Story Spindle cues 2.1"
for c in sheet["cues"]:
    m=c["interpretation"]
    m["surface"]=outward(m["surface"],c["text"],m["delivery"])
last=sheet["cues"][-1]
scene=read((out/"scene.wav").read_bytes())
recordings=[line(original,prior["cues"][-1]),line(scene,last),
            read((out/"take-116462.wav").read_bytes()),read((out/"take-85414.wav").read_bytes())]
assert [len(x) for x in recordings]==[139358,87970,116418,85370]
chosen=recordings[-1]
scene=scene[:2*last["startFrame"]]+chosen+bytes(last["pauseMs"]*48)
last["endFrame"]=last["startFrame"]+len(chosen)//2
last["end"]="00:00:%06.3f"%(last["endFrame"]/24000)
last["take"]=3
(docs/"acting-v2.1.json").write_text(json.dumps(sheet,ensure_ascii=False,indent=2),encoding="utf8")
(docs/"acting-v2.1.wav").write_bytes(wav(scene))
(docs/"acting-v2.1.vtt").write_text("WEBVTT\n\n"+"\n".join(
    f'{c["passage"]}\n{c["start"]} --> {c["end"]}\n<v {c["speaker"]}>{c["text"]}</v>\n' for c in sheet["cues"]),encoding="utf8")
shutil.copyfile(out/"critic.png",docs/"acting-critic.png")
def encoded(data):return base64.b64encode(wav(data)).decode()
template=(root/"tests/acting_demo.html").read_text("utf8")
template=template.replace("SCENE_AUDIO",encoded(scene)).replace("SCENE_CUES",json.dumps(sheet["cues"]).replace("<",r"\u003c"))
template=template.replace("AUDITIONS",json.dumps([encoded(x) for x in recordings]))
(docs/"acting-v2.1.html").write_text(template,encoding="utf8")
print("RMS levels",list(map(db,recordings)),"seconds",len(scene)/48000)
