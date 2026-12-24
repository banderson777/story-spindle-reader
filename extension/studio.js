import {parseBook, chapterPicker, batches, addPerson, applyScene, resolveName, performance} from "./book.js";
import {editor} from "./performance.js";
import {criticWorkspace,report,adjust} from "./critic.js";
import {humanWorkspace,measuredRender} from "./human.js";
import {academyWorkspace} from "./academy.js";
import "./register26.js";
import "./wave26.js";
import {motionActor} from "./motionActor.js";
import {sceneBatches,castTurns,actorRequest,acceptScene,clockTime,cueSheet,vtt,pcm,
  axes,traits,feedback,controlsFor,coach,reaction,learn,gapFrames,assemble} from "./actor.js";

const $ = id => document.getElementById(id);
const picker=chapterPicker($);
let timedChapters=null;
const query = new URLSearchParams(location.search);
const chromeApp=location.protocol==="chrome-extension:";
const actorPage=query.has("actor")||!chromeApp;
const store=chromeApp?chrome.storage.local:{
  async get(keys){const res={};for(const k of keys){const raw=localStorage.getItem("actor:"+k);if(raw)res[k]=JSON.parse(raw);}return res;},
  async set(data){for(const [k,v] of Object.entries(data))localStorage.setItem("actor:"+k,JSON.stringify(v));},
  async getKeys(){return Object.keys(localStorage).filter(k=>k.startsWith("actor:")).map(k=>k.slice(6));},
  async remove(keys){for(const k of keys)localStorage.removeItem("actor:"+k);}
};
const source = Number(query.get("source"));
const {standard}=await (await fetch("voice-data.json")).json();
const builtin=standard.map(id=>[id,id[3].toUpperCase()+id.slice(4)+" · "+(id[0]==="a"?"US":"UK")]);
let voices = [...builtin], lines=[], chapters=[], groups=[], book="", pos=0, page=0;
let settings, port, waiting, task, audio, objectUrl, ended, releaseTimer, draft=false;
let measured=null,matching=[],offsets=new Map(),globalLikes={};
const defaults = () => ({cast:[],narrator:"bf_emma",style:"Classic storyteller",custom:"",
  intensity:65,speed:1,engine:"vox",auto:true,actor:actorPage,autoAct:actorPage,continuity:actorPage,
  actingMode:actorPage?"natural":"classic",attempts:2,learn:false,evaluation:"standard",personalize:false,
  mode:actorPage||query.get("mode")==="cast"?"cast":"story"});
settings=defaults();

function roleFor(line){
  return (settings.mode==="cast"&&resolveName(settings.cast,line.speaker))||settings;
}
function actingFor(line){
  if("acting" in line)return line.acting;
  const role=roleFor(line);
  if("defaultActing" in role)return role.defaultActing;
  if(settings.autoAct)return line.suggestion;
}
function withContext(line){
  const direct=actingFor(line);
  if(!settings.continuity||"acting" in line||line.manual&&!line.speakerOnly||human.active()&&line.resetHuman)return direct;
  const role=roleFor(line),index=line.number;
  const partner=i=>{
    if(settings.actor&&lines[i].listener)return lines[i].listener;
    for(let j=i-1;j>=0&&i-j<8;j--){
      if(settings.actor&&lines[j].scene!==lines[i].scene)break;
      if(lines[j].dialogue&&lines[j].speaker!==lines[i].speaker)return lines[j].speaker;
    }
    return "";
  };
  const other=partner(index);
  const mix={...direct?.mix};
  let same=false,pair=false;
  for(let j=index-1;j>=0&&index-j<=120;j--){
    const prior=lines[j];
    if(roleFor(prior)!==role||prior.speaker!==line.speaker)continue;
    if(human.active()&&(prior.scene!==line.scene||prior.chapter!==line.chapter||prior.resetHuman))break;
    const emotion=actingFor(prior);
    if(!emotion)continue;
    const linked=other&&partner(j)===other;
    if(same&&(!linked||pair))continue;
    const factor=(linked ? .48 : .31)*(prior.chapter===line.chapter ? 1 : .55)*Math.exp((j-index)/70);
    for(const [key,value] of Object.entries(emotion.end?{[emotion.end]:80}:emotion.mix)){
      if(["shout","stutter","whisper","tremble","laugh","cry","breath","sigh"].includes(key))continue;
      if(!direct?.mix?.[key]&&value*factor>=6)mix[key]=Math.max(mix[key]||0,Math.round(value*factor));
    }
    same=true;if(linked)pair=true;
    if(!other||pair)break;
  }
  return Object.keys(mix).length?{style:"Natural",pace:100,end:"",turn:60,emphasis:0,pauseAfter:0,pauseMs:250,notes:"",...direct,mix}:direct;
}
function saveActing(value){
  if(!lines.length)return;
  const line=lines[pos];
  if(value===undefined)delete line.acting;
  else line.acting=value;
  storeGroup(groups.find(g=>g.start<=pos&&g.end>pos)).catch(e=>status(e.message,true));
  showActing(false);
  timeline();human.sync();showRanks();controls();
}
const director=editor($("director"),{text:()=>lines[pos]?.text||"",
  who:()=>lines.length?roleFor(lines[pos]).name||"Narrator":"",
  context:()=>({before:lines[pos-1]?.text||"",after:lines[pos+1]?.text||""}),
  changed:saveActing,send:fields=>call({op:"vd.performance",...fields})});
function showActing(reset=true){
  $("passageTools").hidden=!lines.length;
  $("voiceReport").hidden=true;
  if(!lines.length)return;
  const line=lines[pos],role=roleFor(line);
  if(reset)director.restore(withContext(line));
  $("actingStatus").textContent=(role.name||"Narrator")+" · "+("acting" in line?"Passage override":
    "defaultActing" in role?"Speaker default":settings.autoAct&&line.suggestion?"Scene suggestion":"Voice settings")+
    (settings.continuity&&(!line.manual||line.speakerOnly)&&!("acting" in line)?" · Scene continuity on":"")+(line.variant?" · Take "+(line.variant+1):"");
  $("actorDefault").textContent="Set default for "+(role.name||"narrator");
}
$("inherit").onclick=()=>{saveActing(undefined);showActing();};
$("actorDefault").onclick=()=>{
  const role=roleFor(lines[pos]),value=director.read();
  if(value)role.defaultActing=value;
  else delete role.defaultActing;
  save();saveActing(undefined);showActing();
};
$("checkVoice").onclick=()=>run("monitor",async()=>{
  status("Checking this passage locally…");
  const result=await inspectLine(lines[pos]);
  check();
  $("voiceReport").textContent="Voice Quality Monitor · "+result.summary;
  $("voiceReport").classList.toggle("review",!!result.monitor.warnings.length);
  $("voiceReport").hidden=false;
  script();
  status("Quality check complete. Recognition and similarity are estimates.");
});

