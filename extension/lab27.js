// Two separate pages. The benchmark has a stock bridge and no preference writer.
// The independent laboratory runs with connect-src 'none' and no stock bridge.
(()=>{
  "use strict";
  const neural=document.documentElement.dataset.engine==="neural";
  const $=id=>document.getElementById(id),engine=neural?globalThis.SpindleNeural:globalThis.SpindleNatural,wave=globalThis.SpindleWave;
  const benchmark=document.documentElement.dataset.engine==="comparison";
  const bridge=globalThis.SpindleKokoro;
  const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
  const example="I thought YOU were gone. Can you hear the river?";
  const qualities=["Clarity","Naturalness","Smoothness","Pitch variation","Emotional fit","Breathing","Rhythm","Listening comfort"];
  const clamp=x=>Math.max(0,Math.min(100,Math.round(x)));
  function shuffled(rows){
    for(let i=rows.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];
    }
    return rows;
  }
  function mount(editor){
    if(benchmark!==Boolean(bridge)||benchmark===Boolean(editor))throw Error("Incorrect laboratory source.");
    let design=null,profileError=false,round=0,job=0,working=false,playing,ctx,editorBusy=false;
    let samples=[],chosen=-1,revealed=false,snapshot="",profileReadError=false;
    const root=$("lab");
    root.innerHTML='<div class="bar"><small>Listening tests · 2.7</small><span id="modeNote"></span></div>'+
      '<h2>Naturalness Laboratory</h2><p id="labIntro"></p>'+
      '<div id="localOptions" hidden><div class="buttons"><label>Session<select id="session"><option value="tune">Tune my design · 3 takes</option>'+
      '<option value="voices">My design + four original presets</option><option value="classic">My design vs. Classic 2.6</option></select></label>'+
      '<a href="compare27.html" class="jump" target="_blank" rel="noopener">George &amp; Isabella benchmark ↗</a></div>'+
      '<p>Only Tune can update your preferences. The separate licensed benchmark is for listening only.</p></div>'+
      '<div class="buttons"><button class="primary" id="prepare">Prepare blind test</button><button id="labStop">Stop</button>'+
      '<button id="reveal">Reveal voices</button><button id="discard">Clear round</button></div>'+
      '<p id="labStatus" role="status"></p><div id="listen"></div><div id="judge" hidden>'+
      '<h3>Rate <span id="letter"></span></h3><p>Optional listening scores from 1 (poor) to 5 (excellent). For comfort, consider whether you could listen for a whole chapter.</p>'+
      '<div id="ratings"></div><div class="buttons"><button id="prefer">Use this take</button><button id="scorecard">Save scorecard</button></div></div>'+
      '<div id="memory" hidden><h3>My listening preferences</h3><p>Remember the 16 advanced settings only, separately for each preset. Each choice moves the saved values towards your favourite. No words, recordings, listener details or ratings are stored.</p>'+
      '<label class="confirm"><input type="checkbox" id="remember"><span>Remember my chosen tuning locally on this device</span></label>'+
      '<div class="buttons"><button id="applyPref">Apply preferences</button><button id="forget">Forget this preset</button><span id="saved"></span></div></div>';
    if(neural){
      root.querySelector("small").textContent="Listening tests · 2.8";
      $("session").add(new Option("My design vs. Natural 2.7","natural"));
      $("memory").querySelector("p").textContent="Learn 12 enhancement settings for this preset and primary emotion. Your choice and optional scores guide the next tuning. Only settings, numerical preference weights and a count are saved locally.";
      $("forget").textContent="Forget this voice and mood";
    }
    const mode=()=>benchmark?"benchmark":$("session").value;
    const msg=s=>$("labStatus").textContent=s;
    const approved=()=>$("consent").checked&&$("words").value.trim()&&!profileError;
    const inputs=()=>benchmark?{text:$("words").value,approved:$("consent").checked,design}:editor.inputs();
    const valid=()=>approved()&&snapshot===JSON.stringify(inputs());
    const letter=i=>"Take "+String.fromCharCode(65+i);
    const state=()=>samples[chosen];
    const choices=()=>samples.length&&samples.every(s=>s.heard);
    const key=()=>neural?"spindle.28.tuning."+$("voice").value+"."+$("lead").value:"spindle.27.tuning."+$("voice").value;
    function preferences(){
      if(benchmark)return;
      try{
        const p=JSON.parse(localStorage.getItem(key()));
        if(!p||!Number.isSafeInteger(p.count)||p.count<1||Object.keys(p.values).length!==engine.labels.length||
          !engine.labels.every(k=>Number.isInteger(p.values[k])&&clamp(p.values[k])===p.values[k]))return;
        return p;
      }catch{profileReadError=true;}
    }
    function remember(values){
      if(benchmark||mode()!=="tune"||!$("remember").checked)return;
      const prev=preferences(),next={values:{},count:(prev?.count||0)+1};
      if(neural){
        // Pairwise logistic preference update from the user's own independent trials.
        // This path receives only control values and ratings, never waveforms.
        next.weights={};
        const keys=engine.labels;
        for(const k of keys)next.weights[k]=Number.isFinite(prev?.weights?.[k])?prev.weights[k]:0;
        const rating=row=>{
          const votes=Object.values(row.scores).filter(Number.isFinite);
          return votes.length?votes.reduce((a,b)=>a+b,0)/votes.length:3;
        };
        for(const other of samples){
          if(other===state())continue;
          const diff=keys.map(k=>(values[k]-other.values[k])/35);
          const score=keys.reduce((sum,k,i)=>sum+next.weights[k]*diff[i],0);
          const step=.42*(1+.12*(rating(state())-rating(other)))/(1+Math.exp(score));
          keys.forEach((k,i)=>next.weights[k]=Math.max(-2,Math.min(2,next.weights[k]*.98+step*diff[i])));
        }
        for(const k of keys)next.values[k]=clamp(.35*(prev?.values[k]??values[k])+.65*values[k]+3*next.weights[k]);
        localStorage.setItem(key(),JSON.stringify(next));
        return;
      }
      for(const k of engine.labels)next.values[k]=prev?clamp(.65*prev.values[k]+.35*values[k]):values[k];
      localStorage.setItem(key(),JSON.stringify(next));
    }
    function sync(busy=editorBusy){
      editorBusy=busy;
      const locked=busy||working;
      $("prepare").disabled=locked||!approved();
      $("reveal").disabled=locked||revealed||!choices();
      $("discard").disabled=busy||(!samples.length&&!working);
      $("labStop").disabled=!playing&&!working;
      if(!benchmark)$("session").disabled=locked;
      $("prefer").hidden=mode()!=="tune";
      $("prefer").disabled=locked||!choices()||!state()?.heard;
      $("scorecard").disabled=locked||!revealed;
      $("judge").hidden=chosen<0;
      if(!benchmark){
        const saved=preferences();
        $("applyPref").disabled=$("forget").disabled=locked||!saved;
        $("saved").textContent=profileReadError?"Local storage unavailable.":saved?saved.count+" choice(s) for "+$("voice").value:"No saved choices for "+$("voice").value;
      }
      for(const [i,b] of [...$("listen").querySelectorAll("button")].entries()){
        b.disabled=locked;
        b.setAttribute("aria-pressed",String(i===chosen));
        b.querySelector("strong").textContent=letter(i)+(playing?.index===i?" · Playing":samples[i].heard?" · Heard":"");
        b.querySelector("span").textContent=revealed?samples[i].name:"Listen & rate";
      }
    }
    function stop(){
      if(playing){playing.source.onended=null;playing.source.stop();playing.source.disconnect();playing=null;}
      sync();
    }
    function clear(){
      job++;working=false;bridge?.close();stop();samples=[];chosen=-1;revealed=false;snapshot="";
      $("listen").replaceChildren();sync();
      msg(approved()?"Ready for a new round.":"Add a passage and confirm its source above.");
    }
    function setDirection(d){
      if(benchmark)return;
      const config=engine.direction(d);
      for(const k of ["lead","shade","blend","region"])$(k).value=config[k];
      $("mixVal").value=config.blend+"%";
      for(const [k,pair] of Object.entries(config.effects))pair.forEach((value,i)=>$("e-"+k+i).value=value);
    }
    function direction(){
      const effects={};
      for(const k of Object.keys(engine.gestures))effects[k]=[0,1].map(i=>Number($("e-"+k+i).value));
      return engine.direction({lead:$("lead").value,shade:$("shade").value,blend:+$("blend").value,region:$("region").value,effects});
    }
    function selectVoice(){
      if(benchmark)return;
      if($("remember").checked&&preferences())editor.preset(preferences().values);
      sync();
    }
    $("modeNote").textContent=benchmark?"Benchmarks · learning disabled":"Strict · numerical synthesis only";
    $("labIntro").textContent=benchmark?"Listen to every take to reveal the cast. Use the same volume throughout.":"Use the approved passage above (up to 600 characters). Listen to the entire set before picking a favourite. Switching sessions clears these takes.";
    if(benchmark){
      $("memory").remove();$("localOptions").remove();
      $("words").oninput=()=>{$("consent").checked=false;clear();};
      $("consent").onchange=clear;
      $("sample").onclick=()=>{$("words").value=example;$("words").oninput();};
      $("profile").onchange=async()=>{
        const file=$("profile").files[0];design=null;profileError=!!file;
        $("consent").checked=false;clear();const id=job;
        $("loaded").textContent="";
        if(!file)return;
        try{
          if(file.size>4500||!file.name.toLowerCase().endsWith(".json"))throw Error();
          const data=JSON.parse(await file.text());if(id!==job)return;
          design=data.format==="Spindle numerical design 2.8"?SpindleNeural.design(data):engine.design(data);profileError=false;$("loaded").textContent="Numerical design ready.";
        }catch{if(id===job)$("loaded").textContent="Invalid design. Choose a saved numerical preset or reload to clear.";}
        sync();
      };
    }else{
      $("localOptions").hidden=$("memory").hidden=false;
      $("session").onchange=clear;
      $("remember").onchange=()=>{if($("remember").checked&&preferences())msg("Saved settings available. Choose Apply preferences to use them.");};
      $("lead").add(new Option("Auto","Auto"));
      for(const key of Object.keys(engine.moods))for(const id of ["lead","shade"])$(id).add(new Option(key,key));
      const header=el("div","");header.append(el("span","Cue"),el("span","Strength"),el("span","Frequency"));$("effects").append(header);
      for(const [key,name] of Object.entries(engine.gestures)){
        const row=el("div","");row.append(el("span",name));
        for(const i of [0,1]){
          const number=el("input","");number.type="number";number.min=0;number.max=100;number.id="e-"+key+i;
          number.setAttribute("aria-label",name+(i?" frequency":" strength"));
          number.onchange=()=>{number.value=clamp(Number(number.value));editor.invalidate();};
          number.oninput=()=>{number.value=clamp(Number(number.value));editor.invalidate();};
          row.append(number);
        }
        $("effects").append(row);
      }
      setDirection({});
      for(const id of ["lead","shade","blend","region"])$(id).oninput=()=>{$("mixVal").value=$("blend").value+"%";editor.invalidate();};
      $("applyPref").onclick=()=>{const p=preferences();if(p)editor.preset({...inputs().values,...p.values});};
      $("forget").onclick=()=>{try{localStorage.removeItem(key());}catch{profileReadError=true;}sync();};
      $("prefer").onclick=()=>{
        if(!valid()||mode()!=="tune"||!choices()||!state()?.values)return;
        const picked=state(),note=letter(chosen)+" · "+picked.name;
        let warning="";
        try{remember(picked.values);}catch{warning=" Storage unavailable. This choice is temporary.";}
        editor.preset(picked.values);
        msg(note+" applied. Generate speech above to review and export."+warning);
      };
    }
    for(const label of qualities){
      const field=el("label",label),select=el("select","");
      select.add(new Option("Unrated",""));
      for(let i=1;i<=5;i++)select.add(new Option(String(i),String(i)));
      select.onchange=()=>{if(state())state().scores[label]=select.value?+select.value:null;};
      field.append(select);$("ratings").append(field);
    }
    function candidates(s){
      if(mode()==="tune"){
        // Search in opposite directions around the current design, keeping identity fixed.
        const axis=round++%4,scale=round<=4?16:11;
        const axes=neural?[
          {refine:.7,emotion:-1,organic:.85,breathing:.6},
          {transition:1,consonant:-.6,vowels:.55,organic:.65},
          {resonance:.9,softness:.65,harmonic:.75,breathing:.55},
          {comfort:1,robotic:.85,organic:.7,refine:.45}
        ]:[
          {movement:1,micro:.7,depth:.65,restraint:-.6,stability:-.25},
          {flow:1,casual:.7,precision:-.65,rhythm:.8,hesitate:.35},
          {richness:1,intimate:.85,air:.6,fatigue:.3,stability:.45},
          {variation:1,rhythm:.9,drama:.85,hesitate:.55,movement:.5}
        ];
        return [0,-1,1].map(sign=>{
          const values={...s.values};
          for(const [k,n] of Object.entries(axes[axis]))values[k]=clamp(values[k]+sign*scale*n);
          const descriptions=neural?[["Subdued","Expressive"],["Crisp","Fluid"],["Brighter","Warmer"],["Direct","Relaxed"]]:[["Restrained","Animated"],["Precise","Connected"],["Clear","Intimate"],["Measured","Dramatic"]];
          return {voice:s.voice,name:sign?descriptions[axis][sign>0?1:0]:"Current design",values,direction:s.direction};
        });
      }
      if(mode()==="classic"){
        const values=Object.fromEntries(Object.keys(SpindleSpeech.controls).map(k=>[k,s.values[k]]));
        return [{...s,name:neural?"Neural 2.8":"Natural 2.7"},{voice:s.voice,name:"Classic 2.6",values,classic:true}];
      }
      if(mode()==="natural"){
        const values=Object.fromEntries(Object.keys(SpindleNatural.controls).map(k=>[k,s.values[k]]));
        return [{...s,name:"Neural 2.8"},{voice:s.voice,name:"Natural 2.7",values,direction:s.direction,natural:true}];
      }
      const rows=engine.names.map(voice=>({name:voice,voice,direction:s.direction}));
      if(!benchmark)rows.push({...s,name:"My design"});
      else{
        if(design)rows.push({...design,name:"My design"});
        rows.push({stock:"bm_george",name:"George"},{stock:"bf_isabella",name:"Isabella"});
      }
      return rows;
    }
    function diagnostics(r){
      const m=r.metrics;
      const lengths=r.plan.filter(e=>e.p==="_"&&!e.kind&&e.ms>=80).map(e=>Math.round(e.ms));
      return {seconds:m.seconds,wpm:m.wpm,clipped:m.clipped,jumps:m.jumps,activity:m.activity,
        hardJoins:m.hardJoins,edgeRatio:m.edgeRatio,evenTiming:m.evenTiming,guessed:m.guessed,plannedHz:m.plannedHz,breaths:m.breaths,pausesMs:lengths};
    }
    async function prepare(){
      if(!approved()||working||editorBusy)return;
      clear();editor?.halt();editor?.buttons();
      working=true;sync();const id=job;
      try{
        const s=inputs();snapshot=JSON.stringify(s);
        if(!s.approved||!s.text.trim()||s.text.length>(benchmark?300:600))throw Error("Check the rights confirmation and passage length.");
        await wave.checkRegister(SpindleRegister);
        const rows=candidates(s),ready=[];
        for(const row of rows){
          if(job!==id||!valid())return;
          msg("Preparing "+(ready.length+1)+" of "+rows.length+"…");
          await new Promise(resolve=>setTimeout(resolve,5));
          if(job!==id||!valid())return;
          let pcm,metrics;
          if(row.stock){
            if(!benchmark||!["bm_george","bf_isabella"].includes(row.stock))throw Error("Invalid benchmark.");
            await bridge.verify(row.stock);
            if(job!==id||!valid())return;
            pcm=await bridge.speak(s.text,row.stock,1);
          }else{
            const synth=row.classic?SpindleSpeech:row.natural?SpindleNatural:row.epochs?SpindleNeural:engine;
            const r=synth.render(s.text,row.voice,row.values,s.rules,s.speed,row.direction,row.epochs);
            pcm=r.pcm;metrics=diagnostics(r);
          }
          if(job!==id||!valid())return;
          ready.push({name:row.name,values:mode()==="tune"?row.values:undefined,pcm,metrics,scores:{},heard:false});
        }
        samples=shuffled(ready);
        for(const [i] of samples.entries()){
          const b=el("button","");b.append(el("strong",""),el("span",""));b.onclick=()=>listen(i);$("listen").append(b);
        }
        msg("Listen to each take in full. Each completed take is marked Heard.");
      }catch(e){if(job===id)msg(e.message);}
      finally{if(job===id){bridge?.close();working=false;sync();}}
    }
    async function listen(index){
      if(working||editorBusy||!valid())return;
      try{
        stop();editor?.halt();editor?.buttons();chosen=index;
        const take=state();$("letter").textContent=letter(index);
        [...$("ratings").querySelectorAll("select")].forEach((field,i)=>field.value=take.scores[qualities[i]]||"");
        ctx??=new AudioContext();
        const source=ctx.createBufferSource(),buf=ctx.createBuffer(1,take.pcm.length,engine.rate);
        buf.copyToChannel(take.pcm,0);source.buffer=buf;source.connect(ctx.destination);
        playing={source,index};
        source.onended=()=>{
          if(source!==playing?.source)return;
          source.disconnect();playing=null;take.heard=true;sync();
          if(choices()&&!revealed)msg(mode()==="tune"?"Choose a take to apply or reveal the settings.":"All takes heard. Reveal the voices when ready.");
        };
        source.start();sync();await ctx.resume();
      }catch{stop();msg("Check local audio output and try again.");}
    }
    $("prepare").onclick=prepare;
    $("labStop").onclick=()=>working?clear():stop();
    $("discard").onclick=clear;
    $("reveal").onclick=()=>{
      if(!valid()||!choices())return;
      revealed=true;sync();
      for(const [i,b] of [...$("listen").querySelectorAll("button")].entries()){
        const m=samples[i].metrics;
        b.append(el("em",m?[m.wpm+" wpm",m.jumps+" jumps",m.clipped+" clipped",m.guessed+" guesses",
          m.plannedHz?.length?"Pitch plan "+m.plannedHz.join("–")+" Hz":"",m.breaths!=null?m.breaths+" breaths":""].filter(Boolean).join(" · "):"Licensed · playback only"));
      }
      msg("Scores reflect your judgement. Pitch and breaths describe the plan. Save a scorecard before changing this round.");
    };
    $("scorecard").onclick=async()=>{
      if(!revealed||!valid())return;
      const id=job;
      try{
        const pin=await wave.checkRegister(SpindleRegister);
        if(job!==id||!valid())return;
        const report={version:neural?"2.8":"2.7",mode:mode(),registerSha256:pin,scale:"1–5, higher is better. Blank means unrated.",
          results:samples.map(({name,metrics,scores},i)=>({take:letter(i),name,metrics,scores})),
          ...(benchmark?{credits:SpindleRegister.credits}:{})};
        wave.download(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}),"spindle-listening-27.json");
      }catch(e){msg(e.message);}
    };
    window.addEventListener("pagehide",()=>{clear();ctx?.close();ctx=null;});
    if(benchmark)clear();
    return {clear,sync,direction,setDirection,selectVoice,stop};
  }
  if(benchmark)mount(null);else globalThis.SpindleLab=mount;
})();
