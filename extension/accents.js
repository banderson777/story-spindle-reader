// Profiles travel as settings only. Audio never enters a transfer snapshot.
const traits=[
  ["strength","Accent strength","None","Pronounced"],
  ["regional","Regional detail","General","Local"],
  ["vowels","Vowel contrast","Central","Distinct"],
  ["consonants","Consonants","Light","Crisp"],
  ["rhoticity","Final R","Soft","Pronounced"],
  ["consistency","Consistency","Variable","Steady"],
  ["glide","Vowel movement","Steady","Gliding"],
  ["length","Vowel length","Short","Long"],
  ["link","Word boundaries","Separate","Linked"],
  ["stress","Stress","Even","Contrasting"],
  ["rhythm","Syllable timing","Even","Varied"],
  ["pace","Pace","Slow","Brisk"],
  ["intonation","Intonation","Level","Melodic"],
  ["pauses","Pauses","Brief","Long"]
];
const weights=[
  ["mix","Second accent","First","Second",30],
  ["power","Accent amount","Off","Full",100],
  ["pronunciation","Pronunciation","Off","Full",100],
  ["rhythm","Rhythm transfer","Off","Full",75],
  ["intonation","Intonation transfer","Off","Full",75],
  ["pitch","Preserve pitch","Flexible","Close",95],
  ["timbre","Preserve timbre","Flexible","Close",95],
  ["age","Preserve age","Flexible","Close",95],
  ["emotion","Preserve emotion","Flexible","Close",85]
];
const limits={quick:30,detailed:180,comprehensive:600};