function status(text,error=false) {
  $("status").textContent=text;
  $("bar").classList.toggle("error",error);
}
function connect() {
  const link=port=chrome.runtime.connectNative("com.storyspindle.reader");
  link.onDisconnect.addListener(()=>{
    const reason=chrome.runtime.lastError?.message;
    if(port!==link)return;
    port=null;
    const message=(reason||"Voice helper closed.")+" Check Setup Reader.cmd.";
    waiting?.reject(new Error(message));
    waiting=null;
    status(message,true);
  });
  link.onMessage.addListener(reply=>{
    if(link!==port || !waiting)return;
    if(reply.pcm){
      waiting.chunks.push(Uint8Array.fromBase64(reply.pcm));
      if(!reply.end)return;
    }
    const job=waiting;
    waiting=null;
    if(reply.error)job.reject(new Error(reply.error));
    else job.resolve(reply.pcm?new Blob(job.chunks,{type:"audio/wav"}):reply);
  });
}
function call(request) {
  if(!chromeApp)return siteCall(request);
  if(waiting)throw new Error("The local engine is busy.");
  if(!port)connect();
  return new Promise((resolve,reject)=>{
    waiting={resolve,reject,chunks:[]};
    try { port.postMessage(request); }
    catch(e){ waiting=null;reject(e); }
  });
}
async function siteCall(request){
  if(waiting)throw Error("The local engine is busy.");
  const body=request.op.startsWith("vd.")?request:{...request,op:"vd.performance",action:"stage",operation:request.op};
  waiting=true;
  try{
    const reply=await fetch("/api/voice-designer",{method:"POST",headers:{"Content-Type":"application/json","X-Frameforge":"1"},body:JSON.stringify(body)});
    const data=await reply.json();
    if(!reply.ok||data.error)throw Error(data.error||"Local Studio is unavailable.");
    return data.audio?new Blob([Uint8Array.fromBase64(data.audio)],{type:"audio/wav"}):data;
  }finally{waiting=null;}
}
function controls() {
  for(const el of document.querySelectorAll("main button, main select, main input, main textarea")) {
    el.disabled=!!task;
  }
  $("cancel").hidden=!task;
  $("cancel").disabled=false;
  $("stop").disabled=false;
  $("play").disabled=task?.kind==="play"? !audio : Boolean(task);
  $("play").textContent=audio && task?.kind==="play" ? (audio.paused?"Resume":"Pause"):"Play";
  $("whole").disabled=!!task || !source;
  $("saveVoice").disabled=!!task||!draft;
  $("undoTake").disabled=!!task||!lines[pos]?.variant;
  $("directCast").disabled=!!task||!lines.length;
  $("applyLesson").disabled=!!task||!settings.learn;
  $("sheet").disabled=$("captions").disabled=!!task||!measured;
  $("previousRole").disabled=!!task||!matching.some(i=>i<pos);
  $("nextRole").disabled=!!task||!matching.some(i=>i>pos);
  for(const name of ["prev","next","play","export","analyse","chapter"]) if(!lines.length)$(name).disabled=true;
  $("export").disabled ||= !$("chapterList").validity.valid;
  $("prev").disabled ||= pos===0;
  $("next").disabled ||= pos===lines.length-1;
  $("earlier").disabled ||= !page;
  $("later").disabled ||= (page+1)*8>=filtered().length;
}
function stopAudio(){
  if(audio){audio.pause();audio.onended=audio.onerror=null;audio=null;}
  if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
  ended?.();
  ended=null;
}
async function listen(blob,turns=[]){
  stopAudio();
  const url=chromeApp?(objectUrl=URL.createObjectURL(blob)):"data:audio/wav;base64,"+new Uint8Array(await blob.arrayBuffer()).toBase64();
  check();
  audio=new Audio(url);
  const clip=audio;
  if(settings.actor&&lines[pos])clip.ontimeupdate=()=>{
    if(audio!==clip||!["play","solo"].includes(task?.kind))return;
    if(turns.length){
      const f=clip.currentTime*24000;
      const audible=turns.filter(t=>f>=t.from&&f<t.to);
      const names=audible.map(t=>t.speaker);
      const line=audible.at(-1)?.line;
      if(line){
        task.currentPassage=line.number;
        $("quote").textContent=line.text;
        $("cue").textContent=line.speaker+" · "+(line.direction||"Natural delivery");
        $("count").textContent=(line.number+1)+" / "+lines.length;
        $("progress").value=line.number+1;
      }
      if(names.length)$("currentRole").textContent=names.join(" + ");
    }
    const start=offsets.get(pos)?.startFrame;
    $("playClock").textContent=start===undefined?"Line +"+clockTime(clip.currentTime*24000):clockTime(start+clip.currentTime*24000);
  };
  const done=new Promise((resolve,reject)=>{
    ended=clip.onended=resolve;
    clip.onerror=()=>reject(new Error("Chrome could not play the generated audio."));
    clip.play().then(controls).catch(reject);
  });
  return done.finally(()=>{if(audio===clip)stopAudio();});
}
function check(){
  if(task?.cancelled)throw new Error("Cancelled");
}
async function run(kind,fn){
  if(task)return;
  clearTimeout(releaseTimer);
  const job=task={kind};
  controls();
  try {
    await fn();
    if(job.cancelled)status("Stopped.");
  } catch(e) {
    status(job.cancelled?"Stopped.":e.message,!job.cancelled);
  } finally {
    stopAudio();
    if(kind==="export" && port && !waiting)await call({op:"abort"}).catch(()=>{});
    if(job.cancelled&&job.currentPassage!=null)pos=job.currentPassage;
    task=null;
    if(kind==="play"&&human.active())go(pos);
    controls();
    if(kind!=="idle")releaseTimer=setTimeout(()=>{
      if(port&&!task&&!waiting)run("idle",()=>call({op:"release"}));
    },120000);
  }
}
function cancel(){
  if(task){
    task.cancelled=true;
    stopAudio();
    status(waiting?"Stopping after the current local request…":"Stopping…");
  }
}
$("cancel").onclick=$("stop").onclick=cancel;
window.addEventListener("pagehide",()=>{stopAudio();port?.disconnect();});
function element(tag,text,css){
  const item=document.createElement(tag);
  if(css)item.className=css;
  if(text!==undefined)item.textContent=text;
  return item;
}
function row(...children){
  const div=element("div");div.className="row";div.append(...children);return div;
}
function button(label,click){
  const item=element("button",label);item.onclick=click;return item;
}
function input(label,value,change){
  const item=element("input");
  item.placeholder=label;item.setAttribute("aria-label",label);item.maxLength=300;
  item.value=value;item.onchange=()=>change(item.value.trim());return item;
}
function options(select, pairs, current) {
  select.replaceChildren(...pairs.map(([value,label])=>new Option(label,value)));
  if(current!==undefined)select.value=current;
}
function select(label,pairs,value,change){
  const el=element("select");el.setAttribute("aria-label",label);
  options(el,pairs,value);el.onchange=()=>change(el.value);return el;
}
function save(){
  if(book)store.set({[book]:settings}).catch(()=>status("Could not save settings. Check local browser storage.",true));
}
async function keyFor(value) {
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,"0")).join("");
}
function metadata(group){
  return lines.slice(group.start,group.end).map(({speaker,direction,review,manual,acting,suggestion,audit,variant,proposal,intent,listener,evidence,beat,directed,timing,customBeat,mind,ranking,speakerOnly,deliveryOnly,interpretationReview,fingerprint,physical,resetHuman,shown24,under24})=>({
    shown24,under24,
    physical,resetHuman,
    mind,ranking,speakerOnly,deliveryOnly,interpretationReview,fingerprint,
    proposal,intent,listener,evidence,beat,directed,timing,customBeat,
    ...(audit?{audit}:{}),...(variant?{variant}:{}),
    speaker,direction,review,manual,...(acting!==undefined?{acting}:{}),...(suggestion?{suggestion}:{})}));
}
async function storeGroup(g){
  await store.set({[g.key]:{done:g.done, notes:metadata(g)}});
}
async function load(data){
  if(data.error)throw new Error(data.error);
  if(!data.text)throw new Error("Load the whole tab or open a text file to start.");
  const labels=$("scriptLabels").checked;
  const parsed=parseBook(data.text,{labels});
  const name="book-"+await keyFor((data.id||data.title)+(labels?":labels":""));
  const chunks=batches(parsed.lines);
  const seen=new Map();
  await Promise.all(chunks.map(async g=>{
    const span=parsed.lines.slice(g.start,g.end);
    const text=JSON.stringify(span.map(line=>labels?[line.text,line.dialogue,line.label,line.stage]:[line.text,line.dialogue]));
    const seq=seen.get(text)||0;
    seen.set(text,seq+1);
    g.key=name+"-"+await keyFor(text+":"+seq);
  }));
  const saved=await store.get([name,...chunks.map(g=>g.key),"voice","speed","actingPreferences"]);
  globalLikes=saved.actingPreferences||{};
  book=name;lines=parsed.lines;chapters=parsed.chapters;groups=chunks;
  picker.reset(chapters);
  timedChapters=null;
  $("trackRange").querySelector('option[value="custom"]')?.remove();
  lines.forEach((l,i)=>l.number=i);
  settings={...defaults(),actingMode:settings.actingMode,profile23:saved[book]?"":settings.profile23,evaluation:settings.evaluation,narrator:saved.voice||"bf_emma",speed:saved.speed||1,...saved[book],mode:settings.mode};
  if(saved[book]&&!saved[book].actingMode)settings.actingMode="classic";
  for(const g of groups){
    const cache=saved[g.key];
    if(!cache)continue;
    g.done=cache.done;
    cache.notes.forEach((note,i)=>{
      Object.assign(lines[g.start+i],note);
      const actor=resolveName(settings.cast,note.speaker);
      if(actor)lines[g.start+i].speaker=actor.name;
    });
  }
  pos=page=0;
  if(actorPage||labels||settings.actingMode!=="classic")settings.actor=true;
  if(settings.actingMode==="quick")settings.engine="kokoro";
  if(settings.actor){
    if(actorPage||labels)settings.mode="cast";
    castTurns(lines,settings.cast);
  }
  $("roleFilter").replaceChildren();$("trackRange").value="chapter";
  $("origin").textContent=data.kind;
  $("title").textContent=data.title;
  $("review").checked=false;
  $("flagged").checked=false;
  options($("chapter"),chapters.map((c,i)=>[i,c.title]),0);
  updateSettings();
  draw();
  const words=data.text.trim().split(/\s+/).length;
  $("stats").textContent=words.toLocaleString()+" words · "+chapters.length+(chapters.length===1?" chapter":" chapters")+" · "+lines.length.toLocaleString()+" passages";
  status("Loaded locally. "+groups.filter(g=>g.done).length+" of "+groups.length+" scenes directed.");
}
async function snapshot(whole=false) {
  const data=await chrome.tabs.sendMessage(source,{type:"snapshot",whole}).catch(()=>{throw new Error("Reopen the reader from Google Docs, or load a text file.");});
  await load(data);
}
function updateSettings(){
  lab.sync();
  $("actingMode").value=settings.actingMode;
  $("modeNote").textContent=modeNotes[settings.actingMode];
  $("learn").checked=!!settings.learn;
  $("attempts").value=settings.attempts;
  options($("narrator"),voices,settings.narrator);
  for(const key of ["style","intensity","speed","custom","engine"])$(key).value=settings[key];
  $("amount").textContent=settings.intensity+"%";
  $("auto").checked=settings.auto;
  $("autoAct").checked=!!settings.autoAct;
  $("continuity").checked=!!settings.continuity;
  $("custom").hidden=settings.style!=="Custom";
  const cast=settings.mode==="cast";
  $("casting").hidden=!cast;
  $("story").setAttribute("aria-pressed",!cast);
  $("cast").setAttribute("aria-pressed",cast);
  $("modeInfo").textContent=settings.engine==="kokoro"?"Draft uses standard speakers. Performance timing and tone apply, while acting notes require VoxCPM2.":cast?"Dialogue uses the cast below. The narrator reads the prose.":"One narrator performs every line, including dialogue.";
  people();
}
for(let i=7;i<=15;i++)$("speed").add(new Option((i/10).toFixed(1)+"×",i/10));
for(const id of ["narrator","style","intensity","custom","speed","engine","auto","autoAct","continuity"]){
  $(id).onchange=()=>{
    settings[id]=$(id).type==="checkbox"?$(id).checked:$(id).value;
    if(id==="engine"&&settings.actingMode==="quick"&&settings.engine==="vox")settings.actingMode="natural";
    save();updateSettings();draw();
  };
}
$("intensity").oninput=()=>$("amount").textContent=$("intensity").value+"%";
for(const mode of ["story","cast"])$(mode).onclick=()=>{
  settings.mode=mode;updateSettings();draw();
};
function people(){
  $("people").replaceChildren();
  $("castTitle").textContent="Cast · "+settings.cast.length;
  for(const actor of settings.cast){
    const box=element("div");box.className="person";
    const details=element("details");
    details.append(element("summary",actor.name+(actor.aliases.length?" · "+actor.aliases.join(", "):"")));
    const profile=input("Character notes",actor.profile,v=>{actor.profile=v;save();});
    const aliases=input("Aliases, separated by commas",actor.aliases.join(", "),v=>{
      actor.aliases=v.split(",").map(s=>s.trim()).filter(Boolean);save();people();
    });
    const targets=settings.cast.filter(other=>other!==actor);
    const merge=select("Merge "+actor.name+" into",[["","Merge into…"],...targets.map(o=>[o.name,o.name])],"",name=>{
      const other=resolveName(settings.cast,name);
      if(!other || other===actor)return;
      other.aliases.push(actor.name,...actor.aliases);
      settings.cast.splice(settings.cast.indexOf(actor),1);
      for(const line of lines)if(line.speaker===actor.name)line.speaker=other.name;
      save();people();draw();
    });
    const remove=button("Remove",()=>{
      if(!confirm("Remove "+actor.name+"? Their lines will be marked for review."))return;
      settings.cast.splice(settings.cast.indexOf(actor),1);
      for(const group of groups){
        let affected=false;
        for(let i=group.start;i<group.end;i++){
          if(lines[i].speaker!==actor.name)continue;
          Object.assign(lines[i],{speaker:"Unknown",review:true,manual:true});
          affected=true;
        }
        if(affected)storeGroup(group).catch(e=>status(e.message,true));
      }
      save();people();draw();
    });
    details.append(row(profile),row(aliases),row(merge,remove));
    const assigned=select("Voice for "+actor.name,[...voices,["design","Design from description"]],actor.voice,v=>{
      actor.voice=v;save();people();draw();
    });
    const sample=button("Preview",()=>run("preview",async()=>{
      status("Preparing "+actor.name+"…");
      const line=lines.find(l=>l.speaker===actor.name)||{text:"There you are. I was beginning to wonder.",speaker:actor.name,direction:"Friendly"};
      await playSample(await call({op:"render",...payload(line)}));
    }));
    box.append(details,row(assigned,sample));
    if(actor.voice==="design")box.append(row(input("Voice description and accent",actor.design||actor.profile,v=>{actor.design=v;save();})));
    $("people").append(box);
  }
}
$("add").onclick=()=>{
  const name=prompt("Character name");
  if(!name?.trim())return;
  addPerson(settings.cast,{name});save();people();draw();
};
function pendingReview(l){return l.review||l.interpretationReview;}
function filtered(){
  return lines.map((l,i)=>i).filter(i=>(!$("review").checked||pendingReview(lines[i]))&&(!$("flagged").checked||issues.has(i)));
}
function script(){
  summarizeChecks();
  const list=filtered();
  page=Math.max(0,Math.min(page,Math.ceil(list.length/8)-1));
  $("lines").replaceChildren();
  $("total").textContent="("+lines.filter(pendingReview).length+")";
  $("pages").textContent=list.length?(page*8+1)+"–"+Math.min(page*8+8,list.length)+" of "+list.length:"No matching lines";
  for(const i of list.slice(page*8,page*8+8)){
    const line=lines[i];
    const box=element("div");box.className="line"+(i===pos?" active":"");
    function change(delivery=false){
      if(settings.actor){
        if(delivery)line.deliveryOnly=true;
        line.speakerOnly=!line.deliveryOnly&&(!line.manual||!!line.speakerOnly);
      }
      line.manual=true;
      if(settings.actor)castTurns(lines,settings.cast);
      storeGroup(groups.find(g=>g.start<=i&&g.end>i)).catch(e=>status(e.message,true));
      draw();
    }
    const speakers=["Narrator","Unknown",...settings.cast.map(c=>c.name)];
    const who=select("Speaker "+(i+1),speakers.map(s=>[s,s]),line.speaker,v=>{
      line.speaker=v;line.review=v==="Unknown";change();
    });
    const cue=input("Delivery "+(i+1),line.direction,v=>{line.direction=v;delete line.interpretationReview;change(true);});
    box.append(button((i+1)+". "+line.text,()=>go(i)),row(who,cue));
    if(settings.actor){
      const pause=input("Pause after "+(i+1),String(payload(line).pause),v=>{
        if(v==="")delete line.customBeat;
        else line.customBeat=Math.max(+pause.min,Math.min(5000,Math.round(+v||0)));
        storeGroup(groups.find(g=>g.start<=i&&g.end>i)).catch(e=>status(e.message,true));draw();
      });
      pause.type="number";pause.min=lines[i+1]?.chapter===line.chapter?-1200:0;pause.max=5000;
      const timing=row(element("span",basis(line),"actorEvidence"),element("span","Pause (ms)"),pause);
      timing.classList.add("actorBeat");box.append(timing);
    }
    if(issues.has(i))box.append(element("div",issues.get(i).join(" "),"sp-report review"));
    if(line.interpretationReview)box.append(element("p","Review the interpretation. Edit the delivery note to clear this flag."));
    if(line.review&&settings.actor&&line.speaker==="Unknown"){
      box.append(button("Choose speaker",()=>{who.focus();status("Choose a speaker in the list or add a character under Cast.");}));
    }else if(line.review)box.append(button("Confirm speaker",()=>{line.review=false;if(line.speaker==="Unknown")line.speaker="Narrator";change();}));
    $("lines").append(box);
  }
}
function draw(){
  timeline();
  human.sync();
  motion.sync();
  academy.sync();
  showCoach();
  showActing();
  if(lines.length){
    const l=lines[pos];
    $("quote").textContent=l.text;
    $("cue").textContent=(settings.mode==="cast"?l.speaker:"Narrator")+" · "+(l.direction||"Natural delivery");
    $("count").textContent=(pos+1)+" / "+lines.length;
    $("chapter").value=l.chapter;
    $("progress").max=lines.length;$("progress").value=pos+1;
  }
  script();controls();
}
function go(i){
  pos=Math.max(0,Math.min(lines.length-1,i));
  if(!$("review").checked&&!$("flagged").checked)page=Math.floor(pos/8);
  draw();
}
$("chapter").onchange=()=>go(chapters[$("chapter").value].start);
$("prev").onclick=()=>go(pos-1);
$("next").onclick=()=>go(pos+1);
$("review").onchange=()=>{page=0;draw();};
$("earlier").onclick=()=>{page--;draw();};
$("later").onclick=()=>{page++;draw();};
$("load").onclick=()=>$("file").click();
$("file").onchange=()=>run("load",async()=>{
  const f=$("file").files[0];
  if(f)await load({text:await f.text(),title:f.name,kind:"Local file",id:"file:"+f.name});
  $("file").value="";
});
$("whole").onclick=()=>run("load",()=>snapshot(true));

