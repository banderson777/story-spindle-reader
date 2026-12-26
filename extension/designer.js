import {setupAccents} from "./accents.js";
import {editor} from "./performance.js";
let accentUI, returnVoice;
const $=id=>document.getElementById(id);
const local=location.protocol==="chrome-extension:";
const data=await (await fetch("voice-data.json")).json();
let values={}, group=0, busy=false, voices=[], takes=[], chosen=-1, recording=null;
const player=$("player");
let mode="design", source=null, prepared=null, baseline=null;
let playbackButton=null, voicePreview=null;
let analysis=null, locks=new Set();
let qualityMode="fidelity";
const director=editor($("director"),{text:()=>$("line").value,compare:true,
  who:()=>mode==="modify"?voice($("starting").value)?.name:"",
  send:fields=>request("performance",fields),changed:()=>{edited();state();}});
const qualityNames={original:"Original",fidelity:"High Fidelity",character:"Character"};
function showQuality(){
  const original=qualityMode==="original";
  $("director").hidden=original;
  $("count").disabled=busy||(!original&&!!director.styles());
  for(const button of $("qualityModes").children)
    button.setAttribute("aria-pressed",String(button.dataset.quality===qualityMode));
  $("qualityHint").textContent=original?
    (mode==="modify"?"Hear the source voice with edits and accent changes bypassed. Recordings use a local reconstruction.":
    "Hear the raw model or your locked reference. Sliders and written direction are bypassed."):
    qualityMode==="fidelity"?"Gentler pitch and tone adjustments. Regional voices keep clearer vowels and use native pacing.":
    "Full slider range and stronger regional sounds. Best for distinctive character performances.";
  $("compareBox").hidden=original||mode!=="modify";
  const map=accentUI?.snapshot(),regional=map?.engine==="regional";
  $("clonePanel").hidden=mode!=="modify"||!voice($("starting").value)?.imported;
  $("cloneFields").hidden=!$("advanced").checked;
  $("cloneGuide").hidden=regional;
  $("cloneRegional").hidden=!regional;
  $("useText").disabled=busy||!$("refText").value.trim();
  const comparing=!$("compareBox").hidden&&$("compare").checked;
  $("classicBox").hidden=!comparing||regional||!cloneConfig();
  const classic=!$("classicBox").hidden&&$("classicCompare").checked;
  $("comparisonOptions").hidden=!comparing||!map||classic;
  $("compareLabel").textContent=map||classic?"Generate a comparison for take 1":"Also generate an unmodified clone for comparison";
}
$("classicCompare").onchange=showQuality;
for(const button of $("qualityModes").children)button.onclick=()=>{
  qualityMode=button.dataset.quality;edited();state();
};
$("compare").onchange=showQuality;
const weights=[
  ["identity","Identity preservation","Creative","Close match",75],
  ["amount","Modification strength","Original","Full effect",100],
  ["preserveAccent","Accent preservation","Allow change","Keep accent",100],
  ["freedom","Emotional freedom","Restrained","Expressive",100]
];
function element(tag,text){
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  return el;
}
function note(message,state=""){
  $("status").textContent=message;
  $("status").className=state;
}
function decode(encoded){
  return new Blob([Uint8Array.fromBase64(encoded)],{type:"audio/wav"});
}
async function request(action,fields={}){
  const body={op:"vd."+action,...fields};
  if(!local){
    const response=await fetch("/api/voice-designer",{method:"POST",
      headers:{"Content-Type":"application/json","X-Frameforge":"1"},body:JSON.stringify(body)});
    const reply=await response.json();
    if(!response.ok||reply.error)throw new Error(reply.error||"Studio could not complete this request.");
    return reply.audio?decode(reply.audio):reply;
  }
  return new Promise((resolve,reject)=>{
    const link=chrome.runtime.connectNative("com.storyspindle.reader"), chunks=[];
    link.onDisconnect.addListener(()=>{
      const error=chrome.runtime.lastError;
      reject(new Error((error?.message||"Local helper disconnected.")+" Check Setup Reader.cmd and reload."));
    });
    link.onMessage.addListener(reply=>{
      if(reply.pcm){
        chunks.push(Uint8Array.fromBase64(reply.pcm));
        if(!reply.end)return;
      }
      if(reply.error)reject(new Error(reply.error));
      else resolve(reply.pcm?new Blob(chunks,{type:"audio/wav"}):reply);
      link.disconnect();
    });
    link.postMessage(body);
  });
}
function state(){
  const blocked=busy;
  for(const control of document.querySelectorAll("button,input,textarea,select,fieldset"))control.disabled=blocked;
  $("record").disabled=busy||!$("consent").checked;
  $("createFamily").disabled=busy||!prepared||!$("familyName").value.trim()||!$("consent").checked;
  $("modifyMode").disabled=busy||!voices.length;
  $("baseSave").disabled=busy||!baseline||!$("name").value.trim();
  $("lock").disabled=busy||!voices.length;
  $("save").disabled=busy||chosen<0||!$("name").value.trim();
  $("master").disabled=busy||chosen<0;
  $("george").disabled=$("isabella").disabled=busy||!$("line").value.trim();
  $("recall").disabled=busy||!voices.find(v=>v.id===$("list").value)?.editable;
  $("generate").disabled=busy||!$("line").value.trim()||(mode==="modify"&&!$("starting").value);
  if(mode==="modify"){
    $("accent").disabled=busy||$("preserveAccent").value==="100";
    $("strength").disabled=$("accent").disabled;
    $("loadProfile").disabled=busy||!voice($("starting").value)?.hasEdits;
    $("analyze").disabled=busy||!$("starting").value;
    $("unlock").disabled=busy||!locks.size;
    $("ageEnabled").disabled=busy||locks.has("age");
    for(const key of locks){
      if($("vd-"+key))$("vd-"+key).disabled=true;
      if($("restore-"+key))$("restore-"+key).disabled=true;
    }
  }
  $("autoAI").disabled=busy||!$("autoProfile").checked;
  accentState();
  accentUI?.update(blocked);
  showQuality();
}
async function job(fn){
  if(busy)return;
  busy=true;
  state();
  try {await fn();}
  catch(e){
    if(mode==="accents")accentUI.error(e.message);
    else if(mode==="world")$("worldStatus").textContent=e.message;
    else if(mode==="clone")capture(e.message,"error");
    else{
      if(mode==="modify")$("profileAction").textContent=e.message;
      note(e.message,"error");
    }
  }
  finally{busy=false;state();}
}
function fill(el,array,selected){
  el.replaceChildren(...array.map(name=>new Option(name,name)));
  if(selected)el.value=selected;
}
for(const [id,options] of [["preset",data.presets.map(p=>p[0])],["blendTarget",data.presets.map(p=>p[0])],
  ["gender",data.genders],["language",data.languages],["strength",data.strengths]])fill($(id),options);