export function setupAccents({$,element,job,state,request,edited,audition,silence,voices,international,
                              refresh,apply,startMode}){
  const api=(action,fields={})=>request("accent",{action,...fields});
  let items=[],clips=[],editing=null,mic=null;
  let soundChoices={},guides=[];
  const status=(msg,error=false)=>{
    $("accentStatus").textContent=msg;
    $("accentStatus").className=error?"error":"";
    $("acFeedback").textContent=error?msg:"";
  };
  const selected=()=>items.find(i=>i.id===$("acList").value);
  const label=r=>r.profile.name+" · "+r.profile.region+" · "+r.id.slice(-4);
  const limit=()=>limits[$("acLevel").value];
  const total=()=>clips.reduce((n,c)=>n+c.end-c.start,0);
  const valid=c=>c.start>=0&&c.end<=c.duration&&c.end-c.start>=1.9999;
  function update(blocked){
    const allowed=!blocked&&$("acPermit").checked&&clips.length<12;
    const seconds=total(),over=seconds>limit()+.001;
    $("acTime").textContent=clips.every(valid)?seconds.toFixed(1)+" / "+limit()+" seconds":"Check each trim · 2 s minimum";
    $("acTime").className=over?"over":"";
    $("acChoose").disabled=!allowed;
    $("acRecord").disabled=!mic&&(!allowed||!clips.every(valid)||limit()-seconds<2.5);
    for(const [i,button] of document.querySelectorAll(".acClip button:first-of-type").entries())button.disabled=blocked||!valid(clips[i]);
    $("acClear").disabled=blocked||!clips.length;
    $("acAnalyze").disabled=blocked||!$("acPermit").checked||!clips.length||over||!clips.every(valid);
    const r=selected();
    for(const id of ["acEdit","acExport","acApply"])$(id).disabled=blocked||!r;
    $("acPreview").disabled=blocked||!r?.preview;
    $("acSave").disabled=$("acCopy").disabled=blocked||!$("acName").value.trim()||!$("acRegion").value.trim()
      ||!!(editing?.draft&&!$("acPermit").checked);
    $("acSecond").disabled=blocked||!$("acFirst").value;
    $("acW-mix").parentElement.hidden=!$("acSecond").value;
    const regional=$("acEngine").value==="regional";
    for(const key of ["rhythm","intonation","age","emotion","timbre"]){
      const control=$("acW-"+key);
      control.disabled=blocked||(key==="rhythm"||key==="intonation")&&$("acOnly").checked;
      control.parentElement.hidden=regional&&key!=="rhythm";
    }
    $("acEngineNote").hidden=!regional;
    const x=snapshot();
    const unsupported=[x?.first,x?.second].filter(a=>a&&!guides.includes(a.primary)&&!Object.keys(a.phones||{}).length);
    $("acEngineWarning").hidden=!regional||!unsupported.length;
    $("acEngineWarning").textContent="Choose an English regional guide or edit the pronunciation map for "+unsupported.map(a=>a.name).join(", ")+".";
    $("preserveAccent").disabled=blocked||!!snapshot();
    $("acceptAccent").disabled=blocked||!!snapshot();
  }
  function sliders(id,prefix,rows,change){
    for(const [key,name,lo,hi,initial] of rows){
      const label=element("label"),top=element("span"),range=element("input"),out=element("output"),ends=element("span");
      top.className="traitTop";ends.className="ends";
      range.id=prefix+key;range.type="range";range.value=initial??50;range.setAttribute("aria-label",name);
      out.htmlFor=range.id;out.textContent=range.value;
      top.append(name,out);ends.append(element("span",lo),element("span",hi));
      label.append(top,range,ends);$(id).append(label);
      range.oninput=()=>{out.textContent=range.value;change?.();};
    }
    return {
      read:()=>Object.fromEntries(rows.map(([k])=>[k,$(prefix+k).valueAsNumber])),
      write:values=>{for(const [k,,,,initial] of rows){
        const el=$(prefix+k);el.value=values?.[k]??initial;el.parentElement.querySelector("output").textContent=el.value;
      }}
    };
  }
  const settings=sliders("acValues","acV-",traits),controls=sliders("acWeights","acW-",weights,edited);
  $("acPrimary").replaceChildren(...[...$("accent").children].map(e=>e.cloneNode(true)));
  // Keep the original snapshot when the library has changed since a take was saved.
  function pick(id,p){
    const select=$(id);
    select.replaceChildren(new Option(id==="acFirst"?"Use original settings":"No blend",""));
    const add=(text,value,profile)=>{
      const o=new Option(text,value);o.profile=profile;select.append(o);
      if(p&&JSON.stringify(profile)===JSON.stringify(p))o.selected=true;
    };
    for(const r of items)add(label(r),r.id,r.profile);
    if(p&&!select.value)add(p.name+" · saved snapshot","snapshot",p);
  }
  function snapshot(){
    const first=$("acFirst").selectedOptions[0]?.profile;
    if(!first)return null;
    return {first,second:$("acSecond").selectedOptions[0]?.profile||null,only:$("acOnly").checked,
      ...($("acEngine").value==="regional"?{engine:"regional"}:{}),...controls.read()};
  }
  function show(){
    const x=snapshot();
    $("acActive").textContent=x?"· "+x.first.name+(x.second?" + "+x.second.name:""):"";
    $("acAdjust").hidden=!x;
    $("compareLabel").textContent=x?"Generate a comparison for take 1":"Also generate an unmodified clone for comparison";
  }
  function restore(x){
    pick("acFirst",x?.first);pick("acSecond",x?.second);
    $("acEngine").value=x?.engine||"classic";
    $("acOnly").checked=!!x?.only;controls.write(x);
    if(x)$("transferBox").open=true;
    show();
  }
  for(const id of ["acFirst","acSecond","acOnly","acEngine"])$(id).onchange=()=>{
    if(id==="acFirst")$("acEngine").value=snapshot()?.first.phones?"regional":"classic";
    if(!$("acFirst").value)$("acSecond").value="";
    show();edited();state();
  };
  function info(){
    silence();
    const r=selected();
    $("acInfo").textContent=r?r.profile.primary+" · strength "+r.profile.values.strength+
      (r.preview?" · includes a listening excerpt":" · settings only"):
      "Analyze a recording or import an accent profile to get started.";
    state();
  }
  function list(id){
    const region=$("acFilter").value;
    const records=items.filter(r=>!region||r.profile.region===region);
    $("acList").replaceChildren(...records.map(r=>new Option(label(r),r.id)));
    if(records.some(r=>r.id===id))$("acList").value=id;
    info();
  }
  function targets(){
    const select=$("acTarget"),prior=select.value;
    select.replaceChildren();
    for(const [name,options] of [["Shared voices",voices().map(v=>new Option(v.label,v.id))],
      ["Collection · add to shared voices",international.map(v=>new Option(v.name+" · "+v.accent,"add:"+v.key))]]){
      if(!options.length)continue;
      const group=element("optgroup");group.label=name;group.append(...options);select.append(group);
    }
    if([...select.options].some(o=>o.value===prior))select.value=prior;
  }
  async function reload(id){
    const before=snapshot(),region=id?"":$("acFilter").value;
    const library=await api("list");
    items=library.items;soundChoices=library.sounds||{};guides=library.guides||[];
    $("acCount").textContent=items.length+" saved";
    const regions=[...new Set(items.map(r=>r.profile.region))].sort();
    $("acFilter").replaceChildren(new Option("All regions",""),...regions.map(r=>new Option(r,r)));
    if(regions.includes(region))$("acFilter").value=region;
    restore(before);targets();list(id||$("acList").value);
  }
  $("acList").onchange=info;
  $("acFilter").onchange=()=>list();
  $("acPreview").onclick=()=>job(async()=>audition($("acPreview"),await api("preview",{id:selected().id})));
  $("acReload").onclick=()=>job(reload);
  $("acRefresh").onclick=()=>job(async()=>{await refresh();await reload();status("Libraries refreshed.");});
  $("acOpen").onclick=$("accentsMode").onclick=()=>job(async()=>{
    const previous=$("starting").value;
    startMode("accents");await refresh();await reload();
    if(previous&&voices().some(v=>v.id===previous))$("acTarget").value=previous;
    $("accentsMode").scrollIntoView({block:"nearest"});
  });
  $("acApply").onclick=()=>job(async()=>{
    let id=$("acTarget").value;
    const accent=selected().profile;
    if(id.startsWith("add:")){
      const v=international.find(v=>v.key===id.slice(4));
      id=(await request("collect",{key:v.key,name:v.name+" · "+v.accent})).id;
      await refresh(id);targets();$("acTarget").value=id;
    }
    await apply(id);
    restore({first:accent,engine:accent.phones?"regional":"classic"});$("compare").checked=true;
    edited();state();$("transferBox").scrollIntoView({block:"center"});
  });
  function readSounds(){
    const pairs=[...$("acSounds").querySelectorAll("select")].filter(s=>s.value).map(s=>[s.dataset.key,s.value]);
    return Object.fromEntries(pairs);
  }
  function countSounds(){
    $("acMapCount").textContent=" · "+Object.keys(readSounds()).length+" custom";
  }
  function renderSounds(rules,learning){
    $("acEvidence").textContent=learning?
      (learning.matched?learning.matched+" of "+learning.sections+" sections aligned. Repeated, consistent sounds are selected. Check individual suggestions below.":
        "No reliable alignment. Check the words and trim, or set the sounds manually."):"Choose sounds to override the guide when using Regional.";
    $("acSounds").replaceChildren(...Object.entries(soundChoices).map(([key,sounds])=>{
      const box=element("div"),label=element("label",key[0].toUpperCase()+key.slice(1)),select=element("select");
      const preview=element("button","Hear");
      preview.className="plain";
      preview.setAttribute("aria-label","Hear "+key+" before and after");
      preview.onclick=()=>job(async()=>audition(preview,await api("example",{
        key,primary:$("acPrimary").value,phones:readSounds(),rhoticity:$("acV-rhoticity").valueAsNumber
      })));
      select.dataset.key=key;select.append(new Option("Guide",""),...sounds.map(s=>new Option("/"+s+"/",s)));
      select.value=rules?.[key]||"";select.onchange=()=>{silence();countSounds();};
      const heard=learning?.observations[key];
      label.append(select);
      if(heard)label.append(element("small","Heard /"+heard.sound+"/ · "+heard.count+" of "+heard.total));
      box.append(label,preview);
      return box;
    }));
    countSounds();
  }
  function edit(p,report,{id,draft,learning}={}){
    editing={id,draft,regional:!!(p.phones||learning)};
    $("acName").value=p.name;$("acRegion").value=p.region;
    $("acReport").textContent=report;
    $("acReset").textContent=draft?"Reset estimates":"Reset settings";
    $("acMap").open=editing.regional;
    $("acDefaults").onclick=()=>renderSounds({},learning);
    const reset=()=>{
      settings.write(p.values);$("acPrimary").value=p.primary;
      renderSounds(p.phones||learning?.rules,learning);
    };
    $("acReset").onclick=reset;
    reset();
    $("acKeepBox").hidden=!draft;$("acKeep").checked=false;
    $("acSave").textContent=id?"Update accent":"Save accent";$("acCopy").hidden=!id;
    $("acEditor").hidden=false;state();$("acEditor").scrollIntoView({block:"start"});
  }
  $("acName").oninput=$("acRegion").oninput=state;
  $("acEdit").onclick=()=>{
    const r=selected();
    edit(r.profile,"Edit the settings below. Previously saved voices keep their own copy of the settings.",r);
  };
  function close(){editing=null;$("acEditor").hidden=true;}
  $("acCancel").onclick=close;
  function save(copy){
    return job(async()=>{
      const phones=readSounds();
      const profile={format:"Story Spindle Accent 1",name:$("acName").value.trim(),region:$("acRegion").value.trim(),
        ...(editing.regional||Object.keys(phones).length?{phones}:{}),
        primary:$("acPrimary").value,values:settings.read()};
      const r=await api("save",{profile,replace:copy?null:editing.id,draft:$("acKeep").checked?editing.draft:null});
      close();await reload(r.id);status("Saved “"+r.profile.name+"”. Choose a voice to audition it.");
      $("acList").scrollIntoView({block:"center"});
    });
  }
  $("acSave").onclick=()=>save(false);$("acCopy").onclick=()=>save(true);
  $("acExport").onclick=()=>{
    const {profile}=selected(),a=element("a");
    const url=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:"application/json"}));
    a.href=url;a.download=profile.name.replace(/[^a-zA-Z0-9 _-]/g,"_")+"-accent.json";
    a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  $("acImport").onclick=()=>$("acJson").click();
  $("acJson").onchange=()=>job(async()=>{
    const file=$("acJson").files[0];$("acJson").value="";
    if(!file)return;
    if(file.size>32768)throw new Error("Choose an accent JSON file under 32 KiB.");
    let profile;
    try{profile=JSON.parse(await file.text());}catch{throw new Error("Cannot read this JSON file.");}
    const valid=await api("validate",{profile});
    edit(valid.profile,"Imported settings only. Review the controls and save a new accent.");
  });

  const selection=({id,start,end,script})=>({id,start,end,...($("acLearn").checked&&script?{script}:{})});
  $("acLearn").onchange=()=>{$("acScriptHint").hidden=!$("acLearn").checked;draw();};
  function draw(){
    $("acClips").replaceChildren(...clips.map(c=>{
      const row=element("div"),inputs=element("div"),play=element("button","Listen"),remove=element("button","Remove");
      row.className="acClip";inputs.className="row";
      row.append(element("strong",c.name+" · "+c.duration+" s"),inputs);
      for(const key of ["start","end"]){
        const label=element("label",key==="start"?"Start (s)":"End (s)"),input=element("input");
        input.type="number";input.min=0;input.step=.01;input.max=c.duration;input.value=c[key];
        input.oninput=()=>{silence();c[key]=input.valueAsNumber;play.disabled=!valid(c);state();};
        label.append(input);inputs.append(label);
      }
      play.title="Hear up to 15 seconds from this selection";
      play.onclick=()=>job(async()=>audition(play,await api("clip",{clip:selection(c),clean:$("acClean").checked})));
      remove.onclick=()=>{silence();clips=clips.filter(x=>x!==c);draw();};
      inputs.append(play,remove);
      if($("acLearn").checked){
        const label=element("label","Exact words · optional"),box=element("textarea");
        box.rows=2;box.maxLength=500;box.value=c.script||"";box.placeholder="Recognize automatically";
        box.oninput=()=>{c.script=box.value;};
        label.append(box);row.append(label);
      }
      return row;
    }));
    state();
  }
  async function add(file,name){
    if(!$("acPermit").checked)throw new Error("Confirm recording permission first.");
    if(clips.length>=12)throw new Error("Up to 12 clips per analysis. Earlier selections are still available.");
    if(file.size>10*1024**2)throw new Error("Each recording must be at most 10 MiB.");
    status("Reading "+name+" locally…");
    const media=new Uint8Array(await file.arrayBuffer()).toBase64();
    const result=await request("ingest",{purpose:"accent",authorized:true,media});
    const duration=Math.floor(result.duration*100)/100;
    clips.push({name,id:result.id,duration,start:0,end:duration});draw();
    status(total()>limit()?"Choose a longer recording length or trim the clips to fit.":"Ready to review or analyze your selection.");
  }
  $("acClean").onchange=silence;
  $("acLevel").onchange=$("acPermit").onchange=state;
  $("acClear").onclick=()=>{silence();clips=[];draw();status("Selection cleared.");};
  $("acChoose").onclick=()=>$("acFiles").click();
  $("acFiles").onchange=()=>job(async()=>{
    const files=[...$("acFiles").files];$("acFiles").value="";
    for(const file of files)await add(file,file.name);
  });
  function stop(){if(mic?.state==="recording")mic.stop();}
  window.addEventListener("pagehide",stop);
  $("acRecord").onclick=()=>mic?stop():job(async()=>{
    silence();
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const chunks=[],button=$("acRecord");
    let timer;
    try{
      mic=new MediaRecorder(stream,{audioBitsPerSecond:96000});
      const start=Date.now(),remaining=limit()-total();
      const tick=()=>{
        const seconds=(Date.now()-start)/1000;
        button.textContent="Stop recording · "+Math.floor(seconds)+" s";
        if(seconds>=remaining-.2)stop();
      };
      await new Promise((resolve,reject)=>{
        mic.ondataavailable=e=>chunks.push(e.data);
        mic.onstop=resolve;mic.onerror=()=>reject(new Error("Recording failed. Please try another microphone."));
        mic.start(1000);button.disabled=false;tick();timer=setInterval(tick,100);
      });
    }finally{
      clearInterval(timer);stream.getTracks().forEach(t=>t.stop());
      mic=null;button.textContent="Record microphone";button.disabled=true;
    }
    await add(new Blob(chunks),"Microphone "+(clips.length+1));
  });
  $("acAnalyze").onclick=()=>job(async()=>{
    silence();status("Analyzing the selected speech on this computer…");
    const r=await api("analyze",{clips:clips.map(selection),level:$("acLevel").value,clean:$("acClean").checked,ai:$("acAI").checked,learn:$("acLearn").checked});
    const m=r.measures,s=r.suggestion,primary=s?.primary||"Unspecified";
    const group=[...$("acPrimary").options].find(o=>o.value===primary)?.closest("optgroup")?.label;
    const report=r.method+" · "+r.used+" of "+r.seconds+" s in "+r.windows+" sections. "+
      (s?s.basis+" · "+s.voice+" · "+primary+(s.confidence==="Preset"?". ":" · "+s.confidence.toLowerCase()+" confidence. "):"No reliable accent suggestion. ")+
      "Median voiced segment "+Math.round(m.duration)+" ms · resonance movement "+Math.round(m.glide)+" Hz · spread "+
      Math.round(m.spread)+" Hz. These are acoustic estimates. Review the guide by ear.";
    status("Analysis complete. Review the pronunciation guide and save your settings below.");
    edit({name:"",region:group||"Unsorted",primary,values:{...r.values,...(r.learning?{strength:100}:{})}},
      report,{draft:r.draft,learning:r.learning});
  });
  return {update,reload,restore,snapshot,error:msg=>status(msg,true)};
}
