(() => {
  "use strict";
  const $=id=>document.getElementById(id),engine=globalThis.SpindleMotion;
  const rate=24000,pi=Math.PI,round=Math.round;
  const units={strength:"%",hidden:"%",tempo:"%",gap:" ms",lift:" st"};
  let audio,playing,selected=0,best=0,session={},takes=[],comparisons=[],settings;
  const offsets=()=>({tempo:+$("tempo").value,gap:+$("gap").value,lift:+$("lift").value});
  function patch(obj){for(const [k,v] of Object.entries(obj))$(k).value=v;}
  function fill(id,items){
    for(const [key,value] of Object.entries(items))$(id).add(new Option(Array.isArray(value)?value[0]:value,key));
  }
  fill("scene",engine.scenes);fill("mode",engine.modes);fill("region",engine.regions);
  const size=ms=>round(ms*rate/1000);
  // Pulsed harmonic source through two moving resonance bands. No sample or voice asset.
  function synth(plan){
    const {beats}=plan;
    let pos=0,phase=0,noise=17,last=0;
    const pcm=new Float32Array(size(beats.reduce((n,b)=>n+b.duration+b.gap,100)));
    const spans=[];
    const bands=[[640,1120],[370,1800],[510,1510],[690,1200],[320,890],[450,1900],[640,1220]];
    const random=()=>((noise=Math.imul(noise,1664525)+1013904223>>>0)/2147483648-1);
    for(const [index,b] of beats.entries()){
      if(!index)pos+=size(100);
      const start=pos,len=size(b.duration),hz=154*2**(b.note/12);
      const [a,c]=bands[index];
      const weights=Array.from({length:22},(_,i)=>{
        const f=(i+1)*hz;
        return (.55+3.4*Math.exp(-(((f-a)/155)**2))+3*Math.exp(-(((f-c)/220)**2)))/(i+1);
      });
      const breath=Math.min(size(95),index?size(beats[index-1].gap):pos);
      for(let i=0;i<breath;i++){
        const white=random();
        pcm[pos-breath+i]+=(white-last)*.00044*b.air*Math.sin(pi*i/breath);
        last=white;
      }
      for(let j=0;j<len;j++){
        const t=j/len;
        const envelope=Math.sin(pi*t)**.63*(1-b.pulses*.8*Math.sin(2*pi*t)**2);
        const fundamental=hz*2**((.6*Math.sin(2*pi*t)+b.waver*.014*Math.sin(12*pi*j/rate))/12);
        phase=(phase+fundamental/rate)%1;
        let sum=0;
        for(let k=0;k<weights.length;k++)sum+=weights[k]*Math.sin(2*pi*(k+1)*phase);
        pcm[pos++]=.58*Math.tanh(.32*envelope*b.stress*(sum+.04*random()));
      }
      spans.push({start,end:pos,breath});
      pos+=size(b.gap);
    }
    return {pcm,spans};
  }
  function inspect(plan,target){
    const {pcm,spans}=synth(plan);
    const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
    function rms(start,end){
      let sum=0;
      for(let i=start;i<end;i++)sum+=pcm[i]**2;
      return Math.sqrt(sum/Math.max(1,end-start));
    }
    const levels=spans.map(s=>rms(s.start,s.end));
    const breaths=spans.map(s=>rms(s.start-s.breath,s.start));
    const diff=fn=>mean(plan.beats.map((b,i)=>Math.abs(fn(b,target.beats[i],i))));
    const fit=error=>round(100*Math.exp(-Math.min(error,6)));
    let peak=0,step=0;
    for(let i=1;i<pcm.length;i++){
      peak=Math.max(peak,Math.abs(pcm[i]));
      step=Math.max(step,Math.abs(pcm[i]-pcm[i-1]));
    }
    const change=(arr,i)=>arr[i].note-arr[Math.max(0,i-1)].note;
    const scores={
      "Expression fit":fit(diff((b,t,i)=>levels[i]-.16*t.stress)*9),
      "Rhythm":fit(diff((b,t)=>(b.duration-t.duration)/t.duration)*3),
      "Pitch stability":fit(diff(b=>Math.max(0,Math.abs(b.note)-6)+b.waver/250)),
      "Breath level":fit(diff((b,t,i)=>breaths[i]-.00022*t.air)*95),
      "Subtext fit":fit(diff((b,t)=>b.note-t.note)*.45),
      "Response timing":fit(Math.abs(plan.pause-target.pause)/130),
      "Signal quality":fit(Math.max(0,peak-.54)*4+Math.max(0,step-.18)*6),
      "Transitions":fit(diff((b,t,i)=>Math.max(0,Math.abs(change(plan.beats,i))-2.4))*.6)
    };
    const advice=["Try less stress on the peak.","Give the short beats more space.","Narrow the largest pitch change.",
      "Check the breath before the phrase.","Reduce the underlying emotion.","Check the middle pause.",
      "Reduce the peak level.","Smooth the jump between beats."];
    const weak=Object.values(scores).indexOf(Math.min(...Object.values(scores)));
    return {plan,pcm,spans,levels,scores,score:round(mean(Object.values(scores))),advice:advice[weak]};
  }
  function stop(){
    if(playing){playing.onended=null;playing.stop();playing.disconnect();playing=null;}
    $("status").textContent="";
  }
  async function play(item,label){
    stop();
    try{
      audio??=new AudioContext();
      const node=playing=audio.createBufferSource();
      node.buffer=audio.createBuffer(1,item.pcm.length,rate);
      node.buffer.copyToChannel(item.pcm,0);
      node.connect(audio.destination);
      node.onended=()=>{node.disconnect();if(playing===node){playing=null;$("status").textContent="Finished";}};
      $("status").textContent=label;
      node.start();await audio.resume();
    }catch{stop();$("status").textContent="Audio unavailable. Check your output device.";}
  }
  function graph(item){
    const c=document.querySelector("canvas"),g=c.getContext("2d");
    g.clearRect(0,0,c.width,c.height);
    const x=i=>26+1028*i/item.pcm.length;
    for(let j=0;j<4;j++){
      g.fillStyle="#315854";g.fillRect(24,44+48*j,1032,1);
    }
    item.spans.forEach(({start,end},i)=>{
      const y=119-item.plan.beats[i].note*12;
      g.fillStyle=i<3?"#a8e2cc":"#ffc187";
      for(let j=start;j<end;j+=60){
        let amp=0;
        for(let k=j;k<Math.min(j+60,end);k++)amp=Math.max(amp,Math.abs(item.pcm[k]));
        g.fillRect(x(j),y-amp*93,2,amp*186+.5);
      }
    });
  }
  function button(label,handler){
    const b=document.createElement("button");b.textContent=label;b.onclick=handler;return b;
  }
  function show(){
    const item=takes[selected];graph(item);
    $("review").textContent="Take "+(selected+1)+" · "+item.score+"/100";
    $("takes").replaceChildren(...takes.map((t,i)=>{
      const b=button((i===best?"★ ":"")+"Take "+(i+1)+" · "+t.score,()=>{selected=i;show();play(t,"Take "+(i+1));});
      b.setAttribute("aria-pressed",String(selected===i));return b;
    }));
    $("feedback").textContent=(takes.length>1?"★ Highest fit. ":"")+"Listen for this change — "+item.advice;
    $("scores").replaceChildren(...Object.entries(item.scores).map(([label,val])=>{
      const div=document.createElement("div"),b=document.createElement("b");
      b.textContent=val;div.append(b,label);return div;
    }));
  }
  function rebuild(){
    stop();
    settings={region:$("region").value,scene:$("scene").value,mode:$("mode").value,
      strength:+$("strength").value,hidden:+$("hidden").value,...offsets()};
    for(const [k,unit] of Object.entries(units))$(k+"Value").value=settings[k]+unit;
    const target=engine.plan(settings);
    $("direction").textContent=target.surface+" → "+target.under;
    $("advice").textContent=target.advice+".";
    takes=[inspect(target,target)];
    const mode=settings.mode;
    if(mode==="master"||mode==="pro"&&takes[0].score<94){
      const corrected=engine.plan(settings,1);
      corrected.beats.forEach((b,i)=>{
        const t=target.beats[i];
        b.stress=Math.max(.12,Math.min(1,b.stress+(.16*t.stress-takes[0].levels[i])*3));
        b.duration=t.duration;
        b.note=.75*t.note+.25*b.note;
      });
      takes.push(inspect(corrected,target));
    }
    if(mode==="master"){
      const smoother=engine.plan(settings,2);
      smoother.beats.forEach((b,i)=>{if(i)b.note=.7*b.note+.3*smoother.beats[i-1].note;});
      takes.push(inspect(smoother,target));
    }
    best=selected=takes.reduce((k,t,i)=>t.score>takes[k].score?i:k,0);
    comparisons=[0,50,100].map(strength=>inspect(engine.plan({...settings,strength}),target));
    $("series").replaceChildren(...comparisons.map((t,i)=>{
      const label=["Neutral","Medium","Full"][i],row=document.createElement("div"),stats=document.createElement("span");
      row.className="series";
      stats.textContent=(t.pcm.length/rate).toFixed(2)+" s · "+t.plan.pause+" ms pause · "+t.plan.pitch.toFixed(1)+" st range target";
      row.append(button("▶  "+label,()=>{graph(t);play(t,label);}),stats);return row;
    }));
    show();
  }
  function reset(){
    session={};patch({mode:"master",scene:"guarded",region:"en-GB",strength:85,hidden:65,tempo:0,gap:0,lift:0});rebuild();
  }
  $("region").onchange=()=>{patch(session[$("region").value]||{tempo:0,gap:0,lift:0});rebuild();};
  for(const id of ["scene","mode",...Object.keys(units)]){
    $(id).oninput=()=>{session[$("region").value]=offsets();rebuild();};
  }
  $("preview").onclick=()=>{show();play(takes[selected],"Take "+(selected+1));};
  $("stop").onclick=stop;$("reset").onclick=reset;
  $("report").onclick=()=>{
    const data={version:engine.version,source:"Procedural oscillator only",externalSources:0,
      basis:"Excluded",humanRecordings:0,personalDataInputs:0,training:false,publicationClearance:"Not assessed",
      settings,regions:session,selected:selected+1,takes:takes.map(({scores,score})=>({scores,score}))};
    const a=document.createElement("a");a.download="story-spindle-2.5-report.json";
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  window.addEventListener("pagehide",()=>{reset();audio?.close();audio=null;});
  reset();
})();
