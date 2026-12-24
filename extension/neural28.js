// Independent neural controller. Rebuildable checkpoints, no model file parser, recordings or network.
(()=>{
  "use strict";
  const natural=globalThis.SpindleNatural,{rate,names}=natural;
  const extra={
    refine:["Neural refinement",74,"Original","Full"],
    robotic:["Robotic suppression",62,"Minimal","Strong"],
    harmonic:["Harmonic smoothing",52,"Raw","Polished"],
    resonance:["Resonance depth",50,"Shallow","Full"],
    softness:["Vocal softness",55,"Hard","Soft"],
    consonant:["Consonant clarity",56,"Soft","Crisp"],
    vowels:["Vowel richness",57,"Thin","Rounded"],
    transition:["Transition smoothing",66,"Distinct","Flowing"],
    breathing:["Breath realism",48,"Minimal","Detailed"],
    emotion:["Emotional subtlety",47,"Overt","Subtle"],
    organic:["Organic variation",53,"Consistent","Varied"],
    comfort:["Narration comfort",58,"Bright","Relaxed"]
  };
  const labels=Object.keys(extra),controls={...natural.controls,...Object.fromEntries(labels.map(k=>[k,extra[k][0]]))};
  const cap=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const seed=284713;
  function rng(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);}
  function voice(name=names[0],values={}){
    if(!values||typeof values!=="object"||Array.isArray(values)||Object.keys(values).some(k=>!Object.hasOwn(controls,k)))throw Error("Unexpected voice setting.");
    const v=natural.voice(name,Object.fromEntries(Object.entries(values).filter(([k])=>!labels.includes(k))));
    for(const k of labels){
      v[k]=Object.hasOwn(values,k)?values[k]:extra[k][1];
      if(!Number.isInteger(v[k])||v[k]<0||v[k]>100)throw Error("Invalid enhancement level.");
    }
    return v;
  }
  const original=v=>Object.fromEntries(Object.keys(natural.controls).map(k=>[k,v[k]]));
  function checked(n){
    if(!Number.isInteger(n)||n<1||n>32)throw Error("Invalid training checkpoint.");
    return n;
  }
  function design(d){
    if(d?.format!=="Spindle numerical design 2.8"){
      const old=natural.design(d);
      return {...old,values:voice(old.voice,old.values),epochs:current};
    }
    if(Object.keys(d).sort().join()!=="direction,epochs,format,values,voice"||Object.keys(d.values).length!==52||!names.includes(d.voice))
      throw Error("Expected a 52-control numerical design.");
    return {voice:d.voice,values:voice(d.voice,d.values),epochs:checked(d.epochs),direction:natural.direction(d.direction)};
  }
  const vowel=p=>SpindleEnglish.vowels.includes(p);
  const hiss=p=>Object.hasOwn(SpindleSpeech.hiss,p);
  const stop=p=>["B","D","G","K","P","T","JH","CH"].includes(p);
  function features(plan,i,v){
    const e=plan[i],a=plan[i-1],b=plan[i+1],p=e.p;
    return [1,+vowel(p),+hiss(p),+stop(p),+vowel(a?.p),+vowel(b?.p),+(a?.p==="_"||!a),+(b?.p==="_"||!b),
      cap((e.peak-e.hz)/30,-1,1),cap((e.end-e.hz)/50,-1,1),cap((e.ms-100)/100,-1,1),e.push,
      (v.pitch-50)/50,(v.pace-50)/50,cap(e.air),cap((e.amp-1)*3,-1,1)];
  }
  // Original targets for joint articulation, envelope, pitch, duration, air and brightness.
  // These are authored synthesis objectives, never inferred from reference voices.
  function target(x){
    const [,v,h,s,a,b,on,end,stress,bend,length,push,pitch,pace,air,accent]=x;
    return [.16+.38*(a+b)/2+.22*v-.21*s-.13*on,
      .12*accent+.16*v-.29*h+.25*s-.12*push-.08*end,
      .27*stress+.23*accent-.14*bend+.18*on-.18*end+.21*push,
      .18*end+.22*v*stress-.18*length+.15*s-.09*pace-.11*h,
      .12+.3*air+.19*end+.1*v-.1*push,
      .23*h-.26*s+.12*pitch+.19*v-.19*air+.12*push];
  }
  const lines=[
    "A small boat moves under the bridge.","Is the water cold today?","Her eyes were bright.","The wind came through the door.",
    "The old clock stood still.","She turned the last page.","I thought YOU were gone.","It was a quiet night.",
    "Can you hear the river?","He spoke softly.","Rain fell on the path.","They took the early train.",
    "We are almost home!","Two birds fly over the trees.","What did you say?","At last we are safe.",
    "The light faded slowly.","I held my breath.","Will you stay for tea?","The sky is clear tonight."
  ];
  const recipe="Original English plans 28.1";
  let corpus,current=4;
  function data(){
    if(corpus)return corpus;
    const random=rng(seed),train=[],test=[],moods=Object.keys(natural.moods);
    const index=n=>Math.floor(random()*n);
    // Final four sentences are held out across every preset, speed and emotion.
    for(let i=0;i<2560;i++){
      const sentence=i%20,v=natural.voice(names[(i+Math.floor(i/20))%4],{pitch:index(101),pace:index(101),flow:index(101),
        depth:index(101),restraint:index(101),intonation:index(101),emphasis:index(101),diction:index(101)});
      const opts=natural.direction({lead:moods[index(moods.length)],shade:moods[index(moods.length)],blend:index(101)});
      const {plan}=natural.score(natural.parse(lines[sentence]),v,opts,.8+.45*random());
      const eligible=plan.map((e,j)=>e.p==="_"?-1:j).filter(j=>j>=0);
      for(let j=0;j<4;j++){
        const x=features(plan,eligible[index(eligible.length)],v);
        (sentence<16?train:test).push({x,y:target(x)});
      }
    }
    return corpus={train,test};
  }
  const I=16,H=18,O=6;
  // Same deterministic optimizer for separate, versioned training recipes.
  function makeTrainer(data,I,H,O,seed){
    let cache;
    function initialise(){
      const random=rng(seed+1),matrix=n=>Float64Array.from({length:n},()=>.48*(random()-.5));
      return {a:matrix(I*H),b:matrix(H*O),epochs:0,h:new Float64Array(H),y:new Float64Array(O)};
    }
    function predict(net,x){
      const {a,b,h,y}=net;
      for(let j=0;j<H;j++){
        let sum=0;for(let k=0;k<I;k++)sum+=x[k]*a[j*I+k];
        h[j]=Math.tanh(sum);
      }
      for(let j=0;j<O;j++){
        let sum=0;for(let k=0;k<H;k++)sum+=h[k]*b[j*H+k];
        y[j]=sum;
      }
      return y;
    }
    function epoch(net){
      const {train}=data(),{a,b,h}=net,lr=.011/(1+net.epochs*.13);
      const delta=new Float64Array(H);
      for(let row=0;row<train.length;row++){
        const {x,y}=train[(row*127+net.epochs*31)%train.length],output=predict(net,x);
        delta.fill(0);
        for(let j=0;j<O;j++){
          const err=lr*(y[j]-output[j]);
          for(let k=0;k<H;k++){
            delta[k]+=err*b[j*H+k];
            b[j*H+k]+=err*h[k];
          }
        }
        for(let j=0;j<H;j++){
          const grad=delta[j]*(1-h[j]*h[j]);
          for(let k=0;k<I;k++)a[j*I+k]+=grad*x[k];
        }
      }
      net.epochs++;
    }
    function loss(net){
      const {test}=data();let sum=0;
      for(const {x,y} of test){
        const predicted=predict(net,x);
        for(let i=0;i<O;i++)sum+=(predicted[i]-y[i])**2;
      }
      return sum/(test.length*O);
    }
    function train(epochs){
      checked(epochs);
      if(!cache||cache.epochs>epochs)cache=initialise();
      while(cache.epochs<epochs)epoch(cache);
      return cache;
    }
    async function provenance(n){
      const net=train(n),digest=globalThis.SpindleWave.digest;
      const weights=new Float64Array([...net.a,...net.b]);
      const {train:examples,test}=data();
      const bytes=rows=>new Float64Array(rows.flatMap(r=>[...r.x,...r.y]));
      const [training,validation,parameters]=await Promise.all([bytes(examples),bytes(test),weights].map(digest));
      return {seed,layers:[I,H,O],epochs:n,sha256:{training,validation,parameters},encoding:"Float64 little-endian, row order, inputs then targets"};
    }
    return {train,loss,initialise,predict,provenance,clear:()=>{cache=null;}};
  }
  const trainer=makeTrainer(data,I,H,O,seed);
  const {train,loss,initialise,predict}=trainer;
  function report(n=current){
    const net=train(n);
    return {recipe,seed,plans:2560,trainingFrames:data().train.length,validationFrames:data().test.length,
      heldOutSentences:4,layers:[I,H,O],epochs:n,error:loss(net),initialError:loss(initialise())};
  }
  const set=n=>{current=checked(n);};
  function steer(score,v,strength,net){
    const {plan,phrases}=score;
    const changes=plan.map((e,i)=>e.p==="_"?null:Array.from(predict(net,features(plan,i,v)),a=>cap(a,-1,1)));
    const random=rng(seed+plan.length);
    let offset=0,previous;
    const starts=new Map(phrases.map(q=>[q.start,q]));
    for(const [i,e] of plan.entries()){
      if(starts.has(e.start))starts.get(e.start).start=offset;
      e.start=offset;
      const noise=random()-.5;
      if(e.p==="_"){
        if(e.kind){
          e.level*=1+strength*(v.breathing*.017-.85);
          e.ms*=1+strength*noise*v.breathing*.004;
        }else e.ms*=1+strength*(v.comfort*.001+noise*v.organic*.003);
        previous=null;
      }else{
        const [join,level,accent,stretch,air,colour]=changes[i],isV=vowel(e.p);
        const calm=v.emotion*.01;
        const factor=1+strength*(accent*(.26-.19*calm)+noise*v.organic*.00091);
        if(previous)e.hz+=(previous.end-e.hz)*cap(join*v.transition*.014)*strength;
        e.peak=cap(e.peak*factor,58,440);
        e.end=cap(e.end*(1+strength*accent*.04),58,440);
        e.ms*=1+strength*(stretch*.4+noise*.0013*v.organic+(v.comfort-50)*.0016);
        e.amp*=1+strength*(level*.28+(isV?(v.vowels-50)*.002:(v.consonant-50)*.004));
        e.air=cap(e.air+air*strength*v.breathing*.004,-.07,.8);
        e.push*=1-strength*calm*.28;
        e.tired=cap(e.tired+strength*air*.032);
        e.neuralColour=colour;
        previous=e;
      }
      e.n=Math.max(1,Math.round(e.ms*rate/1000));offset+=e.n;
    }
    if(offset>360*rate)throw Error("Split audio longer than six minutes.");
    for(const [i,p] of phrases.entries())p.end=phrases[i+1]?.start??offset;
    score.frames=offset;
  }
  // Adaptive low, presence and high bands. Preserve timing and the speaker's basic pitch.
  function shape(pcm,plan,v,amount){
    let bass=0,high=0,body=0,smooth=0,last=0;
    for(const e of plan){
      const isV=vowel(e.p),noisy=hiss(e.p),colour=e.neuralColour||0;
      const tilt=amount*(.002*v.harmonic+.0028*v.softness+.0018*v.comfort+.13*colour-(noisy?v.consonant*.003:0));
      const warmth=amount*(.004*(v.resonance-35)+(isV?.0027*(v.vowels-35):0));
      for(let j=e.start;j<e.start+e.n;j++){
        const x=pcm[j];bass+=.084*(x-bass);body+=.29*(x-body);high+=.69*(x-high);
        smooth+=.017*(tilt-smooth);
        const signal=x+warmth*bass-smooth*(x-high)-amount*v.robotic*.0022*(high-body);
        last+=.78*(signal-last);
        pcm[j]=.97*Math.tanh((signal+.12*(last-signal)*amount)*1.06);
      }
    }
  }
  function critic(pcm,plan,m){
    const spans=plan.filter(e=>e.p!=="_");
    let harsh=0,energy=0,repeat=0,joins=0;
    for(let i=1;i<pcm.length;i++){harsh+=(pcm[i]-pcm[i-1])**2;energy+=pcm[i]**2;}
    for(let i=1;i<spans.length;i++){
      if(Math.abs(spans[i].ms-spans[i-1].ms)<2)repeat++;
      if(spans[i-1].start+spans[i-1].n===spans[i].start&&Math.abs(pcm[spans[i].start]-pcm[spans[i].start-1])>.19)joins++;
    }
    m.edgeRatio=+(harsh/Math.max(1e-9,energy)).toFixed(3);
    m.evenTiming=Math.round(100*repeat/Math.max(1,spans.length-1));m.hardJoins=joins;
    if(m.edgeRatio>.24)m.warnings.push("Check sibilants. Increase harmonic smoothing.");
    if(joins>2)m.warnings.push("Listen for sharp joins. Raise transition smoothing.");
    if(m.evenTiming>19&&spans.length>18)m.warnings.push("Try more organic variation.");
  }
  function render(text,name=names[0],settings={},rules="",speed=1,options={},epochs=current){
    const values=voice(name,settings),d=natural.direction(options),v=original(values),amount=values.refine*.01;
    checked(epochs);
    if(!amount){
      const r=natural.render(text,name,v,rules,speed,d);
      critic(r.pcm,r.plan,r.metrics);return {...r,values};
    }
    const items=natural.parse(text,rules);
    const adjust=(key,by)=>v[key]=cap(v[key]+amount*by,0,100);
    adjust("flow",(values.transition-35)*.45);adjust("diction",(values.consonant-50)*.28);
    adjust("variation",(values.organic-30)*.55);adjust("micro",values.robotic*.26);
    adjust("richness",(values.vowels-30)*.34);adjust("warmth",(values.resonance-45)*.45);
    adjust("gentleness",(values.softness-40)*.48);adjust("restraint",(values.emotion-45)*.32);
    adjust("stability",-values.robotic*.14);adjust("breath",values.breathing*.09);
    const score=natural.score(items,v,d,speed);
    steer(score,values,amount,train(epochs));
    const pcm=natural.synth(score,v),{plan,phrases}=score;
    shape(pcm,plan,values,amount);
    const metrics=natural.analyze(pcm,plan,items);
    const hz=plan.filter(e=>e.p!=="_").flatMap(e=>[e.hz,e.peak,e.end]);
    metrics.plannedHz=hz.length?[Math.round(Math.min(...hz)),Math.round(Math.max(...hz))]:[];
    metrics.breaths=plan.filter(e=>["inhale","exhale","sigh","catch"].includes(e.kind)).length;
    critic(pcm,plan,metrics);
    return {items,values,plan,phrases,pcm,metrics,direction:d};
  }
  globalThis.SpindleNeural=Object.freeze({...natural,controls,extra:{...natural.extra,...extra},labels,
    makeTrainer,provenance:trainer.provenance,shape,critic,
    refinePlan:(score,v,strength,n)=>steer(score,v,strength,train(n)),
    voice,design,render,report,set,epochs:()=>current,release:()=>{trainer.clear();corpus=null;current=4;}});
})();