for(const id of ["accent","secondary"]){
  $(id).append(new Option(id==="accent"?"Unspecified":"None","Unspecified"));
  for(const [title,accents] of Object.entries(data.accentGroups)){
    const group=element("optgroup");group.label=title;
    for(const name of accents)group.append(new Option(name,name));
    $(id).append(group);
  }
}
const strengths={Subtle:25,Natural:55,Strong:90};
function level(n){return n<35?"Subtle":n<75?"Natural":"Strong";}
for(const [key,name,lo,hi,initial] of data.accentControls){
  const label=element("label"),top=element("span"),range=element("input"),out=element("output"),ends=element("span");
  top.className="traitTop";ends.className="ends";
  range.id="dial-"+key;range.type="range";range.min=0;range.max=100;range.value=initial;
  range.setAttribute("aria-label",name);
  out.htmlFor=range.id;out.id="amount-"+key;
  top.append(name,out);ends.append(element("span",lo),element("span",hi));
  label.append(top,range,ends);$("accentSliders").append(label);
  range.oninput=()=>{
    if(key==="strength")$("strength").value=level(range.valueAsNumber);
    edited();
  };
}
function dialect(){
  return {language:$("language").value,secondary:$("secondary").value,mix:$("accentMix").valueAsNumber,
    ...Object.fromEntries(data.accentControls.map(([key])=>[key,$("dial-"+key).valueAsNumber]))};
}
function setDialect(d){
  $("language").value=d?.language||"English";
  $("secondary").value=d?.secondary||"Unspecified";
  $("accentMix").value=d?.mix??30;
  for(const [key,,,,initial] of data.accentControls){
    $("dial-"+key).value=d?.[key]??(key==="strength"?strengths[$("strength").value]:initial);
  }
}
function accentState(){
  const d=dialect(),primary=$("accent").value,blocked=busy;
  const transfer=mode==="modify"&&accentUI?.snapshot();
  const kept=transfer||mode==="modify"&&$("preserveAccent").valueAsNumber===100;
  const off=kept||primary==="Unspecified";
  const blend=!off&&d.secondary!=="Unspecified"&&d.secondary!==primary;
  $("mixAccentBox").hidden=!blend;
  $("mixRatio").textContent=(100-d.mix)+"% / "+d.mix+"%";
  $("secondary").disabled=blocked||off;
  $("accentMix").disabled=blocked||!blend;
  $("strength").disabled=blocked||off;
  $("accent").disabled=blocked||kept;
  for(const [key] of data.accentControls){
    $("amount-"+key).textContent=d[key];
    $("dial-"+key).disabled=blocked||off;
  }
  const pair=blend?primary+" "+(100-d.mix)+"% + "+d.secondary+" "+d.mix+"%":primary;
  $("accentSummary").textContent=d.language+" · "+(transfer?transfer.first.name:kept?"Reference":d.strength===0?"Neutral":pair);
  $("accentHint").textContent=transfer?"A saved accent is active. Change it above under Apply a saved accent.":kept?"Lower Accent preservation above to change pronunciation.":
    off?"Choose a primary accent above to enable these controls.":
    "These settings guide pronunciation. Blend percentages are approximate. At 50, R sounds follow the chosen accent.";
  $("languageNote").hidden=d.language==="English";
  $("languageNote").textContent="Enter your line in "+d.language+". Language selection guides pronunciation and does not translate text.";
}
$("blendTarget").selectedIndex=1;
function supportIds(){
  return [...$("cloneRefs").querySelectorAll("input:checked")].map(el=>el.value);
}
function cloneConfig(){
  if(mode==="modify"&&voice($("starting").value)?.imported&&$("advanced").checked)
    return {extras:supportIds(),transcript:$("useText").checked&&accentUI?.snapshot()?.engine!=="regional"?$("refText").value.trim():""};
}
function listSupport(ids){
  const box=$("cloneRefs");
  box.replaceChildren();
  for(const v of voices.filter(v=>v.imported&&v.id!==$("starting").value)){
    const row=element("div"),label=element("label"),input=element("input"),play=element("button","Play");
    row.className="row";label.className="check";input.type="checkbox";input.value=v.id;
    input.checked=ids.includes(v.id);
    input.onchange=()=>{
      $("blendInfo").textContent="";
      if(supportIds().length>3){input.checked=false;$("blendInfo").textContent="Choose up to three supporting recordings.";}
      edited();
    };
    play.onclick=()=>job(async()=>audition(play,await request("preview",{id:v.id})));
    label.append(input,v.label);row.append(label,play);box.append(row);
  }
  if(!box.childElementCount)box.textContent="Save another recording as a family to add it here. A single reference works too.";
}
function setClone(config){
  $("advanced").checked=!!config;
  $("classicCompare").checked=false;
  $("refText").value=config?.transcript||"";
  $("useText").checked=!!config?.transcript;
  $("blendInfo").textContent="";
  listSupport(config?.extras||[]);
}
$("advanced").onchange=$("useText").onchange=()=>{edited();state();};
$("refText").oninput=()=>{$("useText").checked=false;edited();showQuality();};
$("guidePlay").onclick=()=>playId("guidePlay",{id:$("starting").value});
$("draftText").onclick=()=>job(async()=>{
  const r=await request("prepare",{action:"transcribe",id:$("starting").value});
  $("refText").value=r.transcript;
  $("refText").oninput();
  note("Drafted locally. Check each word against the starting reference before enabling guidance.");
});
$("checkBlend").onclick=()=>job(async()=>{
  const args={action:"blend",id:$("starting").value,clone:cloneConfig()};
  $("blendInfo").textContent="Checking recordings locally…";
  try{
    const r=await request("prepare",args);
    $("blendInfo").textContent=[r.duration.toFixed(2)+" s",...r.feedback].join(" · ");
    await audition($("checkBlend"),await request("prepare",{...args,listen:true}));
  }catch(e){$("blendInfo").textContent=e.message;throw e;}
});
function profile(){
  return {preset:$("preset").value,gender:$("gender").value,accent:$("accent").value,strength:$("strength").value,
    dialect:dialect(),quality:qualityMode,performance:director.read(),
    ...(cloneConfig()?{clone:cloneConfig()}:{}),
    ...(mode==="modify"&&accentUI?.snapshot()?{transfer:accentUI.snapshot()}:{}),
    ...(mode==="modify"?{transform:{ageEnabled:$("ageEnabled").checked,
      ...(analysis?{analysisId:analysis.id,locks:[...locks]}:{}),
      ...Object.fromEntries(weights.map(([id])=>[id,$(id).valueAsNumber]))}}:{}),
    values:{...values},notes:$("notes").value.trim(),text:$("line").value.trim()};
}
function describe(){
  accentState();
  const p=profile();
  const parts=p.transform&&(!p.transform.ageEnabled||values.age===analysis?.values.age)?[]:["Age "+values.age];
  if(p.gender!=="Unspecified")parts.push(p.gender.toLowerCase());
  if(p.dialect.language!=="English")parts.push("speak in "+p.dialect.language);
  if(p.transfer)parts.push($("acActive").textContent.slice(2)+" accent at "+p.transfer.power+"%");
  else if(p.accent!=="Unspecified"&&p.transform?.preserveAccent!==100&&p.dialect.strength)
    parts.push(p.strength.toLowerCase()+" "+$("accentSummary").textContent.split(" · ")[1]+" accent");
  const traits=data.traits.slice(1).sort((a,b)=>Math.abs(values[b[0]]-50)-Math.abs(values[a[0]]-50));
  for(const [k,,,,low,high] of traits){
    const d=values[k]-(analysis?.values[k]??50);
    if(d)parts.push((Math.abs(d)>=40?"very ":Math.abs(d)<17?"slightly ":"")+(d<0?low:high));
  }
  if(p.notes)parts.push(p.notes);
  $("description").textContent=p.transform?.amount===0||!parts.length?"Follow the reference recording.":parts.join(", ");
}
function edited(){
  describe();
  if(analysis)comparison();
  if(takes.length)note("The takes below keep their original settings. Generate again to hear changes.");
}
function sliders(){
  $("ageBox").hidden=mode!=="modify"||group!==0;
  $("legend").hidden=!analysis;
  [...$("groups").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===group)));
  const controls=data.traits.slice(6*group,6*group+6).map(([key,name,lo,hi])=>{
    const label=element("div"), heading=element("label"), ends=element("span");
    const input=element("input"), output=element("output");
    heading.className="traitTop";ends.className="ends";
    heading.append(name,output);ends.append(element("span",lo),element("span",hi));
    input.type="range";input.id="vd-"+key;input.setAttribute("aria-label",name);
    heading.htmlFor=input.id;
    input.min=key==="age"?1:0;input.max=key==="age"?120:100;
    input.value=values[key];output.htmlFor=input.id;
    const update=()=>{
      values[key]=input.valueAsNumber;
      output.textContent=input.value+(key==="age"?(input.value==="1"?" year":" years"):"");
      if(key==="age"&&mode==="modify"&&!$("ageEnabled").checked)
        output.textContent=analysis&&analysis.confidence.age!=="Undetermined"?"≈ "+analysis.values.age+" years":"Original";
    };
    input.oninput=()=>{if(key==="age")$("ageEnabled").checked=input.valueAsNumber!==analysis?.values.age;update();edited();};
    update();
    const track=element("div");track.className="track";track.append(input);
    label.append(heading,track,ends);
    if(analysis){
      const original=analysis.values[key],rating=analysis.confidence[key];
      const pin=element("span","◆");
      pin.className="origin";pin.title="Original setting "+original;
      const position=(original-Number(input.min))/(Number(input.max)-Number(input.min));
      pin.style.left="calc("+position*100+"% + "+(8-16*position)+"px)";
      track.append(pin);
      const actions=element("div"),restore=element("button","↶ "+original),lock=element("button",locks.has(key)?"Locked":"Lock");
      const confidence=element("span",rating==="Undetermined"?"Unknown":rating);
      confidence.className="rating "+rating;
      confidence.title=rating==="Undetermined"?"Insufficient evidence. Neutral starting point.":rating+" confidence in this estimate";
      actions.className="traitActions";actions.append(confidence,restore,lock);
      restore.id="restore-"+key;lock.id="lock-"+key;
      restore.setAttribute("aria-label","Reset "+name+" to "+original);
      restore.title="Restore original "+name.toLowerCase();
      restore.onclick=()=>{input.value=original;if(key==="age")$("ageEnabled").checked=false;update();edited();};
      lock.setAttribute("aria-pressed",String(locks.has(key)));
      lock.setAttribute("aria-label","Lock "+name);
      lock.onclick=()=>{
        if(locks.has(key))locks.delete(key);else locks.add(key);
        lock.textContent=locks.has(key)?"Locked":"Lock";
        lock.setAttribute("aria-pressed",String(locks.has(key)));state();comparison();
      };
      input.disabled=restore.disabled=locks.has(key);
      label.append(actions);
    }
    return label;
  });
  $("traits").replaceChildren(...controls);
  describe();
}
data.groups.forEach((name,i)=>{
  const b=element("button",name);
  b.onclick=()=>{group=i;sliders();};
  $("groups").append(b);
});
function loadProfile(p){
  if(p.quality)qualityMode=p.quality;
  values={...p.values};
  if(p.transform){
    setClone(p.clone);
    $("ageEnabled").checked=p.transform.ageEnabled;
    for(const [id] of weights){
      $(id).value=p.transform[id];
      $(id+"Value").textContent=$(id).value;
    }
  }
  if(p.preset)$("preset").value=p.preset;
  for(const id of ["gender","accent","strength","notes"])$(id).value=p[id];
  setDialect(p.dialect);
  if(p.transform)accentUI.restore(p.transfer);
  $("line").value=p.text;
  if("performance" in p)director.restore(p.performance);
  sliders();edited();
}
function applyPreset(){
  const [,gender,accent,...nums]=data.presets[$("preset").selectedIndex];
  const neutral=$("preset").value==="Neutral";
  if(!locks.has("age"))$("ageEnabled").checked=!neutral;
  loadProfile({values:Object.fromEntries(data.traits.map(([key],i)=>[key,locks.has(key)?values[key]:
    neutral&&analysis?analysis.values[key]:nums[i]])),
    gender,accent,strength:"Natural",notes:"",text:$("line").value});
}
$("preset").onchange=$("reset").onclick=applyPreset;
for(const id of ["gender","accent","language","secondary","accentMix","notes","reference"])$(id).oninput=edited;
$("strength").oninput=()=>{$("dial-strength").value=strengths[$("strength").value];edited();};
$("resetAccent").onclick=()=>{$("strength").value="Natural";setDialect({language:$("language").value});edited();};
$("line").oninput=()=>{director.words();edited();state();};
$("name").oninput=state;
$("mixer").onclick=()=>{
  $("blend").hidden=!$("blend").hidden;
  $("mixer").setAttribute("aria-expanded",String(!$("blend").hidden));
};
$("mix").onclick=()=>{
  if(!locks.has("age"))$("ageEnabled").checked=true;
  const weight=parseInt($("ratio").value,10)/100;
  const target=data.presets[$("blendTarget").selectedIndex];
  data.traits.forEach(([key],i)=>{
    if(!locks.has(key))values[key]=Math.round((1-weight)*values[key]+weight*(analysis&&target[0]==="Neutral"?analysis.values[key]:target[i+3]));
  });
  sliders();edited();
};
$("lock").onchange=()=>{$("referenceBox").hidden=!$("lock").checked;edited();};

