// Local diagnostics for independent takes only.
(()=>{
  "use strict";
  const $=id=>document.getElementById(id),clarity35=document.documentElement.dataset.engine==="clarity35",phrasing34=clarity35||document.documentElement.dataset.engine==="phrasing34",resonance33=phrasing34||document.documentElement.dataset.engine==="resonance33",actor32=resonance33||document.documentElement.dataset.engine==="actor32",engine=clarity35?SpindleClarity35:phrasing34?SpindlePhrasing34:resonance33?SpindleResonance33:actor32?SpindleActor32:$("treatment")?SpindlePurity:SpindleWaveform,{rate}=engine;
  const descriptions={
    Classic:"Original 2.6 synthesis with the 24 shared controls.",
    Natural:"2.9 physical synthesis with the first 68 controls.",
    Neural:"Overlapping sample predictions with adaptive smoothing.",
    "Neural Master":"A second pass repairs selected rough regions. Uses more processing time."
  };
  let scene={},editor,view,ctx,source,queue=[],index=0,generation=0,paused=false,busy=false;
  const status=msg=>$("longNote30").textContent=msg;
  function sync(locked=busy){
    busy=locked;
    const active=queue.length>0;
    $("start30").disabled=busy||!$("approve30").checked||!$("longText30").value.trim();
    $("pause30").disabled=!active||!source;
    $("pause30").textContent=paused?"Resume":"Pause";
    $("stop30").disabled=!active;$("skip30").disabled=!active||index>=queue.length-1;
    const mode=$("synthesis").value;
    $("mode30").textContent=descriptions[mode];
    if($("treatment")){
      $("treatment").disabled=busy;
      if(actor32)for(const option of $("treatment").options)
        option.disabled=engine.advanced(option.value)&&!mode.startsWith("Neural");
      $("treatmentNote").textContent=$("treatment").value==="Smooth Resonance"?"Gentle vowel shaping and a softer closing pulse. Listen for clarity on long notes.":
        $("treatment").value==="Natural Resonance"?"Balanced vowel shaping with gradual changes in resonance and expression.":
        $("treatment").value==="Studio Resonance"?"Adds selective consonant regeneration and a direct 48 kHz WAV option.":
        $("treatment").value==="Neural Studio"?"48 kHz synthesis with selective consonant repair. Save a high-rate WAV after reviewing the take.":
        $("treatment").value==="Neural Natural"?"Learned phrasing and a neural voice source. Try a blind comparison with Studio Clean.":
        $("treatment").value==="Original"?"Unchanged 3.0 audio for comparison.":
        mode==="Classic"?"Classic keeps its original generator. Adaptive filtering runs on the finished signal.":
        $("treatment").value==="Clean"?"Smoother transitions, softer breath and adaptive de-essing.":"Adds a second consonant take where needed and repairs isolated spikes. Allow extra rendering time.";
    }
    if(actor32)for(const k of ["intent","relationship","delivery"])$(k+"32").disabled=busy||!engine.advanced($("treatment").value);
    if(phrasing34){
      const enabled=engine.resonant($("treatment").value);
      if(clarity35){
        $("reconstruction35").disabled=busy||!enabled;
        $("note35").textContent=!enabled?"Legacy base active. Select Neural or Neural Master and a Resonance base to use 3.5.":({
          "Legacy":"Exact 3.4 playback with the selected base and director.",
          "Crystal Clear":"Stronger consonant releases and brighter vowels. Check for sharpness.",
          "Natural Speech":"Moderate articulation and lighter processing for everyday reading.",
          "Audiobook Master":"Measured pacing and gentler releases. Choose Studio Resonance for a 48 kHz WAV."
        })[$("reconstruction35").value];
      }
      $("director34").disabled=busy||!enabled;
      $("directorNote").textContent=!enabled?"Choose a Resonance treatment to enable 3.4.":$("director34").value==="Off"?(clarity35&&$("reconstruction35").value!=="Legacy"?"3.5 articulation with the phrasing director off.":"Original 3.3 timing and pronunciation."):$("director34").value==="Manual"?"Use 3.4 pronunciation and timing with the original phrase cues and your emotion settings.":"Follows questions, scene cues and speaker history. Switch to Manual to turn off inferred subtext and answer emphasis.";
    }
    $("gpu30").disabled=busy||!mode.startsWith("Neural");
    const groups=$("controls").querySelectorAll("details");
    groups.forEach((group,i)=>{
      const disabled=i===10?!engine.resonant($("treatment").value)||$("director34").value==="Off":i===9?!engine.resonant($("treatment").value):i===8?!engine.advanced($("treatment").value):mode==="Classic"?i>=4:mode==="Natural"&&i>=7;
      group.querySelectorAll("input").forEach(input=>input.disabled=disabled||busy);
      group.classList.toggle("inactive30",disabled);
    });
  }
  function detach(){
    if(source){source.onended=null;source.stop();source.disconnect();source=null;}
  }
  function stop(msg="Stopped."){
    if(!queue.length)return;
    generation++;detach();queue=[];scene={};paused=false;status(msg);sync();
  }
  async function next(){
    const job=++generation;
    detach();paused=false;
    if(index>=queue.length){stop("Chapter complete.");return;}
    status("Section "+(index+1)+" of "+queue.length+" · preparing…");sync();
    try{
      await ctx.resume();
      await SpindleWave.checkRegister(SpindleRegister);
      await new Promise(r=>setTimeout(r,12));
      if(job!==generation||!$("approve30").checked)return;
      const s=editor.inputs(),run=$("gpu30").checked?engine.renderGPU:engine.render;
      const rules=phrasing34?s.rules.split("\n").filter(line=>!line.includes("#")).join("\n"):s.rules;
      if(phrasing34&&queue[index].startsWith("\n\n"))scene={};
      const take=await run(queue[index],s.voice,s.values,rules,s.speed,s.direction,s.epochs,actor32?scene:undefined);
      if(job!==generation)return;
      const buffer=ctx.createBuffer(1,take.pcm.length,rate);
      buffer.copyToChannel(take.pcm,0);
      source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);
      source.onended=()=>{if(job===generation){source.disconnect();source=null;index++;next();}};
      source.start();status("Section "+(index+1)+" of "+queue.length+" · "+s.voice+" · "+take.metrics.backend);
      sync();
    }catch(e){if(job===generation)stop(e.message);}
  }
  function split(text){
    const sections=[];
    for(const {segment} of new Intl.Segmenter("en",{granularity:"sentence"}).segment(text)){
      let s=segment.trim();
      while(s.length>540){
        let cut=s.lastIndexOf(" ",540);if(cut<1)cut=540;
        sections.push(s.slice(0,cut));s=s.slice(cut).trim();
      }
      if(!s)continue;
      if(sections.length&&sections.at(-1).length+s.length<480)sections[sections.length-1]+=" "+s;
      else sections.push(s);
    }
    return sections;
  }
  function init(api){
    editor=api;
    if(clarity35)$("reconstruction35").onchange=()=>editor.invalidate();
    if(phrasing34)$("director34").onchange=()=>editor.invalidate();
    if($("treatment"))$("treatment").onchange=()=>editor.invalidate();
    $("synthesis").onchange=$("gpu30").onchange=()=>{
      if(actor32&&!$("synthesis").value.startsWith("Neural")&&engine.advanced($("treatment").value))$("treatment").value="Studio Clean";
      editor.invalidate();
    };
    $("start30").onclick=()=>{
      if(!$("approve30").checked||busy)return;
      stop();editor.halt();editor.lab.stop();
      ctx??=new AudioContext();
      scene={};
      const text=$("longText30").value;
      queue=phrasing34?text.split(/\n\s*\n/).flatMap(part=>split(part).map((s,i)=>i?s:"\n\n"+s)):split(text);
      index=0;next();
    };
    $("skip30").onclick=()=>{index++;next();};
    $("pause30").onclick=async()=>{
      if(!source)return;
      paused=!paused;
      if(paused)await ctx.suspend();else await ctx.resume();
      sync();
    };
    $("stop30").onclick=()=>stop();
    $("longText30").oninput=()=>{stop();$("approve30").checked=false;status("");sync();};
    $("approve30").onchange=()=>{stop();sync();};
    $("erase30").onclick=()=>{$("longText30").value="";$("longText30").oninput();};
    $("position30").oninput=draw;
    window.addEventListener("pagehide",()=>{stop();ctx?.close();view=null;});
    sync();
  }
  function clear(){
    stop();view=null;
    if($("issues31"))$("issues31").replaceChildren();
    if(resonance33)$("vowels33").replaceChildren();
    $("inspector30").hidden=true;
    for(const id of ["pitch30","spectrum30"])$(id).getContext("2d").clearRect(0,0,$(id).width,$(id).height);
  }
  function inspect(take){
    view=take;$("inspector30").hidden=false;
    const focus=take.plan.find(e=>e.strong)||take.plan.find(e=>e.p!=="_");
    $("position30").value=Math.round(1000*(focus.start+.5*focus.n)/take.pcm.length);
    if($("treatment")){
      const {treatment,before,after,regenerated,spikes}=take.metrics.acoustic;
      $("summary31").textContent=treatment+" · "+after.flags+" listening cues · largest sample step "+after.maxStep+
        (treatment==="Original"?"":" · "+before.flags+" cues before final filtering · "+regenerated+" consonants replaced · "+spikes+" spikes softened")+
        (after.flags?". Select a cue to hear it in context. A bright consonant can be intentional.":". Listen for clarity before export.");
      $("issues31").replaceChildren();
      for(const cue of after.issues){
        const button=document.createElement("button");
        button.textContent=cue.time.toFixed(3)+" s · "+cue.phone+" · word "+cue.word+" · "+cue.kind;
        button.onclick=()=>{$("position30").value=Math.round(1000*cue.time*rate/take.pcm.length);draw(Math.round(cue.time*rate));editor.playTake(cue.time);};
        $("issues31").append(button);
      }
    }
    if(clarity35){
      const m=take.metrics.clarity35;
      const db=v=>v==null?"—":v+" dB";
      $("clarityNote35").textContent=take.direction.reconstruction+" · "+(m.alerts.join(" · ")||(m.count<3?"Try a longer passage.":"No broad spectral warnings. Listen to verify each word."));
      $("clarityMetrics35").textContent="Vowel presence "+db(m.presence)+" · upper detail "+db(m.detail)+" · bass "+(m.bassShare==null?"—":m.bassShare+"%")+" · contrast "+db(m.contrast)+" · sparse harmonics "+m.missing+"/"+m.count+" · weak consonants "+m.weak+"/"+m.consonants+" · guessed words "+m.guesses;
      $("clarityCues35").replaceChildren();
      for(const cue of m.cues.slice(0,8)){
        const b=document.createElement("button");
        b.textContent=cue.kind+" · "+cue.phone+" · word "+cue.word;
        b.onclick=()=>editor.playTake(cue.time);
        $("clarityCues35").append(b);
      }
    }
    if(resonance33){
      const q=take.metrics.monitor33;
      $("tracking33").textContent=q.frames?q.frames+" voiced windows · "+q.measuredHz.toFixed(1)+" Hz average. "+(q.cues.length?"Select a cue to listen. Pitch movement can lower periodicity.":"No low-periodicity cues on this take."):"No reliable vowel cycles detected. Try a longer voiced line.";
      $("vowels33").replaceChildren();
      for(const c of q.cues){
        const button=document.createElement("button");
        button.textContent=c.time.toFixed(3)+" s · "+c.phone+" · word "+c.word;
        button.onclick=()=>{$("position30").value=Math.round(1000*c.time*rate/take.pcm.length);draw(Math.round(c.time*rate));editor.playTake(c.time);};
        $("vowels33").append(button);
      }
    }
    const gaps=take.plan.filter(e=>e.p==="_"&&!e.kind&&e.ms>=80);
    $("pauses30").textContent=gaps.length+(gaps.length===1?" pause · ":" pauses · ")+(gaps.reduce((s,e)=>s+e.ms,0)/1000).toFixed(2)+
      " s total · "+take.metrics.breaths+" breath cues. Gold marks show breaths. Move the slider to inspect the signal.";
    draw();
  }
  // Hann-windowed spectrum for the selected instant (1024 samples at 24 kHz).
  function spectrum(pcm,pos){
    const bins=[];
    for(let k=0;k<=256;k++){
      let re=0,im=0;
      const angle=2*Math.PI*k/1024,c=Math.cos(angle),s=Math.sin(angle);
      let x=1,y=0;
      for(let j=0;j<1024;j++){
        const val=(pcm[pos+j-512]||0)*(.5-.5*Math.cos(2*Math.PI*j/1023));
        re+=x*val;im+=y*val;
        const t=x*c-y*s;y=y*c+x*s;x=t;
      }
      bins.push(Math.max(-85,20*Math.log10(Math.hypot(re,im)/256)));
    }
    return bins;
  }
  function draw(sample){
    if(!view)return;
    const {pcm,plan}=view,pos=Number.isInteger(sample)?sample:Math.min(pcm.length-1,Math.round(pcm.length*+$("position30").value/1000));
    const panel=(id,label)=>{
      const canvas=$(id),g=canvas.getContext("2d");
      g.fillStyle="#123f3d";g.fillRect(0,0,canvas.width,canvas.height);
      g.font="23px Segoe UI";g.fillStyle="#f0f7ef";g.fillText(label,20,30);
      g.strokeStyle="#9ce3c2";g.lineWidth=3;g.beginPath();return g;
    };
    const g=panel("pitch30",resonance33?"Mint line · pitch plan     Blue dots · measured vowel pitch     0–480 Hz":"Pitch plan · 0–480 Hz");
    const px=i=>20+i*1100/pcm.length,py=f=>204-155*f/480;
    for(const e of plan){
      if(e.p==="_"){
        if(["inhale","exhale","sigh","catch"].includes(e.kind)){
          g.fillStyle="#f7bf74";g.fillRect(px(e.start),48,4,154);
        }
        continue;
      }
      if(e.hz){
        g.moveTo(px(e.start),py(e.hz));g.lineTo(px(e.start+.44*e.n),py(e.peak));g.lineTo(px(e.start+e.n),py(e.end));
      }
    }
    g.stroke();
    let nearest;
    if(resonance33){
      g.fillStyle="#86caff";
      for(const point of view.pitchTrace33){
        g.beginPath();g.arc(px(point.centre),py(point.hz),3.4,0,2*Math.PI);g.fill();
        if(!nearest||Math.abs(point.centre-pos)<Math.abs(nearest.centre-pos))nearest=point;
      }
    }
    g.fillStyle="#fff";g.fillRect(px(pos),42,3,164);
    const bins=spectrum(pcm,pos),h=panel("spectrum30","Measured spectrum · 0–6 kHz · −85 to 0 dBFS");
    bins.forEach((b,i)=>h.lineTo(20+i*1100/256,48-2*b));h.stroke();
    const e=plan.find(p=>p.start<=pos&&pos<p.start+p.n),t=(pos-e.start)/e.n;
    const f=e.hz&&(t<.44?e.hz+(e.peak-e.hz)*t/.44:e.peak+(e.end-e.peak)*(t-.44)/.56);
    $("at30").textContent=(pos/rate).toFixed(2)+" s";
    const measured=nearest&&Math.abs(nearest.centre-pos)<=480&&nearest.centre>=e.start&&nearest.centre<e.start+e.n?nearest.hz:null;
    const harmonics=[];
    if(f&&SpindleEnglish.vowels.includes(e.p)){
      for(let i=1;i<=5;i++){
        const k=Math.round((measured||f)*i*1024/rate),b=Math.max(...bins.slice(k-1,k+2));
        harmonics.push(Math.round(b));h.fillStyle="#ffbe71";h.fillRect(17+k*1100/256,45-2*b,7,7);
      }
    }
    $("harmonics30").textContent=harmonics.length?(measured?"Measured "+measured.toFixed(1)+" Hz · planned ":"Planned vowel pitch ")+Math.round(f)+" Hz · harmonic levels (dBFS) "+harmonics.join(", "):"Select a vowel to inspect its first five harmonic bands.";
  }
  // Keep counts only, never text, recordings, ratings linked to people or benchmark data.
  const key="spindle.30.blind-counts";
  function counts(){
    try{
      const a=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(a)&&a.length===3&&a.every(n=>Number.isSafeInteger(n)&&n>=0))return a;
    }catch{}
    return [0,0,0];
  }
  function display(){
    const [old,newer,tie]=counts(),n=old+newer+tie;
    $("blindTotals30").textContent=n?newer+" Neural wins · "+old+" Natural wins · "+tie+" ties · "+Math.round(100*newer/n)+"% Neural preference across "+n+(n===1?" round.":" rounds."):"No saved comparisons yet.";
  }
  function history(root){
    const area=document.createElement("div");
    area.innerHTML='<h3>Blind comparisons with 2.9</h3><label class="confirm"><input type="checkbox" id="history30">Remember comparison counts on this computer</label><p>Choose Neural vs. Natural 2.9 and rate naturalness on both takes before revealing. Only wins and ties are counted.</p><p role="status" id="blindTotals30"></p><button id="clearHistory30">Clear counts</button>';
    root.append(area);display();
    $("clearHistory30").onclick=()=>{try{localStorage.removeItem(key);display();}catch{$("blindTotals30").textContent="Storage unavailable.";}};
  }
  function record(samples,mode){
    if(mode!=="pair30"||!$("history30").checked||!samples.every(s=>Number.isFinite(s.scores.Naturalness)))return;
    const a=counts(),delta=samples.find(s=>s.name==="Neural 3.0").scores.Naturalness-samples.find(s=>s.name==="Natural Voice 2.9").scores.Naturalness;
    a[delta===0?2:delta>0?1:0]++;
    try{localStorage.setItem(key,JSON.stringify(a));display();}catch{$("blindTotals30").textContent="Storage unavailable.";}
  }
  globalThis.SpindleLab30={inspect,clear,init,stop,sync,history,record};
})();
