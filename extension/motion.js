// Shared, deterministic direction curves. No reads from a document, microphone or model.
(() => {
  "use strict";
  const version="2.5.0";
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const round=Math.round;
  // Pace %, pitch range in semitones, stress, gap ms, final lift, breath, instability.
  // Original design settings, deliberately independent of any speaker or corpus.
  const neutral=[100,4,35,145,-1,12,2];
  const curves={
    anger:[112,8,85,80,-3,26,12],fear:[117,9,48,212,3,51,54],
    happiness:[109,10,68,110,2,19,10],sadness:[79,3,23,325,-4,52,30],
    confidence:[98,5,60,115,-2,8,0],hesitation:[83,5,30,350,3,37,21],
    relief:[85,6,28,258,-4,64,12],affection:[92,6,42,179,1,25,6],
    exhaustion:[74,3,20,355,-3,70,23],frustration:[106,7,75,170,-2,23,22],
    excitement:[119,12,82,87,4,30,16],vulnerability:[88,4,27,260,1,45,39]
  };
  const scenes={
    guarded:["Anger hiding fear","anger","fear","tension"],
    smile:["Happiness hiding disappointment","happiness","sadness","release"],
    nerves:["Nervous laughter","happiness","fear","laugh"],
    forced:["Forced enthusiasm","excitement","hesitation","catch"],
    grief:["Grief held back","sadness","confidence","tears"],
    forgive:["Reluctant forgiveness","relief","frustration","recover"],
    conflict:["Affection with resentment","affection","anger","interrupt"],
    bluff:["Confidence hiding doubt","confidence","hesitation","hesitate"],
    resolve:["Determination through exhaustion","confidence","exhaustion","accelerate"],
    safe:["Relief after terror","relief","fear","inhale"],
    unfinished:["An unfinished thought","hesitation","sadness","silence"]
  };
  const regions={"en-GB":"United Kingdom","en-US":"United States","en-CA":"Canada","en-AU":"Australia","en-NZ":"New Zealand"};
  const modes={standard:"Standard",pro:"Professional",master:"Studio Master"};
  const behaviours={
    tension:"Hold the opening tight, then let the last sound shake",
    release:"Let the smile fade and the ending drop",
    laugh:"Break the rhythm with a small, restrained laugh",
    catch:"Catch the breath before continuing",
    tears:"Let a wavering sound through on the last beat",
    recover:"Pause, then steady the voice",
    interrupt:"Cut the thought short and restart",
    hesitate:"Wait before committing to the middle phrase",
    accelerate:"Gather speed without pushing the volume",
    inhale:"Take a preparatory breath and settle slowly",
    silence:"Leave the thought unfinished and hold the silence"
  };
  const range=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  function checked(input){
    const {scene,region,mode,strength,hidden,tempo,gap,lift}=input;
    if(Object.keys(input).some(k=>!["scene","region","mode","strength","hidden","tempo","gap","lift"].includes(k))||
       !Object.hasOwn(scenes,scene)||!Object.hasOwn(regions,region)||!Object.hasOwn(modes,mode)||
       !range(strength,0,100)||!range(hidden,0,100)||!range(tempo,-15,15)||!range(gap,-80,160)||!range(lift,-3,3))
      throw Error("Choose an internal direction and valid numerical settings.");
    return {scene,region,mode,strength,hidden,tempo,gap,lift};
  }
  // Three knots per emotion. Interpolate relative changes, with a softer onset for instability.
  function relative(key,x){
    return curves[key].map((full,i)=>{
      const delta=full-neutral[i],mid=delta*(i===6?.24:i===3?.62:.5);
      return x<=.5?2*x*mid:mid+(2*x-1)*(delta-mid);
    });
  }
  function plan(spec,take=0){
    const settings=checked(spec);
    const {scene,mode,strength,hidden,tempo,gap,lift}=settings;
    const [,surface,under,event]=scenes[scene];
    const amount=strength/100,leak=hidden/100;
    const shown=relative(surface,amount),sub=relative(under,amount);
    const n=neutral.map((x,i)=>x+shown[i]*(1-.45*leak)+sub[i]*.45*leak);
    const [pace,pitch,stress,pause,end,air,waver]=n;
    const style=mode==="standard"?0:amount;
    const variation=[0,-1,1][take]||0;
    const beats=Array.from({length:7},(_,i)=>{
      const t=i/6,arc=Math.sin(Math.PI*t);
      const effect=k=>event===k?style:0;
      const mid=i===2,early=i<3;
      const pressure=arc+variation*.22*Math.sin(2*Math.PI*t);
      const drive=effect("accelerate")*(t-.45)+effect("tension")*(.5-t);
      const breakAt=mid?(effect("hesitate")*140+effect("recover")*95+effect("catch")*70):0;
      const length=[172,206,145,234,126,171,279][i];
      const duration=length*100/clamp(pace+tempo+drive*28+variation*3,60,145)
        *(1+(i===6?.07*variation:0)-(mid?.6*effect("interrupt"):0)-(i===6?.56*effect("silence"):0));
      const rest=(mid?pause+gap+breakAt:i===6?210+effect("silence")*320:24+8*Math.cos(i*3));
      const note=(pitch*(pressure*.7-.29)+(end+lift)*t+sub[4]*leak*(t-.5)
        -effect("release")*t*2+effect("laugh")*(i%2)*1.6);
      const noise=clamp((i===0?air+effect("inhale")*32:mid?air*.6+effect("catch")*51:0),0,100);
      return {duration:round(duration),gap:round(clamp(rest,12,640)),note,
        stress:clamp(.38+pressure*stress/140+drive*.12-t*effect("release")*.19,.16,1),
        air:noise,waver:clamp(waver+effect("tears")*t*50+effect("tension")*t*20-
          (early?0:effect("recover")*18),0,100),pulses:mid?effect("laugh"):0};
    });
    return {settings,beats,surface,under,event,pace:round(clamp(pace+tempo+variation*3,65,140)),
      pitch,stress,air,waver,pause:beats[2].gap,end:end+lift,advice:behaviours[event]};
  }
  // Apply numerical direction only to an existing automatically coached performance.
  function direct(p,spec,take){
    const x=plan(spec,take),v=p.natural.values;
    const shift=(k,n)=>v[k]=clamp(round((v[k]??50)+n),0,100);
    shift("pitch",(x.pitch-4)*3);shift("stress",(x.stress-35)*.42);
    shift("breathing",(x.air-12)*.5);shift("texture",x.waver*.45);
    shift("pauses",(x.pause-145)*.12);shift("ending",x.end*4);
    shift("rhythm",(x.pace-100)*.7);shift("hesitation",x.event==="hesitate"?spec.strength*.32:0);
    p.pace=clamp(round(p.pace+(x.pace-100)*.42),65,140);
    const mix=(k,a)=>p.mix[k]=Math.max(p.mix[k]||0,round(a));
    mix(x.surface,spec.strength*.64);mix(x.under,spec.strength*spec.hidden*.004);
    const cue={inhale:"breath",release:"sigh",laugh:"laugh",tears:"cry",catch:"breath",tension:"tremble",hesitate:"hesitation"}[x.event];
    if(cue)mix(cue,spec.strength*.25);
    if(spec.strength)p.notes=(x.advice+". "+p.notes).slice(0,140);
    return x;
  }
  globalThis.SpindleMotion=Object.freeze({version,regions,modes,scenes,plan,direct});
})();