function drawTake(take){
  const canvas=take.canvas, c=canvas.getContext("2d");
  c.clearRect(0,0,canvas.width,canvas.height);
  const ratio=recording===take.blob&&player.duration?player.currentTime/player.duration:0;
  take.peaks.forEach((height,i)=>{
    c.fillStyle=i/take.peaks.length<ratio?"#b66034":"#34766b";
    c.fillRect(i*6,36-height,4,2*height);
  });
  take.play.textContent=recording===take.blob&&!player.paused?"Ⅱ":"▶";
  take.play.setAttribute("aria-label",(recording===take.blob&&!player.paused?"Pause":"Play")+" take "+take.number);
}
function updatePlayer(){
  takes.forEach(drawTake);
  $("preview").textContent=recording&&recording===voicePreview&&!player.paused?"Pause":"Listen";
  if(playbackButton)playbackButton.textContent=player.paused?playbackButton.dataset.label:"Pause";
}
function silence(){
  player.pause();
  if(player.src.startsWith("blob:"))URL.revokeObjectURL(player.src);
  player.removeAttribute("src");
  recording=null;
  updatePlayer();
  if(playbackButton)playbackButton.textContent=playbackButton.dataset.label;
  playbackButton=null;
}
async function listen(blob,seek){
  if(recording===blob&&!player.paused&&seek===undefined){player.pause();return;}
  if(recording!==blob){
    silence();
    recording=blob;
    // Studio allows data audio in its page security policy.
    player.src=local ? URL.createObjectURL(blob) : "data:audio/wav;base64,"+new Uint8Array(await blob.arrayBuffer()).toBase64();
  }
  if(seek!==undefined){
    const duration=takes.find(t=>t.blob===blob)?.duration || player.duration;
    if(Number.isFinite(duration))player.currentTime=seek*duration;
  }
  await player.play();
}
for(const type of ["playing","pause","timeupdate","ended"])player.addEventListener(type,updatePlayer);
function selectTake(i){
  chosen=i;takes[i].radio.checked=true;
  const m=takes[i].meta;
  $("takeMonitor").hidden=!m.summary;
  $("takeMonitor").classList.toggle("review",!!m.monitor?.warnings.length);
  $("takeMonitor").textContent="Voice Quality Monitor · "+(m.style||"Take "+(i+1))+" · "+m.summary+
    " Word recognition and voice similarity are estimates. Compare by ear.";
  $("save").textContent="Save take "+(i+1)+" to library";
  state();
}
async function showTakes(results){
  const context=new OfflineAudioContext(1,24000,24000);
  const next=[];
  for(const [i,meta] of results.entries()){
    const blob=await request("preview",{id:meta.id,draft:true});
    const decoded=await context.decodeAudioData(await blob.arrayBuffer());
    const samples=decoded.getChannelData(0), peaks=[];
    for(let k=0;k<80;k++){
      let peak=0;
      for(let s=Math.floor(samples.length*k/80);s<samples.length*(k+1)/80;s++)peak=Math.max(peak,Math.abs(samples[s]));
      peaks.push(Math.max(2,Math.round(34*Math.sqrt(peak))));
    }
    const row=element("div"),label=element("label"),play=element("button","▶"),radio=element("input"),canvas=element("canvas");
    canvas.width=480;canvas.height=72;canvas.setAttribute("aria-hidden","true");
    row.className="take";radio.type="radio";radio.name="choice";
    label.append(radio,(meta.recommended?"★ ":"")+(meta.style||"Take")+" "+(i+1));
    row.append(label,play,canvas,element("time",decoded.duration.toFixed(1)+" s"));
    next.push({number:i+1,id:meta.id,meta,blob,canvas,peaks,play,radio,row,duration:decoded.duration});
    radio.onchange=()=>{silence();selectTake(i);};
    play.onclick=()=>{selectTake(i);listen(blob).catch(e=>note(e.message,"error"));};
    canvas.onclick=e=>{if(busy)return;selectTake(i);listen(blob,e.offsetX/canvas.clientWidth).catch(err=>note(err.message,"error"));};
  }
  silence();takes=next;
  $("takes").replaceChildren(...takes.map(t=>t.row));takes.forEach(drawTake);
  $("saveBox").hidden=false;
  selectTake(Math.max(0,results.findIndex(t=>t.recommended)));
}
$("generate").onclick=()=>job(async()=>{
  silence();
  let seconds=0;
  const progress=()=>note("Generating locally · "+seconds+" s elapsed. The first model load can take several minutes.","working");
  progress();
  const timer=setInterval(()=>{seconds++;progress();},1000);
  try{
    const settings=profile();
    const original=$("comparisonType").value==="original"||!settings.transfer;
    const classic=!$("classicBox").hidden&&$("classicCompare").checked;
    const result=await request("render",{profile:settings,classic,count:Number($("count").value),
      styles:qualityMode==="original"?undefined:director.styles(),monitor:$("monitor").checked,
      compare:!$("compareBox").hidden&&$("compare").checked,compareOriginal:original,
      reference:mode==="modify"?$("starting").value:$("lock").checked?$("reference").value:null});
    await showTakes(result.takes);
    $("acResults").hidden=!result.regional;
    if(result.regional){
      $("acRoute").textContent=result.regional.engine;
      $("acChanged").textContent=result.regional.changes.join(" · ")||
        (qualityMode==="original"?"Original bypasses the pronunciation map.":"No sound changes on this line.");
      $("acIPA").textContent=result.regional.phones;
    }
    const parent=mode==="modify"?voice($("starting").value):$("lock").checked?voice($("reference").value):null;
    $("takeSource").textContent=qualityNames[settings.quality]+" · "+(result.regional?.engine||"VoxCPM2")+" · "+
      (parent?"These takes belong to “"+parent.label+"”.":"Saving a take starts a new voice family.");
    if(result.feedback?.length)$("takeSource").textContent+=" "+result.feedback.join(" · ");
    if(result.takes.some(t=>t.recommended))$("takeSource").textContent+=" ★ Monitor suggestion. Listen before saving.";
    $("takeSource").hidden=false;
    baseline=result.baseline;
    $("basePlay").textContent=classic?"Play v1.7":original?"Play original":"Play without accent profile";
    $("baseSave").textContent=classic?"Save v1.7":original?"Save original":"Save comparison";
    $("comparison").hidden=!baseline;
    $("comparisonMonitor").hidden=!baseline?.summary||!settings.clone;
    $("comparisonMonitor").querySelector("p").textContent=baseline?.summary||"";
    $("description").textContent=result.direction||"Follow the reference recording.";
    note("Ready. Play a take to select it, then name and save it.");
  }finally{clearInterval(timer);}
});

