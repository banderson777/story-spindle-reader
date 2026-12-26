(() => {
  "use strict";
  const demo = "At half past four, the rain stopped. “Shall we walk to the station?” she asked, folding the map into her coat pocket.";
  const voices = { bf_emma: "Emma", bf_isabella: "Isabella", bm_george: "George", bm_lewis: "Lewis" };

  function passages(text) {
    const result = [];
    result.sceneBreaks=new Set();
    const sentences = new Intl.Segmenter("en-GB", { granularity: "sentence" });
    for (const line of text.split(/\r?\n/)) {
      if(!line.trim())result.sceneBreaks.add(result.length);
      for (const { segment } of sentences.segment(line)) {
        let s = segment.trim();
        while (s.length > 300) {
          const space = s.slice(0, 300).search(/\s+\S*$/u);
          const cut = space > 100 ? space : /[\uD800-\uDBFF]/.test(s[299]) ? 299 : 300;
          result.push(s.slice(0, cut));
          s = s.slice(cut).trimStart();
        }
        if (s && /[\p{L}\p{N}]/u.test(s)) result.push(s);
      }
    }
    return result;
  }

  const paths = {
    play: "M6 4L20 12L6 20Z", pause: "M5 4H10V20H5ZM14 4H19V20H14Z",
    back: "M4 5H7V19H4ZM20 5L8 12L20 19Z", next: "M20 5H17V19H20ZM4 5L16 12L4 19Z",
    stop: "M5 5H19V19H5Z", close: "M5 6L6 5L12 11L18 5L19 6L13 12L19 18L18 19L12 13L6 19L5 18L11 12Z"
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
  }
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "closed" });
  const $ = id => root.getElementById(id);
  root.innerHTML = `
    <style>
      :host { all:initial; position:fixed; top:104px; right:24px; z-index:2147483646; color-scheme:light; }
      * { box-sizing:border-box }
      article { width:min(350px, calc(100vw - 36px)); max-height:calc(100vh - 122px); overflow:auto;
        background:#fffdf8; color:#143e3c; border-radius:20px; font:14px/1.45 "Segoe UI",Arial,sans-serif;
        box-shadow:0 10px 48px #0e322c30,0 1px 5px #143e3c26; text-align:left }
      header,footer,.row,nav { display:flex;align-items:center;gap:12px }
      header { background:#103f3b;color:#fffdf8;padding:15px 16px 15px 20px; cursor:move;touch-action:none;user-select:none }
      strong { font: bold 19px Georgia,serif; flex:1;letter-spacing:-.4px }
      button,select { font:inherit;cursor:pointer;color:inherit }
      button { display:grid;place-items:center;border:none;border-radius:50%;background:none;width:36px;height:36px;padding:0 }
      button:hover { background:#17696118 }
      header button:hover { background:#ffffff1c }
      button:disabled { opacity:.27;cursor:default }
      :focus-visible { outline:3px solid #ed964b;outline-offset:2px }
      section { padding:19px 21px 16px }
      label, .meta { color:#496865;font-size:12px;font-weight:600 }
      .meta { display:flex;justify-content:space-between }
      #kind { letter-spacing:1.15px;text-transform:uppercase;font-size:11px }
      #quote { font:19px/1.38 Georgia,serif;max-height:132px;overflow:auto;margin:10px 0 16px;overflow-wrap:anywhere;white-space:pre-wrap }
      progress { display:block;width:100%;height:4px;appearance:none;border:0 }
      progress::-webkit-progress-bar { background:#e2e9e3;border-radius:4px }
      progress::-webkit-progress-value { background:#ce663f;border-radius:4px }
      nav { justify-content:center;margin:15px 0;gap:18px }
      #toggle { background:#14685d;color:white;width:54px;height:54px;box-shadow:0 4px 9px #115e5429 }
      #toggle:hover { background:#0c5048 }
      #toggle svg { width:26px;height:26px }
      label { flex:1.5 }
      label+label { flex:1 }
      select { display:block;width:100%;margin-top:5px;border:1px solid #cddbd3;border-radius:9px;padding:8px;background:#fff;font-size:14px;font-weight:500;color:#163d3a }
      footer { padding:12px 20px;background:#ecf3ec;font-size:12px;gap:8px }
      footer::before { content:"";width:7px;height:7px;flex:none;border-radius:50%;background:#277460 }
      #status { flex:1;min-width:0;overflow-wrap:anywhere }
      #readerVersion { color:#486660;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;align-self:flex-end }
      footer:has(.error) { background:#fce9e2;color:#862e0e }
      footer:has(.error)::before { background:#b44c24 }
      #guide { margin-top:16px;display:flex;align-items:center;justify-content:space-between;gap:8px }
      #guide button { width:auto;height:auto;padding:6px 9px;color:#106959;
        font-size:13px;font-weight:600;border-radius:7px }
      #guide #refresh { background:#ecf3ec }
      #guide #refresh:hover { background:#dcebe1 }
      #guide #help { margin-left:auto }
      #modes { display:flex;flex-wrap:wrap;gap:4px;background:#edf2eb;padding:4px;border-radius:10px;margin-bottom:16px }
      #modes button { font:600 12px "Segoe UI",sans-serif;flex:1;width:auto;height:31px;border-radius:7px }
      #modes button[aria-pressed=true] { background:#15665d;color:white }
      #modes #library40 {flex-basis:100%}
      #modes button:disabled {cursor:default}
      #export28{font:600 14px "Segoe UI",sans-serif;border:1px solid #a2c5b9;color:#135847;background:#edf6ef;border-radius:9px;width:100%;margin-top:6px}
      #export28:hover{background:#dbecdf}
      #design26 {font-size:12px;width:auto;height:28px;color:#116457;border-radius:6px}
      #confirm26:not([hidden]) {display:block;margin-top:8px}
      [hidden] { display:none }
    </style>
    <article aria-label="Story Spindle Reader">
      <header>
        <svg width="29" height="30" viewBox="0 0 32 32" fill="none" stroke="#ffbc88" stroke-width="3.5" stroke-linecap="round" aria-hidden="true">
          <path d="M3 13v6m6-12v18m7-22v26m7-21v16m6-11v6"/>
        </svg>
        <strong>Story Spindle Reader</strong>
        <button id="close" title="Close and clear" aria-label="Close and clear"></button>
      </header>
      <section>
        <div id="modes"><button aria-pressed="true" id="standard">Standard</button><button aria-pressed="false" id="strict26">Strict</button><button id="story">Storyteller</button><button id="cast">Full Cast</button><button aria-pressed="false" id="library40">Neural Library · UK &amp; US</button></div>
        <div class="meta"><span id="kind"></span><span id="count"></span></div>
        <div id="quote"></div>
        <progress id="progress" aria-label="Reading progress"></progress>
        <nav aria-label="Playback">
          <button id="back" title="Previous passage" aria-label="Previous passage"></button>
          <button id="toggle"></button>
          <button id="next" title="Next passage" aria-label="Next passage"></button>
          <button id="stop" title="Stop and rewind" aria-label="Stop and rewind"></button>
        </nav>
        <div class="row">
          <label id="stock26">English voice<select id="voice">
            <optgroup label="UK · Original voices"><option value="bf_emma">Emma</option><option value="bf_isabella">Isabella</option>
            <option value="bm_george">George</option><option value="bm_lewis">Lewis</option></optgroup>
          </select></label>
          <label id="original26" hidden>Independent voice<select id="preset26"></select></label>
          <label hidden id="stock40">Library voice<select id="voice40"><option value="joe">Joe</option><option value="mike">Mike</option></select></label>
          <label>Speed<select id="speed"></select></label>
        </div>
        <label hidden id="options40">Delivery<select id="mode40"><option>Original</option><option>Paced</option><option value="Auto">Auto director</option><optgroup label="Manual performance"><option>Joy</option><option>Relief</option><option>Whisper</option><option>Sadness</option><option>Anger</option><option>Fear</option><option>Question</option><option>Affection</option><option>Suspicion</option></optgroup></select></label>
        <label id="confirm26" hidden><input id="permit26" type="checkbox"> <span id="terms26">I have rights to this text and it contains no protected or private material.</span></label>
        <button id="design26">Kokoro credits and source details ↗</button>
        <button id="export28">Export audio · MP3 or WAV</button>
        <div id="guide">
          <button id="refresh" title="Load the current cursor position or selection">Read from here</button>
          <button id="preview">Try a voice</button>
          <button id="help">Help</button>
        </div>
      </section>
      <footer><span id="status" role="status"></span><small id="readerVersion"></small></footer>
    </article>`;
  const release=chrome.runtime.getManifest().version;
  $("readerVersion").textContent="v"+release.replace(/^(\d+\.\d+)\.0$/, "$1");
  $("readerVersion").title="Story Spindle Reader "+release;
  for (const name of ["back", "next", "stop", "close"]) $(name).innerHTML = icon(name);
  for (let n = 7; n <= 15; n++) $("speed").add(new Option((n/10).toFixed(1) + "×", n/10));
  $("speed").value = "1";
  $("help").onclick = () => chrome.runtime.sendMessage({type:"help"});
  $("preview").onclick = () => open(demo, "Voice preview");
  // Preserve the editor's focus when picking up a new position with the mouse.
  $("refresh").onmousedown = event => event.preventDefault();
  $("refresh").onclick = readHere;

  let manuscript = "", parts = [], index = 0, active = false, paused = false, finished = false;
  for (const id of ["story","cast"]) $(id).onclick = () => {
    reset(true);
    draw();
    chrome.runtime.sendMessage({type:"studio", cast:id === "cast"});
  };
  let stock40=false,isolated=false,design=null,loaded26=false;
  const synth=globalThis.SpindleSpeech;
  const natural=globalThis.SpindleNatural,neural=globalThis.SpindleNeural;
  const voice29=globalThis.SpindleVoice29;
  if(neural)for(const name of neural.names)$("preset26").add(new Option(name+" · Neural 2.8","net-"+name));
  if(globalThis.SpindleClarity35)SpindleClarity35.reconstructions.forEach((r,i)=>{
    $("preset26").add(new Option("Rowan · "+r+" 3.5","c35-"+i));
  });
  if(globalThis.SpindlePhrasing34)$("preset26").add(new Option("Rowan · Natural phrasing 3.4","p34-Rowan"));
  if(globalThis.SpindleResonance33)SpindleHarmonics.treatments.forEach((t,i)=>{
    $("preset26").add(new Option("Rowan · "+t+" 3.3","r33-"+i));
  });
  if(globalThis.SpindleActor32){
    $("preset26").add(new Option("Rowan · Neural Natural 3.2","n32-Rowan"));
    $("preset26").add(new Option("Rowan · Neural Studio 3.2","s32-Rowan"));
  }
  if(globalThis.SpindlePurity)for(const name of SpindlePurity.names){
    $("preset26").add(new Option(name+" · Clean 3.1","v31-"+name));
    $("preset26").add(new Option(name+" · Studio Clean 3.1","s31-"+name));
  }
  if(globalThis.SpindleWaveform)for(const name of SpindleWaveform.names)$("preset26").add(new Option(name+" · Neural 3.0","v30-"+name));
  if(voice29)for(const name of voice29.names)$("preset26").add(new Option(name+" · Natural 2.9","v29-"+name));
  if(natural)for(const name of natural.names)$("preset26").add(new Option(name+" · 2.7","new-"+name));
  if(synth)for(const name of synth.names)$("preset26").add(new Option(name+" · Classic",name));
  let loaded41=false,preferred41="";
  async function choices41(){
    if(loaded41)return;
    loaded41=true;
    const list=$("voice40");
    if(preferred41&&!["joe","mike"].includes(preferred41)){
      list.add(new Option("Checking saved voice…",preferred41));list.value=preferred41;
    }
    const rows=await chrome.runtime.sendMessage({type:"voices41"}).catch(()=>[]);
    const selected=list.value;
    list.length=2;
    for(const [id,label] of rows||[])list.add(new Option(label,id));
    if(![...list.options].some(o=>o.value===selected))list.add(new Option("Unavailable · check rights",selected));
    list.value=selected;draw();
  }
  function setStrict(on,persist=true,library=false){
    reset(true);isolated=on;stock40=library;
    if(library)choices41();
    $("library40").setAttribute("aria-pressed",String(library));
    $("stock40").hidden=$("options40").hidden=!library;
    $("terms26").textContent=library?"I have rights to this original, unprotected text. Private local use only. No personal data, impersonation, cloning or publication.":"I have rights to this text and it contains no protected or private material.";
    $("permit26").checked=false;
    $("standard").setAttribute("aria-pressed",String(!on&&!library));
    $("strict26").setAttribute("aria-pressed",String(on));
    $("story").disabled=$("cast").disabled=on;
    $("stock26").hidden=on||library;$("original26").hidden=!on;$("confirm26").hidden=!on&&!library;
    $("design26").textContent=library?"Neural Voice Library 4.1 ↗":on?"Voice Designer 3.5 & laboratory ↗":"Kokoro credits and source details ↗";
    if(persist)chrome.storage.local.set({reading26:on,library40:library});
    draw();
  }
  function selectedIndependent(){
    const preset=$("preset26").value;
    if(preset==="mine")return design;
    if(/^c35-[0-3]$/.test(preset))return {name:"Rowan",engine:"3.5",values:{},direction:{mode:"Neural",treatment:"Natural Resonance",director:"Auto",reconstruction:SpindleClarity35.reconstructions[+preset.at(-1)]},epochs:4};
    if(preset==="p34-Rowan")return {name:"Rowan",engine:"3.4",values:{},direction:{mode:"Neural",treatment:"Natural Resonance",director:"Auto"},epochs:4};
    if(/^r33-[0-2]$/.test(preset))return {name:"Rowan",engine:"3.3",values:{},direction:{mode:"Neural",treatment:SpindleHarmonics.treatments[+preset.at(-1)]},epochs:4};
    if(/^[ns]32-Rowan$/.test(preset))return {name:"Rowan",engine:"3.2",values:{},direction:{mode:"Neural",treatment:preset[0]==="n"?"Neural Natural":"Neural Studio"},epochs:4};
    if(/^[vs]31-/.test(preset))return {name:preset.slice(4),engine:"3.1",values:{},direction:{mode:"Neural",treatment:preset[0]==="v"?"Clean":"Studio Clean"},epochs:4};
    if(preset.startsWith("v30-"))return {name:preset.slice(4),engine:"3.0",values:{},direction:{mode:"Neural"},epochs:4};
    if(preset.startsWith("v29-"))return {name:preset.slice(4),engine:"2.9",values:{},direction:{},epochs:4};
    if(preset.startsWith("net-"))return {name:preset.slice(4),values:{},direction:{},epochs:4};
    if(preset.startsWith("new-"))return {name:preset.slice(4),values:{},direction:{}};
    return {name:preset,values:{}};
  }
  $("export28").onclick=()=>{
    reset(true);draw();
    chrome.runtime.sendMessage({type:"export28"});
  };
  $("strict26").onclick=()=>setStrict(true);
  $("library40").onclick=()=>setStrict(false,true,true);
  $("voice40").onchange=$("mode40").onchange=()=>{
    reset(true);$("permit26").checked=false;
    chrome.storage.local.set({voice40:$("voice40").value,mode40:$("mode40").value});draw();
  };
  $("standard").onclick=()=>{if(isolated||stock40)setStrict(false);$("toggle").focus();};
  $("design26").onclick=()=>chrome.runtime.sendMessage({type:stock40?"library40":isolated?"independent26":"licensed26"});
  $("permit26").onchange=()=>{if(!$("permit26").checked)reset(true);draw();};
  $("preset26").onchange=()=>{reset(true);draw();};
  let context, source, port, pending, error = "", version = 0;
  const ready = new Map();
  let changed = false;
  Promise.all([chrome.storage.local.get(["voice","speed","reading26","design26","library40","voice40","mode40"]),
    chrome.runtime.sendMessage({type:"standardVoices"}).catch(()=>[])]).then(([{voice,speed,reading26,design26,library40,voice40,mode40},ids]) => {
    const groups=new Map();
    for(const id of ids||[]){
      if(Object.hasOwn(voices,id))continue;
      const prefix=id.slice(0,2);
      if(!groups.has(prefix)){
        const group=document.createElement("optgroup");
        group.label=(id[0]==="a"?"US":"UK")+" · "+(id[1]==="f"?"Female":"Male");
        groups.set(prefix,group);$("voice").append(group);
      }
      voices[id]=id[3].toUpperCase()+id.slice(4);
      groups.get(prefix).append(new Option(voices[id],id));
    }
    loaded26=true;
    if(design26&&synth){
      try{
        if(design26.format==="Spindle numerical design 3.5"){
          const d=SpindleClarity35.design(design26);
          design={engine:"3.5",name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs};
        }else if(design26.format==="Spindle numerical design 3.4"){
          const d=SpindlePhrasing34.design(design26);
          design={engine:"3.4",name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs};
        }else if(design26.format==="Spindle numerical design 3.3"){
          const d=SpindleResonance33.design(design26);
          design={engine:"3.3",name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs};
        }else if(design26.format==="Spindle numerical design 3.2"){
          const d=SpindleActor32.design(design26);
          design={engine:"3.2",name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs};
        }else if(design26.format==="Spindle numerical design 3.1"){
          const d=SpindlePurity.design(design26);
          design={engine:"3.1",name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs};
        }else if(design26.format==="Spindle numerical design 3.0"){
          const d=SpindleWaveform.design(design26);
          design={engine:"3.0",name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs};
        }else if(design26.format==="Spindle numerical design 2.9"){
          const d=voice29.design(design26);
          design={engine:"2.9",name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs};
        }else if(design26.format==="Spindle numerical design 2.8"){
          const d=neural.design(design26);
          design={name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs};
        }else if(design26.format==="Spindle numerical design 2.7"){
          const d=natural.design(design26);
          design={name:d.voice,values:d.values,direction:d.direction};
        }else design={name:design26.voice,values:synth.voice(design26.voice,design26.values)};
        $("preset26").add(new Option("My design","mine"));$("preset26").value="mine";
      }catch{design=null;}
    }
    preferred41=voice40||"";
    if(["joe","mike"].includes(voice40))$("voice40").value=voice40;
    if([...$("mode40").options].some(o=>o.value===mode40))$("mode40").value=mode40;
    if(reading26)setStrict(true,false);
    else if(library40)setStrict(false,false,true);
    draw();
    if (changed || active) return;
    if (Object.hasOwn(voices, voice)) $("voice").value = voice;
    if (Number.isInteger(speed*10) && speed >= .7 && speed <= 1.5) $("speed").value = String(speed);
  });

  function draw() {
    const empty = !parts.length;
    $("export28").disabled=empty||!loaded26;
    $("toggle").disabled = empty||!loaded26||((isolated||stock40)&&!$("permit26").checked);
    $("standard").disabled=$("strict26").disabled=$("library40").disabled=!loaded26;
    $("speed").disabled=stock40&&$("mode40").value==="Original";
    $("speed").parentElement.hidden=$("speed").disabled;
    $("story").disabled=$("cast").disabled=isolated||stock40||!loaded26;
    $("preview").hidden = !empty;
    $("progress").hidden = empty;
    const playing = active && !paused;
    $("toggle").title = playing ? "Pause" : paused ? "Resume" : finished ? "Replay" : "Play";
    $("toggle").setAttribute("aria-label", $("toggle").title);
    $("toggle").innerHTML = icon(playing ? "pause" : "play");
    $("back").disabled = index === 0;
    $("next").disabled = index >= parts.length - 1;
    $("stop").disabled = empty || (!active && !index && !finished && !error);
    $("count").textContent = empty ? "" : (index + 1) + " / " + parts.length;
    $("progress").max = parts.length || 1;
    $("progress").value = finished ? parts.length : index;
    const quote = empty ? "Click in the text or highlight a passage, then choose Read from here." : parts[index];
    if ($("quote").textContent !== quote) {
      $("quote").textContent = quote;
      $("quote").scrollTop = 0;
    }
    $("status").className = error ? "error" : "";
    $("status").textContent = error || (paused ? "Paused" : finished ? "Reading complete" :
      stock40 ? (active?"Reading locally with ":"Private · ")+$("voice40").selectedOptions[0].text+" · "+$("mode40").value :
      isolated ? (active?"Reading independently":"Strict · Independent speech only") :
      source ? "Reading locally with " + voices[$("voice").value] :
      active ? "Preparing local speech…" : "Ready · Local Kokoro speech");
  }

  let scene32={};
  function reset(disconnect) {
    scene32={};
    version++;
    if (source) { source.onended = null; source.stop(); source.disconnect(); source = null; }
    ready.clear();
    finished = false;
    error = "";
    if (disconnect) {
      active = paused = false;
      port?.disconnect();
      port = pending = null;
      context?.close();
      context = null;
    }
  }
  function fail(message) {
    reset(true);
    error = message;
    draw();
  }
  function connect() {
    const link = port = chrome.runtime.connect({ name:"reader" });
    link.onDisconnect.addListener(() => {
      const reason = chrome.runtime.lastError?.message;
      if (port === link) fail(reason || "Speech helper disconnected. Run Setup Reader.cmd.");
    });
    link.onMessage.addListener(async reply => {
      if (link !== port) return;
      if (reply.error) return fail(reply.error);
      const job = pending;
      if (!job) return;
      job.blocks.push(reply.pcm);
      if (!reply.end) return;
      try {
        if (job.version === version) {
          const bytes = Uint8Array.fromBase64(job.blocks.join(""));
          const buffer = await context.decodeAudioData(bytes.buffer);
          if (job.version === version) ready.set(job.index, buffer);
        }
      } catch {
        if (job.version === version) return fail("Could not decode the local audio.");
      }
      if (pending === job) { pending = null; pump(); }
    });
  }

  // One request in flight, plus at most one upcoming decoded passage.
  function pump() {
    if (!active || paused) return;
    if (!source && ready.has(index)) {
      const clip = source = context.createBufferSource();
      clip.buffer = ready.get(index);
      ready.delete(index);
      clip.connect(context.destination);
      clip.onended = () => {
        if (source !== clip) return;
        clip.disconnect();
        source = null;
        if (index + 1 === parts.length) {
          reset(true);
          finished = true;
        } else {
          index++;
          pump();
        }
        draw();
      };
      clip.start();
    }
    const want = source ? index + 1 : index;
    if (!pending && want < parts.length && !ready.has(want)) {
      try {
        if(isolated){
          if(!synth||!$("permit26").checked)return fail("Confirm the text source before independent reading.");
          const chosen=selectedIndependent();
          const engine=chosen.engine==="3.5"?SpindleClarity35:chosen.engine==="3.4"?SpindlePhrasing34:chosen.engine==="3.3"?SpindleResonance33:chosen.engine==="3.2"?SpindleActor32:chosen.engine==="3.1"?SpindlePurity:chosen.engine==="3.0"?SpindleWaveform:chosen.engine==="2.9"?voice29:chosen.epochs?neural:chosen.direction?natural:synth;
          if(["3.4","3.5"].includes(chosen.engine)&&parts.sceneBreaks?.has(want))scene32={};
          const {pcm}=engine.render(parts[want],chosen.name,chosen.values,"",Number($("speed").value),chosen.direction,chosen.epochs,["3.2","3.3","3.4","3.5"].includes(chosen.engine)?scene32:undefined);
          const buffer=context.createBuffer(1,pcm.length,24000);buffer.copyToChannel(pcm,0);
          ready.set(want,buffer);if(!source)return pump();
          draw();return;
        }
        if (!port) connect();
        pending = { index:want, version, blocks:[] };
        if(stock40){
          if(!$("permit26").checked)return fail("Confirm private use to listen.");
          if(parts.sceneBreaks?.has(want))scene32={};
          const cue=SpindleDirector34.cue40(parts[want],$("mode40").value,scene32);
          port.postMessage({op:"speak40",voice:$("voice40").value,text:parts[want],approved:true,
            privateOnly:true,cue,speed:cue==="Original"?1:Number($("speed").value)});
        }else port.postMessage({text:parts[want], voice:$("voice").value, speed:Number($("speed").value)});
      } catch(e) { return fail(isolated?e.message:"Reload the document to reconnect the extension."); }
    }
    draw();
  }

  $("toggle").onclick = () => {
    if (active && !paused) {
      paused = true;
      context.suspend();
      return draw();
    }
    if (finished) index = 0;
    error = "";
    finished = paused = false;
    active = true;
    context ??= new AudioContext();
    const audio = context;
    audio.resume().catch(() => { if (context === audio) fail("Allow sound in Chrome, then press Play."); });
    pump();
  };
  function seek(position) {
    reset(false);
    index = position;
    draw();
    pump();
  }
  $("back").onclick = () => seek(index - 1);
  $("next").onclick = () => seek(index + 1);
  $("stop").onclick = () => { reset(true); index = 0; draw(); };
  $("voice").onchange = $("speed").onchange = () => {
    changed = true;
    chrome.storage.local.set({voice:$("voice").value, speed:Number($("speed").value)});
    if (active) seek(index);
  };
  function closeReader() {
    reset(true);
    manuscript = "";
    parts = [];
    $("quote").textContent = "";
    host.remove();
  }
  $("close").onclick = closeReader;
  window.addEventListener("pagehide", closeReader);
  const header = root.querySelector("header");
  header.onpointerdown = e => {
    if (e.target.closest("button")) return;
    header.setPointerCapture(e.pointerId);
    const rect = host.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    header.onpointermove = event => {
      host.style.right = "auto";
      host.style.left = Math.max(0, Math.min(innerWidth-rect.width, event.clientX-x)) + "px";
      host.style.top = Math.max(0, Math.min(innerHeight-rect.height, event.clientY-y)) + "px";
    };
  };
  header.onlostpointercapture = () => { header.onpointermove = null; };
  function open(text, kind) {
    const next = passages(text);
    if (!next.length) return false;
    reset(true);
    $("permit26").checked=false;
    parts = next;
    manuscript = text;
    index = 0;
    $("kind").textContent = kind;
    draw();
    if (!host.isConnected) document.body.append(host);
    return true;
  }
  function readHere() {
    try {
      const {text, kind} = captureDocs();
      if (!open(text, kind)) throw new Error("There are no readable words here. Try another position.");
    } catch (e) {
      manuscript = "";
      parts = [];
      index = 0;
      $("kind").textContent = "Google Docs";
      fail(e.name === "Error" ? e.message : "Could not access the Docs editor. Reload the document and try again.");
      if (!host.isConnected) document.body.append(host);
    }
  }
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if(message.type==="exportSource28"&&sender.url?.split("?")[0]===chrome.runtime.getURL("export28.html")){
      try{
        if(!loaded26||!manuscript||!host.isConnected)throw Error("Open Reader again at the desired position.");
        const data=message.whole?captureDocs(true):{text:manuscript,kind:$("kind").textContent};
        if(stock40)reply({...data,independent:false,piper40:true,voice:$("voice40").value,mode:$("mode40").value,
          speed:$("mode40").value==="Original"?1:Number($("speed").value)});
        else reply({...data,independent:isolated,voice:isolated?selectedIndependent():$("voice").value,speed:Number($("speed").value)});
      }catch(e){reply({error:e.message});}
      return;
    }
    if (message.type === "snapshot" && sender.url?.startsWith(chrome.runtime.getURL("studio.html"))) {
      if(!loaded26||isolated||stock40){reply({error:"Return to Standard before opening a document in the cast editor."});return;}
      try {
        const data = message.whole ? captureDocs(true) : {text:manuscript,kind:$("kind").textContent};
        reply({...data, id:location.pathname.match(/\/d\/([\w-]+)/)?.[1],title:document.title.replace(/ - Google Docs$/,"")});
      } catch(e) { reply({error:e.message}); }
    }
    if (message.type === "open") {
      host.style.cssText = "";
      readHere();
    }
  });

  // Optional compatibility with existing v1 documents. New documents need
  // no dialog. A message cannot start audio or retrieve any text.
  window.addEventListener("message", event => {
    const data = event.data;
    if (data?.type !== "story-spindle.cursor.v1" || !event.source || event.source === window ||
        !/^https:\/\/(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/.test(event.origin) ||
        typeof data.text !== "string" || typeof data.token !== "string" ||
        data.doc !== location.pathname.match(/\/d\/([\w-]+)/)?.[1]) return;
    if (open(data.text, "From cursor")) event.source.postMessage(data.token, event.origin);
  });
})();
