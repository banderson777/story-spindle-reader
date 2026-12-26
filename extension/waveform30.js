// Independent hybrid waveform synthesis. No model loader, microphone, storage or network.
(()=>{
  "use strict";
  // Each version has its own trainer and checkpoint. Share the signal path.
  function create(restoration){
    const base=SpindleVoice29,{names,rate}=base;
    const cap=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
    const extra={
      waveform:["Neural waveform strength",65,"Mathematical","Full neural"],
      purity:["Harmonic purity",57,"Textured","Pure"],
      spectral:["Spectral smoothness",54,"Raw","Polished"],
      density:["Vocal density",49,"Thin","Full-bodied"],
      continuity:["Resonance continuity",64,"Distinct","Seamless"],
      drift:["Micro-pitch variation",41,"Steady","Organic"],
      excitation:["Vocal excitation",48,"Soft","Powerful"],
      transparency:["Acoustic transparency",55,"Dark","Clear"],
      attack:["Consonant attack",50,"Gentle","Precise"],
      deess:["Sibilance suppression",51,"Natural","Strong"],
      sustain:["Vowel sustain",48,"Short","Extended"],
      airMix:["Breath integration",52,"Separate","Blended"],
      texture:["Emotional texture",55,"Restrained","Rich"],
      momentum:["Expressive momentum",56,"Measured","Dynamic"],
      identity:["Identity preservation",78,"Flexible","Consistent"],
      suppress:["Artifact suppression",61,"Minimal","Maximum"]
    };
    const labels=Object.keys(extra);
    const controls={...base.controls,...Object.fromEntries(labels.map(k=>[k,extra[k][0]]))};
    const modes=["Classic","Natural","Neural","Neural Master"];
    const format="Spindle numerical design "+(restoration?"3.1":"3.0");
    const subset=(v,keys=base.controls)=>Object.fromEntries(Object.keys(keys).filter(k=>Object.hasOwn(v,k)).map(k=>[k,v[k]]));
    let current=4;
    function checked(n){
      if(!Number.isInteger(n)||n<4||n>32)throw Error("Invalid checkpoint.");
      return n;
    }
    function voice(name="Reed",settings={}){
      if(!settings||typeof settings!=="object"||Array.isArray(settings)||Object.keys(settings).some(k=>!Object.hasOwn(controls,k)))
        throw Error("Use independent numerical controls only.");
      const v=base.voice(name,subset(settings));
      for(const k of labels){
        const x=Object.hasOwn(settings,k)?settings[k]:extra[k][1];
        if(!Number.isInteger(x)||x<0||x>100)throw Error("Invalid "+controls[k]+".");
        v[k]=x;
      }
      return v;
    }
    function direction(input={}){
      if(!input||typeof input!=="object"||Array.isArray(input))throw Error("Invalid direction.");
      const {mode="Neural",...options}=input;
      if(!modes.includes(mode))throw Error("Unknown synthesis mode.");
      if(restoration){
        const {treatment="Clean",...old}=options;
        if(!restoration.treatments.includes(treatment))throw Error("Unknown acoustic treatment.");
        return {...base.direction(old),mode,treatment};
      }
      return {...base.direction(options),mode};
    }
    function design(d){
      if(d?.format!==format){
        if(restoration){
          const old=SpindleWaveform.design(d);
          return {...old,format,direction:direction({...old.direction,treatment:"Original"})};
        }
        const old=base.design(d);
        return {format,voice:old.voice,values:voice(old.voice,old.values),direction:direction(old.direction),epochs:Math.max(4,old.epochs)};
      }
      if(Object.keys(d).sort().join()!=="direction,epochs,format,values,voice"||!names.includes(d.voice)||
          Object.keys(d.values).length!==84||!modes.includes(d.direction?.mode)||
          (restoration&&!restoration.treatments.includes(d.direction.treatment)))throw Error("Expected a "+format+".");
      return {format,voice:d.voice,values:voice(d.voice,d.values),direction:direction(d.direction),epochs:checked(d.epochs)};
    }
    function previous(s){
      const {mode,treatment,...direction}=s.direction;
      return {...s,direction,values:subset(s.values)};
    }
    const seed=restoration?310781:300781,I=12,H=16,O=4;
    const exercises=Object.freeze(restoration?["Soft steps fell.","She saw six fish.","That path is safe.","Five swift birds.",
      "Stop at the gate!","These waves fade.","Turn the page.","Fresh snow fell."]:["Wait for me.","The sea is still.","Can we go?","Soft rain fell.",
      "Look up!","A bird flew by.","The path is clear.","Is it safe?"]);
    const recipe=Object.freeze({id:restoration?"waveform-31.1":"waveform-30.1",seed,layers:[I,H,O],rate,exercises,
      source:restoration?"Independent 3.1 clean excitation with learned corrections disabled":"Independent 2.9 physical simulation with learned corrections disabled",
      noise:restoration?"Seeded hiss, interference, grain, impulses and onset bursts. Alternate windows emphasize consonants.":"Seeded hiss, narrow interference, alternating grain and isolated impulses",
      split:"First six lines for training, last two for validation across all twelve presets",
      windowsPerReading:128,inputs:"12 centre-minus-neighbour differences at 6x amplitude",targets:"4 residuals against centre samples at 2x amplitude",
      externalWeights:0,humanRecordings:0,manuscriptTraining:false,benchmarkTraining:false});
    // Closed recipe. Both sides are synthesized in memory. No runtime text or audio argument.
    let corpus;
    function data(){
      if(corpus)return corpus;
      let state=seed;
      const rand=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296;
      const train=[],test=[],moods=Object.keys(base.moods);
      for(const [line,text] of exercises.entries())for(const name of names){
        const v={refine:0};
        for(const k of ["pitch","pace","closure","openness","gravel","energy","pressure","stretch","flow","rounding","breath"])
          v[k]=Math.floor(rand()*85);
        const {score,v:physical}=base.prepare(text,name,v,"",.85+rand()*.4,{lead:moods[Math.floor(rand()*moods.length)]},4);
        const clean=base.synth(score,physical,restoration?1:0);
        const sounds=score.plan.filter(e=>e.p!=="_");
        const consonants=restoration?sounds.filter(e=>SpindleSpeech.hiss[e.p]):[];
        for(let j=0;j<recipe.windowsPerReading;j++){
          const focus=j%2&&consonants.length, pool=focus?consonants:sounds;
          const e=pool[Math.floor(rand()*pool.length)];
          const start=cap(e.start+Math.floor((focus&&j%4===1?Math.min(180,e.n):e.n)*rand())-6,0,clean.length-I);
          const intensity=rand(),phase=rand()*6.28,f=.1+2.9*rand(),pop=Math.floor(rand()*115);
          const x=[],y=[];
          for(let k=0;k<I;k++){
            const sample=clean[start+k]*2;
            const defect=.075*(rand()-.5)+.022*Math.sin(phase+k*f)+(k===pop?.29:0)+.01*(k%2?1:-1);
            const burst=focus&&j%4===1?.08*(rand()-.5)*Math.exp(-k/6):0;
            x.push(sample+intensity*(defect+burst));
            if(k>=4&&k<8)y.push(sample-x[k]);
          }
          // Remove local slope so the net learns residual texture rather than loudness.
          const features=x.map((p,k)=>k&&k<I-1?3*(p-.5*(x[k-1]+x[k+1])):0);
          (line<6?train:test).push({x:features,y});
        }
      }
      return corpus={train,test};
    }
    const trainer=SpindleNeural.makeTrainer(data,I,H,O,seed);
    function report(n=current){
      const trained=trainer.train(checked(n)),rows=data().test;
      let noisy=0;
      for(const {y} of rows)for(let j=0;j<O;j++)noisy+=y[j]**2;
      return {...recipe,epochs:n,trainingFrames:data().train.length,validationFrames:rows.length,
        error:trainer.loss(trained),initialError:trainer.loss(trainer.initialise()),unprocessedError:noisy/(rows.length*O)};
    }
    async function provenance(n=current){
      const summary=report(n);
      const [model,foundation,recipeSha256]=await Promise.all([trainer.provenance(n),base.provenance(n),SpindleWave.digest(JSON.stringify(recipe))]);
      return {...summary,...model,recipeSha256,foundation};
    }

    // Each frame predicts four additive PCM corrections. Two-sample hops overlap pairs
    // of estimates to avoid audible block boundaries.
    function cpu(pcm,net){
      const out=pcm.slice(),x=new Float64Array(I);
      for(let i=-2;i<pcm.length;i+=2){
        for(let k=1;k<I-1;k++){
          const j=i+k-4;
          x[k]=6*((pcm[j]||0)-.5*((pcm[j-1]||0)+(pcm[j+1]||0)));
        }
        const y=trainer.predict(net,x);
        for(let k=0;k<O;k++)if(i+k>=0&&i+k<out.length)out[i+k]+=.25*y[k];
      }
      return out;
    }
    const gpuCode=`
      @group(0) @binding(0) var<storage,read> signal:array<f32>;
      @group(0) @binding(1) var<storage,read> weights:array<f32>;
      @group(0) @binding(2) var<storage,read_write> result:array<f32>;
      fn readSample(i:i32)->f32{
        if(i<0 || i>=i32(arrayLength(&signal))){return 0.0;}
        return signal[u32(i)];
      }
      @compute @workgroup_size(64)
      fn main(@builtin(global_invocation_id) id:vec3<u32>){
        let offset=id.x*2u;
        if(offset>=arrayLength(&signal)){return;}
        var pair=vec2<f32>(0.0);
        for(var hop=0u;hop<2u;hop++){
          for(var j=0u;j<16u;j++){
            var dotProduct=0.0;
            for(var k=1u;k<11u;k++){
              let pos=i32(offset+k)-4-i32(hop*2u);
              let high=readSample(pos)-.5*(readSample(pos-1)+readSample(pos+1));
              dotProduct+=6.0*high*weights[j*12u+k];
            }
            let index=192u+hop*32u+j;
            pair+=tanh(dotProduct)*vec2<f32>(weights[index],weights[index+16u]);
          }
        }
        result[offset]=signal[offset]+pair.x*.25;
        if(offset+1u<arrayLength(&signal)){result[offset+1u]=signal[offset+1u]+pair.y*.25;}
      }`;
    let gpu;
    async function pipeline(){
      const adapter=await globalThis.navigator?.gpu?.requestAdapter();
      if(!adapter)throw Error("No local WebGPU adapter");
      const device=await adapter.requestDevice();
      device.lost.then(()=>{gpu=null;});
      const module=device.createShaderModule({code:gpuCode});
      const program=await device.createComputePipelineAsync({layout:"auto",compute:{module,entryPoint:"main"}});
      return {device,program};
    }
    async function accelerated(pcm,net){
      const {device,program}=await(gpu??=pipeline());
      const allocated=[],U=GPUBufferUsage;
      const buffer=(size,usage)=>{
        const b=device.createBuffer({size,usage});allocated.push(b);return b;
      };
      try{
        const bytes=pcm.byteLength,params=new Float32Array([...net.a,...net.b]);
        const input=buffer(bytes,U.STORAGE|U.COPY_DST),weights=buffer(params.byteLength,U.STORAGE|U.COPY_DST);
        const target=buffer(bytes,U.STORAGE|U.COPY_SRC),read=buffer(bytes,U.MAP_READ|U.COPY_DST);
        device.queue.writeBuffer(input,0,pcm);device.queue.writeBuffer(weights,0,params);
        const group=device.createBindGroup({layout:program.getBindGroupLayout(0),
          entries:[input,weights,target].map((buffer,binding)=>({binding,resource:{buffer}}))});
        const cmd=device.createCommandEncoder(),pass=cmd.beginComputePass();
        pass.setPipeline(program);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(pcm.length/128));pass.end();
        cmd.copyBufferToBuffer(target,0,read,0,bytes);device.queue.submit([cmd.finish()]);
        await read.mapAsync(GPUMapMode.READ);
        const result=new Float32Array(read.getMappedRange().slice(0));read.unmap();
        // Validate a portion of each GPU run against the reference implementation.
        const probe=cpu(pcm.subarray(0,2056),net);
        if(!result.every(Number.isFinite)||probe.subarray(0,2048).some((v,i)=>Math.abs(result[i]-v)>.0001))
          throw Error("Local GPU parity check failed");
        return result;
      }finally{for(const b of allocated)b.destroy();}
    }


    const isV=p=>SpindleEnglish.vowels.includes(p);
    const isH=p=>!!SpindleSpeech.hiss[p];
    function perform(score,v){
      const {plan,phrases}=score;
      const starts=new Map(phrases.map(p=>[p.start,p]));
      const lock=v.identity/100,express=v.texture/100,tempo=v.momentum/100;
      let frames=0,phrase,feeling=0,prev,drift=0;
      for(const [i,e] of plan.entries()){
        if(starts.has(e.start)){phrase=starts.get(e.start);phrase.start=frames;}
        e.start=frames;
        if(e.p==="_"){
          if(e.kind)e.level*=.67+.0066*v.airMix;
          if(!e.kind)feeling*=Math.exp(-e.ms/(180+tempo*610));
          prev=null;
        }else{
          const voiced=isV(e.p),focus=phrase.focus===e.word;
          const mood=cap(e.push+e.air*.33+(focus?.18:.02),-.75,.85);
          feeling+=(mood-feeling)*(.14+.62*tempo);
          const motion=.4*Math.sin(i*.61)+.6*Math.sin(i*.247+feeling);
          drift+=(motion-drift)*.35;
          const semitones=(drift*v.drift*.011+feeling*express*1.7)*(1-.63*lock);
          const delta=2**(semitones/12);
          e.hz*=delta;e.end*=delta;
          e.peak*=delta*(1+.045*feeling*express);
          if(prev){
            e.hz+=(prev.end-e.hz)*v.continuity*.004;
          }
          e.joint+=.002*(v.continuity-50);
          e.air=cap(e.air+.00065*(v.airMix-50)+.045*express*Math.abs(feeling),-.06,.8);
          e.drive+=.24*feeling*express+.004*(v.excitation-50);
          e.ms*=cap(1+(voiced?(v.sustain-50)*.0026:0)-.11*tempo*feeling,.7,1.4);
          e.amp*=1+.11*feeling*express+(voiced?0:.0022*(v.attack-50));
          e.wave30={mobility:1.25-.87*lock,spring:.27+.003*v.excitation,
            coupling:.13+.003*v.purity,force:.84+.0032*v.excitation};
          e.identityDelta=semitones;
          prev=e;
        }
        e.n=Math.max(1,Math.round(e.ms*rate/1000));frames+=e.n;
        if(frames>rate*360)throw Error("Split passages longer than six minutes.");
      }
      score.frames=frames;
      for(const [i,q] of phrases.entries())q.end=phrases[i+1]?.start??frames;
    }
    function prepare(text,name="Reed",settings={},rules="",speed=1,options={},epochs=current,actor){
      const values=voice(name,settings),d=direction(options),{mode,treatment,...legacy}=d;
      const old=subset(values);
      checked(epochs);
      if(mode==="Classic"){
        const r=SpindleSpeech.render(text,base.profile(name)[0],subset(values,SpindleSpeech.controls),rules,speed);
        return {done:{...r,values,direction:d,phrases:[],metrics:{...r.metrics,plannedHz:[],breaths:0,mode,backend:"CPU"}}};
      }
      if(mode==="Natural"&&!restoration){
        const r=base.render(text,name,old,rules,speed,legacy,epochs);
        return {done:{...r,values,direction:d,metrics:{...r.metrics,mode,backend:"CPU"}}};
      }
      const {score,v,items,strength}=base.prepare(text,name,old,rules,speed,legacy,epochs,actor?.performance);
      if(mode!=="Natural")perform(score,values);
      if(actor)actor.direct(score,v,items);
      const pcm=actor?actor.synthesize(score,v):restoration?restoration.synth(score,v,treatment):base.synth(score,v);
      if(strength)base.shape(pcm,score.plan,v,strength);
      if(mode==="Natural")return {done:{pcm,items,values,direction:d,plan:score.plan,phrases:score.phrases,
        metrics:{...base.review(pcm,score.plan,items,score.phrases),mode,backend:"CPU"}}};
      return {pcm,score,items,values,direction:d,epochs};
    }
    function refine(state,prediction,second,backend){
      const {pcm,score,items,values:v,direction}=state,{plan,phrases}=score;
      const out=new Float32Array(pcm.length);
      let body=0,slow=0,last=0,colour=0,amount=0,sharp=0,repaired=0,removed=0,total=0,peakShift=0;
      for(const e of plan){
        const quiet=e.p==="_"&&!e.kind,voiced=isV(e.p),hiss=isH(e.p);
        const influence=v.waveform*.01*(1-.0028*v.identity)*(voiced?1:hiss?.21:e.kind?.36:.65);
        peakShift=Math.max(peakShift,Math.abs(e.identityDelta||0));
        if(quiet){last=body=slow=sharp=amount=colour=0;continue;}
        for(let j=e.start;j<e.start+e.n;j++){
          const x=pcm[j],edge=Math.abs(x-last);last=x;
          sharp+=.046*(edge-sharp);
          const anomaly=cap((edge-.021)*7+(sharp-.015)*5);
          // Neural Master evaluates a second reconstruction. Replace only
          // unstable regions when its local curvature is lower.
          let y=prediction[j];
          if(second&&anomaly>0&&!hiss&&j>0&&j+1<pcm.length){
            const curvature=z=>Math.abs(z[j-1]-2*z[j]+z[j+1]);
            if(curvature(second)<curvature(prediction)){
              y+=anomaly*.007*v.suppress*(second[j]-y);repaired++;
            }
          }
          amount+=.024*(influence-amount);
          const correction=cap(y-x,-.12,.12);
          const signal=x+amount*correction;
          slow+=.098*(signal-slow);
          body+=.48*(signal-body);
          const air=signal-body;
          const attenuation=.0024*v.spectral+.0017*v.purity+(hiss?.005*v.deess:0)+.004*v.suppress*anomaly;
          colour+=.034*(attenuation-colour);
          const start=hiss||!voiced?Math.exp(-(j-e.start)/330):0;
          const z=signal+slow*(v.density-40)*.0026+air*(.005*(v.transparency-50)-colour+.004*start*(v.attack-50));
          const sample=Math.abs(z)<.8?z:Math.sign(z)*(.8+.18*Math.tanh((Math.abs(z)-.8)/.18));
          out[j]=sample;
          total+=x*x;removed+=(x-sample)**2;
        }
      }
      const metrics=base.review(out,plan,items,phrases);
      Object.assign(metrics,{mode:direction.mode,backend,passes:v.waveform?(second?2:1):0,
        refinedSamples:repaired,signalChangePct:+(100*Math.sqrt(removed/Math.max(total,1e-12))).toFixed(2),
        identityShiftSt:+peakShift.toFixed(3)});
      return {pcm:out,items,plan,phrases,values:v,direction,metrics};
    }
    function finish(s,backend="CPU"){
      if(s.done)return s.done;
      if(!s.values.waveform)return refine(s,s.pcm,null,"CPU");
      const model=trainer.train(s.epochs),first=cpu(s.pcm,model);
      return refine(s,first,s.direction.mode==="Neural Master"?cpu(first,model):null,backend);
    }
    function cpuRender(...args){return finish(prepare(...args));}
    async function gpuRender(...args){
      const state=prepare(...args);
      if(state.done||!state.values.waveform)return finish(state);
      try{
        const model=trainer.train(state.epochs),first=await accelerated(state.pcm,model);
        const second=state.direction.mode==="Neural Master"?await accelerated(first,model):null;
        return refine(state,first,second,"WebGPU");
      }catch(error){
        gpu=null;
        const r=finish(state,"CPU fallback");
        r.metrics.warnings.push("WebGPU unavailable or failed verification. This take used the CPU.");
        console.warn("Local waveform fallback",error.message);
        return r;
      }
    }
    function renderTake(args,gpu){
      const {treatment,...old}=direction(args[5]);
      const original=treatment==="Original";
      if(original){
        args[5]=old;
        if(args[6]===undefined)args[6]=current;
      }
      const run=original?(gpu?SpindleWaveform.renderGPU:SpindleWaveform.render):(gpu?gpuRender:cpuRender);
      return gpu?run(...args).then(r=>restoration.finish(r,treatment)):restoration.finish(run(...args),treatment);
    }
    const render=restoration?(...args)=>renderTake(args,false):cpuRender;
    const renderGPU=restoration?(...args)=>renderTake(args,true):gpuRender;
    return Object.freeze({...(restoration?{treatments:restoration.treatments}:{}),...base,controls,labels,extra:{...base.extra,...extra},modes,format,
      voice,direction,design,previous,render,renderGPU,recipe,report,provenance,epochs:()=>current,
      set:n=>{current=checked(n);},release:()=>{trainer.clear();corpus=null;current=4;base.release();}});
  }
  globalThis.SpindleWaveform=create(null);
  if(globalThis.SpindleRestoration)globalThis.SpindlePurity=create(SpindleRestoration);
})();