function libraryInfo(){
  const v=voices.find(v=>v.id===$("list").value);
  $("info").textContent=v?.editable?(qualityNames[v.quality]||"Character")+" · Saved with all 24 settings.":v?.imported?"Original family reference.":"Reference recording only. No saved sliders.";
  if(v?.advanced&&v.editable)$("info").textContent+=" Advanced clone · Load settings to edit from the original recording.";
  familyTree(v);
  state();
}
async function refresh(id){
  const before=$("reference").value;
  const previous=id||$("list").value;
  voices=(await request("list")).voices;
  const names=new Map();
  for(const v of voices)names.set(v.name,(names.get(v.name)||0)+1);
  const families=new Map();
  for(const v of voices){
    v.label=names.get(v.name)>1?v.name+" · "+v.id.slice(-5):v.name;
    families.set(v.family,voice(v.family)?.name||v.name);
  }
  const filter=$("family").value;
  $("family").replaceChildren(new Option("All families",""),...[...families].map(([key,name])=>new Option(voice(key)?.label||name,key)));
  if(filter&&families.has(filter))$("family").value=id?voice(id)?.family||"":filter;
  for(const [select,wanted] of [[$("reference"),before],[$("starting"),$("starting").value]]){
    select.replaceChildren(...voices.map(v=>new Option(names.get(v.name)>1?v.name+" · "+v.id.slice(-5):v.name,v.id)));
    if(voices.some(v=>v.id===wanted))select.value=wanted;
  }
  populateList(previous);
  if(mode==="modify"){familyTitle();companions();listSupport(supportIds());}
  $("library").hidden=!voices.length;
  $("empty").hidden=!!voices.length;
  if(!voices.length){$("lock").checked=false;$("referenceBox").hidden=true;}
  libraryInfo();
}
function saveTake(take){return job(async()=>{
  const result=await request("save",{id:take.id,name:$("name").value.trim()});
  await refresh(result.id);
  note("Saved “"+result.name+"” for Reader and Studio. Refresh their voice lists to use it.");
  $("name").value="";
});}
$("save").onclick=()=>saveTake(takes[chosen]);
$("baseSave").onclick=()=>saveTake(baseline);
$("refresh").onclick=()=>job(async()=>{silence();await refresh();note("Voice library refreshed.");});
$("list").onchange=()=>{silence();libraryInfo();};
$("preview").onclick=()=>job(async()=>{
  if(!recording||recording!==voicePreview)voicePreview=await request("preview",{id:$("list").value});
  await listen(voicePreview);
});
$("recall").onclick=()=>job(async()=>{
  const result=await request("load",{id:$("list").value});
  if(!result.profile)throw new Error("This voice has no saved settings.");
  qualityMode=result.profile.quality||"character";
  if(result.profile.transform){
    if(!voice(result.reference))throw new Error("The original reference is missing from this library.");
    startMode("modify",result.reference);
    const code=result.profile.transform.analysisId;
    if(code)await readAnalysis({analysisId:code},result.profile);
  }else if(mode!=="design")startMode("design");
  $("lock").checked=false;$("referenceBox").hidden=true;
  loadProfile({...result.profile,performance:result.profile.performance||null});
  note(result.profile.transform?"Settings loaded with the original starting voice.":"Settings loaded. Choose Use as reference to retain the speaker’s timbre.");
  $("reference").value=$("list").value;
});
$("use").onclick=()=>{
  if(mode==="modify"){modify($("list").value);return;}
  $("reference").value=$("list").value;
  $("lock").checked=true;$("referenceBox").hidden=false;
  note("Reference selected. The next audition will use that speaker as a guide.");
};

