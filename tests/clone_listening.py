"""Build the offline listening sheet using only the two stock synthetic fixtures."""
from pathlib import Path
import base64,json
root=Path(__file__).resolve().parents[1]
bench=root/".test-output/clone_bench"
data={(r["speaker"],r["mode"]):r["report"] for r in json.loads((bench/"results.json").read_text())}
html="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Story Spindle · Voice comparison</title>
<style>
*{box-sizing:border-box}body{background:#f6f4ee;color:#173837;font:16px/1.48 system-ui;margin:0}
main{margin:auto;max-width:900px;padding:5vw 22px 40px}header{font-weight:700;color:#a44b2b;font-size:13px;letter-spacing:.11em}
h1,h2{font:normal 44px/1.12 Georgia;margin:16px 0}h2{font-size:30px;margin:0 0 18px}
blockquote{margin:22px 0;font:italic 22px/1.4 Georgia;border-left:3px solid #c76644;padding:4px 18px}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,315px),1fr));gap:18px}
article{background:white;padding:22px;border:1px solid #d7ded8;border-radius:18px}
button{background:white;color:#145e54;border:0;border-top:1px solid #dee8e3;display:flex;align-items:center;gap:10px;text-align:left;width:100%;font:600 15px system-ui;padding:16px 6px;cursor:pointer}
button::before{content:"▶";font-size:12px}button span{margin-left:auto;font-variant-numeric:tabular-nums;color:#445e5a;font-weight:400}
button[aria-pressed=true],button:hover{background:#e6f3ed}button[aria-pressed=true]::before{content:"Ⅱ"}
footer{position:sticky;bottom:0;background:#133e3b;color:white;padding:16px 22px;border-radius:15px;margin-top:20px}
audio{display:block;width:100%;height:40px;margin-top:10px}small{display:block;margin-top:16px;color:#425653}
</style><main><header>STORY SPINDLE &nbsp; / &nbsp; VOICE DESIGNER 1.8</header>
<h1>How closely does the voice match?</h1>
<p>Start with the original recording for each speaker. Then listen for the same vowels, rhythm and tone in three readings of a new sentence.</p>
<blockquote>“We reached the station just before the last train left for London.”</blockquote><section>"""
for key,name in (("bm_george","George"),("bf_isabella","Isabella")):
    html+=f"<article><h2>{name}</h2>"
    for mode,title in (("original","Original voice"),("classic","v1.7"),("advanced","Advanced"),("guided","Advanced + transcript")):
        original=mode=="original"
        path=root/"native/collection"/(key+".wav") if original else bench/f"{key}-{mode}.wav"
        score="Source" if original else format(data[key,mode]["similarity"],".3f")
        wav=base64.b64encode(path.read_bytes()).decode()
        html+=f'<button aria-pressed="false" data-name="{name} · {title}" data-src="data:audio/wav;base64,{wav}">{title}<span>{score}</span></button>'
    html+="</article>"
html+="""</section>
<small>Numbers show the local speaker model’s cosine similarity to the original. Higher scores indicate closer voice characteristics. They do not measure naturalness or prove identity. These synthetic UK speakers each read one test sentence with a fixed seed. Volume varies. Listen for the extra sound at the start of George’s unguided Advanced take.</small>
<small>The source line was “The rain had stopped. I could see the little red boat at the far end of the harbour.” Only the guided take supplied these words to the model alongside the source audio. All eight clips are embedded here and play offline.</small>
<footer><div role="status">Choose a recording above</div><audio controls></audio></footer></main>
<script>
const player=document.querySelector("audio"),buttons=[...document.querySelectorAll("button")];
let current;
function display(){for(const b of buttons)b.setAttribute("aria-pressed",String(current===b&&!player.paused));}
player.onpause=player.onplay=display;
for(const b of buttons)b.onclick=()=>{
 if(current===b&&!player.paused){player.pause();return;}
 if(current!==b){current=b;player.src=b.dataset.src;document.querySelector("[role=status]").textContent=b.dataset.name;}
 player.play().catch(()=>{document.querySelector("[role=status]").textContent="Use the audio controls below to play.";});
};
</script></html>"""
(root/"docs/clone-v1.8.html").write_text(html,encoding="utf8")