async function analyze(scope,force=false){
  if(settings.actor)return directActors(scope,force);
  const selected=groups.filter(g=>scope(g)&&(!g.done||force||settings.autoAct&&!lines[g.start].suggestion));
  if(!selected.length)return;
  try {
    for(const [i,g] of selected.entries()){
      check();
      status("Directing scene "+(i+1)+" / "+selected.length+" · "+chapters[g.chapter].title+" · Gemma");
      const scene=lines.slice(g.start,g.end);
      const result=await call({op:"direct",acting:!!settings.autoAct,rows:scene.map((l,j)=>[j,l.dialogue?"D":"N",l.text]),
        previous:lines.slice(Math.max(0,g.start-3),g.start).map(l=>[l.speaker,l.text]),
        known:settings.cast.slice(0,80).map(c=>[c.name,...c.aliases.slice(0,3)])});
      check();
      const manual=metadata(g);
      applyScene(scene,settings.cast,result);
      scene.forEach((line,j)=>{
        if(manual[j].manual)Object.assign(line,manual[j]);
        if(result.performances)line.suggestion=result.performances[j];
      });
      g.done=true;
      await storeGroup(g);save();
    }
  }finally{
    people();draw();
    if(port)await call({op:"release"});
  }
}
$("analyse").onclick=()=>run("analysis",async()=>{
  const all=groups.every(g=>g.done);
  if(all&&!confirm("Reanalyze all scenes? Manual corrections and casting choices will be kept."))return;
  await analyze(()=>true,all);
  const count=lines.filter(pendingReview).length;
  status("Analysis complete · "+settings.cast.length+" characters · "+count+(count===1?" passage":" passages")+" to review");
});
function baseTake(line,take=0,override){
  const result={...performance(line,settings),engine:settings.engine};
  const mode=human.active()?human.engine(line,override):null;
  if(mode)result.engine=mode==="kokoro"?"kokoro":"vox";
  if(settings.actor){
    const next=lines[line.number+1];
    result.pause=line.customBeat??(next?.chapter!==line.chapter?900:line.beat??result.pause);
    if(line.intent&&(!line.manual||line.speakerOnly)&&Number(settings.intensity)>0)result.hint+=" "+line.intent;
    if(next?.chapter!==line.chapter)result.pause=Math.max(0,result.pause);
    else if(line.customBeat==null&&enhanced()){
      const role=roleFor(next);
      result.pause=reaction(next,role,controlsFor(role,settings,globalLikes),result.pause);
    }
  }
  const acting=withContext(line);
  if(acting!==undefined)result.performance=acting;
  if(line.variant)result.variant=line.variant;
  if(result.engine==="kokoro"&&!builtin.some(([id])=>id===result.voice)){
    const actor=settings.mode==="cast"&&resolveName(settings.cast,line.speaker);
    result.voice=builtin[(settings.cast.indexOf(actor)+1)%builtin.length][0];
  }
  if(enhanced()&&line.number!=null&&acting!==null){
    const role=roleFor(line);
    coach(result,line,role,controlsFor(role,settings,globalLikes),settings,take);
    const withReference=mode==="reference"||(!override&&role.engine23!=="vox");
    if(!mode||withReference)lab.apply(line,result,!!mode);
    if(!acting?.natural)result.inheritNatural=true;
    if(settings.actingMode==="cut")result.singleAttempt=true;
  }else if(take)result.variant=(result.variant||0)+take*100000;
  if(mode)human.apply(line,result,override);
  if(!override)academy.apply(line,result);
  if(!override)motion.apply(line,result,take);
  return result;
}
function rankKey(l,base=baseTake(l)){
  return settings.evaluation==="standard"?stamp(base):stamp([base,settings.evaluation,settings.personalize,l.fingerprint,l.mind,l.speaker,roleFor(l).psychology||{}]);
}
function gradedTake(line,index){
  return adjust(baseTake(line,index),line.ranking?.takes[index]?.applied);
}
function payload(line){
  const base=baseTake(line);
  return line.ranking?.selected&&line.ranking.key===rankKey(line,base)?gradedTake(line,line.ranking.selected):base;
}
const issues=new Map();
function stamp(data){
  let h=2166136261;
  for(const char of JSON.stringify(data))h=Math.imul(h^char.charCodeAt(0),16777619);
  return h>>>0;
}
function summarizeChecks(){
  issues.clear();
  let checked=0,stale=0;
  const speakers=new Map();
  for(const line of lines){
    const a=line.audit;
    if(!a)continue;
    const params=payload(line);
    if(stamp(params)!==a.stamp){stale++;continue;}
    checked++;
    const who=JSON.stringify([line.speaker,params.voice,params.engine]);
    if(!speakers.has(who))speakers.set(who,{sounds:{}});
    const base=speakers.get(who),notes=[...a.warnings];
    if(a.hz&&base.hz&&Math.abs(12*Math.log2(a.hz/base.hz))>4)notes.push("Pitch changed by over four semitones.");
    if(a.sim!=null&&base.sim!=null&&a.sim<base.sim-.16)notes.push("Voice match dropped since the first checked passage.");
    if(a.hz)base.hz??=a.hz;
    base.sim??=a.sim;
    for(const [sound,value] of Object.entries(a.sounds||{})){
      if(base.sounds[sound]&&base.sounds[sound]!==value)notes.push("Review "+sound.toUpperCase()+" pronunciation ("+base.sounds[sound]+" → "+value+").");
      base.sounds[sound]??=value;
    }
    if(notes.length)issues.set(line.number,notes);
  }
  $("auditInfo").textContent=checked+" of "+lines.length+" checked · "+issues.size+" flagged"+(stale?" · "+stale+" changed since check":"");
}
async function inspectLine(line,variant=line.variant||0){
  const data=payload({...line,variant});
  const result=await call({op:"monitor",...data,accentCheck:true});
  check();
  const {warnings,hz,similarity,sounds}=result.monitor;
  line.audit={stamp:stamp(data),warnings,hz,sim:similarity,sounds};
  line.variant=variant;
  await storeGroup(groups.find(g=>g.start<=line.number&&g.end>line.number));
  return result;
}
$("flagged").onchange=()=>{page=0;draw();};
$("audit").onclick=()=>run("review",async()=>{
  const whole=$("auditRange").value==="book",chapter=lines[pos].chapter;
  if(settings.actor||settings.auto&&settings.engine==="vox")await analyze(g=>whole||g.chapter===chapter);
  const scope=lines.filter(l=>whole||l.chapter===chapter);
  try{
    for(const [i,line] of scope.entries()){
      check();
      status("Checking passage "+(i+1)+" / "+scope.length+" · "+chapters[line.chapter].title);
      await inspectLine(line);
    }
  }finally{draw();}
  status("Review complete. "+$("auditInfo").textContent);
});
function changeTake(step){
  return run("take",async()=>{
    const line=lines[pos];
    status("Checking this passage…");
    const result=await inspectLine(line,Math.max(0,(line.variant||0)+step));
    draw();
    $("voiceReport").hidden=false;
    $("voiceReport").textContent=result.summary;
    $("voiceReport").classList.toggle("review",!!result.monitor.warnings.length);
    await playSample(await render(pos));
  });
}
$("recastLine").onclick=()=>changeTake(1);
$("undoTake").onclick=()=>changeTake(-1);
async function render(i){
  await ensureTake(lines[i]);
  const data=payload(lines[i]);
  if(data.human){
    const {audio,info}=await measuredRender(call,data);
    lines[i].timing={key:stamp(data),...info};
    return audio;
  }
  const blob=await call({op:"render",...data});
  if(settings.actor)lines[i].timing={key:stamp(data),frames:(await pcm(blob)).size/2};
  return blob;
}
async function playSample(blob){
  check();
  status("Playing audition…");
  await listen(blob);
  status("Audition complete.");
}
$("play").onclick=()=>{
  if(task?.kind==="play"&&audio){
    if(audio.paused)audio.play();else audio.pause();
    controls();return;
  }
  run("play",async()=>{
    while(pos<lines.length){
      const chapter=lines[pos].chapter;
      if(settings.actor||settings.auto&&settings.engine==="vox")await analyze(g=>g.chapter===chapter);
      check();
      let buffer;
      while(pos<lines.length && lines[pos].chapter===chapter){
        check();
        go(pos);
        status("Preparing passage "+(pos+1)+" · First voice load may take several minutes.");
        let clip=buffer||await render(pos),last=pos;
        const turns=[];
        if(human.active()){
          const parts=[];
          while(true){
            const line=lines[last],pause=payload(line).pause;
            parts.push({audio:clip,line,pause});
            const next=lines[last+1];
            if(!next||next.chapter!==chapter||pause>=0&&(next.scene!==line.scene||parts.length>=6))break;
            clip=await render(++last);check();
          }
          let from=0;
          for(const part of timedParts(parts)){
            const {line}=part;
            turns.push({line,speaker:line.speaker,from:from+line.timing.lead,to:from+line.timing.frames-line.timing.trail});
            from+=line.timing.frames+part.gap;
          }
          clip=await assemble(parts);
        }else if(settings.actor&&payload(lines[pos]).pause<0){
          const parts=[];let from=0;
          while(true){
            const l=lines[last],pause=payload(l).pause;
            turns.push({from,to:from+l.timing.frames,speaker:l.speaker});
            parts.push({audio:clip,pause:Math.min(0,pause)});
            if(pause>=0)break;
            clip=await render(++last);check();
            from+=l.timing.frames+gapFrames(pause,l.timing.frames,lines[last].timing.frames);
          }
          clip=await assemble(parts);
        }
        check();
        if(settings.actor)timeline();
        status("Playing · "+(settings.mode==="cast"?lines[pos].speaker:"Narrator"));
        if(settings.learn24){
          const keys=new Set(lines.slice(pos,last+1).map(l=>payload(l).learning?.id).filter(Boolean));
          for(const key of keys)await academy.valid(key);
          check();
        }
        const done=listen(clip,turns);
        const prefetch=last+1<lines.length && lines[last+1].chapter===chapter;
        // Wait for both so stopping can never overlap two native requests.
        const after=done.then(()=>settings.actor&&!human.active()&&!task.cancelled?new Promise(resolve=>setTimeout(resolve,payload(lines[last]).pause)):null);
        const [played,next]=await Promise.allSettled([after,prefetch?render(last+1):null]);
        check();
        if(played.status==="rejected")throw played.reason;
        if(next.status==="rejected")throw next.reason;
        buffer=next.value;
        pos=last;
        if(pos===lines.length-1){
          if(settings.actor)draw();
          status("Reading complete.");return;
        }
        pos++;
      }
    }
  });
};
if(chromeApp){
  $("dest28").hidden=false;
  $("range").add(new Option("Separate file per chapter","split"));
  $("format").options[0].value="MP3";
  $("format").options[0].text="MP3 · 128 kbps";
  for(const rate of [192,320])$("format").add(new Option("MP3 · "+rate+" kbps","mp3-"+rate));
  async function folder(action){
    const result=await chrome.runtime.sendNativeMessage("com.storyspindle.reader",{op:"folder28",action});
    if(!result?.folder)throw Error(result?.error||"Check the audio helper.");
    $("path28").textContent="Save in "+result.folder;
  }
  $("choose28").onclick=()=>run("folder",()=>folder("choose"));
  $("reset28").onclick=()=>run("folder",()=>folder("default"));
  const refresh=()=>folder("get").catch(e=>$("path28").textContent=e.message);
  refresh();
  window.addEventListener("focus",()=>{if(!task)refresh();});
}
$("range").onchange=$("chapterList").oninput=()=>{picker.update();controls();};
function exportTimeline(scope){
  const mode=$("range").value;
  if(mode==="custom"){
    if(!timedChapters)$("trackRange").add(new Option("Last selected chapters","custom"));
    timedChapters=new Set(scope.map(line=>line.chapter));
  }
  $("trackRange").value=mode==="split"?"chapter":mode;
}
$("export").onclick=()=>run("export",async()=>{
  const chapter=lines[pos].chapter;
  const split=$("range").value==="split",whole=split||$("range").value==="book";
  const custom=picker.update();
  const includes=item=>custom?custom.has(item.chapter):whole||item.chapter===chapter;
  const selected=lines.filter(includes);
  if(!selected.length)throw Error("Select chapters before exporting.");
  if(settings.actor||settings.auto&&settings.engine==="vox")await analyze(includes);
  check();
  if(!chromeApp)return exportScene(selected);
  const groups=split?chapters.map((c,i)=>lines.slice(c.start,chapters[i+1]?.start)).filter(group=>group.length):[selected];
  let result,done=0;
  for(const group of groups){
    check();
    const which=group[0].chapter;
    const suffix=custom?" - Chapters "+$("chapterList").value.replace(/\s/g,"").replace(/,/g,"_"):split?" - "+String(which+1).padStart(3,"0")+" - "+chapters[which].title:whole?"":" - "+chapters[chapter].title;
    await call({op:"begin"});
    for(const [i,line] of group.entries()){
      check();
      status("Exporting passage "+(++done)+" / "+selected.length+" · "+chapters[line.chapter].title);
      await ensureTake(line);
      const take=payload(line);
      if(!settings.actor&&group[i+1]?.chapter!==line.chapter)take.pause=900;
      const part=await call({op:"append",...take});
      if(settings.actor)line.timing={key:stamp(take),...part};
    }
    check();
    status("Finishing audio file…");
    result=await call({op:"finish",format:$("format").value.toLowerCase(),
      title:$("title").textContent.slice(0,split?50:80)+suffix});
  }
  status(split?"Saved "+groups.length+" files. Last file · "+result.path:"Saved to "+result.path);
  $("status").title=result.credits?"Credits saved to "+result.credits:"";
  if(settings.actor){exportTimeline(selected);await storeTimings(selected);draw();}
});
function basis(l){
  return (pendingReview(l)?"Review · ":"")+(l.manual?"Manual":l.evidence||"Pending");
}
function inRange(){
  if($("trackRange").value==="custom")return lines.filter(l=>timedChapters.has(l.chapter));
  return $("trackRange").value==="book"?lines:lines.filter(l=>l.chapter===lines[pos]?.chapter);
}
function timeline(){
  human.rebuild();
  const active=settings.actor&&lines.length>0;
  $("track").hidden=$("onAir").hidden=!active;
  measured=null;matching=[];offsets.clear();
  if(!active)return;
  const scope=inRange(),current=lines[pos],roles=new Map();
  let frames=0,valid=true,timed=0;
  for(const [index,l] of scope.entries()){
    const data=l.timing&&payload(l);
    roles.set(l.speaker,(roles.get(l.speaker)||0)+1);
    const ready=l.timing&&l.timing.key===stamp(data);
    if(ready)timed++;
    if(!ready)valid=false;
    if(valid){
      offsets.set(l.number,{startFrame:frames,endFrame:frames+l.timing.frames});
      frames+=l.timing.frames+gapFrames(data.pause,l.timing.frames,scope[index+1]?.timing?.frames,l.timing,scope[index+1]?.timing);
    }
  }
  if(valid)measured=()=>cueSheet(scope,chapters,settings,payload,stamp);
  const filter=roles.has($("roleFilter").value)?$("roleFilter").value:"";
  options($("roleFilter"),[["","Everyone"],...[...roles].map(([k])=>[k,k])],filter);
  $("roleStrip").replaceChildren(...[...roles].map(([name,count])=>{
    const b=button(name+" · "+count,()=>{$("roleFilter").value=name===filter?"":name;$("roleFilter").onchange();});
    b.setAttribute("aria-pressed",String(name===filter));return b;
  }));
  $("trackInfo").textContent=(valid?clockTime(frames)+" · measured audio and pauses":timed+" of "+scope.length+" timed")+
    " · "+scope.filter(pendingReview).length+" to review";
  const role=current.speaker;
  $("currentRole").textContent=role+(current.listener?" → "+current.listener+" (likely)":"");
  const at=offsets.get(pos);
  $("playClock").textContent=at?clockTime(at.startFrame):"Passage "+(pos+1);
  $("actorGoal").textContent=[basis(current),current.manual&&!current.speakerOnly?"":current.intent,current.directed,
    settings.mode==="story"?"Narrator performs all roles":role==="Unknown"?"Narrator fallback":""].filter(Boolean).join(" · ");
  matching=scope.filter(l=>!filter||l.speaker===filter).map(l=>l.number);
  const index=matching.findIndex(i=>i>=pos);
  const start=Math.max(0,Math.min(matching.length-7,(index<0?matching.length:index)-3));
  $("turns").replaceChildren(...matching.slice(start,start+7).map(i=>{
    const l=lines[i],b=button("",()=>go(i)),offset=offsets.get(i);
    b.setAttribute("aria-current",String(pos===i));
    if(pendingReview(l))b.className="uncertain";
    b.append(element("time",offset?clockTime(offset.startFrame)+" – "+clockTime(offset.endFrame):"Passage "+(i+1)),
      element("strong",l.speaker+(l.review?" ?":"")),element("span",l.text.length>86?l.text.slice(0,85)+"…":l.text));
    b.title=basis(l)+" · "+(l.direction||"Neutral");return b;
  }));
}
$("roleFilter").onchange=()=>{
  const first=inRange().find(l=>!$("roleFilter").value||l.speaker===$("roleFilter").value);
  if(first)go(first.number);else draw();
};
$("previousRole").onclick=()=>go(matching.filter(i=>i<pos).at(-1)??pos);
$("nextRole").onclick=()=>go(matching.find(i=>i>pos)??pos);
$("trackRange").onchange=draw;
function download(data,filename){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(data);a.download=filename;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function fileName(){return ($("title").textContent||"Scene").replace(/[^\w -]/g,"_").slice(0,65);}
$("sheet").onclick=()=>{
  if(measured)download(new Blob([JSON.stringify({format:human.active()?"Story Spindle cues 2.3":"Story Spindle cues 2.1",sampleRate:24000,cues:measured()},null,2)],{type:"application/json"}),fileName()+".json");
};
$("captions").onclick=()=>{
  if(measured)download(new Blob([vtt(measured())],{type:"text/vtt;charset=utf-8"}),fileName()+".vtt");
};
async function storeTimings(scope){
  if(!scope.length)return;
  for(const group of groups)if(group.end>scope[0].number&&group.start<=scope.at(-1).number)await storeGroup(group);
}
async function directActors(scope,force=false){
  const selected=sceneBatches(lines).filter(g=>scope(g)&&(force||lines.slice(g.start,g.end).some(l=>!l.directed)));
  if(!selected.length)return;
  const warnings=new Set(),methods=new Set();
  castTurns(lines,settings.cast);
  try{
    for(const [i,g] of selected.entries()){
      check();
      status("Directing scene "+(i+1)+" / "+selected.length+" · "+(settings.auto?"local Gemma":"local cues"));
      const result=await call(actorRequest(lines,settings.cast,g,settings.auto));
      check();
      if(result.notice)warnings.add(result.notice);
      methods.add(result.method);
      acceptScene(lines,settings.cast,g,result);
      for(const group of groups.filter(b=>b.start<g.end&&b.end>g.start)){
        group.done=lines.slice(group.start,group.end).every(l=>l.directed);
        await storeGroup(group);
      }
      save();
    }
    $("directInfo").textContent=[...methods,...warnings].join(" · ")+". Corrections stay in this book.";
  }finally{
    people();draw();
    if(port)await call({op:"release"});
  }
}
$("directCast").onclick=()=>run("actor",async()=>{
  if(!settings.actor&&settings.actingMode==="classic")settings.actingMode="natural";
  settings.actor=true;settings.mode="cast";settings.autoAct=true;settings.continuity=true;
  save();updateSettings();await directActors(()=>true,true);
  status("Cast directed · "+settings.cast.length+" characters · "+lines.filter(pendingReview).length+" passages to review.");
});
$("example").onclick=()=>{
  $("sceneName").value="The last train";
  $("scriptLabels").checked=true;
  $("sceneText").value=["Narrator: The station clock struck twelve.","Mara (whispering): Ellis, did you hear that?",
    "Ellis (nervous): I thought we were alone.","Mara (relieved): It’s only the last train."].join("\n");
};
$("pasteLoad").onclick=()=>run("load",async()=>{
  const text=$("sceneText").value.trim(),title=$("sceneName").value.trim()||"Pasted scene";
  await load({text,title,id:"pasted:"+($("sceneName").value.trim()||await keyFor(text)),kind:"Local scene"});
  $("pasteBox").open=false;
});
$("measure").onclick=()=>run("timing",async()=>{
  const scope=inRange(),included=new Set(scope.map(l=>l.chapter));
  await directActors(g=>included.has(g.chapter));
  try{
    for(const [i,line] of scope.entries()){
      check();status("Timing "+(i+1)+" / "+scope.length+" · "+line.speaker);
      await render(line.number);
    }
    status("Timing complete. Download the cue sheet or captions.");
  }finally{await storeTimings(scope);draw();}
});
$("solo").onclick=()=>run("solo",async()=>{
  await directActors(g=>g.chapter===lines[pos].chapter);
  const clip=await render(pos);check();timeline();human.sync();await playSample(clip);
});
function timedParts(parts){
  for(const [i,part] of parts.entries()){
    const a=part.line.timing,b=parts[i+1]?.line.timing;
    part.gap=gapFrames(part.pause,a.frames,b?.frames,a,b);
  }
  return parts;
}
async function exportScene(scope){
  const parts=[];
  for(const [index,line] of scope.entries()){
    check();status("Rendering "+(index+1)+" / "+scope.length+" · "+line.speaker);
    const audio=await render(line.number);
    parts.push({audio,line,pause:payload(line).pause});
  }
  check();
  let wav=await assemble(timedParts(parts));
  const reg=globalThis.SpindleRegister;
  await globalThis.SpindleWave.checkRegister(reg);
  const stock=[...new Set(scope.map(line=>payload(line).voice).filter(id=>reg.voices.includes(id)))];
  if(stock.length){
    const checkFiles=await call({op:"vd.performance",action:"licensed26",operation:"verify",approved:true,voice:stock[0]});
    if(!checkFiles.verified||Object.entries(reg.checksums).some(([k,v])=>checkFiles.files?.[k]!==v))
      throw Error("Check the installed Kokoro files before export.");
    const notice=["Kokoro components only · "+stock.join(", "),"Review all other sources separately.",
      reg.credits,reg.apache,reg.mit].join("\n\n");
    const wave=globalThis.SpindleWave;
    // assemble emits a 44-byte header followed by 24 kHz mono PCM.
    wav=wave.wav(wav.slice(44),notice);
  }
  const keys=new Set(scope.map(l=>payload(l).learning?.id).filter(Boolean));
  for(const key of keys)await academy.valid(key);
  check();download(wav,fileName()+".wav");
  exportTimeline(scope);
  await storeTimings(scope);draw();
  status("WAV prepared for download. The timeline matches this recording.");
}
async function refresh(){
  const result=await call({op:"voices"});
  voices=[...builtin,...result.voices];
  try{await lab.refresh();}catch(e){status("Critic library unavailable. "+e.message,true);}
  try{await academy.refresh();}catch(e){status("Learning studio unavailable. "+e.message,true);}
  updateSettings();controls();
}
// Relinquish the warm speech model before a separate designer batch starts.
let designerOpened=false;
function launchDesigner(event){
  if(!chromeApp)return;
  event.preventDefault();
  if(task){status("Finish the current operation before opening Voice Designer.",true);return;}
  run("open",async()=>{
    if(port)await call({op:"release"});
    designerOpened=true;
    await chrome.tabs.create({url:chrome.runtime.getURL("designer.html")});
  });
}
$("openDesigner").onclick=$("launchDesigner").onclick=launchDesigner;
window.addEventListener("focus",()=>{
  if(designerOpened&&!task){
    designerOpened=false;
    run("refresh",refresh);
  }
});
$("refresh").onclick=()=>run("refresh",async()=>{
  await refresh();status((voices.length-builtin.length)+" saved or Studio voices found.");
});
$("brief").oninput=()=>{draft=false;$("saveVoice").disabled=true;};
$("audition").onclick=()=>run("design",async()=>{
  draft=false;
  status("Designing a new voice with VoxCPM2…");
  const clip=await call({op:"design",hint:$("brief").value});
  draft=true;
  await playSample(clip);
});
$("saveVoice").onclick=()=>run("save",async()=>{
  const {id,folder}=await call({op:"save",name:$("name").value});
  draft=false;
  await refresh();
  status("Saved to the voice list. Studio reference file · "+folder+"\\"+id.slice(7)+".wav");
});
$("clear").onclick=()=>run("clear",async()=>{
  if(!confirm("Clear the rendered line cache for all books? Saved voices and exported books will stay."))return;
  await call({op:"clear"});
  if(lines.some(l=>l.timing)){
    for(const line of lines)delete line.timing;
    await storeTimings(lines);draw();
  }
  status("Audio cache cleared.");
});
$("forget").onclick=()=>run("forget",async()=>{
  if(!book||!confirm("Forget the local cast, settings and analysis for this book?"))return;
  const keys=await store.getKeys();
  await store.remove(keys.filter(k=>k===book||k.startsWith(book+"-")));
  settings=defaults();
  for(const g of groups)g.done=false;
  for(const l of lines){
    delete l.acting;delete l.suggestion;delete l.audit;delete l.variant;
    delete l.shown24;delete l.under24;
    for(const k of ["proposal","intent","listener","beat","directed","timing","customBeat","evidence","mind","ranking","speakerOnly","deliveryOnly","interpretationReview","fingerprint","physical","resetHuman"])delete l[k];
    Object.assign(l,{speaker:l.dialogue?"Unknown":"Narrator",review:l.dialogue,manual:false,direction:""});
  }
  if(settings.actor)castTurns(lines,settings.cast);
  $("flagged").checked=false;
  updateSettings();draw();status("Book settings and analysis cleared.");
});
if(!chromeApp){
  if(/^#[a-f0-9-]{36}$/.test(location.hash)){
    const bridge=new BroadcastChannel("actors-"+location.hash.slice(1));
    $("filmLink").hidden=false;
    bridge.onmessage=({data})=>{
      $("filmNote").textContent=data.roles?"Film characters · "+(data.roles.join(", ")||"None yet"):data.message;
    };
    bridge.postMessage({request:"cast"});
    $("sendFilm").onclick=()=>{
      const l=lines[pos],data=payload(l);
      if(pendingReview(l)){$("filmNote").textContent="Review this speaker and delivery in the script first.";return;}
      bridge.postMessage({speaker:l.speaker,line:l.text,performance:data.performance,voice:data.voice,
        time:offsets.has(pos)?clockTime(offsets.get(pos).startFrame):"Passage "+(pos+1)});
    };
  }
  for(const id of ["readerIcon","readerHelp","whole","audition","clear"])$(id).hidden=true;
  $("audition").closest("details").hidden=true;
  $("format").replaceChildren(new Option("WAV · 24 kHz","WAV"));
  $("exportNote").textContent="Download the cast performance as a local WAV. Choose the same timeline range for matching captions.";
}
const modeNotes={
  quick:"Quick Read uses the built-in Kokoro voices for fast proofreading.",
  natural:"Shape the dialogue with each character’s personality and the surrounding scene.",
  cut:"Review every rendered passage and try alternatives when the local checks flag a take. This takes longer.",
  classic:"Use the original v2.0 delivery and voice settings."
};
function enhanced(){return settings.actor&&["natural","cut"].includes(settings.actingMode);}
$("actingMode").onchange=()=>{
  settings.actingMode=$("actingMode").value;
  if(!["natural","cut"].includes(settings.actingMode))settings.profile23="";
  if(!["natural","cut"].includes(settings.actingMode))settings.learn24=false;
  if(settings.actingMode!=="classic"){
    settings.actor=true;settings.mode="cast";settings.autoAct=true;settings.continuity=true;
    settings.engine=settings.actingMode==="quick"?"kokoro":"vox";
    if(lines.length)castTurns(lines,settings.cast);
  }
  save();updateSettings();draw();
};
$("attempts").onchange=()=>{settings.attempts=Number($("attempts").value);save();};
$("learn").onchange=()=>{settings.learn=$("learn").checked;save();draw();};
options($("lesson"),Object.keys(feedback).map(k=>[k,k]));
function roleNow(){return roleFor(lines[pos]);}
$("neutral").onclick=()=>{delete roleNow().controls;save();draw();};
function showBias(){
  const scope=$("scope").value==="global"?globalLikes:roleNow().likes||{};
  $("bias").textContent=Object.entries(scope).filter(([,n])=>n).map(([k,n])=>(axes[k]?.[0]||"Pace")+" "+(n>0?"+":"")+n).join(" · ")||"No adjustments saved for this scope.";
}
$("scope").onchange=showBias;
async function lesson(reset){
  const role=roleNow(),global=$("scope").value==="global",kind=$("lesson").value;
  const current=controlsFor(role,settings,globalLikes);
  const value=reset?{}:learn(global?globalLikes:role.likes,kind,current);
  if(global){await store.set({actingPreferences:value});globalLikes=value;}
  else{role.likes=value;save();}
  const l=lines[pos];
  if(!reset&&kind==="Incorrect interpretation"){
    l.interpretationReview=true;
    await storeLine(l);
  }
  draw();status(reset?"Preferences cleared.":kind==="Incorrect interpretation"?"Marked for review. Edit the delivery note in the script.":"Feedback saved. Audition again to hear the adjusted performance.");
}
$("applyLesson").onclick=()=>run("learn",()=>lesson(false));
$("forgetLesson").onclick=()=>run("reset",()=>lesson(true));
function storeLine(l){return storeGroup(groups.find(g=>g.start<=l.number&&g.end>l.number));}
function slider(container,k,labels,values){
  const [title,low,high]=labels;
  const label=element("label",title),out=element("output"),s=element("input");
  s.type="range";s.min=0;s.max=100;s.value=values[k]??50;
  s.setAttribute("aria-label",title);out.value=s.value;
  s.oninput=()=>{out.value=s.value;};
  s.onchange=()=>{values[k]=Number(s.value);save();timeline();showRanks();controls();};
  const ends=element("div","","ends");ends.append(element("span",low),element("span",high));
  label.append(out,s,ends);container.append(label);
}
function showCoach(){
  lab.sync();
  $("gapHint").hidden=!settings.actor;
  $("coaching").hidden=!enhanced()||!lines.length;
  if($("coaching").hidden)return;
  const l=lines[pos],role=roleNow(),m=l.mind||{};
  $("whoActs").textContent=role.name||"Narrator";
  const state=$("insight");state.replaceChildren();
  for(const [label,value] of [["What comes across",m.surface],["Underneath",m.underlying],
    ["Unspoken meaning",m.subtext],["Objective",l.intent],["Change",m.transition],["Atmosphere",m.atmosphere],
    ["Delivery",l.deliveryOnly?l.direction:m.delivery||l.direction]]){
    if(!value)continue;
    const d=element("div");d.append(element("b",label),document.createTextNode(value));state.append(d);
  }
  if(!l.directed)state.append(element("div","Direct the cast to see the interpretation."));
  const fields=$("psyche");fields.replaceChildren();
  const model=role.psychology??={};
  for(const [key,label] of Object.entries({personality:"Personality",style:"Speaking style",relationship:"Relationships",state:"Current emotional state",motivation:"Underlying motivation"})){
    const box=element("label",label);
    const entry=input(label,model[key]||"",v=>{model[key]=v;save();timeline();showRanks();controls();});
    entry.maxLength=90;box.append(entry);fields.append(box);
  }
  for(const key of traits)slider(fields,key,[key[0].toUpperCase()+key.slice(1),"Low","High"],model);
  $("axes").replaceChildren();
  for(const [k,titles] of Object.entries(axes))slider($("axes"),k,titles,role.controls??={});
  showBias();showRanks();
}
function showRanks(){
  lab.sources();
  const box=$("ranked");box.replaceChildren();
  $("coachAdvice").replaceChildren();
  if(!lines.length)return;
  const line=lines[pos],ranking=line.ranking;
  if(!ranking)return;
  if(ranking.key!==rankKey(line)){box.append(element("p","Direction changed. Compare again to update the takes."));return;}
  for(const [i,r] of ranking.takes.entries()){
    const chosen=i===ranking.selected;
    const card=element("article",undefined,chosen?"selected":"");
    const metric=(key,val)=>val==null?key+" unavailable":key+" "+val;
    card.append(element("strong","Take "+(i+1)+" · "+r.score+"/100"+(i===ranking.best?" · Recommended":"")+(chosen?" · In use":"")),
      element("p",["Delivery fit "+r.fit,"Timing "+r.timing,"Audio "+r.quality,metric("Voice",r.identity),metric("Words",r.words)].join(" · ")),
      element("p",r.level+" dBFS average · target "+r.target+" · "+r.rate+" words/min"+(r.pitch!=null?" · "+r.pitch+" semitones":"")),
      element("p",r.notes.join(" · ")||"No acoustic concerns detected."));
    report(card,r);
    if(r.technique)card.append(element("p",academy.describe(r)));
    if(r.motion25)card.append(element("p","Acoustic estimates · "+Object.entries(r.motion25).map(([k,v])=>k+" "+(v??"—")).join(" · ")));
    const play=button("Listen "+(i+1),()=>run("preview",async()=>{
      await playSample(await call({op:"render",...gradedTake(line,i)}));
    }));
    const keep=button("Use take "+(i+1),()=>run("choice",async()=>{
      ranking.selected=i;await storeLine(line);draw();status("Using take "+(i+1)+" for this passage.");
    }));
    card.append(row(play,keep));box.append(card);
  }
  lab.advice($("coachAdvice"),line,ranking);
}
function reviewContext(l){
  const psych=roleFor(l).psychology||{};
  let previous;
  for(let i=l.number-1;i>=0&&i>=l.number-120&&lines[i].scene===l.scene;i--){
    const earlier=lines[i],rank=earlier.ranking;
    if(earlier.speaker===l.speaker&&rank&&rank.key===rankKey(earlier)){
      previous=rank.takes[rank.selected].vad;
      if(previous)break;
    }
  }
  return {...l.mind,intent:l.intent,reference:lab.ref(l)?.id,previous,
    confidence:psych.confidence,restraint:psych.restraint??l.mind?.restraint};
}
async function ensureTake(line,compare=false){
  const mode=motion.mode(line);
  if(!mode&&!compare&&(!settings.actor||settings.actingMode!=="cut"))return;
  const key=rankKey(line);
  if(!compare&&line.ranking?.key===key)return;
  const takes=[];let best=0;
  const count=mode==="master"?3:mode==="pro"?2:settings.attempts+1;
  for(let i=0;i<count;i++){
    check();status("Reviewing passage "+(line.number+1)+" · take "+(i+1)+" of "+count);
    const applied=i&&(mode||settings.evaluation==="professional")?takes[best].fix:null;
    const candidate=adjust(baseTake(line,i),applied);
    const result=await call({op:"monitor",...candidate,critique:true,evaluation:settings.evaluation,intended:baseTake(line).performance,
      personalize:settings.personalize,context:reviewContext(line)});
    check();
    const r=result.monitor.critic;
    if(!r)throw Error("Restart the local voice helper to enable the performance critic.");
    if(applied&&applied!=="alternate")r.applied=applied;
    takes.push(r);
    if(r.score>takes[best].score)best=i;
    if(!compare&&mode!=="master"&&!r.retry)break;
  }
  line.ranking={key,best,selected:best,takes};
  await storeLine(line);
  if(line.number===pos)showRanks();
}
$("compare").onclick=()=>run("compare",async()=>{
  await directActors(g=>g.chapter===lines[pos].chapter);
  await ensureTake(lines[pos],true);draw();
  status("Compared "+lines[pos].ranking.takes.length+" takes. The recommendation is selected.");
});
const motion=motionActor({settings:()=>settings,save,draw,current:()=>lines[pos],role:roleFor,enhanced});
const lab=criticWorkspace({call,run,options,check,status,play:playSample,role:roleNow,current:()=>lines[pos],
  settings:()=>settings,save,storeLine,draw,hash:keyFor,builtin,take:gradedTake,valid:l=>l.ranking.key===rankKey(l)});
const human=humanWorkspace({settings:()=>settings,current:()=>lines[pos],lines:()=>lines,book:()=>book,role:roleFor,
  baseTake,payload,call,play:playSample,check,status,run,save,draw,store,storeLine,options,lab,stamp,
  prepare:async()=>{await directActors(g=>g.chapter===lines[pos].chapter);await ensureTake(lines[pos]);check();}});
const academy=academyWorkspace({settings:()=>settings,current:()=>lines[pos],book:()=>book,role:roleFor,
  baseTake,payload,call,play:playSample,check,status,run,save,draw,storeLine,options,download,stamp,
  prepare:()=>directActors(g=>g.chapter===lines[pos].chapter)});
if(actorPage){$("pasteBox").open=true;document.title="AI Voice Actor · Story Spindle";$("title").textContent="Direct a scene";}
updateSettings();
run("init",async()=>{
  if(source)await snapshot();
  await refresh();
});
