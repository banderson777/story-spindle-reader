import {matchLevel} from "./human.js";
const $=id=>document.getElementById(id);
const axes={influence:"Learned performance influence",identity:"Voice identity preservation",
  authenticity:"Emotional authenticity",restraint:"Acting restraint",irregularity:"Human irregularity",
  subtext:"Subtext influence",physical:"Physical realism",consistency:"Performance consistency"};
const agreements=["recording","script","performers","training","outputs","comparison"];
const field=k=>$(k==="training"?"training24ok":k+"24");
const items=list=>list.map(v=>[v,v]);
const feelingRules=[
  ["fear",/fear|scared|terrifi|anxi|nervous|fright|afraid|panic/i],["anger",/anger|angry|furious|rage/i],
  ["sadness",/sad|grief|griev|crying|tearful|mourning/i],["relief",/reassur|relie|comfort/i],
  ["confidence",/confiden|brave|certain/i],["affection",/affection|love|loving/i],["happiness",/smil|happy|joy|delight/i],
  ["sarcasm",/sarcas|irony|wry/i],["surprise",/surpris|startled|astonish/i],["exhaustion",/exhaust|weary|tired/i],
  ["hesitation",/hesitat|uncertain|doubt/i],["disbelief",/disbelie|incredul/i],
  ["frustration",/frustrat/i],["tenderness",/tender|gentle/i],["distress",/distress|desperate/i],["pain",/\bpain|injur/i]
];
function infer(text){return feelingRules.find(([,pattern])=>pattern.test(text))?.[0];}
function unlearn(data){
  delete data.learning;
  if(data.human?.prior)unlearn(data.human.prior);
  return data;
}
function describe(report){
  return report.technique?"Learned fit "+report.techniqueFit+"/100 · Example coverage "+report.coverage+"%\n"+
    Object.entries(report.technique).map(([key,n])=>key+" "+n).join(" · ")+
    (report.preferenceAdjustment?" · Listener adjustment "+report.preferenceAdjustment:""):"This take uses the original voice recipe.";
}
export function academyWorkspace({call,run,settings,book,current,role,save,storeLine,draw,options,check,play,
    status,prepare,baseTake,payload,download,stamp}){
  let state,recorder,trial,inspection,activeLine;
  const request=(operation,extra={})=>call({op:"vd.performance",action:"academy",operation,...extra});
  const action=(id,fn)=>$(id).onclick=()=>run("learning",fn);
  const line=()=>{const l=current();if(!l)throw Error("Load a scene before choosing a performance.");return l;};
  const model=()=>{if(!state?.selected)throw Error("Train or restore an eligible version first.");return state.selected;};
  const pane=id=>{
    for(const el of document.querySelectorAll(".pane24"))el.hidden=el.id!==id;
    for(const b of document.querySelectorAll("#nav24 button"))b.setAttribute("aria-pressed",String(b.dataset.tab===id));
  };
  for(const b of document.querySelectorAll("#nav24 button"))b.onclick=()=>pane(b.dataset.tab);
  pane("library24");
  function resetTrial(){trial=null;$("pair24").hidden=true;}
  function spec(l,p){
    const s=settings(),r=role(l),m=l.mind||{};
    const main=Object.entries(p?.mix||{}).filter(([k])=>state.moods.includes(k)).sort((a,b)=>b[1]-a[1])[0];
    const surface=l.shown24||infer([l.stage,m.surface,l.direction].join(" "))||main?.[0]||"neutral";
    const hidden=l.under24||infer([m.underlying,m.subtext,l.intent,r.psychology?.state].join(" "))||"neutral";
    return {id:state.selected,style:s.style24||state.styles[0],surface,hidden,turn:l.number,
      strength:Math.round(Math.min(100,main?.[1]??Number(s.intensity))),preferences:!!s.prefs24,
      controls:{...state.controls,...r.controls24},book:book(),role:book()+"-"+stamp(r.name||"Narrator")};
  }
  function eligible(l){
    const s=settings();
    return state?.selected&&s.actor&&["cut","natural"].includes(s.actingMode)&&l.number!=null&&
      !("acting" in l)&&!(l.manual&&!l.speakerOnly)&&!("defaultActing" in role(l))&&Number(s.intensity)>0;
  }
  function apply(l,data,preview=false){
    if(eligible(l)&&(preview||settings().learn24)&&data.performance){
      const info=spec(l,data.performance);
      if(info.controls.influence)data.learning=info;
    }
    if(!data.learning&&data.human?.prior)unlearn(data.human.prior);
  }
  function sync(){
    if(!state)return;
    const s=settings(),l=current();
    const on=!!(s.learn24&&state.selected&&["cut","natural"].includes(s.actingMode));
    $("summary24").textContent=state.selected?(on?"Active · ":"Off · ")+state.selected.slice(0,8):"Off · no trained model";
    $("enable24").checked=on;$("prefs24").checked=!!s.prefs24;
    $("style24").value=s.style24||state.styles[0];
    $("role24").textContent=l?"Direct "+(role(l).name||"the narrator"):"Load a scene to direct a performance";
    $("line24").textContent=l?l.speaker+" · “"+l.text+"”":"Load a scene, then choose a passage.";
    $("shown24").value=l?.shown24||"";$("under24").value=l?.under24||"";
    const data=l?payload(l):null;
    const info=l?spec(l,data.performance):null;
    $("scene24").textContent=!l?"":!state.selected?"Train a version first.":!eligible(l)?"Use Natural Actor or Director’s Cut and remove manual delivery overrides to apply learning.":
      "Outward · "+info.surface+"   /   Underneath · "+info.hidden+"   /   Intensity "+info.strength+"%";
    for(const [k,v] of Object.entries(info?.controls||state.controls)){
      $("axis24"+k).value=$("value24"+k).value=v;
    }
    const identity=l?stamp([book(),l.number,data,info]):0;
    if(activeLine!==identity){resetTrial();inspection=null;$("fitReport24").textContent=$("verdict24").textContent="";}
    activeLine=identity;
  }
  function setup(){
    for(const id of ["category24","style24"])options($(id),items(state.styles));
    for(const id of ["surface24","hidden24"])options($(id),items(state.moods));
    for(const id of ["shown24","under24"])options($(id),[["","Infer from scene"],...items(state.moods)]);
    options($("choice24"),items(state.feedback));
    for(const [k,name] of Object.entries(axes)){
      const label=document.createElement("label"),output=document.createElement("output"),range=document.createElement("input");
      output.id="value24"+k;range.id="axis24"+k;range.type="range";range.setAttribute("aria-label",name);
      range.oninput=()=>output.value=range.value;
      range.onchange=()=>{
        if(!current()){sync();status("Load a scene first.",true);return;}
        (role(current()).controls24??={})[k]=+range.value;save();draw();
      };
      label.append(name,output,range);$("sliders24").append(label);
    }
  }
  function showGrant(){
    const g=state.grants.find(v=>v.id===$("history24").value);
    $("grantInfo24").textContent=g?[g.holder,g.performer,g.source,g.agreement,g.state,"Valid through "+g.until,
      "Registered "+g.registered,"Document SHA-256 "+g.proof].join(" · "):"No registered permissions. Existing voice samples are excluded.";
  }
  function counts(){
    const cards=$("counts24");cards.replaceChildren();
    for(const [label,value] of [["Needs review",state.clips.filter(c=>!c.approved).length],
      ["Ready for training",state.clips.filter(c=>c.approved&&!c.holdout).length],
      ["Reserved tests",state.clips.filter(c=>c.approved&&c.holdout).length],["Versions",state.versions.length]]){
      const div=document.createElement("div"),b=document.createElement("b");b.textContent=value;div.append(b,label);cards.append(div);
    }
    const v=state.versions.find(x=>x.id===state.selected);
    $("validation24").textContent=v?["Selected "+v.id.slice(0,8),v.training+" training turns",v.performers+" performer groups",v.votes+" feedback entries",
      v.test?"Mean absolute error across "+v.validation+" reserved turns · "+v.test.pace+" words/min · "+v.test.pitch+" semitones of pitch range · "+v.test.pause+" ms of average pause":"No reserved turns measured."].join(" · "):"Learning is off.";
    $("trials24").textContent=state.trials.length?state.trials.map(([k,w,n])=>k+" · "+w+" × "+n).join("\n"):"No blind results for this version.";
  }
  async function refresh(data,selectClip){
    const init=!state;
    state=data||await request("list");
    if(init){setup();curriculum(download,options,(await request("curriculum")).scripts);}
    const live=state.grants.filter(g=>g.state==="active");
    const permission=$("grant24").value;
    options($("grant24"),live.map(g=>[g.id,g.agreement+" · "+g.performer]),live.some(g=>g.id===permission)?permission:live[0]?.id);
    options($("history24"),state.grants.map(g=>[g.id,g.agreement+" · "+g.state]));
    options($("versions24"),[["","Disable active version"],...state.versions.map(v=>[v.id,v.day+" · "+v.id.slice(0,8)+" · "+v.reason])],state.selected);
    options($("clip24"),state.clips.map(c=>[c.id,(c.approved?c.holdout?"Reserved":"Approved":"Review")+" · "+c.name+" · "+c.start+" s"]),
      selectClip||state.clips.find(c=>!c.approved)?.id||state.clips[0]?.id);
    showGrant();counts();sync();
    await view();
  }
  async function view(){
    const id=$("clip24").value;
    $("metrics24").replaceChildren();$("transcript24").value="";$("verified24").checked=false;$("speakerCode24").value="";
    $("clipInfo24").textContent="No recording selected.";
    $("approve24").hidden=$("transcriptBox24").hidden=!id;
    if(!id)return;
    const r=await request("view",{id});
    const g=state.grants.find(g=>g.id===state.clips.find(c=>c.id===id)?.permission);
    $("clipInfo24").textContent=[g?.agreement,g?.performer,"Speaker group "+r.group,r.seconds+" seconds",...r.issues,
      r.approved?"Approved · "+r.words+" words":"Review required","PCM SHA-256 "+r.signature].join(" · ");
    $("transcript24").value=r.text||"";$("hold24").checked=r.holdout;
    $("speakerCode24").value=r.speakerCode||"";
    $("approve24").hidden=$("transcriptBox24").hidden=r.approved;
    $("category24").value=r.style;$("surface24").value=r.surface;$("hidden24").value=r.hidden;
    $("strength24").value=$("level24").value=r.strength;
    for(const [i,n] of r.features.entries()){
      const div=document.createElement("div"),b=document.createElement("b");b.textContent=n.toFixed(3);
      div.append(state.features[i].replaceAll("_"," "),b);$("metrics24").append(div);
    }
  }
  const labels=()=>({style:$("category24").value,surface:$("surface24").value,hidden:$("hidden24").value,
    strength:+$("strength24").value,holdout:$("hold24").checked});
  $("strength24").oninput=()=>$("level24").value=$("strength24").value;
  $("level24").value=$("strength24").value;
  $("history24").onchange=showGrant;
  $("clip24").onchange=()=>run("review",view);
  action("register24",async()=>{
    const file=$("proof24").files[0];
    if(!file||!file.size||file.size>20*1024*1024)throw Error("Choose a permission document up to 20 MiB.");
    const proof=new Uint8Array(await crypto.subtle.digest("SHA-256",await file.arrayBuffer())).toHex();
    const form=Object.fromEntries(["source","holder","performer","agreement","until"].map(k=>[k,field(k).value.trim()]));
    for(const k of agreements)form[k]=field(k).checked;
    await refresh(await request("register",{...form,proof}));
    $("grant24").value=state.grants[0].id;
    for(const k of agreements)field(k).checked=false;
    for(const k of ["source","holder","performer","agreement","until","proof"])field(k).value="";
    pane("review24");status("Permission registered locally. Review each turn before training.");
  });
  action("revoke24",async()=>{
    if(!confirm("Revoke this permission and remove every linked turn, dependent version, result and associated feedback?"))return;
    await refresh(await request("revoke",{id:$("history24").value,confirm:true}));draw();
    status("Permission revoked. Existing exported files are unchanged.");
  });
  const allowed=()=>{
    if(!$("grant24").value||!$("cleared24").checked)throw Error("Select permission and confirm coverage before recording or importing.");
  };
  $("grant24").onchange=()=>{$("cleared24").checked=false;};
  $("mic24").onclick=async()=>{
    if(recorder){if(recorder.state==="recording")recorder.stop();return;}
    let stream;
    try{
      allowed();
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const rec=recorder=new MediaRecorder(stream),chunks=[];
      const timer=setTimeout(()=>{if(rec.state==="recording")rec.stop();},19000);
      rec.ondataavailable=e=>chunks.push(e.data);
      rec.onstop=()=>{
        clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());
        const transfer=new DataTransfer();
        transfer.items.add(new File(chunks,"local-performance.webm",{type:rec.mimeType}));
        $("files24").files=transfer.files;recorder=null;$("mic24").textContent="Record locally";
        status("Recording ready for local analysis.");
      };
      rec.start();$("mic24").textContent="Stop · 19 s max";
    }catch(e){stream?.getTracks().forEach(t=>t.stop());recorder=null;status(e.message,true);}
  };
  window.addEventListener("pagehide",()=>recorder?.stream.getTracks().forEach(t=>t.stop()));
  action("import24",async()=>{
    allowed();
    const files=[...$("files24").files];
    if(!files.length||files.some(f=>!f.size||f.size>10*1024*1024))throw Error("Choose recordings up to 10 MiB each.");
    let total=0;
    try{
      for(const [i,file] of files.entries()){
        check();status("Local transcription and measurements · "+(i+1)+" / "+files.length);
        const media=new Uint8Array(await file.arrayBuffer()).toBase64();
        const result=await call({op:"vd.ingest",purpose:"academy",authorized:true,cleared:true,permission:$("grant24").value,
          split:$("split24").checked,media,name:file.name,...labels()});
        total+=result.count;
      }
    }finally{
      $("files24").value="";$("cleared24").checked=false;await refresh();
    }
    status(total+" turns prepared. Confirm speakers, labels and transcripts.");
  });
  action("approve24",async()=>{
    await refresh(await request("approve",{id:$("clip24").value,text:$("transcript24").value,speakerCode:$("speakerCode24").value.trim(),reviewed:$("verified24").checked,...labels()}));
    status("Turn approved. Train a new version to include it.");
  });
  action("remove24",async()=>{
    if(!confirm("Remove the selected turn, its measurements and all affected models?"))return;
    await refresh(await request("remove",{id:$("clip24").value,confirm:true}));draw();status("Turn removed. Checked remaining versions.");
  });
  action("fit24",async()=>{
    if(!confirm("Train a new local performance model from all approved training turns?"))return;
    await refresh(await request("train",{confirm:true}));draw();status("Model trained locally. Enable it under Direction.");
  });
  action("restore24",async()=>{
    await refresh(await request("restore",{id:$("versions24").value}));draw();status("Version selection updated.");
  });
  action("refresh24",async()=>{await refresh();draw();status("Permission register and models refreshed.");});


  $("enable24").onchange=()=>{
    const s=settings();
    if(!current()||!state?.selected){sync();status("Load a scene and train or restore a model first.",true);return;}
    s.learn24=$("enable24").checked;
    if(s.learn24&&s.motion25)s.motion25.mode="standard";
    if(s.learn24&&!["cut","natural"].includes(s.actingMode)){
      $("actingMode").value="natural";$("actingMode").onchange();
    }
    if(s.learn24&&!s.profile23){
      $("profile23").value="book";$("profile23").onchange();
    }
    save();draw();
  };
  $("prefs24").onchange=()=>{settings().prefs24=$("prefs24").checked;save();draw();};
  $("style24").onchange=()=>{settings().style24=$("style24").value;save();draw();};
  for(const k of ["shown24","under24"])$(k).onchange=()=>run("direction",async()=>{
    const l=line();l[k]=$(k).value;await storeLine(l);draw();
  });
  action("defaults24",async()=>{delete role(line()).controls24;save();draw();});
  async function candidate(){
    const l=line();model();await prepare();check();
    if(!eligible(l))throw Error("Use Natural Actor or Director’s Cut with no manual override and some expression.");
    const data=payload(l);apply(l,data,true);
    if(!data.learning)throw Error("Increase learned performance influence first.");
    return data;
  }
  action("inspect24",async()=>{
    const data=await candidate();
    const result=await call({op:"monitor",...data,critique:true,evaluation:settings().evaluation});
    const report=result.monitor.critic;
    $("fitReport24").textContent=describe(report)+"\n"+result.summary;
    if(report.technique)inspection={key:activeLine,info:data.learning,values:report.learnedControls,metrics:report.technique};
    status("Review complete. Scores are estimates of similarity to the examples.");
  });
  action("feedback24",async()=>{
    if(!inspection||inspection.key!==activeLine)throw Error("Review the current learned take before saving feedback.");
    const scope=$("scope24").value,choice=$("choice24").value;
    const data=await request("feedback",{id:model(),scope,choice,target:inspection.info[scope],values:inspection.values,metrics:inspection.metrics});
    settings().prefs24=true;
    if(choice==="Incorrect emotional interpretation")line().interpretationReview=true;
    if(choice==="Generate another interpretation")line().variant=(line().variant||0)+1;
    await storeLine(line());save();await refresh(data);draw();
    status(choice==="Incorrect emotional interpretation"?"Marked for review. Correct this turn’s outward emotion and subtext.":"Feedback saved to a new local version.");
  });
  $("baseline24").onchange=()=>{resetTrial();$("human24").hidden=$("baseline24").value!=="Human";};
  async function baseline(data,choice){
    if(choice==="Human"){
      const f=$("listener24").files[0];
      if(!f||!$("confirmHuman24").checked||f.size>10*1024*1024)throw Error("Choose an authorised human recording up to 10 MiB.");
      return call({op:"vd.ingest",purpose:"realism",authorized:true,media:new Uint8Array(await f.arrayBuffer()).toBase64()});
    }
    if(choice==="v2.3")return call({op:"render",...unlearn(structuredClone(data))});
    const plain=baseTake(line(),0,choice==="Kokoro"?"kokoro":"vox");
    return call({op:"render",engine:plain.engine,text:plain.text,voice:plain.voice,speed:plain.speed,design:plain.design});
  }
  async function valid(id){
    if(!id)return;
    await request("validate",{id});
  }
  action("audition24",async()=>{await play(await baseline(await candidate(),$("baseline24").value));});
  action("learned24",async()=>{await play(await call({op:"render",...await candidate()}));});
  action("shuffle24",async()=>{
    resetTrial();const data=await candidate(),choice=$("baseline24").value;
    const base=await matchLevel(await baseline(data,choice));check();
    const learned=await matchLevel(await call({op:"render",...data}));check();
    const side=crypto.getRandomValues(new Uint8Array(1))[0]%2?"A":"B";
    trial={id:data.learning.id,side,choice,A:side==="A"?learned:base,B:side==="B"?learned:base,heard:new Set()};
    $("listener24").value="";$("confirmHuman24").checked=false;$("pair24").hidden=false;
    $("verdict24").textContent="Listen to both clips before voting.";
    status("Blind pair ready. These votes are kept separate from training.");
  });
  for(const [id,k] of [["a24","A"],["b24","B"]])action(id,async()=>{
    if(!trial)throw Error("Prepare a new comparison.");
    await valid(trial.id);await play(trial[k]);check();trial.heard.add(k);
  });
  for(const [id,choice] of [["voteA24","A"],["voteB24","B"],["tie24","tie"]])action(id,async()=>{
    if(trial?.heard.size!==2)throw Error("Listen to both takes first.");
    const winner=choice==="tie"?"tie":choice===trial.side?"learned":"baseline";
    state=await request("trial",{id:trial.id,baseline:trial.choice,winner});
    $("verdict24").textContent=trial.side+" was the learned performance. You selected "+(winner==="tie"?"no preference":choice)+".";
    counts();resetTrial();
  });
  return {apply,refresh,sync,valid,describe};
}


function curriculum(download,options,scripts){
  const update=()=>{
    const item=scripts[+$("exercise24").value];
    $("prompt24").textContent=item.text;
    $("note24").textContent=(item.reserved?"Reserved for evaluation":"Training exercise")+" · "+$("brief24").value;
  };
  options($("exercise24"),scripts.map((r,i)=>[i,(i+1)+" · "+r.group+(r.reserved?" · Test":"")]));
  $("exercise24").onchange=()=>{
    options($("brief24"),items(scripts[+$("exercise24").value].briefs));update();
  };
  $("brief24").onchange=update;$("exercise24").onchange();
  $("csv24").onclick=()=>{
    const rows=[["Exercise","Category","Use","Script","Direction"]];
    scripts.forEach((r,i)=>r.briefs.forEach((b,j)=>rows.push([i*10+j+1,r.group,r.reserved?"Test":"Training",r.text,b])));
    const text=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
    download(new Blob(["\ufeff",text],{type:"text/csv"}),"Story Spindle Acting Curriculum.csv");
  };
}
