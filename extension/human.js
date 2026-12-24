import {pcm,waveHeader} from "./actor.js";
const $=id=>document.getElementById(id);
const bound=(x,a=0,b=100)=>Math.max(a,Math.min(b,Math.round(x)));
const labels={
  pitch:"Micro-pitch variation",onset:"Vocal onset",release:"Sentence release",prep:"Breath preparation",
  breath:"Breath recovery",fry:"Vocal fry",breaks:"Vocal breaks",rhythm:"Speech irregularity",
  thought:"Thoughtfulness",compression:"Word compression",tremor:"Emotional tremor",fatigue:"Vocal fatigue",
  throat:"Swallowing and throat movement",hesitation:"Hesitation frequency",recovery:"Emotional recovery",effort:"Physical exertion"
};
const profiles={
  book:{pitch:-6,thought:7,rhythm:-7,release:6},
  talk:{rhythm:14,compression:10,pitch:7,hesitation:6},
  drama:{pitch:14,breaks:7,release:17,onset:7,recovery:-9},
  film:{prep:12,breath:12,thought:13,onset:-8,release:-9,recovery:-13}
};
const states=[
  ["running",/\b(run(ning)?|ran|sprint\w*|pant\w*|breathless|out of breath)\b/i,"catching breath between words",5,-1,{breath:39}],
  ["injured",/\b(bleed\w*|wound\w*|injur\w*|hurt|winc\w*|in pain)\b/i,"strained, protecting an injury",-6,-2,{pain:38}],
  ["tired",/\b(exhaust\w*|tired|weary|sleepy|fatigued|yawn\w*)\b/i,"weary, saving energy",-6,-2,{exhaustion:40}],
  ["hiding",/\b(hid|hiding|concealed|hushed|staying silent|in hiding)\b/i,"suppressing breath to stay hidden",-3,-5,{whisper:44}],
  ["close",/\b(close by|nearby|close to|in \w+ ear|lean\w* in|up close)\b/i,"intimate, very close",-2,-3,{}],
  ["far",/\b(distant|far away|across the|in the distance|from afar)\b/i,"project across a distance",1,2,{confidence:15}]
];
const events=[
  ["fear",/\b(afraid|panic\w*|fright\w*|terrifi\w*|fear\w*|threat\w*|gunshot|scream\w*)\b/i],
  ["anger",/\b(angry|anger|furious|rage|betray\w*|outraged|arguing)\b/i],
  ["sadness",/\b(sad\w*|grief|griev\w*|heartbroken|mourn\w*|died|dead|sob\w*)\b/i],
  ["surprise",/\b(surpris\w*|astonished|shock\w*|stunned)\b/i],
  ["relief",/\b(relie\w*|reassur\w*|safe|relax\w*|calmed)\b/i],
  ["happiness",/\b(happy|joy\w*|delighted|elated)\b/i]
];
const cues=l=>[l.stage,l.tag,l.direction,l.intent,l.mind?.underlying,l.mind?.delivery].filter(Boolean).join(" ");
function values(s,r){
  return Object.fromEntries(Object.keys(labels).map(k=>[k,(r.humanControls?.[k]??50+(profiles[s.profile23]?.[k]||0))-50]));
}
function response(a,b,s,role){
  if(!b||a.chapter!==b.chapter||a.scene!==b.scene||!a.dialogue||!b.dialogue||a.speaker===b.speaker)return;
  const c=cues(b),x=values(s,role);
  let ms=s.profile23==="book"?315:s.profile23==="film"?295:175;
  if(/interrupt|cut[s]? in|cutting in|overlap/i.test(c)||/[—–-]$/.test(a.text))return -255;
  if(/shock|stunned|speechless|horrified/i.test(c))ms=830;
  else if(/hesitat|unsure|doubt|think|reluctant/i.test(c)||/^(well\b|um\b|uh\b|…)/i.test(b.text))ms=495;
  else if(/argu|angry|snap|retort|furious/i.test(c))ms=55;
  else if(a.text.endsWith("?"))ms+=55;
  const adjustment=(50-(role.psychology?.impulsiveness??50))*2+((role.controls?.reaction??50)-50)*4;
  return bound(ms+adjustment+x.prep*2+x.thought*3+x.hesitation*1.5,15,1600);
}
export function plan(lines,s,role){
  const memory=new Map(),result=new Map();
  for(const [i,l] of lines.entries()){
    const r=role(l),x=values(s,r),id=l.speaker||"Narrator";
    const prior=l.resetHuman||s.continuity===false||l.review?null:memory.get(id);
    const same=prior&&prior.line.chapter===l.chapter&&prior.line.scene===l.scene;
    let nearby="";
    if(l.dialogue&&!l.resetHuman){
      for(let j=i-1;j>=0&&i-j<=5;j--){
        const past=lines[j];
        if(past.chapter!==l.chapter||past.scene!==l.scene||past.speaker===id)break;
        if(!past.dialogue&&past.text.toLowerCase().includes(id.toLowerCase())){
          nearby=past.text;break;
        }
      }
    }
    const evidence=cues(l)+" "+nearby;
    const physical=l.physical|| (l.dialogue?states.find(([,test])=>test.test(evidence))?.[0]:"")||"still";
    const event=l.dialogue&&(events.find(([,test])=>test.test(cues(l)))||
      events.find(([,test])=>test.test(nearby+" "+l.text)))?.[0];
    const decay=bound(72-x.recovery*.58+((r.psychology?.anxiety??50)-50)*.18,25,94)/100;
    const intensity=prior?Math.round(prior.intensity*decay**(1+Math.floor((i-prior.line.number)/10))*(same?1:.55)):0;
    const feeling=event||(intensity>=8?prior.feeling:"");
    const previous=same&&prior.depth<2&&!l.review&&!prior.line.review?prior.line:null;
    const next=lines[i+1];
    const item={line:l,physical,feeling,event,intensity:event?46:intensity,previous,depth:previous?prior.depth+1:0,
      gap:next?response(l,next,s,role(next)):undefined};
    result.set(l,item);
    if(!l.review)memory.set(id,item);
    else memory.delete(id);
  }
  return result;
}
function shape(p,x,item,auto){
  const v=p.natural.values;
  const change=(k,d)=>v[k]=bound((v[k]??50)+d);
  const add=(k,value)=>{if(value>0)p.mix[k]=Math.max(p.mix[k]||0,bound(value));};
  const notes=[];
  const state=states.find(([k])=>k===item.physical);
  let rate=0,gain=0;
  if(auto&&state){
    notes.push(state[2]);rate=state[3];gain=state[4];
    for(const [k,value] of Object.entries(state[5]))add(k,value);
  }
  if(auto&&item.feeling)add(item.feeling,item.intensity*.68);
  change("pitch",x.pitch*.75);change("ending",x.release*.7);
  change("stress",x.onset*.38);change("breathing",(x.prep+x.breath+x.effort)*.42);
  change("texture",(x.fry+x.throat)*.25);change("rhythm",x.rhythm*.8+x.compression*.25);
  change("pauses",x.thought*.58+x.breath*.25);change("articulation",-x.compression*.42);
  change("hesitation",x.hesitation*.78+x.breaks*.32);
  change("emotion",x.tremor*.39-x.recovery*.15);
  add("tremble",x.tremor*.85);add("exhaustion",x.fatigue*.86);add("breath",x.effort*.74);
  add("vulnerability",x.breaks*.63);
  if(x.fry>12)notes.push("light creaky register");
  if(x.breaks>12)notes.push("occasional voice catch");
  if(x.throat>12)notes.push("subtle swallow");
  if(x.prep>15)notes.push("inhale before speaking");
  if(Math.abs(x.onset)>12)notes.push(x.onset>0?"firm attack":"soft attack");
  if(x.effort>15)notes.push("speaking under exertion");
  if(notes.length)p.notes=(notes.join(", ")+". "+p.notes).slice(0,140);
  p.pace=bound(p.pace+rate+x.compression*.16-x.thought*.1-x.fatigue*.08+x.effort*.06,65,140);
  p.projection=bound(p.projection+gain+x.onset*.04-x.fatigue*.04,-42,-13);
}

