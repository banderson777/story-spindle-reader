// Numerical voice calibration and harmonic shaping. No audio inputs or stock voices.
(()=>{
  "use strict";
  const cap=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const vowel=p=>SpindleEnglish.vowels.includes(p);
  const treatments=Object.freeze(["Smooth Resonance","Natural Resonance","Studio Resonance"]);
  const extra={
    balance33:["Harmonic balance",44,"Fundamental dominant","Harmonic rich"],
    stable33:["Harmonic stability",71,"Variable","Stable"],
    decay33:["Harmonic decay",52,"Rapid","Sustained"],
    warmth33:["Spectral warmth",56,"Cool","Warm"],
    smooth33:["Vowel smoothness",69,"Textured","Silky"],
    aperture33:["Vowel openness",51,"Closed","Open"],
    link33:["Vowel continuity",66,"Separated","Connected"],
    anchor33:["Resonance stability",63,"Variable","Steady"],
    travel33:["Resonance movement",51,"Stationary","Dynamic"],
    softness33:["Glottal softness",64,"Firm","Gentle"],
    sync33:["Vocal fold coordination",68,"Loose","Synchronized"],
    flow33:["Airflow smoothness",70,"Turbulent","Smooth"],
    phase33:["Phase continuity",78,"Independent","Continuous"],
    overtone33:["Overtone strength",45,"Subdued","Pronounced"],
    feeling33:["Emotional resonance",58,"Restrained","Expressive"],
    detail33:["Microtexture",35,"Polished","Organic"]
  };
  // Change physical parameters only in the new branch. A saved older take
  // still sees its original controls, including in a mixed blind trial.
  // Values are closure, tension and elasticity offsets, plus a tract scale.
  const calibration={
    Rowan:[-18,-15,16,1],Reed:[-11,-8,11,1.002],Fern:[-7,-9,9,.998],Flint:[-14,-9,12,1.003],
    Wren:[-8,-6,8,1.001],Elowen:[-7,-8,10,.997],Sterling:[-19,-11,17,1.006],
    Marlowe:[-12,-10,14,1.002],Finn:[-10,-9,12,.996],Mae:[-8,-7,9,.999],
    Hudson:[-13,-9,13,1.004],Adelaide:[-9,-8,10,.998]
  };
  function direct(plan,v,physical,name,treatment){
    const [dc,dt,de,size]=calibration[name];
    const x=Object.fromEntries(Object.keys(extra).map(k=>[k,v[k]/100]));
    const smooth=treatment==="Smooth Resonance",studio=treatment==="Studio Resonance";
    const intensity=smooth?1.12:studio?1:.82;
    const tune=(key,delta)=>physical[key]=cap(physical[key]+delta,0,100);
    tune("closure",dc*intensity-12*(x.softness33-.64));
    tune("tension",dt*intensity);
    tune("elasticity",de*intensity+10*(x.sync33-.68));
    tune("stability",11*x.stable33-7*x.detail33);
    tune("variation",13*(x.detail33-.5));
    tune("brightness",9*(x.balance33-.5)-6*(x.warmth33-.5));
    tune("openness",34*(x.aperture33-.5));
    tune("pressure",6*(x.feeling33-.5));
    let previous=null,air=0,length=1,emotional=0;
    const curves=new Map();
    for(const e of plan){
      if(e.p==="_"){
        if(e.ms>100){previous=null;air=0;length=1;}
        emotional*=Math.exp(-e.ms/460);
        continue;
      }
      const voiced=vowel(e.p),a=e.actor32;
      const arc=cap(e.push+e.drive*.27+e.shake*.4,-1,1);
      emotional+=.32*(arc-emotional);
      const feel=emotional*(x.feeling33-.5)*intensity;
      e.peak*=2**(.17*feel);
      e.amp*=1+.12*feel;
      e.joint=cap(e.joint+.18*(x.link33-.45),0,.65);
      if(previous){
        // Match F0 on both sides of the join. The underlying continuous
        // oscillator integrates the pitch, including while the mouth closes.
        const join=Math.sqrt(previous.end*e.hz);
        previous.end=lerp(previous.end,join,x.phase33);
        e.hz=lerp(e.hz,join,x.phase33);
        if(voiced)e.peak=lerp(e.peak,(e.hz+e.end)/2,.12*x.stable33);
      }
      air+=lerp(1,.24,x.flow33)*(e.air-air);
      e.air=lerp(e.air,air,x.flow33)*(1-.16*x.flow33);
      const goal=a.length*size*(1+feel*.025);
      length+=lerp(1,.22,x.anchor33)*(goal-length);
      a.length=length;
      a.motion*=.77+.42*x.travel33;
      a.flex*=.72+.5*x.travel33;
      e.wave30.coupling*=1.05-.46*x.sync33;
      // Compensate spring stiffness for the doubled source sample rate.
      e.wave30.spring*=.52+.31*x.sync33;
      e.shake*=.8+.5*x.detail33;
      if(voiced){
        a.amount=cap(a.amount+.18*x.sync33,0,.93);
        const source=a.pulse;
        if(!curves.has(source)){
          const pair=source.map((table,closing)=>{
            const out=new Float32Array(129);
            let sum=0;
            for(let i=1;i<128;i++){
              const phase=Math.PI*i/128;
              const harmonic=(x.overtone33-.5)*.24*Math.cos(2*phase)+
                (.36*x.balance33-.15)*Math.sin(2*phase)*(closing?-1:1);
              const lobe=table[i]*(1+harmonic);
              const round=Math.sin(phase)**(1.8+.7*x.softness33);
              out[i]=lerp(lobe,round,.12+.34*x.softness33);
              sum+=out[i];
            }
            // Equal areas cancel DC despite different open and closed durations.
            for(let i=1;i<128;i++)out[i]*=70/sum;
            return out;
          });
          curves.set(source,pair);
        }
        a.pulse=curves.get(source);
      }
      previous=e;
    }
    return x;
  }
  function shape(raw,plan,x,treatment){
    const intensity=treatment==="Smooth Resonance"?1.2:treatment==="Studio Resonance"?1:.73;
    for(const e of plan){
      if(!vowel(e.p)||e.n<64)continue;
      const n=e.n,start=e.start;
      // The time-varying resonance filter follows the open and closing parts of
      // the vowel. The symmetric pass avoids a delay at consonant boundaries.
      const body=new Float32Array(n),pole=new Float32Array(n);
      const form=SpindleSpeech.form[e.p],span=Math.min(n*.27,300+x.link33*390);
      let z=raw[start],before=0,after=0;
      for(let i=0;i<n;i++){
        const t=i/(n-1),arc=Math.sin(Math.PI*t);
        const f1=lerp(form[0],form[4]??form[0],t);
        const freq=cap(1.6*f1+490+140*arc*x.travel33-460*x.warmth33,420,2150);
        pole[i]=1-Math.exp(-2*Math.PI*freq/48000);
        const y=raw[start+i];
        z+=pole[i]*(y-z);body[i]=z;before+=y*y;
      }
      for(let i=n-1;i>=0;i--){
        z+=pole[i]*(body[i]-z);
        const t=i/(n-1),y=raw[start+i];
        const decay=t*t*(1-x.decay33);
        const blend=cap(intensity*(.06+.39*x.smooth33+.21*decay+.09*(.5-x.balance33)),0,.7);
        body[i]=lerp(y,z,blend);after+=body[i]**2;
      }
      const gain=cap(Math.sqrt(before/Math.max(1e-10,after)),.85,1.32);
      for(let i=0;i<n;i++){
        const a=cap(Math.min(i,n-1-i)/span);
        raw[start+i]=cap(lerp(raw[start+i],gain*body[i],a*a*(3-2*a)),-.98,.98);
      }
    }
  }
  // Only independent takes reach this analysis. Estimate a local period
  // from waveform correlation. Never use an expected peak as the result.
  function inspect(take){
    const {pcm,plan}=take;
    take.pitchTrace33=[];
    const pitches=[],rhos=[],jitter=[],shimmer=[],continuity=[],cues=[];
    const avg=xs=>xs.length?+(xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(4):null;
    for(const e of plan){
      if(!vowel(e.p)||e.whisper>.55)continue;
      const expected=24000/Math.max(55,e.peak);
      const lo=Math.max(47,Math.floor(.68*expected)),hi=Math.min(480,Math.ceil(1.47*expected));
      const width=Math.min(960,e.n-hi-1);
      if(width<Math.max(256,expected*1.6))continue;
      let prev=0;
      for(let start=e.start+hi;start+width<=e.start+e.n;start+=480){
        const corr=lag=>{
          let xx=0,yy=0,xy=0;
          for(let j=start;j<start+width;j+=3){
            const a=pcm[j],b=pcm[j-lag];xx+=a*a;yy+=b*b;xy+=a*b;
          }
          return xy/Math.sqrt(xx*yy+1e-14);
        };
        let lag=0,rho=.48;
        for(let l=lo;l<=hi;l+=4){const r=corr(l);if(r>rho){rho=r;lag=l;}}
        if(!lag)continue;
        const candidate=lag;
        for(let l=Math.max(lo,candidate-3);l<=Math.min(hi,candidate+3);l++){
          const r=corr(l);if(r>rho){rho=r;lag=l;}
        }
        const hz=24000/lag;
        if(prev)continuity.push(Math.abs(12*Math.log2(hz/prev)));
        prev=hz;pitches.push(hz);rhos.push(rho);
        take.pitchTrace33.push({centre:start+Math.floor(width/2),hz});
        let last=0,period=0,amp=0;
        for(let j=start;j+lag<=start+width;j+=lag){
          let peak=j;
          for(let k=j+1;k<j+lag;k++)if(pcm[k]>pcm[peak])peak=k;
          const cycle=peak-last,level=pcm[peak];
          if(last&&Math.abs(cycle-lag)<.18*lag&&level>.003){
            if(period){
              jitter.push(200*Math.abs(period-cycle)/(period+cycle));
              shimmer.push(200*Math.abs(amp-level)/(amp+level));
            }
            period=cycle;amp=level;
          }else period=0;
          last=peak;
        }
        if(rho<.75&&cues.length<32)cues.push({time:+(start/24000).toFixed(3),phone:e.p,word:e.word+1});
      }
    }
    const rho=avg(rhos);
    return {frames:rhos.length,measuredHz:avg(pitches),periodicity:rho,jitterPct:avg(jitter),shimmerPct:avg(shimmer),
      harmonicStepSt:avg(continuity),hnrDb:rho===null?null:+(10*Math.log10(rho/Math.max(.00001,1-rho))).toFixed(2),cues};
  }
  globalThis.SpindleHarmonics=Object.freeze({treatments,extra,direct,shape,inspect,calibration});
})();
