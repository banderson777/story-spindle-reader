import "./motion.js";
const M=globalThis.SpindleMotion;
const $=id=>document.getElementById(id);
const timing={tempo:0,gap:0,lift:0};
const starting={mode:"standard",region:"en-GB",scene:"auto",hidden:55};
function infer(line,p){
  // Never send dialogue or role names to the independent lab.
  const m=line.mind||{};
  const ctx=[m.surface,m.underlying,m.subtext,line.intent,line.direction,line.stage].join(" ").toLowerCase();
  const weight=k=>p.mix[k]||0;
  const rules=[
    ["safe",/relief|relieved|safe again/],["forgive",/forgiv|pardon/],
    ["nerves",/laugh|chuckle|giggl/],["resolve",/determined|exhaust|weary/],
    ["conflict",/resent|bittersweet/],["grief",/grief|griev|tearful|sobb/],
    ["forced",/forced|pretend|feign/],["smile",/disappoint|brave face/],
    ["guarded",/angry|anger|furious/],["bluff",/doubt|insecure|bravado/]
  ];
  const match=rules.find(([,re])=>re.test(ctx));
  if(match)return match[0];
  if(/[—…]$/.test(line.text.trim()))return "unfinished";
  // Require evidence of both emotions before adding a conflicting undercurrent.
  return Object.entries(M.scenes).find(([,a])=>weight(a[1])>20&&weight(a[2])>10)?.[0];
}
export function motionActor({settings,save,draw,current,role,enhanced}){
  const config=()=>settings().motion25||starting;
  const region=()=>config().regional?.[config().region]||timing;
  for(const [key,opts] of Object.entries({mode:M.modes,region:M.regions,scene:{auto:"Follow scene cues",...M.scenes}})){
    for(const [value,name] of Object.entries(opts))$(key+"25").add(new Option(Array.isArray(name)?name[0]:name,value));
  }
  for(const key of [...Object.keys(starting),...Object.keys(timing)]){
    const control=$(key+"25");
    control.onchange=()=>{
      if(!current()){sync();$("info25").textContent="Load a scene before changing its direction.";return;}
      const s=settings(),v=s.motion25={...config()};
      if(Object.hasOwn(timing,key)){
        v.regional={...v.regional,[v.region]:{...region(),[key]:Number(control.value)}};
      }else v[key]=key==="hidden"?Number(control.value):control.value;
      if(v.mode!=="standard"){
        s.learn24=false;
        if(!enhanced()){$("actingMode").value="natural";$("actingMode").onchange();}
      }
      save();draw();
    };
    if(control.type==="range")control.oninput=()=>$(key+"Out25").value=control.value;
  }
  function active(){
    return enhanced()&&!settings().learn24&&["pro","master"].includes(config().mode);
  }
  function mode(line){
    if(active()&&line.number!=null&&!("acting" in line)&&!(line.manual&&!line.speakerOnly)&&
       !("defaultActing" in role(line))&&settings().autoAct&&Number(settings().intensity)>0)return config().mode;
  }
  function sync(){
    const cfg=config();
    for(const key of [...Object.keys(starting),...Object.keys(timing)]){
      const value=Object.hasOwn(timing,key)?region()[key]:cfg[key];
      $(key+"25").value=value;
      if($(key+"Out25"))$(key+"Out25").value=value;
    }
    $("summary25").textContent=active()?M.modes[cfg.mode]+" · "+cfg.region:"Standard";
    $("info25").textContent=active()?
      (current()&&!mode(current())?"Manual or neutral delivery preserved.":cfg.mode==="master"?
       "Three takes per automatic passage. The highest fit is selected.":"Review each automatic passage and retry once if flagged."):
       "Existing speech settings are unchanged. Choose Professional or Studio Master to add procedural direction.";
  }
  function apply(line,data,take){
    const selected=mode(line);
    if(!selected||!data.performance?.natural)return;
    const cfg=config(),p=data.performance,scene=cfg.scene==="auto"?infer(line,p):cfg.scene;
    data.motion25={version:M.version,mode:selected,scene:scene||"neutral",region:cfg.region};
    data.singleAttempt=true;p.natural.retries=0;
    const spec={mode:selected,scene,region:cfg.region,strength:Math.round(Number(settings().intensity)),hidden:cfg.hidden,...region()};
    if(scene){
      const plan=M.direct(p,spec,take);
      if(line.customBeat==null&&data.pause>=0&&data.pause<900)
        data.pause=Math.min(1100,Math.max(0,Math.round(data.pause+(plan.pause-145)*.42)));
    }else{
      p.pace=Math.max(65,Math.min(140,p.pace+spec.tempo));
      const v=p.natural.values;
      v.ending=Math.max(0,Math.min(100,(v.ending??50)+spec.lift*4));
      if(line.customBeat==null&&data.pause>=0&&data.pause<900)data.pause=Math.max(0,data.pause+spec.gap);
    }
  }
  return {mode,sync,apply};
}