// A family is anchored to its first saved recording. Children keep the exact
// parent used to render them, even when the library selection later changes.
function voice(id){return voices.find(v=>v.id===id);}
function populateList(wanted){
  const filter=$("family").value;
  const visible=voices.filter(v=>!filter||v.family===filter);
  $("list").replaceChildren(...visible.map(v=>new Option(v.label,v.id)));
  if(visible.some(v=>v.id===wanted))$("list").value=wanted;
}
function familyTree(selected){
  const tree=$("tree");
  tree.replaceChildren();
  if(!selected)return;
  const members=voices.filter(v=>v.family===selected.family);
  const seen=new Set();
  function branch(v,level){
    if(!v||seen.has(v.id))return;
    seen.add(v.id);
    const b=element("button",(level?"↳ ":"")+v.label);
    b.dataset.depth=Math.min(4,level);
    b.setAttribute("aria-current",String(selected.id===v.id));
    b.onclick=()=>{silence();$("list").value=v.id;libraryInfo();};
    tree.append(b);
    for(const child of members.filter(c=>c.parent===v.id))branch(child,level+1);
  }
  branch(voice(selected.family),0);
  for(const member of members)branch(member,0);
}
$("family").onchange=()=>{silence();populateList($("list").value);libraryInfo();};
for(const [id,title,low,high,initial] of weights){
  const label=element("label"),heading=element("span"),ends=element("span");
  heading.className="traitTop";ends.className="ends";
  const input=element("input"),out=element("output");
  input.id=id;input.type="range";input.value=initial;input.setAttribute("aria-label",title);
  out.id=id+"Value";out.htmlFor=id;out.textContent=initial;
  heading.append(title,out);ends.append(element("span",low),element("span",high));
  label.append(heading,input,ends);$("weights").append(label);
  input.oninput=()=>{out.textContent=input.value;edited();state();};
}
function familyTitle(){
  const v=voice($("starting").value),root=voice(v?.family);
  $("familyTitle").textContent=root?.name||v?.name||"Choose a reference";
  $("hearSource").hidden=!root?.imported;
  $("familyNote").textContent=v?"New takes will be saved under “"+v.name+"”.":"Import or save a voice to get started.";
}
function resetReference(){
  accentUI?.restore(null);
  $("preset").value="Neutral";
  for(const [id,,,,initial] of weights){$(id).value=initial;$(id+"Value").textContent=initial;}
  applyPreset();
  state();
}
function startMode(next,ref){
  silence();
  if(next==="accents"&&mode==="modify")returnVoice={id:$("starting").value,settings:profile(),analysis};
  else if(next!=="accents")returnVoice=null;
  analysis=null;locks.clear();
  $("profileResult").hidden=$("engine").hidden=$("profileTable").hidden=true;
  $("compareProfile").setAttribute("aria-expanded","false");
  $("compareProfile").textContent="Compare all 24";
  $("profileStatus").textContent="Analyze this recording to position the sliders. Until then, neutral follows the reference.";
  $("analyze").textContent="Analyze voice";$("profileAction").textContent="";
  const previous=mode;
  mode=next;
  director.restore(null);
  accentUI?.restore(null);
  $("accentsBox").hidden=mode!=="accents";
  for(const id of ["design","clone","modify","world","accents"])$(id+"Mode").setAttribute("aria-pressed",String(id===mode));
  $("workspace").hidden=mode==="clone"||mode==="world"||mode==="accents";
  $("worldBox").hidden=mode!=="world";
  $("importBox").hidden=mode!=="clone";
  $("modifyBox").hidden=$("compareBox").hidden=mode!=="modify";
  $("lock").parentElement.hidden=mode==="modify";
  $("referenceBox").hidden=mode==="modify"||!$("lock").checked;
  if(mode==="modify"){
    $("starting").value=ref||$("list").value;
    setClone(voice($("starting").value)?.advanced?{}:null);
    familyTitle();
    companions([]);
    resetReference();
    note("Enter a new line. Adjust the voice below or keep the original character.");
  }else if(mode==="design"&&previous!=="design"){
    applyPreset();
    note("Choose a preset or adjust the voice below.");
  }
  if(previous!==mode||ref){
    // Retain auditions when switching views, always save their recorded metadata.
    if(takes.length)note("Previous takes keep their original voice and settings. Generate again for the current speaker.");
    $("name").value="";
  }
  state();
}
$("designMode").onclick=()=>{if(mode!=="design")startMode("design");};
$("modifyMode").onclick=()=>{if(mode!=="modify")modify($("list").value);};
$("cloneMode").onclick=()=>startMode("clone");
$("worldMode").onclick=()=>{startMode("world");worldCards();};
$("variation").onclick=()=>{modify($("list").value);$("modifyBox").scrollIntoView();};
$("starting").onchange=()=>modify($("starting").value);
$("neutral").onclick=resetReference;
$("ageEnabled").onchange=()=>{if(analysis&&!$("ageEnabled").checked)values.age=analysis.values.age;sliders();edited();};
async function audition(button,blob){
  if(playbackButton===button&&recording)return listen(recording);
  silence();
  button.dataset.label=button.textContent;
  // Set the label after listen switches away from any earlier playback.
  await listen(blob);
  playbackButton=button;updatePlayer();
}
function playId(id,fields){
  const b=$(id);
  return job(async()=>audition(b,playbackButton===b?recording:await request("preview",fields)));
}
$("hearRef").onclick=()=>playId("hearRef",{id:$("starting").value});
$("hearSource").onclick=()=>playId("hearSource",{id:voice($("starting").value).family,original:true});
$("basePlay").onclick=()=>playId("basePlay",{id:baseline.id,draft:true});
const benchmarks=new Map();
for(const [id,key] of [["george","bm_george"],["isabella","bf_isabella"]]){
  $(id).onclick=()=>job(async()=>{
    const text=$("line").value.trim();
    if(benchmarks.get(id)?.text!==text){
      silence();
      note("Rendering the original UK voice locally…","working");
      benchmarks.set(id,{text,blob:await request("sample",{key,text})});
      note("Original UK voice ready. Play either benchmark to compare this line.");
    }
    await audition($(id),benchmarks.get(id).blob);
  });
}
$("master").onclick=()=>job(async()=>{
  const blob=await request("preview",{draft:true,id:takes[chosen].id,master:true});
  const link=element("a");
  link.href=URL.createObjectURL(blob);
  link.download=($("name").value.trim().replace(/[^a-zA-Z0-9 _-]/g,"_")||"Story Spindle")+"-take-"+(chosen+1)+"-48k.wav";
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
});

