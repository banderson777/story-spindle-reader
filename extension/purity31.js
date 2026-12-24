// Acoustic treatments for independent numerical voices only. All times are sample aligned.
(()=>{
  "use strict";
  const base=SpindleVoice29,{rate}=base;
  const treatments=Object.freeze(["Original","Clean","Studio Clean"]);
  const cap=x=>Math.max(0,Math.min(1,x));
  function measure(pcm,e,stride=1){
    let edges=0,energy=0,head=0,step=0,at=e.start,peak=0;
    const width=Math.min(48*stride,e.n);
    for(let i=e.start;i<e.start+e.n;i++){
      const x=pcm[i],d=Math.abs(x-(pcm[i-stride]||0));
      if(d>step){step=d;at=i;}
      peak=Math.max(peak,Math.abs(x));
      edges+=d*d;energy+=x*x;
      // Compare edge energy so a smooth vowel tail is not mistaken for hiss.
      if(i<e.start+width)head+=d*d;
    }
    const onset=10*Math.log10((head/width+1e-9)/((edges-head)/Math.max(1,e.n-width)+1e-9));
    return {step,at,peak,onset,energy,edgeRms:Math.sqrt(edges/e.n)};
  }
  // A flag is a listening cue. An energetic /s/ can be entirely intentional.
  function scan(pcm,plan){
    const issues=[];
    let maxStep=0,flags=0;
    for(const e of plan){
      const m=measure(pcm,e),fric=!!SpindleSpeech.hiss[e.p];
      maxStep=Math.max(maxStep,m.step);
      const boundary=Math.abs(pcm[e.start]-(pcm[e.start-1]||0));
      const kind=m.peak>=.999?"Clipping risk":boundary>.065?"Abrupt join":
        fric&&m.onset>5&&m.peak>.035?"Hot onset":m.step>.15?"Sharp transient":
        fric&&m.edgeRms>.031?"Bright consonant":null;
      if(!kind)continue;
      flags++;
      if(issues.length<100)issues.push({phone:e.kind||e.p,word:e.word+1,kind,
        time:(kind==="Sharp transient"?m.at:e.start)/rate,onsetDb:+m.onset.toFixed(2),step:+m.step.toFixed(4)});
    }
    return {maxStep:+maxStep.toFixed(5),flags,issues};
  }
  function synth(score,v,treatment,oversample=1){
    const pcm=base.synth(score,v,1,oversample);
    if(treatment!=="Studio Clean")return pcm;
    let alt;
    for(const e of score.plan){
      if(!SpindleSpeech.hiss[e.p])continue;
      const m=measure(pcm,e,oversample);
      if(m.edgeRms<.022&&m.step<.115&&m.onset<4)continue;
      // Re-run the deterministic excitation so the oscillator phase, filters
      // and timing have full context. Splice only accepted consonant spans.
      alt??=base.synth(score,v,2,oversample);
      const b=measure(alt,e,oversample);
      if(b.edgeRms>=m.edgeRms||b.step>m.step||b.energy<.45*m.energy||b.energy>1.1*m.energy)continue;
      for(let j=0;j<e.n;j++){
        const i=e.start+j,t=cap(Math.min(j,e.n-1-j)/(96*oversample));
        pcm[i]+=(alt[i]-pcm[i])*(.5-.5*Math.cos(Math.PI*t));
      }
      e.regenerated=true;
    }
    return pcm;
  }
  function finish(r,treatment){
    const {pcm,plan,items,phrases,values:v,metrics}=r;
    const before=scan(pcm,plan);
    let spikes=0;
    if(treatment!=="Original"){
      const studio=treatment==="Studio Clean";
      // The first two modes keep the waveform controls inactive.
      const neural=r.direction.mode.startsWith("Neural");
      const deess=neural?v.deess/100:.51,smooth=neural?v.spectral/100:.54;
      let low=0,envelope=0,amount=0;
      for(const e of plan){
        if(e.p==="_"&&!e.kind){low=envelope=amount=0;continue;}
        const noisy=!!SpindleSpeech.hiss[e.p];
        for(let i=e.start;i<e.start+e.n;i++){
          let x=pcm[i];
          if(studio&&i&&i+1<pcm.length){
            const a=pcm[i-1],b=pcm[i+1],mid=(a+b)*.5;
            if(Math.abs(x-mid)>.115+2*Math.abs(b-a)){x+=.6*(mid-x);spikes++;}
          }
          low+=.62*(x-low);
          const high=x-low,power=high*high;
          envelope+=(power-envelope)*(power>envelope?.058:.006);
          const activity=cap((Math.sqrt(envelope)-.006)*58);
          const target=activity*((noisy?.63*deess:.07)+.18*smooth+(studio?.13:0));
          amount+=.035*(target-amount);
          pcm[i]=x-high*amount;
        }
      }
      Object.assign(metrics,r.direction.mode==="Classic"?SpindleSpeech.analyze(pcm,plan,items):base.review(pcm,plan,items,phrases));
    }
    r.direction={...r.direction,treatment};
    metrics.acoustic={treatment,before,after:treatment==="Original"?before:scan(pcm,plan),
      regenerated:plan.filter(e=>e.regenerated).length,spikes};
    return r;
  }
  globalThis.SpindleRestoration=Object.freeze({treatments,scan,synth,finish});
})();
