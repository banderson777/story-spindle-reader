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
const note=(s,error=false)=>{$("status").textContent=s;$("status").className=error?"error":"";};
function enabled(){
  for(const el of document.querySelectorAll("input,button,select,textarea"))el.disabled=busy;
  $("cancel").hidden=!busy||(!port&&!session);$("cancel").disabled=false;
  $("whole").disabled=busy||!source;
  $("use28").disabled=busy||!$("input28").value.trim();
  $("range").disabled=$("cast").disabled=$("chapter").disabled=busy||!book;
  $("approve").disabled=busy||!book||!$("chapterList").validity.valid;
  $("save").disabled=$("approve").disabled||!folder||!$("approve").checked;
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
  return {name,values:{},direction:engine==="2.6"?undefined:{},epochs:engine==="2.8"?4:undefined};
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
  const selected=picker.update();
  if(!book)return [];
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
  const snapshot=manual?{text:$("input28").value.trim(),kind:"Local text",independent:true,
    voice:{name:"Reed",values:{},direction:{},epochs:4},speed:1}:await chrome.tabs.sendMessage(tab,{type:"exportSource28",whole});
  if(!snapshot?.text)throw Error(snapshot?.error||"Open Export audio from Reader in Google Docs.");
  if(source&&source.independent!==snapshot.independent)throw Error("Reader mode changed. Reopen Export audio.");
  source=snapshot;book=null;
  $("kind").textContent=source.kind;
  $("summary").textContent=(source.independent?"Strict · Independent voices":"Standard · Licensed Kokoro")+" · "+source.text.trim().split(/\s+/).length.toLocaleString()+" words";
  voices.clear();
  if(source.independent){
    const selected=source.voice;
    if(!manual)voices.set("current",selected.name+" · Reader "+(selected.epochs?"2.8":selected.direction?"2.7":"2.6"));
    for(const engine of ["2.8","2.7","2.6"])for(const name of SpindleSpeech.names)voices.set(engine+"/"+name,name+" · "+engine);
    $("profileLabel").hidden=false;
    for(const [id,d] of designs)voices.set(id,d.name+" · "+id);
    $("policy").textContent="Independent synthesis only. No recordings, third-party speech models or training on your text.";
  }else{
    for(const id of SpindleRegister.voices)voices.set(id,id.slice(3,4).toUpperCase()+id.slice(4)+" · "+(id[0]==="a"?"US":"UK"));
    $("policy").textContent="Verified stock voices only. The Kokoro licence does not grant performer identity rights. Keep the credits with the audio.";
  }
  options($("narrator"));$("narrator").value=manual?"2.8/Reed":source.independent?"current":source.voice;
  $("speed").value=String(source.speed);
  parse();
}
async function write(lines,label,progress){
  const independentMode=source.independent;
  await send({op:"start28",format:$("format").value,approved:true,name:label,key:folder.key,source:independentMode?"independent":"kokoro"});
  let index=0;
  for(const line of lines){
    if(cancelled)throw Error("Cancelled.");
    const id=($("cast").checked&&line.dialogue&&roles.get(role(line))?.value)||$("narrator").value;
    if(!voices.has(id))throw Error("Select a voice for each speaker.");
    const speed=+$("speed").value;
    if(independentMode){
      const v=independent(id),engine=v.epochs?"2.8":v.direction?"2.7":"2.6";
      const speech=v.epochs?SpindleNeural:v.direction?SpindleNatural:SpindleSpeech;
      const result=speech.render(line.text,v.name,v.values,"",speed,v.direction,v.epochs);
      const pcm=new Uint8Array(SpindleWave.pcm16(result.pcm).buffer);
      for(let start=0;start<pcm.length;start+=84000){
        await send({op:"part28",pcm:pcm.subarray(start,start+84000).toBase64(),engine,voice:v.name,epochs:v.epochs||0,index:index++});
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
  if(!book||!folder||!$("approve").checked)throw Error("Confirm your export first.");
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
$("approve").onchange=enabled;
$("save").onclick=()=>run(save);
for(const id of ["choose","default"])$(id).onclick=()=>run(()=>location28(id));
document.addEventListener("input",e=>{if(e.target.id!=="approve"){$("approve").checked=false;enabled();}});
window.addEventListener("pagehide",disconnect);
$("import28").onchange=async()=>{
  const file=$("import28").files[0];if(!file||!source?.independent)return;
  try{
    if(file.size>4500||!file.name.toLowerCase().endsWith(".json"))throw Error();
    const d=SpindleNeural.design(JSON.parse(await file.text()));
    const id="Design "+(designs.size+1),label=d.voice+" · "+id;
    designs.set(id,{name:d.voice,values:d.values,direction:d.direction,epochs:d.epochs});
    voices.set(id,label);
    for(const select of [$("narrator"),...roles.values()])select.add(new Option(label,id));
    $("designNote").textContent="Added "+label+" as a Neural 2.8 choice.";
  }catch{$("designNote").textContent="Choose a valid numerical design.";}
  finally{$("import28").value="";}
};
if(manual){
  $("manuscript").hidden=false;$("whole").hidden=$("hint").hidden=true;
  $("summary").textContent="Independent narration and casting · local only";
  $("kind").textContent="Load a passage above";
  $("input28").oninput=()=>{source=book=null;picker.reset([]);$("approve").checked=false;$("extract").textContent=$("length").textContent="";$("roles").replaceChildren();enabled();};
  $("use28").onclick=()=>run(async()=>{await load(false);note("Text loaded. Check the voices and destination.");});
}
run(async()=>{if(!manual)await load(false);await location28("get");});