// Audio is decoded locally by the helper so the same formats work in both apps.
function capture(message,state=""){
  $("captureStatus").textContent=message;
  $("captureStatus").className=state;
}
function quality(report){
  return [report.duration.toFixed(2)+" s total",report.active.toFixed(1)+" s above quiet level",
    report.peak.toFixed(1)+" dBFS peak"].join(" · ")+". "+report.warnings.join(" ");
}
function invalidate(){
  silence();
  prepared=null;
  $("clean").hidden=true;
  $("preparedInfo").textContent="";
  $("cleanValue").textContent=$("cleanup").value+"%";
  state();
}
function bounds(){return [$("start").valueAsNumber,$("end").valueAsNumber];}
function drawSelection(){
  const [a,b]=bounds(),wave=$("wave"),c=wave.getContext("2d");
  const x=t=>t/source.duration*wave.width;
  c.fillStyle="#e8eee6";c.fillRect(0,0,wave.width,wave.height);
  c.fillStyle="#c4e2d4";c.fillRect(x(a),0,x(b)-x(a),wave.height);
  source.peaks.forEach((peak,i)=>{
    c.fillStyle=i*4>=x(a)&&i*4<x(b)?"#14685d":"#93aaa0";
    c.fillRect(i*4,80-peak,3,2*peak);
  });
  c.fillStyle="#ad5627";
  for(const t of [a,b])c.fillRect(Math.min(1196,x(t)),0,4,wave.height);
  const valid=a>=0&&b<=source.duration+.001&&b-a>=1.9999&&b-a<=15.0001;
  $("length").textContent=valid?(b-a).toFixed(2)+" s selected":"Select 2–15 s";
  return valid;
}
function selectionChanged(){
  $("spanInfo").textContent="";
  invalidate();
  drawSelection();
}
const wave=$("wave");
let anchor=null;
function pointerTime(e){
  const rect=wave.getBoundingClientRect();
  return Math.round(100*Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width))*source.duration)/100;
}
wave.onpointerdown=e=>{
  if(busy)return;
  wave.setPointerCapture(e.pointerId);anchor=pointerTime(e);
};
wave.onpointermove=e=>{
  if(anchor===null||busy)return;
  const t=pointerTime(e);
  $("start").value=Math.min(anchor,t).toFixed(2);
  $("end").value=Math.min(Math.floor(source.duration*100)/100,Math.max(anchor,t)).toFixed(2);
  selectionChanged();
};
wave.onlostpointercapture=()=>{anchor=null;};
for(const id of ["start","end","cleanup","normalize","trim"])$(id).oninput=selectionChanged;
$("familyName").oninput=state;
$("consent").onchange=()=>{
  if(!$("consent").checked)clearSource();
  state();
};
function clearSource(){
  invalidate();
  source=null;$("cut").hidden=true;$("instructions").hidden=false;
  $("familyName").value="";capture("");
}
function pickPassage(suggest){
  if(!source)return;
  const best=suggest&&source.recommended;
  $("start").value=best?best.start:0;
  $("end").value=best?best.end:Math.min(15,Math.floor(source.duration*100)/100);
  $("cleanup").value=best?best.cleanup:25;
  selectionChanged();
  $("spanInfo").textContent=best?best.active+" s active · "+best.damaged+" clipped frames in suggestion. Check both ends by ear.":"";
}
$("bestSpan").onclick=()=>pickPassage(true);
$("advancedImport").onchange=()=>pickPassage($("advancedImport").checked);
async function recordLive(){
  if(!$("consent").checked)throw new Error("Confirm live consent first.");
  clearSource();
  capture("Choose your physical microphone and start recording in the Story Spindle window.");
  const meta=await request("ingest",{purpose:"live",authorized:true});
  const name="Live microphone recording";
  const audio=await request("preview",{id:meta.id,draft:true});
  const context=new OfflineAudioContext(1,24000,24000);
  const decoded=await context.decodeAudioData(await audio.arrayBuffer());
  const samples=decoded.getChannelData(0), peaks=[];
  for(let i=0;i<300;i++){
    let peak=0;
    for(let s=Math.floor(i*samples.length/300);s<(i+1)*samples.length/300;s++)peak=Math.max(peak,Math.abs(samples[s]));
    peaks.push(Math.max(1,76*Math.sqrt(peak)));
  }
  clearSource();
  source={...meta,peaks,samples};
  $("instructions").hidden=true;$("cut").hidden=false;
  $("filename").textContent=name;$("quality").textContent=quality(meta);
  $("start").max=$("end").max=String(meta.duration);
  pickPassage($("advancedImport").checked);
  capture("Drag across the waveform or set start and end times. Prepare the selection to check the results.");
}
function selectionWav(){
  if(!drawSelection())throw new Error("Select 2–15 seconds inside the recording.");
  const [a,b]=bounds();
  const samples=source.samples.subarray(Math.round(a*24000),Math.round(b*24000));
  const packet=new ArrayBuffer(44+samples.length*2),view=new DataView(packet);
  const text=(offset,value)=>new Uint8Array(packet,offset,value.length).set(new TextEncoder().encode(value));
  const i32=(offset,value)=>view.setUint32(offset,value,true);
  const i16=(offset,value)=>view.setInt16(offset,value,true);
  text(0,"RIFF");i32(4,packet.byteLength-8);text(8,"WAVEfmt ");i32(16,16);
  i16(20,1);i16(22,1);i32(24,24000);i32(28,48000);i16(32,2);i16(34,16);
  text(36,"data");i32(40,packet.byteLength-44);
  samples.forEach((x,i)=>i16(44+2*i,Math.max(-32768,Math.min(32767,Math.round(x*32768)))));
  return new Blob([packet],{type:"audio/wav"});
}
$("selection").onclick=()=>job(()=>audition($("selection"),selectionWav()));
$("prepare").onclick=()=>job(async()=>{
  if(!drawSelection())throw new Error("Select 2–15 seconds inside the recording.");
  invalidate();
  capture("Preparing the selection…");
  const [start,end]=bounds();
  prepared=await request("prepare",{id:source.id,start,end,cleanup:$("cleanup").valueAsNumber,
    trim:$("trim").checked,normalize:$("normalize").checked});
  $("clean").hidden=false;
  $("preparedInfo").textContent=quality(prepared);
  capture("Compare the selection and prepared reference. Save when you’re happy with the sound.");
});
$("clean").onclick=()=>playId("clean",{id:prepared.id,draft:true});
$("createFamily").onclick=()=>job(async()=>{
  const result=await request("family",{id:prepared.id,name:$("familyName").value.trim(),advanced:$("advancedImport").checked});
  await refresh(result.id);
  $("family").value=result.id;populateList(result.id);libraryInfo();
  clearSource();$("consent").checked=false;
  startMode("modify",result.id);
  $("modifyBox").scrollIntoView();
  if($("autoProfile").checked){
    $("useAI").checked=$("autoAI").checked;
    await analyzeVoice();
  }
});


