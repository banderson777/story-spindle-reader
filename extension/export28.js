import {parseBook,chapterPicker} from "./book.js";
const $=id=>document.getElementById(id);
const picker=chapterPicker($);
const tab=Number(new URLSearchParams(location.search).get("source"));
let source,book,folder,port,pending,busy=false,cancelled=false;
const site=location.protocol==="http:"&&["127.0.0.1","localhost","[::1]"].includes(location.hostname);
const manual=site||!tab;
let session=null;
const designs=new Map();
async function localCall(message){
  if(!site)throw Error("Use the installed extension or local Studio.");
  const result=await fetch("/api/independent-output",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json","X-Frameforge":"1"},
    body:JSON.stringify(message)});
  const value=await result.json();
  if(!result.ok||value.error)throw Error(value.error||"Check local Studio.");
  return value;
}
const voices=new Map(),roles=new Map();
let records41={};
const usedVoice=line=>($("cast").checked&&line.dialogue&&roles.get(role(line))?.value)||$("narrator").value;
const cast41=lines=>[...new Set([$("narrator").value,...lines.map(usedVoice)])];
function check41(){
  const use=$("scope41").value,directed=$("cue40").value!=="Original";
  const blocked=[],terms=[];
  for(const id of cast41(scope())){
    const row=records41[id];
    const required=["private",use,...(use==="publication"?["commercial"]:[]),...(directed?["direction"]:[])];
    if(!row?.ready||required.some(k=>!row.rights.includes(k)))blocked.push(voices.get(id)||"Unavailable voice");
    else if(row.conditions)terms.push(row.name+" · "+row.conditions+" · through "+row.expires);
  }
  $("conditions41").textContent=use==="private"?"Private local listening only. No publication, commercial use, cloning or training.":
    "I reviewed the contracts for every voice and the manuscript. The intended use, territory, edition, dates and credits are covered.";
  $("permission41").className=blocked.length?"error":"";
  $("permission41").textContent=blocked.length?"Missing permission for this use or direction · "+blocked.join(", "):
    [use==="private"?"Private listening only.":"Cast matched the local reviews. Check all terms.",...terms].join(" ");
  return !blocked.length;
}
const note=(s,error=false)=>{$("status").textContent=s;$("status").className=error?"error":"";};
function enabled(){
  for(const el of document.querySelectorAll("input,button,select,textarea"))el.disabled=busy;
  $("cancel").hidden=!busy||(!port&&!session);$("cancel").disabled=false;
  $("whole").disabled=busy||!source;
  $("use28").disabled=busy||!$("input28").value.trim();
  $("range").disabled=$("cast").disabled=$("chapter").disabled=busy||!book;
  $("approve").disabled=busy||!book||!$("chapterList").validity.valid;
  if(source?.piper40&&$("cue40").value==="Original")$("speed").disabled=true;
  $("save").disabled=(source?.piper40&&(!check41()||!$("private40").checked))||$("approve").disabled||!folder||!$("approve").checked;
}
function disconnect(){
  if(session){localCall({op:"cancel28",session}).catch(()=>{});session=null;}
  const link=port;port=null;
  pending?.reject(Error("Export cancelled."));pending=null;link?.disconnect();
}
function send(data){
  if(cancelled)throw Error("Export cancelled.");
  if(site){
    const packet=session?{...data,session}:data;
    return localCall(packet).then(result=>{
      if(result.session){session=result.session;enabled();}
      if(data.op==="finish28")session=null;
      return result;
    });
  }
  if(pending)throw Error("The audio helper is busy.");
  if(!port){
    const link=port=chrome.runtime.connectNative("com.storyspindle.reader");
    link.onDisconnect.addListener(()=>{
      const msg=chrome.runtime.lastError?.message;
      if(port!==link)return;
      port=null;pending?.reject(Error(msg||"Reader disconnected. Check Setup Reader.cmd."));pending=null;
    });
    link.onMessage.addListener(reply=>{
      if(link!==port||!pending)return;
      const job=pending;pending=null;
      if(reply.error)job.reject(Error(reply.error));else job.resolve(reply);
    });
    enabled();
  }
  return new Promise((resolve,reject)=>{pending={resolve,reject};port.postMessage(data);});
}
async function run(fn){
  if(busy)return;
  busy=true;cancelled=false;enabled();
  try{await fn();}
  catch(e){note((cancelled?"Export cancelled. Completed chapters remain saved.":e.message),true);}
  finally{disconnect();busy=false;$("progress28").hidden=true;enabled();}
}
async function location28(action){
  folder=null;
  $("destination").textContent=action==="choose"?"Choose a folder in the Windows dialog…":"Checking destination…";
  try{
    const req={op:"folder28",action};
    const response=site?await localCall(req):await chrome.runtime.sendNativeMessage("com.storyspindle.reader",req);
    if(!response?.folder)throw Error(response?.error||"Check the Reader helper.");
    folder=response;$("destination").textContent=folder.folder;
    if(action!=="get"&&!folder.cancelled)$("approve").checked=false;
    note(folder.cancelled?"Folder unchanged.":"Ready. Each file includes a companion source notice.");
  }catch(e){$("destination").textContent="Folder unavailable. Change or reset it.";throw e;}
}
function independent(id){
  if(designs.has(id))return designs.get(id);
  if(id==="current")return source.voice;
  const [engine,name]=id.split("/");
  if(/^c35-[0-3]$/.test(engine))return {name,engine:"3.5",values:{},direction:{mode:"Neural",treatment:"Studio Resonance",director:"Auto",reconstruction:SpindleClarity35.reconstructions[+engine.at(-1)]},epochs:4};
  if(engine==="3.4")return {name,engine,values:{},direction:{mode:"Neural",treatment:"Studio Resonance",director:"Auto"},epochs:4};
  if(/^r33-[0-2]$/.test(engine))return {name,engine:"3.3",values:{},direction:{mode:"Neural",treatment:SpindleHarmonics.treatments[+engine.at(-1)]},epochs:4};
  if(engine==="3.2"||engine==="studio32")return {name,engine:"3.2",values:{},direction:{mode:"Neural",treatment:engine==="studio32"?"Neural Studio":"Neural Natural"},epochs:4};
  if(engine==="3.1"||engine==="studio31")return {name,engine:"3.1",values:{},direction:{mode:"Neural",treatment:engine==="studio31"?"Studio Clean":"Clean"},epochs:4};
  if(engine==="3.0"||engine==="master30")return {name,engine:"3.0",values:{},direction:{mode:engine==="master30"?"Neural Master":"Neural"},epochs:4};
  return {name,engine,values:{},direction:engine==="2.6"?undefined:{},epochs:["2.8","2.9"].includes(engine)?4:undefined};
}
function options(select){
  select.replaceChildren();
  for(const [key,label] of voices)select.add(new Option(label,key));
}
function makeCast(){
  const area=$("roles");roles.clear();area.replaceChildren();
  const hint=document.createElement("p");
  hint.textContent="Check dialogue attribution. Unknown covers unassigned quoted speech. Script labels are omitted in cast mode.";
  area.append(hint);
  const cast=new Set(book.lines.filter(l=>l.dialogue).map(role));
  for(const key of cast){
    const label=document.createElement("label"),select=document.createElement("select");
    label.textContent=key;
    options(select);select.add(new Option("Follow narrator",""),0);select.value="";
    label.append(select);roles.set(key,select);area.append(label);
  }
  if(!cast.size)hint.textContent="No dialogue found. The narrator reads all passages.";
}
const role=line=>line.label||line.attribution||"Unknown";
function scope(){
  if(!book)return [];
  const selected=picker.update();
  if(selected)return book.lines.filter(l=>selected.has(l.chapter));
  return $("range").value==="chapter"?book.lines.filter(l=>l.chapter===+$("chapter").value):book.lines;
}
function range(){
  $("chapterLabel").hidden=$("range").value!=="chapter";
  const selected=scope();
  $("length").textContent=!selected.length?"":selected.length.toLocaleString()+" passages · "+($("range").value==="split"?book.chapters.length+" files":"1 file");
  $("extract").textContent=selected.slice(0,4).map(l=>l.text).join(" ").slice(0,210);
  $("approve").checked=false;enabled();
}
function parse(){
  const prior=book&&$("chapter").selectedIndex;
  book=parseBook(source.text,{labels:$("cast").checked});
  if(prior==null)picker.reset(book.chapters);
  $("chapter").replaceChildren();
  book.chapters.forEach((c,i)=>$("chapter").add(new Option(c.title,String(i))));
  if(prior>=0&&prior<book.chapters.length)$("chapter").selectedIndex=prior||0;
  $("roles").hidden=!$("cast").checked;
  makeCast();range();
}
async function load(whole){
  const usePiper=manual&&$("bank40").value==="piper40";
  const query=new URLSearchParams(location.search);
  const mode=[...$("cue40").options].some(o=>o.value===query.get("mode"))?query.get("mode"):"Original";
  const rate=Number(query.get("speed"));
  const snapshot=usePiper?{text:$("input28").value.trim(),kind:"Local text",independent:false,piper40:true,
    voice:query.get("voice")||"joe",speed:mode!=="Original"&&rate>=.7&&rate<=1.5?Math.round(rate*10)/10:1,mode}:manual?{text:$("input28").value.trim(),kind:"Local text",independent:true,
    voice:{name:"Reed",values:{},direction:{},epochs:4},speed:1}:await chrome.tabs.sendMessage(tab,{type:"exportSource28",whole});
  if(!snapshot?.text)throw Error(snapshot?.error||"Open Export audio from Reader in Google Docs.");
  if(!manual&&source&&(source.independent!==snapshot.independent||source.piper40!==snapshot.piper40))throw Error("Reader mode changed. Reopen Export audio.");
  source=snapshot;book=null;
  $("kind").textContent=source.kind;
  $("summary").textContent=(source.piper40?"Neural library · UK & US":source.independent?"Strict · Independent voices":"Standard · Licensed Kokoro")+" · "+source.text.trim().split(/\s+/).length.toLocaleString()+" words";
  voices.clear();
  $("private40").checked=false;
  $("scope41").value="private";
  $("usage41").hidden=$("piperDirection").hidden=$("localOnly40").hidden=!source.piper40;
  $("profileLabel").hidden=true;
  $("format").querySelector('[value="wav"]').textContent=source.piper40?"WAV · 22.05 kHz original rate":"WAV · 24 kHz";
  if(source.piper40){
    $("cue40").value=source.mode;
    $("policy").textContent="Original voices use the local engine. Original uses the default voice and speed. Auto adjusts pacing and level from character and scene cues. Keep credits beside every export.";
    const data=await send({op:"catalogue41"});
    records41={...data.voices};
    for(const name of ["Joe","Mike"])records41[name.toLowerCase()]={name:name+" · US",ready:true,rights:["private","direction"]};
    for(const [id,row] of Object.entries(records41))if(row.ready)voices.set(id,row.name);
    if(!voices.has(source.voice))throw Error("This voice is unavailable. Review the library and select a permitted voice.");
  }else if(source.independent){
    const selected=source.voice;
    if(!manual)voices.set("current",selected.name+" · Reader "+(["3.1","3.2","3.3","3.4","3.5"].includes(selected.engine)?selected.engine+" · "+selected.direction.mode+" · "+(selected.direction.reconstruction||selected.direction.treatment):selected.engine==="3.0"?"3.0 · "+selected.direction.mode:selected.engine==="2.9"?"2.9":selected.epochs?"2.8":selected.direction?"2.7":"2.6"));
    for(const name of ["Rowan",...SpindleClarity35.names.filter(n=>n!=="Rowan")])
      for(const i of [2,1,3,0])voices.set("c35-"+i+"/"+name,name+" · "+SpindleClarity35.reconstructions[i]+" 3.5");
    for(const name of ["Rowan",...SpindlePhrasing34.names.filter(n=>n!=="Rowan")])voices.set("3.4/"+name,name+" · Natural phrasing 3.4");
    SpindleHarmonics.treatments.forEach((t,i)=>voices.set("r33-"+i+"/Rowan","Rowan · "+t+" 3.3"));
    voices.set("3.2/Rowan","Rowan · Neural Natural 3.2");
    voices.set("studio32/Rowan","Rowan · Neural Studio 3.2");
    for(const name of SpindlePurity.names){
      voices.set("3.1/"+name,name+" · Clean 3.1");
      voices.set("studio31/"+name,name+" · Studio Clean 3.1");
    }
    for(const name of SpindleWaveform.names)voices.set("3.0/"+name,name+" · Neural 3.0");
    for(const name of SpindleWaveform.names)voices.set("master30/"+name,name+" · Neural Master 3.0");
    for(const name of SpindleVoice29.names)voices.set("2.9/"+name,name+" · 2.9");
    for(const engine of ["2.8","2.7","2.6"])for(const name of SpindleSpeech.names)voices.set(engine+"/"+name,name+" · "+engine);
    $("profileLabel").hidden=false;
    for(const [id,d] of designs)voices.set(id,d.name+" · "+id);
    $("policy").textContent="Independent synthesis only. No recordings, third-party speech models or training on your text.";
  }else{
    for(const id of SpindleRegister.voices)voices.set(id,id.slice(3,4).toUpperCase()+id.slice(4)+" · "+(id[0]==="a"?"US":"UK"));
    $("policy").textContent="Verified stock voices only. The Kokoro licence does not grant performer identity rights. Keep the credits with the audio.";
  }
  options($("narrator"));$("narrator").value=manual&&!source.piper40?"2.8/Reed":source.independent?"current":source.voice;
  $("speed").value=String(source.speed);
  parse();
}
async function write(lines,label,progress){
  const independentMode=source.independent;
  await send({op:"start28",format:$("format").value,approved:true,name:label,key:folder.key,source:source.piper40?"piper40":independentMode?"independent":"kokoro",...(source.piper40?{
    scope41:$("scope41").value,cast41:cast41(scope()),directed41:$("cue40").value!=="Original",
    [$("scope41").value==="private"?"privateOnly":"reviewed41"]:$("private40").checked}:{})});
  let index=0;
  const scenes=new Map();
  let scene34={},sceneNumber;
  for(const line of lines){
    if(cancelled)throw Error("Cancelled.");
    const id=usedVoice(line);
    if(!voices.has(id))throw Error("Select a voice for each speaker.");
    const speed=+$("speed").value;
    if(source.piper40){
      if(sceneNumber!==line.scene){sceneNumber=line.scene;scene34={};scenes.clear();}
      const speaker=line.dialogue?role(line):"Narrator";
      if(!scenes.has(speaker))scenes.set(speaker,{scene34,role34:speaker});
      const state=scenes.get(speaker);
      state.stage34=(line.stage||line.tag||"").toLowerCase();
      const cue=SpindleDirector34.cue40(line.text,$("cue40").value,state);
      await send({op:"part28",voice:id,text:line.text,speed:cue==="Original"?1:speed,cue,index:index++});
    }else if(independentMode){
      const v=independent(id),engine=["3.1","3.2","3.3","3.4","3.5"].includes(v.engine)?v.engine:v.engine==="3.0"?"3.0":v.engine==="2.9"?"2.9":v.epochs?"2.8":v.direction?"2.7":"2.6";
      const speech=engine==="3.5"?SpindleClarity35:engine==="3.4"?SpindlePhrasing34:engine==="3.3"?SpindleResonance33:engine==="3.2"?SpindleActor32:engine==="3.1"?SpindlePurity:engine==="3.0"?SpindleWaveform:engine==="2.9"?SpindleVoice29:v.epochs?SpindleNeural:v.direction?SpindleNatural:SpindleSpeech;
      const speaker=JSON.stringify([id,line.dialogue?role(line):null]);
      if(["3.4","3.5"].includes(engine)&&sceneNumber!==line.scene){
        sceneNumber=line.scene;scene34={};
        for(const [key,state] of scenes)if(state.scene34)scenes.delete(key);
      }
      if(!scenes.has(speaker))scenes.set(speaker,["3.4","3.5"].includes(engine)?{scene34}:{});
      if(["3.4","3.5"].includes(engine)){
        const state=scenes.get(speaker);
        state.role34=line.dialogue?role(line):"";
        state.stage34=(line.stage||line.tag||"").toLowerCase();
      }
      const result=speech.render(line.text,v.name,v.values,"",speed,v.direction,v.epochs,["3.2","3.3","3.4","3.5"].includes(engine)?scenes.get(speaker):undefined);
      const pcm=new Uint8Array(SpindleWave.pcm16(result.pcm).buffer);
      for(let start=0;start<pcm.length;start+=84000){
        await send({op:"part28",pcm:pcm.subarray(start,start+84000).toBase64(),engine,...(engine==="3.5"?{reconstruction:result.direction.reconstruction}:{}),...(["3.4","3.5"].includes(engine)?{director:result.metrics.model34?v.direction.director:"Off"}:{}),...(["3.1","3.2","3.3","3.4","3.5"].includes(engine)?{mode:v.direction.mode,treatment:v.direction.treatment}:engine==="3.0"?{mode:v.direction.mode}:{}),voice:v.name,epochs:v.epochs||0,index:index++});
      }
    }else await send({op:"part28",voice:id,text:line.text,speed,index:index++});
    progress.value++;note("Rendering "+progress.value+" of "+progress.max+" passages…");
  }
  await SpindleWave.checkRegister(SpindleRegister);
  note("Encoding "+label+"…");
  $("cancel").disabled=true;
  const r=await send({op:"finish28",count:index});
  $("cancel").disabled=false;
  const p=document.createElement("p");p.textContent=r.path;$("results").append(p);
}
async function save(){
  if(!book||!folder||!$("approve").checked||(source.piper40&&(!check41()||!$("private40").checked)))throw Error("Confirm your export first.");
  note("Checking sources and preparing audio…");
  await SpindleWave.checkRegister(SpindleRegister);
  $("results").replaceChildren();
  const progress=$("progress28"),lines=scope(),prefix=$("name").value.trim()||"Reading";
  if(!lines.length)throw Error("Select chapters before exporting.");
  progress.max=lines.length;progress.value=0;progress.hidden=false;
  if($("range").value==="split"){
    for(const [i] of book.chapters.entries()){
      const chapter=lines.slice(book.chapters[i].start,book.chapters[i+1]?.start);
      if(chapter.length)await write(chapter,prefix+" "+String(i+1).padStart(3,"0"),progress);
    }
  }else await write(lines,prefix,progress);
  note("Export complete. Saved audio and credits in the selected folder.");
}
for(let n=7;n<=15;n++)$("speed").add(new Option((n/10).toFixed(1)+"×",String(n/10)));
$("cancel").onclick=()=>{cancelled=true;disconnect();};
$("whole").onclick=()=>run(()=>load(true));
$("range").onchange=$("chapter").onchange=range;
$("chapterList").oninput=range;
$("cast").onchange=parse;
$("scope41").onchange=()=>{$("private40").checked=$("approve").checked=false;enabled();};
$("private40").onchange=$("approve").onchange=enabled;
$("cue40").onchange=()=>{if($("cue40").value==="Original")$("speed").value="1";enabled();};
$("save").onclick=()=>run(save);
for(const id of ["choose","default"])$(id).onclick=()=>run(()=>location28(id));
document.addEventListener("input",e=>{if(e.target.id!=="approve"&&e.target.id!=="private40"){$("approve").checked=false;if(source?.piper40)$("private40").checked=false;enabled();}});
window.addEventListener("pagehide",disconnect);
$("import28").onchange=async()=>{
  const file=$("import28").files[0];if(!file||!source?.independent)return;
  try{
    if(file.size>4500||!file.name.toLowerCase().endsWith(".json"))throw Error();
    const data=JSON.parse(await file.text()),engine=data.format==="Spindle numerical design 3.5"?"3.5":data.format==="Spindle numerical design 3.4"?"3.4":data.format==="Spindle numerical design 3.3"?"3.3":data.format==="Spindle numerical design 3.2"?"3.2":data.format==="Spindle numerical design 3.1"?"3.1":data.format==="Spindle numerical design 3.0"?"3.0":data.format==="Spindle numerical design 2.9"?"2.9":"2.8";
    const d=(engine==="3.5"?SpindleClarity35:engine==="3.4"?SpindlePhrasing34:engine==="3.3"?SpindleResonance33:engine==="3.2"?SpindleActor32:engine==="3.1"?SpindlePurity:engine==="3.0"?SpindleWaveform:engine==="2.9"?SpindleVoice29:SpindleNeural).design(data);
    const id="Design "+(designs.size+1),label=d.voice+" · "+id;
    designs.set(id,{engine,name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs});
    voices.set(id,label);
    for(const select of [$("narrator"),...roles.values()])select.add(new Option(label,id));
    $("designNote").textContent="Added "+label+" as a "+engine+" choice.";
  }catch{$("designNote").textContent="Choose a valid numerical design.";}
  finally{$("import28").value="";}
};
if(manual){
  if(new URLSearchParams(location.search).get("library")==="40")$("bank40").value="piper40";
  $("manuscript").hidden=false;$("whole").hidden=$("hint").hidden=true;
  $("summary").textContent="Narration and casting · local only";
  $("kind").textContent="Load a passage above";
  $("input28").oninput=()=>{source=book=null;picker.reset([]);$("approve").checked=false;$("extract").textContent=$("length").textContent="";$("roles").replaceChildren();enabled();};
  $("bank40").onchange=()=>{$("input28").oninput();$("summary").textContent="Load the text to use the selected voices.";};
  $("use28").onclick=()=>run(async()=>{await load(false);note("Text loaded. Check the voices and destination.");});
}
run(async()=>{if(!manual)await load(false);await location28("get");});
