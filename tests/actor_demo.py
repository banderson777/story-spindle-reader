"""Assemble a portable speaker timeline from the isolated actor.cjs run."""
import base64,json,shutil,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
vox="--vox" in sys.argv
out=root/(".test-output/actor-vox" if vox else ".test-output/actor")
docs=root/"docs"
cues=json.loads((out/"cues.json").read_text(encoding="utf8"))
assert [c["speaker"] for c in cues["cues"]]==["Narrator","Mara","Ellis","Mara"]
audio=(out/"scene.wav").read_bytes()
assert len(audio)==44+2*(cues["cues"][-1]["endFrame"]+21600)
html="""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The last train · AI Voice Actor</title>
<style>
*{box-sizing:border-box}body{font:16px/1.5 system-ui;background:#f6f4ed;color:#123d38;margin:0}
main{margin:0 auto;padding:42px 5%;max-width:900px}header{font-weight:700;font-size:12px;letter-spacing:.12em;color:#984525}
h1{font:normal clamp(36px,6vw,55px) Georgia;margin:15px 0}
h2{font:normal 25px Georgia;margin:0 0 15px}
section{border:1px solid #d9ded5;padding:clamp(16px,4vw,26px);border-radius:18px;background:white;margin-top:20px}
#bar{height:32px;position:relative;margin:20px 0 8px;background:#eef0ec;overflow:hidden;border-radius:8px}
#bar button{position:absolute;top:0;height:100%;border:none;color:white;font-size:12px;overflow:hidden;padding:0}
#needle{width:3px;height:100%;position:absolute;pointer-events:none;top:0;background:#e4ba45}
button{cursor:pointer;color:inherit;font:inherit;background:none}
#rows button{width:100%;border:0;border-top:1px solid #dce4df;display:grid;grid-template-columns:130px 1fr;gap:12px;text-align:left;padding:17px 10px;align-items:center}
#rows button[aria-current=true],#rows button:hover{background:#e9f3eb}
small{font:13px/1.6 system-ui;color:#4a635f;display:block}
#rows strong{font-size:16px}#rows span{font:21px/1.35 Georgia}
.play{background:#123e38;color:#fff;border:0}audio{width:100%;display:block;height:40px}
#now{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-weight:600;margin-bottom:15px}
time{font-variant-numeric:tabular-nums}footer{margin:20px 0}
@media(max-width:520px){#rows button{grid-template-columns:1fr;gap:6px}#bar button{font-size:10px}#rows span{font-size:19px}}
</style>
<main><header>STORY SPINDLE &nbsp; / &nbsp; AI VOICE ACTOR 2.0</header>
<h1>The last train</h1>
<p>Listen to three voices in a short scene. Choose a line to hear it in context or follow the highlighted speaker as the audio plays.</p>
<section class="play"><div id="now"><span id="speaker">Ready to play</span><time>0.000 s</time></div><audio controls preload="metadata" src="data:audio/wav;base64,AUDIO_DATA"></audio></section>
<section><h2>Speaker timeline</h2><div id="bar"></div><div id="rows"></div></section>
<footer><small>These local Kokoro performances use the bundled Emma, Isabella and George voices. Each time range covers one rendered passage, including any quiet lead-in or tail. The spaces between bars are pauses. Audio and cues are embedded for offline playback.</small></footer></main>
<script>
const {cues,sampleRate}=CUE_DATA;
const audio=document.querySelector("audio"),bar=document.querySelector("#bar"),rows=document.querySelector("#rows"),needle=document.createElement("div");
const palette={Narrator:"#205d53",Mara:"#a35228",Ellis:"#545581"};
const length=cues.at(-1).endFrame+sampleRate*cues.at(-1).pauseMs/1000;
const seconds=f=>(f/sampleRate).toFixed(3);
function el(name,content){const n=document.createElement(name);n.textContent=content;return n;}
for(const cue of cues){
 const cut=el("button",cue.speaker),row=el("button",""),info=el("div","");
 cut.style.left=100*cue.startFrame/length+"%";cut.style.width=100*(cue.endFrame-cue.startFrame)/length+"%";cut.style.background=palette[cue.speaker];
 const title=el("strong",cue.speaker);title.style.color=palette[cue.speaker];
 info.append(title,el("small",seconds(cue.startFrame)+"–"+seconds(cue.endFrame)+" s"));
 const say=el("span",cue.text);say.append(el("small",cue.direction));
 row.append(info,say);
 row.onclick=cut.onclick=()=>{audio.currentTime=cue.startFrame/sampleRate;audio.play();};
 rows.append(row);bar.append(cut);
}
needle.id="needle";bar.append(needle);
function update(){
 const f=audio.currentTime*sampleRate;
 const current=cues.findIndex(c=>c.startFrame<=f&&c.endFrame>f);
 needle.style.left=Math.min(100,f/length*100)+"%";
 document.querySelector("time").textContent=seconds(f)+" s";
 document.querySelector("#speaker").textContent=audio.ended?"End of scene":current<0?"Pause":cues[current].speaker;
 [...rows.children].forEach((row,i)=>row.setAttribute("aria-current",String(current===i)));
}
audio.ontimeupdate=audio.onseeked=audio.onended=update;
</script></html>"""
html=html.replace("AUDIO_DATA",base64.b64encode(audio).decode()).replace("CUE_DATA",json.dumps(cues).replace("<",r"\u003c"))
name="actor-vox-v2.0" if vox else "actor-v2.0"
if vox:
    html=html.replace("These local Kokoro performances use the bundled Emma, Isabella and George voices.","Local Gemma directed the scene. VoxCPM2 performed the lines using Emma, Isabella and George as voice references. Listen for the shift from a whisper to a forceful last line. The final take sounds more urgent than the requested relief.")
(docs/(name+".html")).write_text(html,encoding="utf8")
for src,dst in (("cues.json",name+".json"),("scene.vtt",name+".vtt"),("timeline.png","actor-vox-timeline.png" if vox else "actor-timeline.png")):
    shutil.copyfile(out/src,docs/dst)