$("record").onclick=()=>job(async()=>{silence();await recordLive();});

// Profiling is independent of saved audition settings. A take always keeps
// the analysis version it was rendered with.
function companions(ids){
  const selected=ids??extraIds();
  const choices=voices.filter(v=>v.id!==$("starting").value);
  $("companions").replaceChildren(...choices.map(v=>{
    const label=element("label"),check=element("input");
    label.className="check";check.type="checkbox";check.value=v.id;
    check.checked=selected.includes(v.id);
    check.onchange=()=>{
      if(extraIds().length>3){
        check.checked=false;$("profileStatus").textContent="Choose at most three additional recordings.";
      }
    };
    label.append(check,v.label);
    return label;
  }));
  if(!choices.length)$("companions").textContent="Save another recording to include it here.";
}
function extraIds(){
  return [...$("companions").querySelectorAll("input:checked")].map(e=>e.value);
}
function modify(id){
  return job(async()=>{
    startMode("modify",id);
    if(voice(id)?.analyzed)await readAnalysis({});
  });
}
function comparison(){
  if(!analysis)return;
  const table=element("table");
  const head=table.createTHead().insertRow();
  for(const title of ["Trait","Original","Current","Change","Confidence"])head.append(element("th",title));
  const body=table.createTBody();
  let changed=0;
  for(const [key,name] of data.traits){
    const original=analysis.values[key],current=values[key],diff=current-original;
    const row=body.insertRow();
    if(diff){changed++;row.className="changed";}
    const items=[name+(locks.has(key)?" · locked":""),original,current,(diff>0?"+":"")+diff,analysis.confidence[key]];
    for(const item of items)row.insertCell().textContent=item;
  }
  $("profileTable").replaceChildren(table);
  $("compareProfile").textContent=$("profileTable").hidden?"Compare all 24 · "+changed+" changed":"Hide comparison";
}
function installAnalysis(report,saved=null){
  analysis=report;
  if(saved)locks=new Set(saved.transform.locks||[]);
  $("engine").hidden=$("profileResult").hidden=false;
  $("engine").textContent=report.enhanced.length?"Acoustic + Gemma":"Acoustic";
  $("analyze").textContent="Reanalyze voice";
  $("interpretation").textContent=report.summary;
  const suggestion=report.accent;
  $("acceptAccent").hidden=!suggestion;
  $("heardAccent").textContent=suggestion?
    suggestion.basis+" · "+suggestion.voice+" · "+suggestion.primary+
    (suggestion.secondary==="Unspecified"?"":" with "+suggestion.secondary+" influence")+
    " · strength "+suggestion.intensity+(suggestion.confidence==="Preset"?" · preset direction":" · low confidence"):
    report.engine==="Acoustic"?"Enable local Gemma listening for accent suggestions.":"No clear accent suggestion.";
  $("profileStatus").textContent=report.warning;
  $("profileAction").textContent="";
  $("measurements").replaceChildren(...report.metrics.map((m,i)=>{
    const box=element("div");
    const name=voice(report.sources[i])?.label||"Recording "+(i+1);
    const pitch=m.hz?m.hz+" Hz median pitch":"No stable pitch";
    box.append(element("strong",name),element("span",pitch),element("span",m.pulses+" pulses/s"),
      element("span",m.pauses+" pause"+(m.pauses===1?"":"s")),element("span",m.seconds.toFixed(1)+" s"));
    return box;
  }));
  companions(report.sources.slice(1));
  if(saved){qualityMode=saved.quality||"character";loadProfile({...saved,performance:saved.performance||null});}
  else{
    const transfer=accentUI.snapshot();
    resetReference();
    if(transfer){accentUI.restore(transfer);edited();}
  }
  comparison();
}
$("acceptAccent").onclick=()=>{
  const suggestion=analysis?.accent;
  if(!suggestion)return;
  $("accent").value=suggestion.primary;
  $("strength").value=level(suggestion.intensity);
  $("preserveAccent").value=0;$("preserveAccentValue").textContent="0";
  setDialect({...dialect(),strength:suggestion.intensity,secondary:suggestion.secondary,mix:25});
  $("accentBox").open=true;
  edited();state();
  $("profileAction").textContent="Suggestion applied. Accent preservation is now 0 so you can adjust the suggested accent.";
  $("accentBox").scrollIntoView({block:"center"});
};
async function readAnalysis(fields,saved){
  const result=await request("analysis",{id:$("starting").value,...fields});
  if(result.analysis)installAnalysis(result.analysis,saved||result.profile);
}
async function analyzeVoice(){
  silence();
  const current=voice($("starting").value);
  const ai=$("useAI").checked;
  const start=Date.now();
  $("profileAction").textContent="";
  const progress=()=>{$("profileStatus").textContent=(ai?"Measuring audio and listening with local Gemma":"Measuring audio")+
    " · "+Math.floor((Date.now()-start)/1000)+" s elapsed";};
  progress();
  const timer=setInterval(progress,1000);
  try{
    const {analysis:report}=await request("analyze",{id:current.id,ai,extras:extraIds()});
    current.analyzed=true;
    installAnalysis(report);
    $("analysisOptions").open=false;
    note("Profile ready. Listen to the reference or move a slider to fine-tune the voice.");
  }catch(e){
    $("profileStatus").textContent="Analysis could not finish. "+e.message;
    throw e;
  }finally{clearInterval(timer);}
}
$("autoProfile").onchange=state;
$("analyze").onclick=()=>job(analyzeVoice);
$("compareProfile").onclick=()=>{
  $("profileTable").hidden=!$("profileTable").hidden;
  $("compareProfile").setAttribute("aria-expanded",String(!$("profileTable").hidden));
  comparison();
};
$("unlock").onclick=()=>{locks.clear();sliders();state();comparison();};
$("saveProfile").onclick=()=>job(async()=>{
  const current=voice($("starting").value);
  await request("store",{id:current.id,profile:profile()});
  current.hasEdits=true;
  $("profileAction").textContent="Slider settings and locks saved locally for "+current.name+". Generate and save a take to cast the edited sound.";
});
$("loadProfile").onclick=()=>job(async()=>{
  await readAnalysis({saved:true});
  $("profileAction").textContent="Restored saved edits and the original analysis.";
});
$("exportProfile").onclick=()=>{
  const current=voice($("starting").value);
  const record={format:"Story Spindle Voice Designer",version:"4.1",name:current.name,analysis,settings:profile()};
  const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:"application/json"}));
  const a=element("a");a.href=url;a.download=(current.name.replace(/[^a-zA-Z0-9 _-]/g,"_")||"voice")+"-profile.json";
  a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
};

