"""Rebuild the self-contained listening page after tests/natural.py --real."""
from pathlib import Path
import base64,os,tempfile,sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
out=root/".test-output/natural"
page="""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Story Spindle · A performance in two voices</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f3ed;color:#143f39;font:16px/1.55 system-ui}
main{max-width:880px;margin:auto;padding:40px 5%}header{font-weight:700;font-size:12px;letter-spacing:.13em;color:#a44929}
h1,h2,blockquote{font:normal clamp(31px,5vw,48px)/1.1 Georgia;margin:15px 0}
blockquote{font-size:22px;font-style:italic;line-height:1.36;margin:24px 0;border-left:3px solid #b56133;padding-left:16px}
h2{font-size:24px}article{background:#fff;border:1px solid #d7e4db;border-radius:15px;padding:5px 18px 17px;margin-top:18px}
article p,small{font-size:14px;line-height:1.5;color:#435f59}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:15px}
button{display:flex;align-items:center;gap:9px;width:100%;border:none;border-top:1px solid #d6e6dd;cursor:pointer;background:white;
font:600 15px system-ui;color:#126152;padding:15px 3px;text-align:left}
button::before{content:"▶";font-size:12px}button[aria-pressed=true],button:hover{background:#eff6f0}button[aria-pressed=true]::before{content:"Ⅱ"}
span{margin-left:auto;color:#5a6c67;font:14px system-ui}footer{background:#153d39;color:white;position:sticky;bottom:0;padding:14px 22px;border-radius:14px;margin:18px 0}
audio{display:block;width:100%;height:40px;margin-top:10px}small{display:block;margin-top:18px}
</style><main><header>STORY SPINDLE &nbsp; / &nbsp; VOICE DESIGNER 1.9</header>
<h1>A performance in two voices</h1>
<p>Listen for the pause after “stopped” and the emphasis on “rain”. Isabella supplied the delivery. George supplied the voice.</p>
<blockquote>“The rain had stopped. I could see the little red boat at the far end of the harbour.”</blockquote>
<article><h2>Original recordings</h2>"""
with tempfile.TemporaryDirectory() as home:
    os.environ["STORY_READER_HOME"]=home
    from clone_audio import samples
    from advanced_clone import similarity
    george=root/"native/collection/bm_george.wav"
    def button(label,file,measure=False):
        score=f"{similarity(samples(george),samples(file)):.3f}" if measure else "Source"
        data=base64.b64encode(file.read_bytes()).decode()
        return f'<button data-title="{label}" aria-pressed="false" data-src="data:audio/wav;base64,{data}">{label}<span>{score}</span></button>'
    page+=button("Isabella · delivery",root/"native/collection/bf_isabella.wav")
    page+=button("George · voice",george)
    page+="""</article><section><article><h2>Direct comparison</h2><p>The original George clip with Isabella’s relative pitch, emphasis and rhythm applied at 70% strength, plus subtle speech adjustments.</p>"""
    page+=button("George · adjusted",out/"transfer.wav",True)
    page+="""</article><article><h2>New performances</h2><p>Two new VoxCPM2 readings of the same words with George as reference, the captured delivery and identity lock enabled.</p>"""
    for i in [1,2]:page+=button("VoxCPM2 · take "+str(i),out/f"take{i}.wav",True)
page+="""</article></section>
<small>Scores show local speaker similarity to George. The adjusted clip uses his original waveform, so a higher score is expected. Listen for naturalness and any extra sounds. These are synthetic samples of one sentence, and the numbers cannot establish identity or predict performance on a new text. All five recordings play offline.</small>
<footer><div role="status">Select a recording</div><audio controls></audio></footer></main>
<script>
const player=document.querySelector("audio"),buttons=[...document.querySelectorAll("button")];let current;
function update(){for(const b of buttons)b.setAttribute("aria-pressed",String(current===b&&!player.paused));}
player.onpause=player.onplay=update;
for(const b of buttons)b.onclick=()=>{
 if(current===b&&!player.paused){player.pause();return;}
 if(current!==b){current=b;player.src=b.dataset.src;document.querySelector("[role=status]").textContent=b.dataset.title;}
 player.play().catch(()=>{document.querySelector("[role=status]").textContent="Press play in the audio controls.";});
};
</script></html>"""
(root/"docs/natural-v1.9.html").write_text(page,encoding="utf8")
