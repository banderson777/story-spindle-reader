// 3.2 experimental independent source/filter synthesis. The only weights are bundled.
(()=>{
  "use strict";
  function create(harmonics){
    const base=SpindlePurity,cap=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
    const extra={
      foldSoft:["Vocal fold softness",62,"Firm","Soft"],
      complexity:["Harmonic complexity",55,"Simple","Rich"],
      cavity:["Resonance depth",54,"Shallow","Deep"],
      flex:["Vocal tract flexibility",68,"Fixed","Fluid"],
      articulate:["Articulatory precision",63,"Relaxed","Precise"],
      softEdge:["Consonant softness",52,"Sharp","Gentle"],
      fluidVowel:["Vowel fluidity",62,"Distinct","Flowing"],
      breathLink:["Breath continuity",61,"Interrupted","Continuous"],
      steadyAir:["Airflow stability",67,"Variable","Steady"],
      pitchBend:["Pitch elasticity",58,"Restrained","Flexible"],
      spontaneous:["Vocal spontaneity",40,"Deliberate","Spontaneous"],
      subtle:["Emotional subtlety",61,"Overt","Understated"],
      conversational:["Conversational rhythm",55,"Formal","Conversational"],
      connection:["Phrase continuity",67,"Segmented","Connected"],
      exertion:["Vocal effort · performance",43,"Effortless","Intense"],
      polish:["Acoustic refinement",65,"Raw","Polished"]
    };
    const labels=Object.keys(harmonics?.extra||extra),version=harmonics?"3.3":"3.2",format="Spindle numerical design "+version;
    const parent=harmonics?SpindleActor32:base;
    if(harmonics)Object.assign(extra,harmonics.extra);
    const controls={...parent.controls,...Object.fromEntries(labels.map(k=>[k,extra[k][0]]))};
    const treatments=Object.freeze([...base.treatments,"Neural Natural","Neural Studio",...(harmonics?.treatments||[])]);
    const resonant=t=>!!harmonics?.treatments.includes(t);
    const advanced=t=>t==="Neural Natural"||t==="Neural Studio"||resonant(t);
    const legacy=v=>Object.fromEntries(Object.entries(v).filter(([k])=>!labels.includes(k)));
    function voice(name="Rowan",v={}){
      if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Expected numerical controls.");
      const out=parent.voice(name,legacy(v));
      for(const k of labels){
        const x=Object.hasOwn(v,k)?v[k]:extra[k][1];
        if(!Number.isInteger(x)||x<0||x>100)throw Error("Invalid "+extra[k][0]+".");
        out[k]=x;
      }
      return out;
    }
    function direction(input={}){
      if(!input||typeof input!=="object"||Array.isArray(input))throw Error("Invalid direction.");
      const {treatment=harmonics?"Natural Resonance":"Neural Natural",intent="Auto",relationship="Unspecified",delivery="Narration",...old}=input;
      if(!["Auto","Reassure","Conceal","Challenge","Confess"].includes(intent)||
         !["Unspecified","Close","Formal","Hostile"].includes(relationship)||
         !["Narration","Dialogue","Inner thought","Out of breath"].includes(delivery))throw Error("Invalid scene direction.");
      if(!treatments.includes(treatment))throw Error("Invalid acoustic treatment.");
      const d=base.direction(old);
      if(advanced(treatment)&&!d.mode.startsWith("Neural"))throw Error("Choose Neural or Neural Master for "+version+".");
      return {...d,treatment,intent,relationship,delivery};
    }
    function design(d){
      if(d?.format!==format){
        const old=parent.design(d);
        return {...old,format,values:voice(old.voice,old.values),direction:direction(old.direction)};
      }
      if(Object.keys(d).sort().join()!=="direction,epochs,format,values,voice"||!base.names.includes(d.voice)||
        Object.keys(d.values).length!==Object.keys(controls).length||!d.direction?.mode||!d.direction.treatment||
        !Number.isInteger(d.epochs)||d.epochs<4||d.epochs>32)throw Error("Expected a numerical "+version+" design.");
      return {format,voice:d.voice,values:voice(d.voice,d.values),direction:direction(d.direction),epochs:d.epochs};
    }
    const weights=harmonics?SpindleWeights33:SpindleWeights32,{report:training}=weights;
    if(training.id!==(harmonics?"independent-33.1":"independent-32.1")||training.humanRecordings||training.externalWeights||
        training.benchmarkTraining||training.manuscriptTraining)throw Error("Invalid independent model.");
    // Compile the small distilled network into contiguous rows once per page.
    function dense(params,shape){
      const layers=[];
      for(let l=1;l<shape.length;l++){
        const rows=params[(l-1)*2],bias=params[2*l-1];
        if(rows.length!==shape[l]||bias.length!==shape[l]||rows.some(r=>r.length!==shape[l-1]))throw Error("Model dimensions changed.");
        layers.push({matrix:Float32Array.from(rows.flat()),bias:Float32Array.from(bias)});
      }
      return x=>{
        for(const [l,{matrix,bias}] of layers.entries()){
          const out=new Float32Array(bias.length);
          let k=0;
          for(let j=0;j<out.length;j++){
            let y=bias[j];
            for(let a=0;a<x.length;a++)y+=x[a]*matrix[k++];
            out[j]=l===layers.length-1?y:Math.tanh(y);
          }
          x=out;
        }
        return x;
      };
    }
    const acoustic=dense(weights.acoustic,harmonics?[32,128,128,9]:[32,96,96,9]),excitation=dense(weights.excitation,harmonics?[5,48,48,1]:[5,32,32,1]);
    // Phase tables amortize neural inference. Match opening/closing area
    // and taper endpoint errors so every period is continuous and DC free.
    function pulse(pressure,softness,complexity){
      const pair=[0,1].map(close=>{
        const a=new Float32Array(129);
        let sum=0;
        for(let j=1;j<128;j++){
          const y=excitation([j/128,close,pressure,softness,complexity])[0];
          a[j]=cap(y,0,1.5)*cap(Math.min(j,128-j)/5);
          sum+=a[j];
        }
        for(let j=1;j<128;j++)a[j]*=70/Math.max(sum,1);
        return a;
      });
      return pair;
    }
    // 47-tap Blackman-windowed decimator, gain normalized at DC.
    const taps=Array.from({length:47},(_,k)=>{
      const i=k-23;
      return (i?Math.sin(Math.PI*.44*i)/(Math.PI*i):.44)*(.42-.5*Math.cos(Math.PI*k/23)+.08*Math.cos(2*Math.PI*k/23));
    });
    const gain=taps.reduce((a,b)=>a+b);
    function decimate(samples){
      const dst=new Float32Array(samples.length/2);
      for(let i=0;i<dst.length;i++){
        let sum=0;
        for(let j=0;j<47;j++)sum+=taps[j]*(samples[2*i+j-23]||0);
        dst[i]=sum/gain;
      }
      return dst;
    }
    function stripScene({intent,relationship,delivery,...old}){return old;}
    function actor(v,studio,state,d,name,performance){
      const x=Object.fromEntries(Object.keys(extra).map(k=>[k,v[k]/100]));
      const tables=new Map();
      return {
        performance,
        direct(score,physical,items){
          const {plan,phrases}=score,starts=new Map(phrases.map(q=>[q.start,q]));
          let air=0,last=0;
          const inner=d.delivery==="Inner thought",winded=d.delivery==="Out of breath";
          const intimacy=Number(inner)+Number(d.relationship==="Close")*.65;
          const guard=Number(d.intent==="Conceal")+.6*Number(d.relationship==="Formal");
          const confrontation=Number(d.intent==="Challenge")+.6*Number(d.relationship==="Hostile");
          const confession=Number(d.intent==="Confess");
          const comfort=Number(d.intent==="Reassure");
          const outlook=items.map((w,i)=>{
            const ahead=items.slice(i,i+4).map(t=>t.word).join(" ");
            if(/\b(never|not|no longer) (safe|here|home|happy)\b/.test(ahead))return -.8;
            if(/\b(safe|finally|welcome|hope|alive)\b/.test(ahead))return .6;
            if(/\b(gone|lost|afraid|please|danger)\b/.test(ahead))return -.5;
            return 0;
          });
          const feeling=SpindleContext32.walk(score,items,physical,(e,input,ctx)=>{
            const [on,top,tail,duration,energy,breath,tube,link,force]=acoustic(input);
            const vowel=SpindleEnglish.vowels.includes(e.p);
            const drift=Math.sin(e.word*1.91+ctx.progress*3.5)*x.spontaneous;
            const expression=(1.32-.73*x.subtle)*(.25+x.pitchBend*1.45)*(1-.28*guard+.19*confrontation);
            const unspoken=(d.lead==="Auto"?outlook[e.word]:0)*.35-.24*intimacy+.24*confrontation;
            const confidence=confrontation*.25-confession*ctx.progress*.44+comfort*.17;
            e.push+=.09*confidence-.06*guard;
            e.amp*=1-.09*intimacy+.07*confrontation-.04*guard;
            e.ms*=1+.055*comfort+.06*confession*ctx.focus-.042*Number(d.delivery==="Dialogue")-.064*winded;
            e.air+=.05*intimacy+.092*winded+.026*confession;
            const factor=bend=>2**(cap(expression*bend+.29*drift+.11*ctx.feeling+unspoken+confidence,-2,2)/12);
            e.hz*=factor(on);e.peak*=factor(top);e.end*=factor(tail);
            if(last)e.hz+=(last-e.hz)*x.connection*.36;
            last=e.end;
            e.ms*=cap(1+.16*duration+.075*drift+.18*(x.conversational-.5)*(e.light?-1:e.strong?.6:.18),.76,1.27);
            e.joint=cap(e.joint+.21*link+(x.flex-.5)*.19+(vowel?.24*(x.fluidVowel-.5):0),0,.6);
            e.drive+=.18*force+.38*(x.exertion-.5);
            e.amp*=cap(.99+.12*energy+.14*(x.exertion-.5)+(vowel?0:.23*(.5-x.softEdge)),.76,1.23);
            air+=((e.air+.039*breath)-air)*(1-.68*x.breathLink);
            e.air=cap(air*(1-.28*x.steadyAir),-.06,.72);
            const band=Math.round(12*cap(.46*force+.24*x.exertion+.1+e.push*.11));
            if(!tables.has(band))tables.set(band,pulse(band/12,x.foldSoft,x.complexity));
            e.actor32={pulse:tables.get(band),pressure:.86+.25*band/12,amount:.4+.36*x.polish,
              noise:1.08-.33*x.softEdge,motion:.67+.67*x.articulate,flex:x.flex,
              length:1-.052*(x.cavity-.5)+.017*tube,nasal:.001*(x.cavity-.5)};
          },state?.feeling||0);
          if(state)state.feeling=feeling;
          performance?.shape(score,items);
          let frames=0;
          for(const e of plan){
            const phrase=starts.get(e.start);
            if(phrase)phrase.start=frames;
            if(e.p==="_"&&!e.kind)e.ms*=1+.24*(.5-x.connection);
            e.start=frames;e.n=Math.max(1,Math.round(e.ms*24));frames+=e.n;
          }
          if(frames>base.rate*360)throw Error("Split passages longer than six minutes.");
          for(const [i,q] of phrases.entries())q.end=phrases[i+1]?.start??frames;
          score.frames=frames;
          if(harmonics)this.harmonics=harmonics.direct(plan,v,physical,name,d.treatment);
          performance?.clarity?.prepare(plan);
          physical.stability=cap(physical.stability+18*(x.steadyAir-.5),0,100);
          physical.precision=cap(physical.precision+22*(x.articulate-.5),0,100);
        },
        synthesize(score,physical){
          const plan=score.plan.map(e=>({...e,n:2*e.n,start:2*e.start}));
          const raw=SpindleRestoration.synth({...score,plan,frames:2*score.frames},physical,studio?"Studio Clean":"Clean",2);
          for(const [i,e] of score.plan.entries()){
            if(plan[i].regenerated)e.regenerated=true;
            delete e.actor32;
            delete e.acoustic35;
          }
          // Release loud resonant tails before unvoiced air begins. Use a
          // short raised cosine centred on the join, with no discontinuity.
          for(const [i,e] of plan.entries()){
            const stop=["P","B","K","G","T","D","CH","JH"].includes(e.p);
            if(!i||plan[i-1].p==="_"||!stop&&!["F","S","SH","TH"].includes(e.p))continue;
            const radius=Math.min(stop?480:336,Math.floor(e.n*.25),plan[i-1].n);
            let power=0;
            for(let j=1;j<=radius;j++)power+=raw[e.start-j]**2;
            const depth=stop?.86:cap((Math.sqrt(power/radius)-.06)*3,0,.38);
            for(let j=-radius;j<radius;j++)raw[e.start+j]*=1-depth*(.5+.5*Math.cos(Math.PI*j/radius));
          }
          // Shape the vowel spectrum around the low resonances with a
          // zero-phase low shelf. Preserve each vowel's energy and taper the
          // effect near joins. Leave consonant spectra and cue timing intact.
          if(performance?.clarity)performance.clarity.finish(raw,plan);
          else for(const e of plan){
            if(!SpindleEnglish.vowels.includes(e.p)||e.n<3)continue;
            const span=Math.min(480,e.n*.2),low=new Float32Array(e.n);
            let body=raw[e.start],before=0,after=0;
            const pole=.093,amount=.17+.27*x.polish+.11*x.cavity;
            for(let j=0;j<e.n;j++){
              const y=raw[e.start+j];
              before+=y*y;body+=pole*(y-body);low[j]=body;
            }
            for(let j=e.n-1;j>=0;j--){
              body+=pole*(low[j]-body);
              const y=raw[e.start+j];
              low[j]=y+amount*(body-y);
              after+=low[j]*low[j];
            }
            const balance=cap(Math.sqrt(before/Math.max(after,1e-10)),.85,1.4);
            for(let j=0;j<e.n;j++){
              const i=e.start+j,mix=cap(Math.min(j,e.n-1-j)/span);
              raw[i]=cap(raw[i]+mix*(balance*low[j]-raw[i]),-.98,.98);
            }
          }
          if(harmonics&&!performance?.clarity)harmonics.shape(raw,plan,this.harmonics,d.treatment);
          this.raw=raw;
          this.reference=decimate(raw);
          return this.reference.slice();
        }
      };
    }
    // Pitch-lag correlation describes periodicity in vowel centres. It does
    // not identify a speaker or estimate whether a performance is believable.
    function monitor({pcm,plan}){
      let corr=0,centres=0,curvature=0,power=0,quiet=0,gaps=0;
      for(const e of plan){
        if(e.p==="_"&&!e.kind){
          for(let i=e.start;i<e.start+e.n;i++){quiet+=pcm[i]**2;gaps++;}
          continue;
        }
        if(!SpindleEnglish.vowels.includes(e.p))continue;
        const lag=Math.round(24000/e.peak);
        let a=0,b=0,p=0;
        for(let i=e.start+Math.max(2,lag,Math.floor(.25*e.n));i<e.start+.75*e.n;i++){
          const y=pcm[i],prev=pcm[i-lag];
          a+=y*y;b+=prev*prev;p+=y*prev;
          curvature+=(y-2*pcm[i-1]+pcm[i-2])**2;power+=y*y;
        }
        if(a*b>1e-10){corr+=p/Math.sqrt(a*b);centres++;}
      }
      return {vowelPeriodicity:centres?+(corr/centres).toFixed(3):null,
        vowelRoughness:power?+Math.sqrt(curvature/power).toFixed(4):null,
        pauseRms:gaps?+Math.sqrt(quiet/gaps).toFixed(6):null};
    }
    const legacy32=v=>Object.fromEntries(Object.entries(v).filter(([k])=>Object.hasOwn(base.controls,k)));
    function run(gpu,text,name="Rowan",settings={},rules="",speed=1,options={},epochs=base.epochs(),state,performance){
      const v=voice(name,settings),d=direction(options),studio=d.treatment==="Neural Studio"||d.treatment==="Studio Resonance";
      if(harmonics&&!resonant(d.treatment)){
        const old=(gpu?parent.renderGPU:parent.render)(text,name,legacy(v),rules,speed,d,epochs,state);
        const inspect=r=>{r.values=v;r.metrics.monitor33=harmonics.inspect(r);return r;};
        return gpu?old.then(inspect):inspect(old);
      }
      const model=advanced(d.treatment)?actor(v,studio,state,d,name,performance):null;
      const old=stripScene(model?{...d,treatment:studio?"Studio Clean":"Clean"}:d);
      const result=(gpu?base.renderGPU:base.render)(text,name,harmonics?legacy32(legacy(v)):legacy(v),rules,speed,old,epochs,model);
      function finish(r){
        if(performance?.clarity){
          performance.clarity.release(r);
          Object.assign(r.metrics,SpindleVoice29.review(r.pcm,r.plan,r.items,r.phrases));
          r.metrics.acoustic.after=SpindleRestoration.scan(r.pcm,r.plan);
        }
        r.metrics.monitor32=monitor(r);
        if(harmonics)r.metrics.monitor33=harmonics.inspect(r);
        r.values=v;r.direction=d;r.metrics.acoustic.treatment=d.treatment;
        if(model){
          r.metrics.model32=training.id;
          r.metrics.synthesisRate=48000;
          // Apply the mastered low-band difference to the original high-rate
          // signal for direct WAV export. Reader and chapter encoders use 24 kHz.
          if(studio){
            const high=model.raw;
            for(let i=0;i<r.pcm.length;i++){
              const delta=r.pcm[i]-model.reference[i],j=Math.min(i+1,r.pcm.length-1);
              high[2*i]=cap(high[2*i]+delta,-.999,.999);
              high[2*i+1]=cap(high[2*i+1]+.5*(delta+r.pcm[j]-model.reference[j]),-.999,.999);
            }
            r.native48=high;
          }
        }
        return r;
      }
      return gpu?result.then(finish):finish(result);
    }
    const api=Object.freeze({...base,format,labels,extra:{...base.extra,...extra},controls,resonant,
      voice,direction,design,advanced,treatments,training,
      previous:s=>parent.previous({...s,direction:stripScene(s.direction),values:legacy(s.values)}),
      render:(...args)=>run(false,...args),renderGPU:(...args)=>run(true,...args),
      provenance:async n=>({...await base.provenance(n),[harmonics?"resonance33":"actor32"]:training})});
    if(harmonics&&globalThis.SpindleDirector34)globalThis.SpindlePhrasing34=SpindleDirector34.install(api,run);
    return api;
  }
  globalThis.SpindleActor32=create(null);
  if(globalThis.SpindleHarmonics)globalThis.SpindleResonance33=create(SpindleHarmonics);
})();