// The packaged recordings remain read-only. Import creates a reference in the
// user's library through the same helper as Studio.
const international=[
  ...data.collection.map(([key,name,country,accent,gender,age,description])=>
    ({key,name,country,accent,gender,age,description,kind:"Character"})),
  ...data.standard.map(key=>({key,name:key[3].toUpperCase()+key.slice(4),
    country:key.startsWith("a")?"United States":"United Kingdom",
    gender:key[1]==="f"?"Feminine":"Masculine",accent:key.startsWith("a")?"American":"British English",
    kind:"Kokoro"}))
];
$("worldText").textContent="“"+data.sampleLine+"”";
$("worldRegion").append(new Option("All countries",""),...[...new Set(international.map(v=>v.country))].sort().map(n=>new Option(n,n)));
function worldCards(){
  silence();
  const query=$("worldFind").value.toLowerCase().trim();
  const list=international.filter(v=>
    (!$("worldRegion").value||$("worldRegion").value===v.country)&&
    (!$("worldGender").value||$("worldGender").value===v.gender)&&
    (!$("worldKind").value||$("worldKind").value===v.kind)&&
    [v.country,v.accent,v.name,v.description||""].join(" ").toLowerCase().includes(query));
  $("worldCount").textContent=list.length+" of "+international.length+" voices";
  $("worldStatus").textContent=list.length?"":"No matches. Change a filter or try a different name.";
  $("worldCards").replaceChildren(...list.map(v=>{
    const card=element("article"),header=element("div"),actions=element("div");
    card.dataset.key=v.key;header.className="row";actions.className="row";
    header.append(element("h2",v.name),element("span",v.kind));
    card.append(header,element("strong",v.country+" · "+v.gender));
    const description=v.kind==="Kokoro"?(v.accent==="American"?"American English":"British English")+" · Standard voice":
      v.description[0].toUpperCase()+v.description.slice(1)+".";
    card.append(element("p",description));
    const play=element("button","Listen"),add=element("button","Add & modify");
    play.setAttribute("aria-label","Listen to "+v.name);add.className="primary";
    add.setAttribute("aria-label","Add "+v.name+" to shared voices and modify");
    play.onclick=()=>job(async()=>{
      const clip=playbackButton===play?recording:await request("sample",{key:v.key});
      await audition(play,clip);
    });
    add.onclick=()=>job(async()=>{
      silence();
      const name=v.name+" · "+v.accent;
      const result=await request("collect",{key:v.key,name});
      await refresh(result.id);
      startMode("modify",result.id);
      $("profileStatus").textContent="Added "+name+" to shared voices. Analyze it or start with the original sound.";
      $("modifyBox").scrollIntoView();
    });
    actions.append(play,add);card.append(actions);
    return card;
  }));
}
for(const id of ["worldRegion","worldGender","worldKind","worldFind"])$(id).oninput=worldCards;


accentUI=setupAccents({$,element,job,state,request,edited,audition,silence,voices:()=>voices,
  international,refresh,startMode,apply:async id=>{
    const prior=returnVoice?.id===id?returnVoice:null;
    startMode("modify",id);
    if(prior?.analysis)installAnalysis(prior.analysis,prior.settings);
    else if(prior)loadProfile(prior.settings);
    else if(voice(id)?.analyzed)await readAnalysis({});
  }});
applyPreset();
job(async()=>{
  await refresh();
  await accentUI.reload();
  note("Auditions run locally. Save your preferred take for both apps.");
});
