(() => {
  "use strict";
  const clarity35=document.documentElement.dataset.engine==="clarity35",phrasing34=clarity35||document.documentElement.dataset.engine==="phrasing34",resonance33=phrasing34||document.documentElement.dataset.engine==="resonance33";
  const actor32=resonance33||document.documentElement.dataset.engine==="actor32";
  const purity=actor32||document.documentElement.dataset.engine==="purity";
  const wave30=purity||document.documentElement.dataset.engine==="waveform";
  const latest=wave30||document.documentElement.dataset.engine==="voice29";
  const neural=latest||document.documentElement.dataset.engine==="neural";
  const modern=neural||document.documentElement.dataset.engine==="natural";
  const strict=modern||document.documentElement.dataset.engine==="independent";
  let lab;
  const speech=clarity35?globalThis.SpindleClarity35:phrasing34?globalThis.SpindlePhrasing34:resonance33?globalThis.SpindleResonance33:actor32?globalThis.SpindleActor32:purity?globalThis.SpindlePurity:wave30?globalThis.SpindleWaveform:latest?globalThis.SpindleVoice29:neural?globalThis.SpindleNeural:modern?globalThis.SpindleNatural:globalThis.SpindleSpeech,english=globalThis.SpindleEnglish,bridge=globalThis.SpindleKokoro;
  const reg=globalThis.SpindleRegister,wave=globalThis.SpindleWave;
  const $=id=>document.getElementById(id);
  const example=clarity35?"Please pack the red case. Keep the spare key by the gate. Six soft shoes stood by the shop.":phrasing34?"Who borrowed the blue coat? Nell borrowed the blue coat. I read the letter yesterday. I will read it tomorrow.":modern?"I thought YOU were gone. Finally, we’re safe. Can you hear the river?":"The river is quiet. A little boat moves under the bridge. Can you hear the water?";
  const practice=["A blue bird sings in the old tree.","Can you hear the river?","The last light fades. Good night!"];
  const notice=[reg.credits,reg.apache,reg.mit].join("\n\n");
  const permitted=strict?"formant26":"kokoro1";
  const source=reg.sources.find(s=>s.id===permitted);
  const version=clarity35?"3.5":phrasing34?"3.4":resonance33?"3.3":actor32?"3.2":purity?"3.1":wave30?"3.0":latest?"2.9":neural?"2.8":modern?"2.7":"2.6";
  const sourceName=clarity35?"Independent Speech Clarity 3.5":phrasing34?"Independent Natural Phrasing 3.4":resonance33?"Independent Natural Resonance 3.3":actor32?"Independent Neural Voice 3.2":purity?"Independent acoustic restoration 3.1":wave30?"Independent waveform synthesis 3.0":latest?"Independent Natural Voice 2.9":neural?"Independent English · Neural 2.8":modern?"Independent English · Natural 2.7":source.name;
  const direction=()=>modern?lab.direction():undefined;
  const finish=()=>new Promise(resolve=>setTimeout(resolve,0));
  const json=(value,name)=>wave.download(new Blob([JSON.stringify(value,null,2)],{type:"application/json"}),name);
  let player,context,job=0,busy=false,current=null,animation=0;
  function message(s,error=false){$("status").textContent=s;$("status").className=error?"error":"";}
  function el(tag,txt){const node=document.createElement(tag);node.textContent=txt;return node;}
  function verifyMode(){
    if(reg.version!=="2.6.0"||!source||source.use!==(strict?"strict":"licensed")||
      (strict?(!english||bridge):(!bridge||!reg.voices.includes($("voice").value))))
      throw Error("This source is not eligible for this session.");
  }
  function inputs(){
    return {epochs:neural?speech.epochs():undefined,text:$("words").value,voice:$("voice").value,speed:+$("speed").value/100,
      ...(strict?{rules:$("rules").value,values:values(),direction:direction()}:{}),approved:$("consent").checked};
  }
  function values(){return Object.fromEntries(Object.keys(speech.controls).map(k=>[k,+$("v-"+k).value]));}
  function halt(){
    cancelAnimationFrame(animation);
    if(player){player.onended=null;player.stop();player.disconnect();player=null;}
    $("play").textContent="Play";
  }
  function buttons(){
    for(const field of document.querySelectorAll("input,select,textarea,button")){
      if(!field.closest("#lab,#course"))field.disabled=busy;
    }
    if(wave30)SpindleLab30.sync(busy);
    lab?.sync(busy);if(neural)SpindleCourse.sync(busy);
    $("stop").disabled=!busy&&!player;
    $("render").disabled=busy||!$("consent").checked||!$("words").value.trim();
    $("play").disabled=$("release").disabled=busy||!current;
    if(actor32){
      $("wav48").hidden=!current?.native48;
      $("wav48").disabled=busy||!current?.native48||!$("release").checked;
    }
    $("wav").disabled=$("report").disabled=busy||!current||!$("release").checked;
  }
  function graph(energy=[],progress=0){
    const c=document.querySelector("canvas"),g=c.getContext("2d"),w=c.width,h=c.height,mid=h/2;
    g.clearRect(0,0,w,h);g.fillStyle="#416b63";g.fillRect(18,mid,w-36,2);
    const bars=Math.min(355,energy.length),step=(w-44)/bars;
    for(let i=0;i<bars;i++){
      let peak=0;
      for(let j=Math.floor(i*energy.length/bars);j<(i+1)*energy.length/bars;j++)peak=Math.max(peak,energy[j]||0);
      const r=Math.min(mid-9,peak*365);
      g.fillStyle=i/bars<progress?"#ffc085":"#9edcc2";g.fillRect(22+i*step,mid-r,Math.max(1,step*.67),r*2);
    }
  }
  function clear(){
    if(wave30)SpindleLab30.clear();
    halt();lab?.clear();if(modern)$("phrasing").replaceChildren();current=null;$("release").checked=false;
    $("metrics").replaceChildren();$("review").textContent="No take yet";
    $("progress").textContent=$("digest").textContent="";
    $("advice").textContent="Listen for difficult words, level changes and the timing of pauses.";
    graph();buttons();
  }
  function inspectText(){
    $("length").textContent=$("words").value.length.toLocaleString()+" / 6,000";
    if(!strict)return;
    $("phones").replaceChildren();$("guess").textContent="";
    if(!$("words").value.trim())return;
    try{
      const directed=phrasing34&&$("director34").value!=="Off"&&speech.resonant($("treatment").value);
      const oldParser=directed?SpindlePhrasing34:phrasing34?SpindleResonance33:modern?speech:english;
      const text=$("words").value,rules=$("rules").value;
      const items=clarity35&&direction().reconstruction!=="Legacy"
        ?speech.parse(text,rules,directed):oldParser.parse(text,rules);
      const guessed=new Set(items.filter(i=>i.guess).map(i=>i.word));
      $("guess").textContent=(guessed.size?"Check the amber rule-based guesses. ":"")+"Showing the first 120 words. "+guessed.size+" unique guesses.";
      for(const i of items.slice(0,120)){
        const tag=el(directed?"button":"span",i.word+(directed?"#"+i.occurrence:"")+" · "+i.phones.join(" "));
        if(directed)tag.onclick=()=>{
          const key=i.word+"#"+i.occurrence,field=$("rules");
          const lines=field.value.trim().split("\n").filter(Boolean);
          const found=lines.findIndex(line=>line.split("=")[0].trim().toLowerCase()===key);
          if(found<0)lines.push(key+" = "+i.phones.join(" "));
          field.value=lines.join("\n");
          const index=found<0?lines.length-1:found;
          const end=lines.slice(0,index+1).join("\n").length;
          field.focus();field.setSelectionRange(end-lines[index].length+lines[index].indexOf("=")+1,end);
          field.oninput();
        };if(i.guess)tag.className="guess";
        $("phones").append(tag);
      }
    }catch(e){$("guess").textContent=e.message;}
  }
  function invalidate(text=false){
    if(busy){job++;bridge?.close();busy=false;}
    if(text)$("consent").checked=false;
    $("speedVal").value=(+$("speed").value/100).toFixed(2)+"×";
    clear();inspectText();message("Ready · "+(strict?"Independent synthesis":"Verified stock voices only"));
  }
  $("sample").onclick=()=>{$("words").value=example;invalidate(true);};
  $("erase").onclick=()=>{$("words").value="";if(strict)$("rules").value="";invalidate(true);};
  $("words").oninput=()=>invalidate(true);
  $("consent").onchange=()=>invalidate();
  $("release").onchange=buttons;
  $("speed").oninput=()=>invalidate();
  if(strict){
    const groups=["Pitch and resonance","Texture","Speech timing","Performance"];
    if(modern)groups.push(actor32?"Natural speech · 16 controls":"Advanced naturalness · 16 controls");
    if(neural)groups.push("Neural enhancement · 12 controls");
    if(latest)groups.push("Voice and articulation · 16 controls");
    if(wave30)groups.push("Waveform · 16 controls");
    if(actor32)groups.push("Advanced Naturalness · 16 controls");
    if(resonance33)groups.push("Harmonics & Resonance · 16 controls");
    if(phrasing34)groups.push("Natural phrasing · 16 controls");
    for(const name of speech.names)$("voice").add(new Option(name,name));
    if(actor32)$("voice").value="Rowan";
    for(const [i,title] of groups.entries()){
      const box=el("details","");box.open=phrasing34?i===10:resonance33?i===9:actor32?i===8:wave30?i===7:latest?i===6:neural?i===5:i===0;box.append(el("summary",title));
      for(const [key,label] of Object.entries(speech.controls).slice(i===10?116:i===9?100:i===8?84:i===7?68:i===6?52:i===5?40:i*6,i===10?132:i===9?116:i===8?100:i===7?84:i===6?68:i===5?52:i===4?40:i*6+6)){
        const row=el("label",label),slider=el("input",""),output=el("output","");
        slider.type="range";slider.id="v-"+key;slider.min=key==="age"?1:0;slider.max=key==="age"?120:100;
        output.id="o-"+key;slider.setAttribute("aria-label",label);
        slider.oninput=()=>{output.value=slider.value;invalidate();};
        if(latest)slider.ondblclick=()=>{slider.value=speech.voice($("voice").value)[key];slider.oninput();};
        row.append(output,slider);
        if(modern&&speech.extra[key]){
          const [,,lo,hi]=speech.extra[key],range=el("span","");
          range.className="rangeEnds";range.append(el("span",lo),el("span",hi));row.append(range);
        }
        box.append(row);
      }
      $("controls").append(box);
    }
    function preset(v={}){
      if(latest)$("identity29").textContent=speech.profile($("voice").value)[2];
      for(const [k,n] of Object.entries(speech.voice($("voice").value,v)))$("o-"+k).value=$("v-"+k).value=n;
      invalidate();
    }
    if(neural)SpindleCourse.init(()=>invalidate());
    if(modern)lab=SpindleLab({inputs,preset,invalidate,halt,buttons,clear});
    if(wave30)SpindleLab30.init({inputs,invalidate,halt,lab,playTake});
    $("voice").onchange=()=>{preset();lab?.selectVoice();};
    $("reset").onclick=()=>{lab?.setDirection({});preset();};
    $("rules").oninput=()=>invalidate(true);
    $("codes").textContent="Vowels · "+english.vowels.join(" ")+"\nConsonants · "+english.sounds.filter(s=>!english.vowels.includes(s)).join(" ");
    const design=()=>({epochs:neural?speech.epochs():undefined,format:"Spindle numerical design "+version,voice:$("voice").value,values:speech.voice($("voice").value,values()),direction:direction()});
    $("saveDesign").onclick=()=>json(design(),"spindle-design.json");
    $("loadDesign").onchange=async()=>{
      const file=$("loadDesign").files[0];if(!file)return;
      try{
        if(file.size>(modern?4500:2500)||!file.name.toLowerCase().endsWith(".json"))throw Error("Choose a numerical design file.");
        const input=JSON.parse(await file.text());
        if(modern){
          const d=speech.design(input);
          if(neural)SpindleCourse.load(d.epochs);
          $("voice").value=d.voice;lab.setDirection(d.direction);preset(d.values);
          message("Loaded "+Object.keys(input.values).length+" controls. No recordings were imported.");
          return;
        }
        if(input.format!==design().format||Object.keys(input).sort().join()!=="format,values,voice"||
            typeof input.voice!=="string"||Object.keys(input.values).length!==24)throw Error("Expected 24 numerical controls.");
        const v=speech.voice(input.voice,input.values);
        $("voice").value=input.voice;preset(v);message("Loaded 24 controls. No recordings were imported.");
      }catch(e){message("Cannot load this design. Use a saved numerical preset.",true);}
      finally{$("loadDesign").value="";}
    };
    if(location.protocol==="chrome-extension:"){
      $("reader26").hidden=false;
      $("reader26").onclick=async()=>{
        await chrome.storage.local.set({design26:design(),reading26:true});
        $("profileNote").textContent="Design saved locally. Refresh your Google Docs tab and open Reader.";
      };
    }
    $("batch").onclick=()=>generate(true);preset();lab?.selectVoice();
  }else{
    for(const id of reg.voices)$("voice").add(new Option((id[0]==="a"?"US":"UK")+" · "+id[3].toUpperCase()+id.slice(4),id));
    $("voice").value="bm_george";$("voice").onchange=()=>invalidate();
    $("bundle").textContent=Object.entries(reg.checksums).map(([k,v])=>k+"\n"+v).join("\n\n");
    $("credits").onclick=()=>wave.download(new Blob([notice],{type:"text/plain;charset=utf-8"}),"kokoro-credits.txt");
  }
  for(const entry of reg.sources){
    const row=el("article",""),name=el("strong",entry.name),level=el("em",entry.use);
    name.append(el("span",entry.license));level.className=entry.use;
    row.append(level,name,el("span",entry.details));$("ledger").append(row);
  }
  $("notice").textContent=notice;
  $("registerDownload").onclick=async()=>json(modern?{...reg,applicationVersion:version+".0",independentEngine:sourceName,training:latest?await speech.provenance():neural?speech.report():undefined}:reg,"spindle-source-register-"+version+".json");
  function show(take){
    const m=take.metrics;
    $("review").textContent=take.batch?take.logs.length+" practice examples":(m.warnings.length?"Check this take":"Ready for listening");
    const rows={"Duration":m.seconds+" s","Pace":m.wpm+" wpm","Peak":m.peak+" dBFS","Average":m.average+" dBFS",
      "Active sound":m.activity+"%","Clipped samples":m.clipped,"Abrupt jumps":m.jumps};
    if(strict)rows["Guessed words"]=m.guessed;
    if(modern&&!take.batch){
      if(latest&&m.mode!=="Classic"){
        rows["Vowel join change"]=m.vowelJoinDb==null?"—":m.vowelJoinDb+" dB";
        rows["Planned pitch step"]=m.pitchJoinSemitones==null?"—":m.pitchJoinSemitones+" st";
        rows["Duration spread"]=m.rhythmSpread+"%";
        rows["Low / high energy"]=m.spectralBalanceDb+" dB";
        rows["Emotion changes"]=m.moodChanges;
        rows["Mid-word inhales"]=m.midWordBreaths;
      }
      if(wave30){
        if(purity)rows["Treatment"]=m.acoustic.treatment;
        if(actor32){
          rows["Synthesis rate"]=(m.synthesisRate||24000)/1000+" kHz";
          if(resonance33){
            const q=m.monitor33;
            rows["Measured pitch"]=q.measuredHz==null?"—":q.measuredHz+" Hz";
            rows["Vowel periodicity"]=q.periodicity??"—";
            rows["Harmonic step"]=q.harmonicStepSt==null?"—":q.harmonicStepSt+" st";
            rows["Jitter estimate"]=q.jitterPct==null?"—":q.jitterPct+"%";
            rows["Shimmer estimate"]=q.shimmerPct==null?"—":q.shimmerPct+"%";
            rows["Harmonic / noise"]=q.hnrDb==null?"—":q.hnrDb+" dB";
          }else rows["Vowel periodicity"]=m.monitor32.vowelPeriodicity??"—";
          rows["Vowel roughness"]=m.monitor32.vowelRoughness??"—";
          rows["Pause RMS"]=m.monitor32.pauseRms??"—";
        }
        rows["Mode"]=m.mode;rows["Processor"]=m.backend;
        if(m.passes!=null){
          rows["Waveform passes"]=m.passes;
          rows["Peak pitch adjustment"]=m.identityShiftSt+" st";
          rows["Signal change"]=m.signalChangePct+"%";
          if(m.passes===2)rows["Second-pass samples"]=m.refinedSamples;
        }
      }
      if(neural&&m.mode!=="Classic"){
        rows["Sharp joins"]=m.hardJoins;rows["Even timing"]=m.evenTiming+"%";rows["Edge ratio"]=m.edgeRatio;
      }
      rows["Pitch plan"]=m.plannedHz.length?m.plannedHz.join("–")+" Hz":"—";
      rows["Breath cues"]=m.breaths;
      for(const cue of take.phrases.slice(0,24)){
        $("phrasing").append(el("span",(cue.cue?cue.cue.source+" · ":"")+(cue.arc?.join(" → ")||cue.mood)+" · "+take.items[cue.focus].word));
      }
    }
    for(const [k,v] of Object.entries(rows)){const div=el("div",k);div.append(el("b",v));$("metrics").append(div);}
    $("advice").textContent=[...m.warnings,...(strict&&m.guessed?["Check the guessed pronunciations by ear."]:[]),
      "These are signal measurements. They cannot judge emotion or grant permission."].join(" ");
    $("progress").textContent=take.batch?"Use the report for text, voice settings and word and sound boundaries in samples.":"Source checked · "+sourceName;
    $("digest").textContent="PCM SHA-256 · "+take.hash;
    graph(m.energy);
  }
  function check(id){if(id!==job)throw Error("Cancelled.");}
  async function generate(batch){
    if(busy)return;
    const id=++job;clear();busy=true;buttons();
    try{
      verifyMode();
      await wave.checkRegister(reg);check(id);
      const state=inputs();
      if(!batch&&!state.approved)throw Error("Confirm the text rights first.");
      const logs=[],chunks=[],items=[],plan=[];
      let frames=0,verification,phrases,renderMetrics,native48;
      if(strict){
        const jobs=batch?speech.names.flatMap(name=>practice.map(text=>({name,text}))):[{name:state.voice,text:state.text}];
        for(const [i,part] of jobs.entries()){
          message(batch?"Synthesizing example "+(i+1)+" of "+jobs.length+"…":"Building speech from numerical controls…");
          await finish();check(id);
          const render=wave30&&$("gpu30").checked?speech.renderGPU:speech.render;
          const r=await render(part.text,part.name,batch?{}:state.values,batch?"":state.rules,batch?1:state.speed,batch?{}:state.direction);
          check(id);
          if(wave30&&!batch)SpindleLab30.inspect(r);
          if(modern&&!batch){phrases=r.phrases;renderMetrics=r.metrics;native48=r.native48;}
          if(batch)logs.push({index:i+1,text:part.text,voice:part.name,settings:r.values,start:frames,end:frames+r.pcm.length,
            words:r.items.map((w,word)=>({word:w.word,phones:r.plan.filter(b=>b.word===word&&b.p!=="_").map(b=>[b.p,frames+b.start,frames+b.start+b.n])}))});
          chunks.push(r.pcm);items.push(...r.items);plan.push(...r.plan);frames+=r.pcm.length;
        }
      }else{
        message("Checking both local Kokoro files…");
        verification=await bridge.verify(state.voice);check(id);
        let rest=state.text.trim();
        if(!rest||rest.length>6000)throw Error("Use 1–6,000 characters.");
        while(rest){
          check(id);let count=Math.min(rest.length,310);
          if(count<rest.length){
            const piece=rest.slice(0,count);
            const boundary=Math.max(piece.lastIndexOf(". "),piece.lastIndexOf("? "),piece.lastIndexOf("! "));
            count=boundary>=80?boundary+1:piece.lastIndexOf(" ");
            if(count<=0)throw Error("Split long words or use shorter passages.");
          }
          const part=rest.slice(0,count).trim();rest=rest.slice(count).trim();
          message("Generating verified speech · passage "+(chunks.length+1));
          const samples=await bridge.speak(part,state.voice,state.speed);check(id);
          if((frames+=samples.length)>360*24000)throw Error("Split audio longer than six minutes.");
          chunks.push(samples);items.push(...part.split(/\s+/));
        }
      }
      const pcm=chunks.length===1?chunks[0]:wave.join(chunks),metrics=renderMetrics||speech.analyze(pcm,plan,items);
      const samples=wave.pcm16(pcm),hash=await wave.digest(samples);check(id);
      current={samples,metrics,hash,state,logs,verification,batch,phrases,items,native48};
      show(current);message("Generated locally. Listen before export.");
    }catch(e){if(id===job){clear();message(e.message,true);}}
    finally{if(id===job){busy=false;buttons();bridge?.close();}}
  }
  $("render").onclick=()=>generate(false);
  $("play").onclick=()=>playTake();
  async function playTake(cue){
    if(!current||busy)return;
    if(wave30)SpindleLab30.stop();
    lab?.stop();
    if(player){halt();graph(current.metrics.energy);buttons();if(cue===undefined)return;}
    try{
      const take=current;context??=new AudioContext();
      const offset=cue===undefined?0:Math.max(0,Math.round((cue-.35)*24000));
      const end=cue===undefined?take.samples.length:Math.min(take.samples.length,Math.round((cue+.55)*24000));
      const sound=player=context.createBufferSource(),buf=context.createBuffer(1,end-offset,24000);
      const clip=Float32Array.from(take.samples.subarray(offset,end),n=>n/32768);
      // Taper only the temporary listening excerpt. Never modify export samples.
      if(cue!==undefined)for(let i=0;i<Math.min(120,clip.length/2);i++){
        clip[i]*=i/120;clip[clip.length-1-i]*=i/120;
      }
      buf.copyToChannel(clip,0);sound.buffer=buf;
      sound.connect(context.destination);$("play").textContent="Stop playback";buttons();
      const start=context.currentTime-offset/24000;
      const tick=()=>{if(player===sound){graph(take.metrics.energy,(context.currentTime-start)*24000/take.samples.length);animation=requestAnimationFrame(tick);}};
      sound.onended=()=>{if(sound===player){halt();buttons();graph(take.metrics.energy);}};
      sound.start();tick();await context.resume();
    }catch{halt();buttons();message("Check the local sound output.",true);}
  }
  $("stop").onclick=()=>{job++;bridge?.close();busy=false;halt();graph(current?.metrics.energy);buttons();message("Stopped.");};
  function allowed(take){
    verifyMode();
    if(!take||take!==current||!$("release").checked||(!take.batch&&!$("consent").checked)||
      JSON.stringify(take.state)!==JSON.stringify(inputs()))throw Error("Source or controls changed. Generate and review again.");
  }
  if(actor32)$("wav48").onclick=async()=>{
    const take=current;
    try{
      allowed(take);
      const samples=wave.pcm16(take.native48),hash=await wave.digest(samples);
      allowed(take);
      wave.download(wave.wav(samples,"Story Spindle "+version+" · "+take.state.direction.treatment+" · "+take.state.voice+" · "+take.metrics.model32+(clarity35?" · "+take.state.direction.reconstruction:"")+" · 48 kHz · PCM SHA-256 "+hash,48000),"independent-48k-"+hash.slice(0,10)+".wav");
    }catch(e){message(e.message,true);}
  };
  async function save(report){
    if(busy)return;
    const id=++job,take=current;
    try{
      allowed(take);halt();busy=true;buttons();message("Rechecking source and audio…");
      const registerSha256=await wave.checkRegister(reg);check(id);
      if(!strict){
        const fresh=await bridge.verify(take.state.voice);check(id);
        if(fresh.pin!==take.verification.pin)throw Error("Source register changed.");
      }
      if(await wave.digest(take.samples)!==take.hash)throw Error("Audio changed. Generate a new take.");
      check(id);allowed(take);
      const {energy,...metrics}=take.metrics;
      const mode=take.batch?"Neural":take.state.direction?.mode;
      const treatment=purity?(take.batch?(resonance33?"Natural Resonance":actor32?"Neural Natural":"Clean"):take.state.direction.treatment):"";
      const models=actor32&&speech.advanced(treatment)?[await (resonance33&&speech.resonant(treatment)?(phrasing34&&!take.batch&&!take.metrics.model34&&!take.metrics.model35?SpindleResonance33:speech):SpindleActor32).provenance(take.state.epochs)]:wave30?(mode==="Classic"?[]:mode==="Natural"||(!take.batch&&!take.state.values.waveform)?
        (take.batch||take.state.values.refine?[await SpindleVoice29.provenance(take.state.epochs)]:[]):[await (treatment==="Original"?SpindleWaveform:SpindlePurity).provenance(take.state.epochs)]):null;
      if(clarity35&&!take.batch&&models[0]){
        if(!take.metrics.model35)delete models[0].clarity35;
        if(!take.metrics.model34)delete models[0].performance34;
      }
      const record={registerSha256,engine:sourceName,version:modern?version+".0":reg.version,registerVersion:reg.version,sourceId:source.id,policy:source.use,reviewDate:reg.reviewed,
        textBasis:take.batch?"Original built-in lines":"User confirmed input rights",reviewConfirmed:true,
        format:"mono, signed 16-bit little endian",sampleRate:24000,pcmSha256:take.hash,metrics,
        ...(take.batch?{sampleIntervals:"[start,end) in samples",examples:take.logs}:
          {voice:take.state.voice,speed:take.state.speed,values:take.state.values,direction:take.state.direction,customRules:!!take.state.rules}),
        ...(neural?{models:wave30?models:take.state.values.refine||take.batch?[latest?await speech.provenance(take.state.epochs):speech.report()]:[],recordings:[],source:"Original independent speech, synthetic training only"}:strict?{models:[],recordings:[],source:"Original numerical synthesis"}:{files:reg.checksums,credits:notice})};
      check(id);allowed(take);
      const name=(take.batch?"practice-":strict?"independent-":"kokoro-")+take.hash.slice(0,10);
      if(report)json(record,name+".json");
      else wave.download(wave.wav(take.samples,"Story Spindle "+version+" · "+sourceName+" · "+(take.batch?"Generated practice set":take.state.voice)+
        "\nPCM SHA-256 "+take.hash+"\n"+(wave30?"Independent speech · "+mode+(treatment?" · "+treatment:"")+(clarity35?" · "+(take.batch?"Natural Speech":take.state.direction.reconstruction):"")+" · "+(models.length?"checkpoint "+take.state.epochs:"numerical synthesis"):latest?"Independent synthetic speech. Plans 28.1 and 29.1 · checkpoint "+take.state.epochs:neural?"Independent synthetic speech. Original plans 28.1 · checkpoint "+take.state.epochs:strict?"Synthetic speech created without a recording or model.":notice)),name+".wav");
      message("Verified. "+(report?"Source report":"WAV with source notice")+" prepared for download.");
    }catch(e){if(id===job)message(e.message,true);}
    finally{if(id===job){busy=false;buttons();bridge?.close();}}
  }
  $("wav").onclick=()=>save(false);$("report").onclick=()=>save(true);
  window.addEventListener("pagehide",()=>{job++;busy=false;clear();context?.close();context=null;});
  invalidate(true);
})();