// A measured render contains a length-prefixed JSON header followed by a normal WAV.
export async function measuredRender(call,data){
  const packet=await call({op:"render",...data,measureHuman:true});
  const n=new DataView(await packet.slice(0,4).arrayBuffer()).getUint32(0,true);
  if(n>4096||n+48>=packet.size)throw Error("Restart the local voice helper to enable measured audio.");
  return {info:JSON.parse(await packet.slice(4,4+n).text()),audio:packet.slice(4+n,packet.size,"audio/wav")};
}

export function humanWorkspace({settings,current,lines,book,role,baseTake,payload,call,play,check,status,
  run,save,draw,store,storeLine,options,lab,stamp,prepare}){
  let map=new Map(),test,recorder;
  const active=()=>!!profiles[settings().profile23]&&settings().actor&&["natural","cut"].includes(settings().actingMode);
  function rebuild(){map=active()?plan(lines(),settings(),role):new Map();}
  function engine(l,override){
    const s=settings();
    return override||role(l).engine23||(s.engine==="vox"&&s.chain!==false?"continue":s.engine);
  }
  function apply(l,data,override){
    // Quality review supplies a copy with a candidate take number.
    const item=map.get(lines()[l.number]),s=settings(),r=role(l),p=data.performance;
    if(!item)return;
    const mode=engine(l,override);
    data.human={scope:[book(),l.chapter,l.scene,l.speaker].join("|").slice(0,240)};
    if(s.autoGap!==false&&l.customBeat==null&&item.gap!=null)data.pause=item.gap;
    if(p?.natural){
      const manual="acting" in l||l.manual&&!l.speakerOnly||"defaultActing" in r;
      if(!manual&&Number(s.intensity)>0)shape(p,values(s,r),item,s.autoAct);
      if(p.natural.guide&&lab.ref(l)?.guide){
        p.natural.transfer=p.natural.amount=s.transfer23??65;
      }
    }
    if(mode==="continue"&&item.previous&&p&&s.continuity&&!l.interpretationReview&&!item.previous.interpretationReview){
      const prev=payload(item.previous);
      if(prev.engine==="vox"&&prev.voice===data.voice&&prev.design===data.design&&prev.human?.scope===data.human.scope)
        data.human.prior=prev;
    }
  }
  function sync(){
    const s=settings(),l=current(),item=map.get(l);
    $("profile23").value=s.profile23||"";
    $("humanPanel").hidden=$("transferBox").hidden=!item;
    if(test&&(!item||test.line!==l||test.key!==stamp(payload(l))))discard();
    if(!item)return;
    const r=role(l);
    $("humanTitle").textContent=(r.name||"Narrator")+" · "+$("profile23").selectedOptions[0].text;
    const data=payload(l);
    const info=l.timing?.key===stamp(data)?l.timing:null;
    const manual="acting" in l||l.manual&&!l.speakerOnly||"defaultActing" in r;
    const guidance=manual?"Manual delivery":!s.autoAct?"Automatic acting off":item.physical;
    const refNote=engine(l)==="reference"&&!lab.ref(l)?" · Choose a reference below. Using independent voice.":"";
    $("humanState").textContent=[guidance,item.feeling?(item.event?"Cue · ":"Memory · ")+item.feeling+" "+item.intensity+"%":"No emotional carryover",
      "Next beat "+data.pause+" ms",info?info.continuation+" · "+Math.round(info.lead/24)+" ms in / "+Math.round(info.trail/24)+" ms out":
      data.human.prior?"Prior turn "+(item.previous.number+1)+" eligible":"Independent take"].join("  ·  ")+refNote;
    $("physical").value=l.physical||"";
    $("resetHuman").checked=!!l.resetHuman;
    $("autoGap").checked=s.autoGap!==false;
    $("chain").checked=s.chain!==false;
    $("roleEngine").value=r.engine23||"";
    $("amount23").value=$("transfer23").value=s.transfer23??65;
    const v=values(s,r);
    for(const k of Object.keys(labels)){
      const input=$("expr-"+k);
      input.value=input.previousElementSibling.value=v[k]+50;
    }
    if($("engineReport").dataset.line!==book()+l.number)$("engineReport").textContent="";
  }
  options($("physical"),[["","Infer from scene"],["still","At rest"],...states.map(([k])=>[k,k[0].toUpperCase()+k.slice(1)])],"");
  const changed=()=>{save();draw();};
  for(const k of ["physical","resetHuman"])$(k).onchange=()=>{
    const l=current();l[k]=k==="physical"?$(k).value:$(k).checked;
    storeLine(l).catch(e=>status(e.message,true));draw();
  };
  for(const k of ["chain","autoGap"])$(k).onchange=()=>{settings()[k]=$(k).checked;changed();};
  $("profile23").onchange=()=>{
    const s=settings();s.profile23=$("profile23").value;
    if(s.profile23&&!active()){
      $("actingMode").value="natural";$("actingMode").onchange();
    }else changed();
  };
  $("roleEngine").onchange=()=>{role(current()).engine23=$("roleEngine").value;changed();};
  $("transfer23").oninput=()=>$("amount23").value=$("transfer23").value;
  $("transfer23").onchange=()=>{settings().transfer23=+$("transfer23").value;changed();};
  for(const [k,text] of Object.entries(labels)){
    const label=document.createElement("label"),out=document.createElement("output"),input=document.createElement("input");
    input.type="range";input.id="expr-"+k;input.setAttribute("aria-label",text);
    input.oninput=()=>out.value=input.value;
    input.onchange=()=>{(role(current()).humanControls??={})[k]=+input.value;changed();};
    label.append(text,out,input);$("humanAxes").append(label);
  }
  $("resetAxes").onclick=()=>{delete role(current()).humanControls;changed();};
  const system=(operation,extra)=>call({op:"vd.performance",action:"systemVoice",operation,...extra});
  $("scanDesktop").onclick=()=>run("system",async()=>{
    const {voices}=await system("installed");
    $("compareEngine").length=4;
    for(const name of voices)$("compareEngine").add(new Option(name,"win:"+name));
    $("engineReport").textContent=voices.length+" local Windows voices found.";
  });
  $("hearEngine").onclick=()=>run("audition",async()=>{
    await prepare();
    const l=current(),choice=$("compareEngine"),mode=choice.value,report=$("engineReport");
    const start=performance.now();
    let audio,note;
    if(mode.startsWith("win:")){
      audio=await system("speak",{id:mode.slice(4),text:l.text});note="Desktop";
    }else{
      if(mode==="reference"&&!lab.ref(l))throw Error("Select a performance reference for this line first.");
      const data=baseTake(l,0,mode);
      const result=await measuredRender(call,data);
      audio=result.audio;note=data.voice+" · "+result.info.continuation;
      if(mode==="continue"&&!data.human.prior)note+=" · No eligible previous turn";
    }
    const seconds=(await pcm(audio)).size/48000;
    if(report.dataset.line!==book()+l.number)report.textContent="";
    report.dataset.line=book()+l.number;
    report.textContent=(choice.selectedOptions[0].text+" · "+note+" · "+seconds.toFixed(2)+" s audio · "+
      ((performance.now()-start)/1000).toFixed(2)+" s including cache\n"+report.textContent).split("\n").slice(0,8).join("\n");
    await play(audio);
  });
  $("record23").onclick=async()=>{
    if(recorder){if(recorder.state==="recording")recorder.stop();return;}
    if(!$("refConsent").checked)return status("Confirm permission before recording.",true);
    let stream;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const rec=recorder=new MediaRecorder(stream),chunks=[];
      const timer=setTimeout(()=>{if(rec.state==="recording")rec.stop();},19000);
      rec.ondataavailable=e=>chunks.push(e.data);
      rec.onstop=()=>{
        clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());
        const files=new DataTransfer();
        files.items.add(new File(chunks,"performance.webm",{type:rec.mimeType}));
        $("refAudio").files=files.files;recorder=null;$("record23").textContent="Record a performance";
        status("Recording ready. Add its name and exact words, then analyse.");
      };
      rec.start();$("record23").textContent="Stop recording · 19 s max";
    }catch(e){stream?.getTracks().forEach(t=>t.stop());recorder=null;status("Microphone unavailable. Upload a recording or allow microphone access.",true);}
  };
  window.addEventListener("pagehide",()=>recorder?.stream.getTracks().forEach(t=>t.stop()));
  const metrics=["Naturalness","Emotional authenticity","Timing","Character","Breaths","Pronunciation","Ease of listening"];
  for(const [i,title] of metrics.entries()){
    const row=document.createElement("div");row.append(title);
    for(const k of ["A","B"]){
      const select=document.createElement("select");select.setAttribute("aria-label",k+" "+title);
      select.id=k+i;options(select,[["",k],...[1,2,3,4,5].map(n=>[n,k+" "+n])],"");row.append(select);
    }
    $("ballot").append(row);
  }
  function discard(){test=null;$("pair23").hidden=true;$("result23").textContent="";}
  async function stats(){
    const rows=(await store.get(["realism23"])).realism23||[];
    const mean=(list,key)=>list.flatMap(r=>r[key]).reduce((a,b)=>a+b,0)/(list.length*metrics.length);
    $("stats23").textContent=rows.length?rows.length+" pairs · "+rows.filter(r=>r.correct).length+" correct · "+
      rows.filter(r=>r.unknown).length+" unsure\nMean / 5 · human "+mean(rows,"human").toFixed(2)+" · generated "+mean(rows,"model").toFixed(2)+
      "\n"+metrics.map((m,i)=>m+" · "+["human","model"].map(k=>(rows.reduce((n,r)=>n+r[k][i],0)/rows.length).toFixed(1)).join(" / ")).join("\n"):"No listening results yet.";
  }
  stats().catch(e=>status(e.message,true));
  $("clear23").onclick=()=>run("clear results",async()=>{
    if(confirm("Clear all local blind listening results?")){await store.remove(["realism23"]);discard();await stats();}
  });
  $("makeTrial").onclick=()=>run("blind",async()=>{
    const file=$("humanFile").files[0];
    if(!file||file.size>10*1024*1024||!$("humanConsent").checked)throw Error("Choose a permitted recording up to 10 MiB and confirm permission.");
    discard();await prepare();check();
    const l=current(),data=payload(l);
    const real=await call({op:"vd.ingest",purpose:"realism",authorized:true,media:new Uint8Array(await file.arrayBuffer()).toBase64()});
    check();
    const generated=await call({op:"render",...data});
    check();
    const clips=await Promise.all([real,generated].map(matchLevel));
    const human=crypto.getRandomValues(new Uint8Array(1))[0]%2?"A":"B";
    test={line:l,key:stamp(data),human,heard:new Set(),A:clips[+(human==="B")],B:clips[+(human==="A")]};
    $("humanFile").value="";$("humanConsent").checked=false;
    for(const input of $("pair23").querySelectorAll("select"))input.value="";
    $("pair23").hidden=false;status("Listen to A and B in either order.");
  });
  for(const k of ["A","B"])$("listen"+k).onclick=()=>run("listen",async()=>{await play(test[k]);check();test.heard.add(k);});
  $("reveal23").onclick=()=>run("score",async()=>{
    const guess=$("origin23").value;
    const scores=k=>metrics.map((m,i)=>+$(k+i).value);
    const h=test.human,human=scores(h),model=scores(h==="A"?"B":"A");
    if(test.heard.size<2||!guess||[...human,...model].includes(0))throw Error("Listen to both clips, rate every quality and choose which sounded human.");
    const rows=(await store.get(["realism23"])).realism23||[];
    rows.push({human,model,correct:h===guess,unknown:guess==="Unsure",profile:settings().profile23,engine:engine(test.line)});
    await store.set({realism23:rows.slice(-500)});
    discard();$("result23").textContent=h+" was the supplied recording. You chose "+guess+".";
    await stats();status("Listening results saved locally.");
  });
  return {rebuild,active,sync,apply,engine};
}

export async function matchLevel(blob){
  const x=new Int16Array(await (await pcm(blob)).arrayBuffer());
  let sum=0,peak=0,n=0;
  for(const a of x){peak=Math.max(peak,Math.abs(a));if(Math.abs(a)>100){sum+=a*a;n++;}}
  if(n<2400)throw Error("Too little speech for a listening test.");
  const factor=Math.min(31000/peak,2600/Math.sqrt(sum/n));
  for(let i=0;i<x.length;i++)x[i]=Math.round(x[i]*factor);
  return new Blob([waveHeader(x.length),x],{type:"audio/wav"});
}
