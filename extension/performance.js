// Shared editor for Designer, Reader passages and film dialogue. Only settings enter a preset.
const emotions="happiness sadness anger fear excitement surprise disbelief sarcasm contempt frustration affection tenderness vulnerability confidence hesitation nervousness exhaustion pain distress relief".split(" ");
const effects={whisper:"Whisper",shout:"Shout",laugh:"Laughter",cry:"Crying",breath:"Breathing",sigh:"Sigh",stutter:"Stutter",tremble:"Tremble"};
export const styles=["Restrained","Natural","Dramatic","Cinematic","Custom"];
const title=s=>s[0].toUpperCase()+s.slice(1);
const empty=()=>({style:"Natural",mix:{},pace:100,end:"",turn:60,emphasis:0,pauseAfter:0,pauseMs:250,notes:""});
const speech={
  breathing:["Breathing","Minimal","Pronounced"],pauses:["Natural pauses","Brief","Contemplative"],
  pitch:["Pitch variation","Level","Animated"],rhythm:["Rhythm","Regular","Conversational"],
  stress:["Word emphasis","Subtle","Dramatic"],hesitation:["Hesitation","Assured","Uncertain"],
  ending:["Sentence endings","Restrained","Expressive"],emotion:["Emotional variation","Steady","Dynamic"],
  texture:["Vocal imperfections","Polished","Spontaneous"],articulation:["Articulation","Casual","Precise"]
};
export function editor(root,{text,send,changed,context,who,compare=false}){
  const find=k=>root.querySelector('[data-p="'+k+'"]');
  const slider=(key,name,lo=0,hi=100)=>`<label><span>${name}<output></output></span><input aria-label="${name}" data-p="${key}" type="range" min="${lo}" max="${hi}"></label>`;
  const options=items=>items.map(n=>`<option value="${n}">${title(n)}</option>`).join("");
  root.classList.add("sp-performance");
  root.innerHTML=`<details data-p="panel"><summary>Emotion &amp; Performance Director <small data-p="badge">Off</small></summary>
    <label class="sp-toggle"><input data-p="on" type="checkbox"> Apply performance</label>
    <div class="sp-row"><label>Interpretation<select data-p="style">${options(styles)}</select></label>
    <button type="button" data-p="reset">Reset</button></div>
    <div data-p="mix" class="sp-mix"></div>
    <details data-p="naturalPanel"><summary>Voice identity &amp; natural performance</summary>
      <label class="sp-toggle"><input data-p="natural" type="checkbox"> Apply natural performance</label>
      <label class="sp-toggle"><input data-p="lock" type="checkbox"> Lock voice identity</label>
      <p>Compare with the local voice fingerprint. Preservation limits pitch changes. A low match can be intentional when acting.</p>
      <div class="sp-grid">${slider("strength","Preservation")}${slider("threshold","Minimum similarity")}</div>
      <label>Extra attempts after a poor check<select data-p="retries"><option value="0">None · review only</option><option value="1">Up to 1 extra</option><option value="2">Up to 2 extra</option></select></label>
      <p>Extra attempts take longer. Designer keeps all takes and skips retries for style comparisons. Reader and Studio dialogue keep the best result.</p>
      <details data-p="speech"><summary>Natural speech · 10 controls</summary>
        <p>50 follows the voice. Changes to breath and vocal texture shape the existing sound.</p>
        <div class="sp-grid">${Object.entries(speech).map(([k,[name,lo,hi]])=>'<div>'+slider("ns-"+k,name)+'<div class="sp-ends"><span>'+lo+'</span><span>'+hi+'</span></div></div>').join("")}</div>
        <button type="button" data-p="flat">Centre all ten</button>
      </details>
      <details data-p="capture"><summary>Capture a performance</summary>
        <p>Speak the exact line above or choose a file. Use one speaker, 0.6–20 seconds and up to 60 words. Only timing, relative pitch, emphasis and a line signature are kept.</p>
        <label class="sp-toggle"><input type="checkbox" data-p="permission"> I have permission to use this performance.</label>
        <div class="sp-row"><button type="button" data-p="record">Record delivery</button><button type="button" data-p="pick">Choose file</button></div>
        <input type="file" data-p="file" hidden accept="audio/*,.mp4,.webm">
        <p class="sp-mix" data-p="captureStatus" role="status"></p>
        <div class="sp-plot" data-p="contour" aria-label="Relative pitch and emphasis by word"></div>
        ${slider("guideMix","Follow performance")}
        <button type="button" data-p="discard">Remove capture</button>
      </details>
    </details>
    <div class="sp-grid">${slider("pace","Pace",65,140)}${slider("turn","Transition point",5,95)}</div>
    <label>Shift towards<select data-p="end"><option value="">Keep the blend</option>${options(emotions)}</select></label>
    <details><summary>Emotions · 20</summary><div class="sp-grid">${emotions.map(k=>slider(k,title(k))).join("")}</div></details>
    <details><summary>Acting, emphasis &amp; pauses</summary>
      <div class="sp-grid">${Object.entries(effects).map(([k,n])=>slider(k,n)).join("")}</div>
      <div class="sp-grid"><label>Emphasize<select data-p="emphasis"></select></label><label>Pause after<select data-p="pauseAfter"></select></label></div>
      ${slider("pauseMs","Pause length",0,2000)}
      <label>Acting notes<textarea rows="2" maxlength="140" data-p="notes" placeholder="A dry laugh, then a softer finish"></textarea></label>
      <p>Word timing is estimated. VoxCPM2 follows acting notes. Kokoro uses pace, tone and volume changes. Laughter, crying and breaths are approximations.</p>
    </details>
    <details><summary>Suggest from context</summary>
      ${context?"<p>Uses this passage and its neighbours.</p>":'<label>Before<textarea data-p="before" rows="2" maxlength="1600"></textarea></label><label>After<textarea data-p="after" rows="2" maxlength="1600"></textarea></label>'}
      <label class="sp-toggle"><input data-p="ai" type="checkbox" checked> Use local Gemma when available</label>
      <button type="button" data-p="suggest">Suggest performance</button>
    </details>
    <details><summary>Shared performances</summary>
      <p>Reuse an interpretation with any voice. Word cues follow their position in the new line.</p>
      <div class="sp-row"><label>Saved performances<select data-p="library"></select></label><button type="button" data-p="refresh">Refresh</button></div>
      <button type="button" data-p="load">Apply selected</button>
      <div class="sp-grid"><label>Character<input type="text" maxlength="64" data-p="character" placeholder="Optional"></label>
      <label>Performance name<input type="text" maxlength="64" data-p="name" placeholder="Quiet relief"></label></div>
      <button type="button" data-p="save">Save performance</button>
    </details>
    ${compare?'<label class="sp-toggle"><input type="checkbox" data-p="compare"> Audition all five interpretations</label><p>Overrides the take count. Each uses your blend and the same starting seed.</p>':""}
    <p data-p="message" role="status"></p>
    </details>`;
  let entries=[],lastText=null,version=0,loading=false,guide=null,recorder=null;
  function showGuide(){
    const plot=find("contour");
    plot.replaceChildren();
    if(!guide){find("captureStatus").textContent="No captured performance.";return;}
    const current=guide;
    const tokens=(text()||"").match(/[\p{L}\p{N}_]+(?:[’'-][\p{L}\p{N}_]+)*/gu)||[];
    const message=find("captureStatus");
    message.textContent="Checking the line…";
    const bytes=new TextEncoder().encode(tokens.join(" ").toLowerCase().replaceAll("’","'"));
    crypto.subtle.digest("SHA-256",bytes).then(hash=>{
      if(guide!==current)return;
      const key=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("");
      if(key!==current.key){message.textContent="Different words. Capture is bypassed for this line.";return;}
      const peak=current.rows.reduce((best,r,i)=>r[2]>current.rows[best][2]?i:best,0);
      const pauses=current.rows.filter(r=>r[3]).length;
      message.textContent=tokens.length+" words · strongest emphasis on “"+tokens[peak]+"” · "+pauses+(pauses===1?" pause.":" pauses.")+" Higher bars indicate higher pitch.";
      plot.replaceChildren(...current.rows.map(([ms,pitch,db,gap],i)=>{
        const bar=document.createElement("span");
        bar.style.height=(15+(pitch+60)*.67)+"%";bar.style.flexGrow=ms;
        bar.style.opacity=String(.58+db/235);bar.title=tokens[i]+" · "+ms+" ms";
        if(gap)bar.style.marginRight="6px";
        return bar;
      }));
    });
  }
  const keys=[...emotions,...Object.keys(effects)];
  const words=()=>{
    const line=text()||"";
    if(line===lastText)return;
    lastText=line;
    if(guide)showGuide();
    const items=line.match(/[\p{L}\p{N}_]+(?:[’'-][\p{L}\p{N}_]+)*/gu)||[];
    for(const k of ["emphasis","pauseAfter"]){
      const el=find(k),n=Number(el.value);
      el.replaceChildren(new Option("None",0),...items.map((w,i)=>new Option((i+1)+" · "+w,i+1)));
      el.value=n<=items.length?n:0;
    }
  };
  let projection;
  function read(){
    words();
    if(!find("on").checked)return null;
    const p=empty();
    for(const k of Object.keys(p))if(k!=="mix")p[k]=typeof p[k]==="number"?Number(find(k).value):find(k).value;
    for(const k of keys)if(+find(k).value)p.mix[k]=Number(find(k).value);
    if(find("natural").checked)p.natural={lock:find("lock").checked,strength:+find("strength").value,
      threshold:+find("threshold").value,retries:+find("retries").value,amount:+find("guideMix").value,
      values:Object.fromEntries(Object.keys(speech).map(k=>[k,+find("ns-"+k).value])),...(guide?{guide}:{})};
    if(projection!=null)p.projection=projection;
    return p;
  }
  function paint(){
    const active=read();
    find("badge").textContent=active?active.style+(active.natural?.lock?" · Locked":""):"Off";
    for(const input of root.querySelectorAll('input[type=range]')){
      const k=input.dataset.p;
      input.previousElementSibling.querySelector("output").textContent=k==="threshold"?(+input.value/100).toFixed(2):input.value+(k==="pauseMs"?" ms":["pace","turn","strength","guideMix"].includes(k)?"%":"");
    }
    const blend=keys.filter(k=>+find(k).value).sort((a,b)=>find(b).value-find(a).value);
    find("mix").textContent=blend.map(k=>(effects[k]||title(k))+" "+find(k).value).join(" · ")||"Choose emotions below or suggest a performance from context.";
  }
  function restore(p){
    projection=p?.projection;
    version++;
    words();
    find("on").checked=!!p;
    const v={...empty(),...p};
    for(const k of Object.keys(empty()))if(k!=="mix"){
      find(k).value=v[k];
      if(["emphasis","pauseAfter"].includes(k)&&!find(k).value)find(k).value=0;
    }
    for(const k of keys)find(k).value=v.mix[k]||0;
    const n=p?.natural;
    find("natural").checked=!!n;find("lock").checked=!!n?.lock;
    find("strength").value=n?.strength??80;find("threshold").value=n?.threshold??68;
    find("retries").value=n?.retries??0;find("guideMix").value=n?.amount??70;
    for(const k of Object.keys(speech))find("ns-"+k).value=n?.values?.[k]??50;
    guide=n?.guide||null;showGuide();
    find("permission").checked=false;
    find("message").textContent="";
    if(compare)find("compare").checked=false;
    find("character").value=(who?.()||"").slice(0,64);
    paint();
  }
  function update(){version++;paint();changed(read());}
  root.addEventListener("input",event=>{
    const key=event.target.dataset.p;
    if(!key||["character","name","library","before","after","ai","permission","file"].includes(key))return;
    if(key!=="natural"&&find("naturalPanel").contains(event.target))find("natural").checked=true;
    if(key==="threshold"||key==="strength")find("lock").checked=true;
    if(key!=="on")find("on").checked=true;
    if(key==="on"&&!find("on").checked&&compare)find("compare").checked=false;
    update();
  });
  find("reset").onclick=()=>{restore(null);update();};
  function enableNatural(){find("on").checked=find("natural").checked=true;update();}
  find("flat").onclick=()=>{for(const k of Object.keys(speech))find("ns-"+k).value=50;enableNatural();};
  find("discard").onclick=()=>{guide=null;showGuide();update();};
  const captureNote=s=>find("captureStatus").textContent=s;
  function permitted(){
    if(!find("permission").checked){captureNote("Confirm permission first.");return false;}
    if(!text()?.trim()){captureNote("Enter the spoken line first.");return false;}
    return true;
  }
  async function capture(blob,line,v){
    if(!permitted()||line!==text()||version!==v){captureNote("Line or settings changed. Record again.");return;}
    if(!blob.size||blob.size>10*1024**2){captureNote("Use a nonempty file up to 10 MiB.");return;}
    captureNote("Measuring delivery locally…");
    try{
      const r=await send({op:"vd.ingest",purpose:"delivery",authorized:true,text:line,media:new Uint8Array(await blob.arrayBuffer()).toBase64()});
      if(line!==text()||version!==v||!find("permission").checked){captureNote("Capture discarded after changes.");return;}
      guide=r.guide;showGuide();enableNatural();
    }catch(e){captureNote(e.message);}
  }
  find("pick").onclick=()=>{if(permitted()&&!recorder)find("file").click();};
  find("permission").onchange=()=>{
    if(!find("permission").checked&&recorder?.state==="recording")recorder.stop();
  };
  find("file").onchange=()=>{
    const file=find("file").files[0];find("file").value="";
    if(file)capture(file,text(),version);
  };
  find("record").onclick=async()=>{
    if(recorder){if(recorder.state==="recording")recorder.stop();return;}
    if(!permitted())return;
    const line=text(),v=version,parts=[];
    let stream;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!root.isConnected||!permitted()||recorder){stream.getTracks().forEach(t=>t.stop());return;}
      const mic=recorder=new MediaRecorder(stream);
      mic.ondataavailable=e=>parts.push(e.data);
      const timer=setTimeout(()=>{if(mic.state==="recording")mic.stop();},19000);
      mic.onstop=()=>{
        clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());recorder=null;
        find("record").textContent="Record delivery";
        if(root.isConnected&&find("permission").checked)capture(new Blob(parts,{type:mic.mimeType}),line,v);
        else captureNote("Recording discarded.");
      };
      mic.start();find("record").textContent="Stop recording";captureNote("Recording locally · stops after 19 seconds.");
    }catch(e){stream?.getTracks().forEach(t=>t.stop());recorder=null;captureNote(e.message);}
  };
  async function job(fn){
    if(loading)return;
    loading=true;
    const v=version;
    find("message").textContent="Working locally…";
    try{await fn(v);}
    catch(e){find("message").textContent=e.message;}
    finally{loading=false;}
  }
  async function reload(id){
    entries=(await send({action:"list"})).items;
    find("library").replaceChildren(...entries.map(item=>new Option([item.character,item.name,item.performance.style].filter(Boolean).join(" · "),item.id)));
    if(id)find("library").value=id;
    find("message").textContent=entries.length?entries.length+" available locally.":"No saved performances yet.";
  }
  find("library").closest("details").ontoggle=e=>{if(e.target.open)job(()=>reload());};
  find("refresh").onclick=()=>job(()=>reload());
  find("load").onclick=()=>{
    const item=entries.find(v=>v.id===find("library").value);
    if(!item){find("message").textContent="Refresh and select a performance first.";return;}
    restore(item.performance);update();
    find("message").textContent="Applied "+item.name+". Check word cues for this line.";
  };
  find("save").onclick=()=>job(async()=>{
    const {id}=await send({action:"save",name:find("name").value,character:find("character").value,performance:read()});
    await reload(id);
    find("message").textContent="Saved in the shared performance library.";
  });
  find("suggest").onclick=()=>job(async v=>{
    const line=text();
    const result=await send({action:"suggest",text:line,ai:find("ai").checked,
      ...(context?context():{before:find("before").value,after:find("after").value})});
    if(v!==version||text()!==line){find("message").textContent="Line or edits changed. Suggest again.";return;}
    const natural=read()?.natural;
    restore({...result.performance,...(natural?{natural}:{})});update();
    find("message").textContent=result.source+" · Review and adjust the blend.";
  });
  find("panel").ontoggle=()=>{words();if(!find("character").value)find("character").value=(who?.()||"").slice(0,64);};
  restore(null);
  return {read,restore,words,styles:()=>compare&&find("compare").checked&&read()?styles:undefined};
}
