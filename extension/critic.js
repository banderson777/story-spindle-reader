// Local speech review and blind comparisons. No audio leaves the native helper or loopback Studio.
const fixes={
  slow:["Slow the phrasing",-9,0,"Give each word space, finish clearly"],
  pace:["Tighten the pace",7,0,"Link the words fluidly"],
  identity:["Preserve voice identity",0,0,"Keep the original voice and accent, underplay the line"],
  clarity:["Clarify the words",-5,1,"Clean consonants and a clear opening"],
  softer:["Reduce projection",-3,-3,"Quiet conversational energy and a softer finish"],
  energy:["Lift the energy",4,2,"More energy with natural stress"],
  warmer:["Warm the delivery",0,0,"Warmth in the voice, a gentle smile"],
  cooler:["Restrain the brightness",-2,-1,"Dry restrained tone, less brightness"],
  assured:["Steady the voice",-2,0,"Steady and composed, deliberate ending"],
  gentler:["Ease the pressure",-3,-1,"Vulnerable, less commanding"],
  transition:["Clarify the change",0,0,"Let the feeling develop gradually, ease into the final phrase"]
};
const $=id=>document.getElementById(id);
function add(root,tag,text,cls=""){
  const el=document.createElement(tag);el.textContent=text;el.className=cls;root.append(el);return el;
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,Math.round(n)));
const dims=["Energy","Assertiveness","Positivity"];
function describe(v){return dims.map((k,i)=>k+" "+Math.round(v[i]*100)).join(" · ");}
const panelNames=["Emotion","Naturalness","Character","Continuity","Subtext","Voice","Technical"];
const pct=n=>n==null?"—":n;
function trajectory(box,r){
  const graph=add(box,"div","","curve");
  const legend=add(graph,"div","","row");
  const choice=add(legend,"select","");
  choice.setAttribute("aria-label","Emotional timeline dimension");
  for(const label of dims)choice.add(new Option(label));
  add(legend,"span","Measured","observed");add(legend,"span","Intended","intended");
  const canvas=add(graph,"canvas","");canvas.width=1000;canvas.height=208;
  const msg=add(graph,"p","");
  function draw(){
    const idx=1+choice.selectedIndex;
    const ctx=canvas.getContext("2d");
    ctx.clearRect(0,0,1000,208);ctx.lineWidth=2;ctx.strokeStyle="#cddad4";
    for(const y of [14,104,194]){ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(992,y);ctx.stroke();}
    for(const j of [idx+3,idx]){
      ctx.strokeStyle=ctx.fillStyle=j===idx?"#00675c":"#ae5023";
      ctx.setLineDash(j===idx?[]:[14,10]);ctx.lineWidth=5;
      const points=r.trace.map(t=>[8+984*t[0]/r.seconds,194-1.8*t[j]]);
      ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.stroke();
      for(const [x,y] of points){ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();}
    }
    ctx.setLineDash([]);
    msg.textContent=r.trace.map(t=>t[0].toFixed(2)+"s  "+t[idx]+" / "+t[idx+3]).join("   ·   ");
    canvas.setAttribute("aria-label",choice.value+" measured and intended. "+msg.textContent);
  }
  choice.onchange=draw;draw();
}
export function report(card,r){
  if(r.fallback){add(card,"p","Standard fallback · "+r.fallback);return;}
  if(!r.panel)return;
  add(card,"p","WavLM · "+r.confidence+" confidence · "+describe(r.vad));
  const panel=add(card,"div","","criticGrid");
  for(const name of panelNames){
    if(r.evaluation!=="professional"&&!(name in r.panel))continue;
    const cell=add(panel,"div","");add(cell,"span",name);add(cell,"b",pct(r.panel[name]));
  }
  const trace=add(card,"details","");
  add(trace,"summary","Emotional timeline · "+r.seconds+" s");
  trajectory(trace,r);
  add(trace,"p","Values are relative estimates from contextual windows. A dash indicates missing evidence.");
  if(r.applied)add(card,"p","Adjustment · "+fixes[r.applied][0]);
  if(r.trained)add(card,"p","Personal adjustment "+(r.adjustment>=0?"+":"")+r.adjustment+" from "+r.trained+" choices.");
}
export function adjust(data,fix){
  if(!data.performance||!fixes[fix])return data;
  const [,speed,level,note]=fixes[fix];
  const p=data.performance;
  p.pace=clamp(p.pace+speed,65,140);
  p.projection=clamp((p.projection??-24)+level,-42,-13);
  p.notes=(note+". "+(p.notes||"")).slice(0,140);
  if(fix==="identity")Object.assign(p.natural,{lock:true,strength:90,retries:0});
  if(fix==="clarity")p.natural.values.articulation=76;
  if(fix==="transition")p.turn=52;
  if(fix==="softer"||fix==="identity")for(const k in p.mix)p.mix[k]=Math.round(.7*p.mix[k]);
  if(fix==="warmer")p.mix.tenderness=42;
  if(fix==="cooler")p.mix.happiness=0;
  if(fix==="assured")p.mix.confidence=54;
  if(fix==="gentler")p.mix.vulnerability=40;
  return data;
}
export function criticWorkspace(api){
  const {call,run,options,check,status,play,role,current,settings,save,storeLine,draw,hash,builtin}=api;
  const request=(operation,extra={})=>call({op:"vd.performance",action:"critic",operation,...extra});
  let data={references:[],scenes:[]},pair=null;
  function sources(){
    const takes=current()?.ranking?.takes||[];
    const choices=takes.map((r,i)=>[i,"Take "+(i+1)]);
    options($("takeA"),choices,0);options($("takeB"),choices,1);
  }
  function ref(line){return data.references.find(x=>x.id===line?.fingerprint);}
  function apply(line,take,force=false){
    const example=ref(line),p=take.performance;
    if(!example||!p||(!force&&settings().evaluation==="standard"))return;
    const [energy,dom,val]=example.vad;
    const prompt=[energy>.55?"energetic":energy<.4?"subdued":"measured",dom>.55?"assertive":dom<.44?"tentative":"composed",
      val>.54?"warm":val<.43?"somber":"neutral"];
    p.notes=(prompt.join(", ")+". "+p.notes).slice(0,140);
    p.pace=clamp(p.pace+22*(energy-.48),65,140);
    p.projection=clamp((p.projection??-24)+12*(energy-.48),-42,-13);
    if(example.spread!=null)p.natural.values.pitch=clamp(50+3*(example.spread-6),25,75);
    if(example.guide)p.natural={...p.natural,guide:example.guide,amount:70};
  }
  function sync(){
    const s=settings(),v=s.evaluation;
    $("evaluation").value=v;
    $("personalize").checked=!!s.personalize;
    $("refsBox").hidden=v==="standard"&&!s.profile23;
    $("personalBox").hidden=v!=="professional";
    $("modelState").textContent=v==="standard"?"Original acoustic review. Choose Advanced or Professional for emotion analysis.":
      data.available?"WavLM installed · local CPU analysis. First load can take a minute.":"WavLM unavailable. Standard review remains available.";
    $("levelTip").textContent=v==="standard"?"Compare pace, clarity, timing and speaker identity.":v==="professional"?
       "Seven review criteria combine WavLM measurements, scene direction and audio checks. The estimates can miss subtle acting. Listen before choosing.":
       "Compare vocal energy, assertiveness and positivity with the direction. These describe delivery and cannot establish what someone feels.";
    const l=current();
    options($("fingerprint"),[["","Use scene direction"],...data.references.map(a=>[a.id,a.name])],ref(l)?.id||"");
    $("refInfo").textContent=ref(l)?describe(ref(l).vad)+(ref(l).guide?(s.profile23?" · Relative contour available across texts.":" · Matching words use the captured contour."):""):l?.fingerprint?"Reference missing. Scene direction is active.":"Choose a saved delivery or capture one below.";
  }
  async function refresh(){
    data=await request("list");
    sync();stats();
  }
  $("evaluation").onchange=()=>{
    const s=settings();s.evaluation=$("evaluation").value;
    if(s.evaluation!=="standard"&&!["natural","cut"].includes(s.actingMode)){
      $("actingMode").value="natural";$("actingMode").onchange();
    }
    save();sync();draw();
  };
  $("personalize").onchange=()=>{settings().personalize=$("personalize").checked;save();draw();};
  async function assign(id){
    const l=current();l.fingerprint=id;delete l.ranking;
    await storeLine(l);sync();draw();
  }
  $("fingerprint").onchange=()=>run("reference",()=>assign($("fingerprint").value));
  $("refreshRef").onclick=()=>run("references",async()=>{await refresh();draw();});
  $("removeRef").onclick=()=>run("delete reference",async()=>{
    const id=ref(current())?.id;
    if(!id||!confirm("Delete this emotional fingerprint from the shared library?"))return;
    await request("delete",{id});await refresh();await assign("");
  });
  $("captureRef").onclick=()=>run("capture",async()=>{
    const file=$("refAudio").files[0],name=$("refName").value.trim();
    if(!file||!name||!$("refConsent").checked)throw Error("Choose a recording, give it a name and confirm permission.");
    if(file.size>10*1024*1024)throw Error("Choose up to 10 MiB.");
    status("Measuring the performance locally…");
    const media=new Uint8Array(await file.arrayBuffer()).toBase64();
    const item=await call({op:"vd.ingest",purpose:"emotion",name,media,text:$("refWords").value,authorized:true});
    check();await refresh();await assign(item.id);
    for(const id of ["refAudio","refWords","refName"])$(id).value="";
    $("refConsent").checked=false;status("Saved and applied "+item.name+". Only measurements and the label were retained.");
  });
  function advice(box,l,ranks){
    if(settings().evaluation!=="professional"||!ranks.takes.some(t=>t.panel))return;
    const b=add(box,"button","Ask local Gemma about these takes");
    b.onclick=()=>run("advice",async()=>{
      status("Reviewing the scene and measurements with local Gemma…");
      const response=await request("advice",{context:{text:l.text,character:role().psychology,mind:l.mind,intent:l.intent,
        speaker:l.speaker,listener:l.listener},results:ranks.takes.map(({score,panel,notes,confidence,rate,level,fix})=>({score,panel,notes,confidence,rate,level,fix}))});
      ranks.note=response.note;await storeLine(l);draw();status("Local review complete.");
    });
    if(ranks.note)add(box,"p",ranks.note);
  }
  function stats(){
    const d=data.progress;if(!d)return;
    const box=$("benchStats");box.replaceChildren();
    add(box,"b",d.trained+" training "+(d.trained===1?"vote":"votes")+" · "+d.done.length+" / 100 scenes judged");
    const bar=add(box,"progress","");bar.max=100;bar.value=d.done.length;
    add(box,"p",d.held?"Held-out matches · Standard "+d.baseline+"/"+d.held+" · Professional "+d.agreed+"/"+d.held+". Ties count as misses.":
      "80 training scenes · 20 held out for testing. Test votes never update the ranking. No agreement result yet.");
    add(box,"p",d.rejected+" rejected pairs in the benchmark. Rejections are excluded from agreement and training.");
    const chosen=$("benchScene").value||"0";
    options($("benchScene"),data.scenes.map(s=>[s.id,(d.done.includes(s.id)?"✓ ":"")+(s.id+1)+" · "+(s.id>=80?"Test · ":"")+s.pair]),chosen);
    promptScene();
  }
  function promptScene(){
    const s=data.scenes[+$("benchScene").value];if(!s)return;
    $("promptCase").textContent=s.situation+"  “"+s.text+"” · Aim for "+s.goal.toLowerCase()+".";
  }
  $("benchScene").onchange=()=>{promptScene();pair=null;$("duel").hidden=true;};
  options($("benchVoice"),builtin,"bf_isabella");
  $("openBench").onclick=()=>{$("training").open=true;$("lab").scrollIntoView({block:"center"});};
  async function prepare(title,scene,payloads,reports){
    if(!reports.every(r=>r?.features))throw Error("This comparison needs WavLM. Check the local installation.");
    const key=await hash(JSON.stringify([scene,payloads]));
    const order=crypto.getRandomValues(new Uint8Array(1))[0]%2?[1,0]:[0,1];
    pair={title,scene,key,order,payloads,reports,heard:new Set()};
    $("briefPair").textContent=title;
    $("duel").hidden=false;$("criterion").hidden=scene>=0;
    $("verdict").textContent="Listen to both versions before voting.";
    status("Blind comparison ready.");
  }
  $("makePair").onclick=()=>run("benchmark",async()=>{
    const s=data.scenes[+$("benchScene").value];
    if(!s)throw Error("Reload the critic library.");
    if(s.id>=80&&data.progress.done.includes(s.id))throw Error("Choose a new held-out scene.");
    $("duel").hidden=true;pair=null;
    const takes=[s.emotion,s.foil].map((feeling,i)=>({
      engine:$("benchEngine").value,voice:$("benchVoice").value,text:s.text,speed:1,variant:i+1,
      hint:i?s.contrast:s.goal,performance:{mix:{[feeling]:70},notes:i?s.contrast:s.goal,style:"Natural",pace:i?103:100}
    }));
    const reports=[];
    for(const [i,t] of takes.entries()){
      check();status("Preparing blind comparison · "+(i+1)+" / 2…");
      const reply=await call({op:"monitor",...t,critique:true,evaluation:"professional",personalize:true,
        context:{surface:s.goal,intent:s.goal,goal:s.emotion,subtext:s.situation}});
      check();reports.push(reply.monitor.critic);
    }
    await prepare($("promptCase").textContent,s.id,takes,reports);
  });
  $("ownPair").onclick=()=>run("blind",async()=>{
    const l=current(),r=l?.ranking;
    if(!r||!api.valid(l)||r.takes.length<2)throw Error("Compare at least two takes with Advanced or Professional first.");
    const ids=[+$("takeA").value,+$("takeB").value];
    if(ids[0]===ids[1])throw Error("Choose two different takes.");
    await prepare(l.speaker+" · "+l.text,-1,ids.map(i=>api.take(l,i)),ids.map(i=>r.takes[i]));
  });
  for(const [i,id] of ["playA","playB"].entries())$(id).onclick=()=>run("audition",async()=>{
    if(!pair)return;
    await play(await call({op:"render",...pair.payloads[pair.order[i]]}));
    check();pair.heard.add(i);
  });
  for(const [i,id] of ["pickA","pickB","rejectBoth"].entries())$(id).onclick=()=>run("vote",async()=>{
    if(!pair||pair.heard.size<2)throw Error("Listen to A and B first.");
    const results=pair.reports.map(({score,features,base})=>({score,features,base}));
    const choice=i===2?2:pair.order[i];
    data.progress=await request("vote",{key:pair.key,axis:$("axis").value,scene:pair.scene,choice,pair:results});
    const [a,b]=pair.order.map(n=>results[n].score);
    $("verdict").textContent=(choice===2?"Both rejected. ":pair.scene>=80?"Held-out result saved. ":"Preference learned. ")+
      "Critic scores · A "+a+" · B "+b+".";
    $("duel").hidden=true;pair=null;stats();
  });
  $("resetVotes").onclick=()=>run("reset",async()=>{
    if(!confirm("Clear all critic training and test votes for this Windows user?"))return;
    await request("reset",{confirm:true});pair=null;$("duel").hidden=true;
    await refresh();$("verdict").textContent="Votes cleared. Compare again to update existing recommendations.";
  });
  return {sync,refresh,apply,ref,advice,sources};
}
