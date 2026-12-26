// Two separate pages. The benchmark has a stock bridge and no preference writer.
// The independent laboratory runs with connect-src 'none' and no stock bridge.
(()=>{
  "use strict";
  const clarity35=document.documentElement.dataset.engine==="clarity35",phrasing34=clarity35||document.documentElement.dataset.engine==="phrasing34",resonance33=phrasing34||document.documentElement.dataset.engine==="resonance33";
  const actor32=resonance33||document.documentElement.dataset.engine==="actor32";
  const purity=actor32||document.documentElement.dataset.engine==="purity";
  const wave30=purity||document.documentElement.dataset.engine==="waveform";
  const latest=wave30||document.documentElement.dataset.engine==="voice29";
  const neural=latest||document.documentElement.dataset.engine==="neural";
  const $=id=>document.getElementById(id),engine=clarity35?globalThis.SpindleClarity35:phrasing34?globalThis.SpindlePhrasing34:resonance33?globalThis.SpindleResonance33:actor32?globalThis.SpindleActor32:purity?globalThis.SpindlePurity:wave30?globalThis.SpindleWaveform:latest?globalThis.SpindleVoice29:neural?globalThis.SpindleNeural:globalThis.SpindleNatural,wave=globalThis.SpindleWave;
  const benchmark=document.documentElement.dataset.engine==="comparison";
  const bridge=globalThis.SpindleKokoro;
  const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
  const example="I thought YOU were gone. Can you hear the river?";
  const qualities=["Clarity","Naturalness","Smoothness","Pitch variation","Emotional fit","Breathing","Rhythm","Listening comfort"];
  if(clarity35)qualities.push("Freedom from muffling","Freedom from harshness","Ease of word recognition","Low listening effort");
  if(phrasing34)qualities.push("Pronunciation accuracy","Conversational realism","Word emphasis","Vocal continuity","Ease of extended listening");
  if(resonance33)qualities.push("Vowel stability","Consonant clarity","Breath balance","Long-form comfort");
  if(actor32)qualities.push("Identity consistency","Ease of listening over time");
  if(latest)qualities.push("Warmth","Voice consistency","Emotional authenticity","Articulation");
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
    let blindScores=null,samples=[],chosen=-1,revealed=false,snapshot="",profileReadError=false;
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
    if(latest){
      root.querySelector("small").textContent="Listening tests · 2.9";
      root.querySelector("h2").textContent="Naturalness Laboratory 2.0";
      $("session").add(new Option("My design vs. Neural 2.8","neural"));
      $("session").querySelector('[value="voices"]').textContent="My design + twelve presets";
      $("memory").querySelector("p").textContent="Learn the 16 new controls from your choices and scores. Each preset, primary emotion and reading style has separate numerical preferences. No text, audio or listener details are stored.";
      $("forget").textContent="Forget this preference";
      const choices=el("div","");choices.id="choices29";
      const label=el("label","Listening preference for"),style=el("select","");style.id="purpose29";
      for(const [i,title] of ["Narration","Children’s storytelling","Drama","Comedy","Suspense","Romance","Documentary",
        ...(actor32?["Historical fiction","Character dialogue"]:[]),...Array.from({length:8},(_,i)=>"Character "+(i+1))].entries())style.add(new Option(title,String(i)));
      label.append(style);choices.append(label);$("localOptions").append(choices);
      style.onchange=()=>{clear();sync();};
      $("localOptions").append(el("p","Blind playback matches the average level of active speech. The Neural 2.8 comparison uses matching shared settings. New regional voices use the nearest earlier pronunciation. Signal measurements appear after reveal."));
    }
    if(wave30){
      root.querySelector("small").textContent=purity?"Listening tests · 3.1":"Listening tests · 3.0";
      root.querySelector("h2").textContent=purity?"Naturalness Laboratory 3.1":"Naturalness Laboratory 3.0";
      $("session").add(new Option("Neural vs. Natural 2.9","pair30"),1);
      $("session").add(new Option("Natural vs. Neural vs. Master","trio30"),2);
      $("memory").querySelector("p").textContent="Tune the 16 waveform controls. Preference learning requires Neural or Neural Master. Choices stay separate for each preset, emotion and purpose.";
      if(purity)$("session").add(new Option("Compare all three acoustic treatments","treatments31"),1);
      if(actor32){
        root.querySelector("small").textContent="Listening tests · 3.2";
        root.querySelector("h2").textContent="Naturalness Laboratory 3.2";
        $("session").add(new Option("Compare four versions · blind","trial32"),0);
        $("session").value="trial32";
        $("memory").querySelector("p").textContent="Choose Tune my design with Neural Natural or Neural Studio. Your choices refine the 16 advanced controls separately for each voice, emotion and reading style.";
      }
      if(resonance33){
        root.querySelector("small").textContent="Listening tests · 3.3";
        root.querySelector("h2").textContent="Naturalness Laboratory 3.3";
        $("session").add(new Option("Compare five versions · blind","trial33"),0);
        $("session").value="trial33";
        $("memory").querySelector("p").textContent="Tune with a Resonance treatment. Preferences for the 16 harmonic controls stay separate by voice, emotion and reading style.";
      }
      if(phrasing34){
        root.querySelector("small").textContent="Listening tests · 3.4";
        root.querySelector("h2").textContent="Naturalness Laboratory 3.4";
        $("session").add(new Option("Natural phrasing 3.4 vs. 3.3 · blind","trial34"),0);
        $("session").value="trial34";
        $("memory").querySelector("p").textContent="Tune the 16 phrasing controls for each voice, emotion and reading style. Only numbers are saved.";
      }
      if(clarity35){
        root.querySelector("small").textContent="Listening tests · 3.5";
        root.querySelector("h2").textContent="Naturalness Laboratory 4.0";
        $("session").add(new Option("Hidden phrases · transcription","words35"),0);
        $("session").add(new Option("Compare four clarity treatments · blind","trial35"),0);
        $("session").value="trial35";
        const box=el("div","");box.id="dictation35";box.hidden=true;
        box.innerHTML='<label>Type the words you heard<input type="text" id="heard35" maxlength="220" autocomplete="off" spellcheck="false"></label><button id="lock35">Submit this answer</button><p id="answer35" role="status"></p>';
        $("ratings").before(box);
        $("lock35").onclick=()=>{
          const t=state();
          if(!t?.heard||!t.prompt||t.attempt||revealed||!valid())return;
          t.attempt=SpindleMonitor35.errors(t.prompt,$("heard35").value);
          t.draft="";sync();
        };
        $("heard35").oninput=()=>{if(state()&&!state().attempt)state().draft=$("heard35").value;};
      }
      SpindleLab30.history(root);
    }
    const mode=()=>benchmark?"benchmark":$("session").value;
    const msg=s=>$("labStatus").textContent=s;
    const approved=()=>$("consent").checked&&$("words").value.trim()&&!profileError;
    const inputs=()=>benchmark?{text:$("words").value,approved:$("consent").checked,design}:editor.inputs();
    const valid=()=>approved()&&snapshot===JSON.stringify(inputs());
    const letter=i=>"Take "+String.fromCharCode(65+i);
    const state=()=>samples[chosen];
    const choices=()=>samples.length&&samples.every(s=>s.heard&&(!s.prompt||s.attempt));
    const key=()=>latest?(clarity35?"spindle.35.tuning.":phrasing34?"spindle.34.tuning.":resonance33?"spindle.33.tuning.":actor32?"spindle.32.tuning.":purity?"spindle.31.tuning.":wave30?"spindle.30.tuning.":"spindle.29.tuning.")+$("voice").value+"."+$("lead").value+"."+$("purpose29").value:neural?"spindle.28.tuning."+$("voice").value+"."+$("lead").value:"spindle.27.tuning."+$("voice").value;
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
      if(latest)$("purpose29").disabled=locked;
      $("prefer").hidden=mode()!=="tune";
      $("prefer").disabled=locked||!choices()||!state()?.heard;
      $("scorecard").disabled=locked||!revealed;
      $("judge").hidden=chosen<0;
      if(clarity35){
        const t=state();
        $("dictation35").hidden=!t?.prompt;
        $("heard35").value=t?.draft||"";
        $("heard35").disabled=$("lock35").disabled=locked||!t?.heard||!!t?.attempt;
        $("answer35").textContent=!t?.prompt?"":revealed?t.prompt+" · "+t.attempt.errors+" word errors / "+t.attempt.words:
          t.attempt?"Answer recorded. Finish the other takes before revealing.":"Listen in full, then submit. Leave blank if you could not understand anything.";
      }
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
      job++;working=false;bridge?.close();stop();blindScores=null;samples=[];chosen=-1;revealed=false;snapshot="";
      $("listen").replaceChildren();sync();
      msg(approved()?"Ready for a new round.":"Add a passage and confirm its source above.");
    }
    function setDirection(d){
      if(benchmark)return;
      const config=engine.direction(d);
      if(clarity35)$("reconstruction35").value=config.reconstruction;
      if(phrasing34)$("director34").value=config.director;
      if(wave30)$("synthesis").value=config.mode;
      if(purity)$("treatment").value=config.treatment;
      if(actor32)for(const k of ["intent","relationship","delivery"])$(k+"32").value=config[k];
      for(const k of ["lead","shade","blend","region"])$(k).value=config[k];
      $("mixVal").value=config.blend+"%";
      for(const [k,pair] of Object.entries(config.effects))pair.forEach((value,i)=>$("e-"+k+i).value=value);
    }
    function direction(){
      const effects={};
      for(const k of Object.keys(engine.gestures))effects[k]=[0,1].map(i=>Number($("e-"+k+i).value));
      return engine.direction({...(clarity35?{reconstruction:$("reconstruction35").value}:{}),...(phrasing34?{director:$("director34").value}:{}),lead:$("lead").value,shade:$("shade").value,blend:+$("blend").value,region:$("region").value,effects,...(actor32?{intent:$("intent32").value,relationship:$("relationship32").value,delivery:$("delivery32").value}:{}),...(purity?{treatment:$("treatment").value}:{}),...(wave30?{mode:$("synthesis").value}:{})});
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
          design=data.format==="Spindle numerical design 3.5"?SpindleClarity35.design(data):data.format==="Spindle numerical design 3.4"?SpindlePhrasing34.design(data):data.format==="Spindle numerical design 3.3"?SpindleResonance33.design(data):data.format==="Spindle numerical design 3.2"?SpindleActor32.design(data):data.format==="Spindle numerical design 3.1"?SpindlePurity.design(data):data.format==="Spindle numerical design 3.0"?SpindleWaveform.design(data):data.format==="Spindle numerical design 2.9"?SpindleVoice29.design(data):data.format==="Spindle numerical design 2.8"?SpindleNeural.design(data):engine.design(data);profileError=false;$("loaded").textContent="Numerical design ready.";
        }catch{if(id===job)$("loaded").textContent="Invalid design. Choose a saved numerical preset or reload to clear.";}
        sync();
      };
    }else{
      $("localOptions").hidden=$("memory").hidden=false;
      $("session").onchange=()=>{
        clear();
        if(clarity35)$("labIntro").textContent=mode()==="words35"?
          "Each treatment reads a different built-in phrase. Type only what you heard. Your answers stay in this tab and are cleared on submission. Only counts enter the scorecard.":
          "Use the approved passage above, up to 600 characters. Rate each take before revealing its treatment.";
      };
      if(actor32)for(const k of ["intent","relationship","delivery"])$(k+"32").onchange=()=>editor.invalidate();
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
      select.onchange=()=>{
        if(!state())return;
        state().scores[label]=select.value?+select.value:null;
        if(latest&&revealed&&["neural","pair30","trio30","trial32","trial33","trial34","trial35","words35"].includes(mode()))msg("Scores were edited after reveal. Start another round to rate blind.");
      };
      field.append(select);$("ratings").append(field);
    }
    function candidates(s){
      if(clarity35&&["trial35","words35"].includes(mode())){
        if(!engine.resonant(s.direction.treatment))throw Error("Choose a Resonance base for a clarity comparison.");
        const prompts=shuffled(["Pack the red case.","Keep the blue key.","Take the soft shoes.","Push the green gate.",
          "Find the small bell.","Open the cold room.","Watch the gold ship.","Move the black lamp.",
          "Turn the white page.","Touch the brown coat.","Pull the bright stone.","Close the warm shop."]);
        return engine.reconstructions.map((name,i)=>({...s,name,prompt:mode()==="words35"?prompts[i]:null,
          direction:{...s.direction,reconstruction:name}}));
      }
      if(clarity35&&mode()==="trial34")s={...s,direction:{...s.direction,reconstruction:"Legacy"}};
      if(phrasing34&&mode()==="trial34"){
        if(!engine.resonant(s.direction.treatment)||s.direction.director==="Off")throw Error("Choose a Resonance treatment and Auto or Manual.");
        if(s.rules.includes("#"))throw Error("Remove numbered rules for a comparison with 3.3. Global rules work in both.");
        return [{...s,name:"Natural phrasing 3.4"},{...s,name:"Resonance 3.3",direction:{...s.direction,director:"Off"}}];
      }
      if(resonance33&&mode()==="trial33"){
        if(!s.direction.mode.startsWith("Neural"))throw Error("Choose Neural or Neural Master to compare five versions.");
        return ["Studio Clean","Neural Studio",...SpindleHarmonics.treatments].map(treatment=>
          ({...s,name:treatment,direction:{...s.direction,treatment,...(phrasing34?{director:"Off"}:{}),...(clarity35?{reconstruction:"Legacy"}:{})}}));
      }
      if(actor32&&mode()==="trial32"){
        if(!s.direction.mode.startsWith("Neural"))throw Error("Choose Neural or Neural Master to compare all four versions.");
        return ["Original","Studio Clean","Neural Natural","Neural Studio"].map(treatment=>
          ({...s,name:treatment,direction:{...s.direction,treatment,...(phrasing34?{director:"Off"}:{}),...(clarity35?{reconstruction:"Legacy"}:{})}}));
      }
      if(purity&&mode()==="treatments31")return SpindlePurity.treatments.map(treatment=>
        ({...s,name:treatment,direction:{...s.direction,treatment,...(phrasing34?{director:"Off"}:{}),...(clarity35?{reconstruction:"Legacy"}:{})}}));
      if(wave30&&["pair30","trio30"].includes(mode())){
        const variants=["Natural","Neural"];
        if(mode()==="trio30")variants.push("Neural Master");
        return variants.map(m=>({...s,name:m==="Natural"?"Natural Voice 2.9":m+" 3.0",direction:{...s.direction,mode:m,...(purity?{treatment:"Original"}:{})}}));
      }
      if(mode()==="tune"){
        // Search in opposite directions around the current design, keeping identity fixed.
        const axis=round++%4,scale=round<=4?16:11;
        if(wave30&&!s.direction.mode.startsWith("Neural"))throw Error("Choose Neural or Neural Master to tune the waveform.");
        if(resonance33&&!engine.resonant(s.direction.treatment))throw Error("Choose a Resonance treatment before tuning.");
        if(actor32&&!engine.advanced(s.direction.treatment))throw Error("Choose Neural Natural or Neural Studio for advanced tuning.");
        if(phrasing34&&s.direction.director==="Off")throw Error("Enable the performance director before tuning.");
        const axes=phrasing34?[
          {focus34:1,subtext34:.9,continuity34:.7,restraint34:-.75},
          {connected34:1,reduce34:.72,link34:.91,elastic34:.62},
          {close34:1,fragile34:.66,breath34:.73,improv34:.51},
          {suspense34:1,pause34:.82,hesitate34:.69,rhythm34:.8}
        ]:resonance33?[
          {feeling33:1,travel33:.76,anchor33:-.65,detail33:.8},
          {smooth33:1,aperture33:.71,link33:.79,phase33:.72},
          {warmth33:1,balance33:-.75,decay33:.67,overtone33:-.8},
          {softness33:.85,sync33:.68,flow33:.97,stable33:.7}
        ]:actor32?[
          {spontaneous:.72,pitchBend:1,subtle:-.8,conversational:.83},
          {articulate:-1,softEdge:.76,fluidVowel:.8,flex:.7},
          {foldSoft:.85,cavity:1,complexity:-.74,polish:.53},
          {exertion:.87,connection:.83,breathLink:.7,steadyAir:-.63}
        ]:wave30?[
          {texture:1,momentum:.84,drift:.7,identity:-.55},
          {attack:-.82,continuity:1,sustain:.67,airMix:.6},
          {density:1,transparency:-.57,purity:.68,excitation:.52},
          {waveform:.87,suppress:1,deess:.62,spectral:.8}
        ]:latest?[
          {shift:.9,vulnerability:1,effort:.65,stretch:.75},
          {blending:1,reduction:.7,jaw:-.5,tongue:-.6},
          {openness:.8,tractLength:.7,chest:1,rounding:.6},
          {pressure:-.9,closure:-.8,elasticity:.85,onset:-1}
        ]:neural?[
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
          const descriptions=phrasing34?[["Subdued","Expressive"],["Distinct","Connected"],["Projected","Intimate"],["Direct","Dramatic"]]:neural?[["Subdued","Expressive"],["Crisp","Fluid"],["Brighter","Warmer"],["Direct","Relaxed"]]:[["Restrained","Animated"],["Precise","Connected"],["Clear","Intimate"],["Measured","Dramatic"]];
          return {voice:s.voice,name:sign?descriptions[axis][sign>0?1:0]:"Current design",values,direction:s.direction};
        });
      }
      if(latest&&["neural","classic","natural"].includes(mode())){
        const old=engine.baseline(wave30?engine.previous(s):s);
        const row={...old,old:true,name:"Neural 2.8"};
        if(mode()!=="neural"){
          const classic=mode()==="classic";
          row.name=classic?"Classic 2.6":"Natural 2.7";
          row.classic=classic;row.natural=!classic;
          row.values=Object.fromEntries(Object.keys((classic?SpindleSpeech:SpindleNatural).controls).map(k=>[k,s.values[k]]));
        }
        return [{...s,name:purity?s.direction.mode+" · "+s.direction.treatment:wave30?s.direction.mode+" 3.0":"Natural Voice 2.9"},row];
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
    // Match active audio levels for listening only. Never alter the
    // rendered source or analyse licensed benchmark signals.
    function matchLevels(rows){
      let target=Infinity;
      for(const row of rows){
        let energy=0,count=0;
        for(let i=0;i<row.pcm.length;i+=480){
          const end=Math.min(row.pcm.length,i+480);
          let sum=0;
          for(let j=i;j<end;j++)sum+=row.pcm[j]**2;
          if(sum>.00012*(end-i)){energy+=sum;count+=end-i;}
        }
        row.rms=Math.sqrt(energy/count);
        if(!(row.rms>0))throw Error("Silent take. Adjust the voice before comparing.");
        target=Math.min(target,row.rms);
      }
      for(const row of rows){
        const gain=target/row.rms;
        row.metrics.playbackGain=+gain.toFixed(5);
        for(let j=0;j<row.pcm.length;j++)row.pcm[j]*=gain;
      }
    }
    function diagnostics(r){
      const m=r.metrics;
      const lengths=r.plan.filter(e=>e.p==="_"&&!e.kind&&e.ms>=80).map(e=>Math.round(e.ms));
      return {...(m.clarity35?{clarity35:m.clarity35}:{}),...(resonance33?{monitor33:m.monitor33}:{}),...(actor32?{monitor32:m.monitor32}:{}),...(purity?{acoustic:m.acoustic}:{}),...(wave30?{backend:m.backend,passes:m.passes,identityShiftSt:m.identityShiftSt,signalChangePct:m.signalChangePct}:{}),...(latest?{vowelJoinDb:m.vowelJoinDb,pitchJoinSemitones:m.pitchJoinSemitones,
          smoothnessRms:m.smoothnessRms,rhythmSpread:m.rhythmSpread,spectralBalanceDb:m.spectralBalanceDb,
          moodChanges:m.moodChanges,midWordBreaths:m.midWordBreaths}:{}),seconds:m.seconds,wpm:m.wpm,clipped:m.clipped,jumps:m.jumps,activity:m.activity,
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
            const synth=(clarity35&&!row.old)||row.format==="Spindle numerical design 3.5"?SpindleClarity35:(phrasing34&&!row.old)||row.format==="Spindle numerical design 3.4"?SpindlePhrasing34:(resonance33&&!row.old)||row.format==="Spindle numerical design 3.3"?SpindleResonance33:(actor32&&!row.old)||row.format==="Spindle numerical design 3.2"?SpindleActor32:(purity&&!row.old)||row.format==="Spindle numerical design 3.1"?SpindlePurity:wave30&&!row.old||row.format==="Spindle numerical design 3.0"?SpindleWaveform:row.classic?SpindleSpeech:row.natural?SpindleNatural:row.old?SpindleNeural:latest||row.format==="Spindle numerical design 2.9"?SpindleVoice29:row.epochs?SpindleNeural:engine;
            const run=wave30&&synth===engine&&$("gpu30").checked?synth.renderGPU:synth.render;
            const r=await run(row.prompt||s.text,row.voice,row.values,row.prompt?"":s.rules,s.speed,row.direction,row.epochs);
            pcm=r.pcm;metrics=diagnostics(r);
          }
          if(job!==id||!valid())return;
          ready.push({name:row.name,prompt:row.prompt,values:mode()==="tune"?row.values:undefined,pcm,metrics,scores:{},heard:false});
        }
        if(latest)matchLevels(ready);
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
        if(wave30)SpindleLab30.stop();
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
      if(latest)blindScores=samples.map(s=>({...s.scores}));
      revealed=true;sync();
      for(const [i,b] of [...$("listen").querySelectorAll("button")].entries()){
        const m=samples[i].metrics;
        b.append(el("em",m?[m.wpm+" wpm",m.jumps+" jumps",m.clipped+" clipped",m.guessed+" guesses",
          m.plannedHz?.length?"Pitch plan "+m.plannedHz.join("–")+" Hz":"",m.breaths!=null?m.breaths+" breaths":"",
          m.monitor33?(m.monitor33.periodicity!=null?"Measured periodicity "+m.monitor33.periodicity:""):m.monitor32?.vowelPeriodicity!=null?"Vowel periodicity "+m.monitor32.vowelPeriodicity:"",m.acoustic?m.acoustic.after.flags+" listening cues":"",m.rhythmSpread!=null?m.rhythmSpread+"% timing spread":"",
          m.moodChanges!=null?m.moodChanges+" mood changes":""].filter(Boolean).join(" · "):"Licensed · playback only"));
      }
      if(clarity35&&["trial35","words35"].includes(mode())){
        if(mode()==="words35"){
          for(const [i,t] of samples.entries())$("listen").children[i].append(el("em",t.prompt+" · "+t.attempt.wer+"% word error rate"));
          msg("Word errors include missed, substituted and extra words. Each treatment had a different phrase. Repeat before drawing conclusions.");
        }else{
          msg("Your blind clarity ratings · "+samples.map(t=>t.name+" "+(t.scores.Clarity??"unrated")).join(" · ")+". Check listening comfort and word recognition before deciding.");
        }
        return;
      }
      if(wave30)SpindleLab30.record(samples,mode());
      if(phrasing34&&mode()==="trial34"){
        const [a,b]=["Natural phrasing 3.4","Resonance 3.3"].map(name=>samples.find(s=>s.name===name).scores);
        const deltas=qualities.filter(k=>Number.isFinite(a[k])&&Number.isFinite(b[k])).map(k=>k+" "+(a[k]>b[k]?"+":"")+(a[k]-b[k]));
        msg(deltas.length?"Your ratings for 3.4 minus 3.3 · "+deltas.join(" · "):"Rate both takes before revealing to compare your scores. Try a short question and answer.");
        return;
      }
      if(resonance33&&mode()==="trial33"){
        const rated=samples.filter(s=>Number.isFinite(s.scores.Naturalness));
        if(rated.length!==5)msg("Rate naturalness on all five takes before revealing to compare your choices. Save a scorecard or try a new passage.");
        else{
          const top=Math.max(...rated.map(s=>s.scores.Naturalness));
          msg("Highest naturalness score · "+top+"/5 · "+rated.filter(s=>s.scores.Naturalness===top).map(s=>s.name).join(", ")+". Repeat with unfamiliar lines before changing any defaults.");
        }
        return;
      }
      if(actor32&&mode()==="trial32"){
        const scores=t=>samples.find(s=>s.name===t).scores;
        const delta=key=>scores("Neural Studio")[key]-scores("Studio Clean")[key];
        const keys=["Naturalness","Smoothness","Emotional fit"];
        msg(keys.every(k=>Number.isFinite(scores("Studio Clean")[k])&&Number.isFinite(scores("Neural Studio")[k]))?
          "Your blind ratings for Neural Studio relative to Studio Clean · "+keys.map(k=>k+" "+(delta(k)>0?"+":"")+delta(k)).join(" · ")+". Repeat with other lines before changing your defaults.":
          "Rate smoothness, naturalness and emotional fit before reveal for a direct comparison. Save your scorecard or try another passage.");
        return;
      }
      if(latest&&["neural","pair30"].includes(mode())){
        const results=samples.map(s=>s.scores.Naturalness);
        const winner=results[0]===results[1]?"Both versions received the same naturalness rating.":
          samples[results[0]>results[1]?0:1].name+" received your higher naturalness rating.";
        msg(results.every(Number.isFinite)?winner+" Save a scorecard to keep this comparison.":"For a blind comparison, rate naturalness on both takes before revealing the voices.");
        return;
      }
      msg("Scores reflect your judgement. Pitch and breaths describe the plan. Save a scorecard before changing this round.");
    };
    $("scorecard").onclick=async()=>{
      if(!revealed||!valid())return;
      const id=job;
      try{
        const pin=await wave.checkRegister(SpindleRegister);
        if(job!==id||!valid())return;
        const report={...(latest?{blindScores,purpose:+$("purpose29").value,preset:$("voice").value,epochs:engine.epochs(),direction:direction(),settings:inputs().values}:{}),version:clarity35?"3.5":phrasing34?"3.4":resonance33?"3.3":actor32?"3.2":purity?"3.1":wave30?"3.0":latest?"2.9":neural?"2.8":"2.7",mode:mode(),registerSha256:pin,scale:"1–5, higher is better. Blank means unrated.",
          results:samples.map(({name,metrics,scores,attempt},i)=>({take:letter(i),name,metrics,scores,attempt})),
          ...(benchmark?{credits:SpindleRegister.credits}:{})};
        wave.download(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}),clarity35?"spindle-listening-35.json":phrasing34?"spindle-listening-34.json":resonance33?"spindle-listening-33.json":actor32?"spindle-listening-32.json":purity?"spindle-listening-31.json":wave30?"spindle-listening-30.json":latest?"spindle-listening-29.json":"spindle-listening-27.json");
      }catch(e){msg(e.message);}
    };
    window.addEventListener("pagehide",()=>{clear();ctx?.close();ctx=null;});
    if(benchmark)clear();
    return {clear,sync,direction,setDirection,selectVoice,stop};
  }
  if(benchmark)mount(null);else globalThis.SpindleLab=mount;
})();
