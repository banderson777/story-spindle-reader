// Story Spindle 2.9. Only numerical designs, original exercises and equations.
(()=>{
  "use strict";
  const base=SpindleNeural,{rate,moods}=base;
  const cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const vowel=p=>SpindleEnglish.vowels.includes(p);
  const extra={
    closure:["Vocal fold closure",52,"Airy","Firm"],
    onset:["Vocal onset",44,"Gradual","Immediate"],
    elasticity:["Vocal fold elasticity",58,"Rigid","Flexible"],
    pressure:["Air pressure",51,"Light","Powerful"],
    openness:["Throat openness",55,"Constricted","Open"],
    tractLength:["Vocal tract length",50,"Short","Long"],
    jaw:["Jaw mobility",57,"Restrained","Dynamic"],
    tongue:["Tongue mobility",66,"Restrained","Agile"],
    rounding:["Lip rounding",46,"Spread","Rounded"],
    chest:["Chest resonance depth",54,"Shallow","Deep"],
    blending:["Articulation blending",69,"Separated","Connected"],
    reduction:["Vowel reduction",43,"Precise","Conversational"],
    stretch:["Syllable elasticity",53,"Uniform","Flexible"],
    shift:["Emotional transition",58,"Gradual","Rapid"],
    vulnerability:["Emotional vulnerability",38,"Controlled","Exposed"],
    effort:["Vocal effort",36,"Effortless","Strained"]
  };
  const labels=Object.keys(extra);
  const controls={...base.controls,...Object.fromEntries(labels.map(k=>[k,extra[k][0]]))};
  const presets={
    Rowan:["Reed","Southern British","Warm, measured British narration",
      {age:51,pitch:28,weight:66,pace:41,tractLength:57,rounding:58,warmth:72,chest:74,closure:58,pauses:60}],
    Elowen:["Fern","Southern British","Gentle British storyteller",
      {age:39,pitch:67,breath:17,flow:89,closure:36,openness:65,onset:27,effort:22,expression:73,gentleness:79}],
    Sterling:["Flint","General","Deep, assured projection",
      {age:55,pitch:16,tractLength:67,pressure:78,closure:79,projection:69,precision:82,chest:82,effort:56,gravel:8}],
    Marlowe:["Fern","General","Low, composed and resonant",
      {age:47,pitch:55,weight:57,rounding:67,openness:68,chest:69,diction:81,stability:92,pace:40,warmth:74}],
    Finn:["Reed","Irish","Bright, quick Irish-inspired phrasing",
      {age:27,pitch:44,weight:44,energy:74,casual:71,pace:64,shift:76,elasticity:82,stretch:72,brightness:64}],
    Mae:["Fern","Irish","Warm, conversational Irish-inspired phrasing",
      {age:34,pitch:69,casual:64,warmth:71,blending:79,stretch:67,openness:63,breath:18,variation:66}],
    Hudson:["Reed","American","Relaxed American conversation",
      {age:40,pitch:30,weight:61,casual:80,reduction:68,pressure:42,effort:24,pace:49,flow:87,closure:44}],
    Adelaide:["Wren","Australian","Bright Australian-inspired conversation",
      {age:28,pitch:76,brightness:71,rounding:32,tractLength:42,casual:65,stretch:63,shift:71,expression:74}]
  };
  const names=Object.freeze([...base.names,...Object.keys(presets)]);
  const profile=name=>Object.hasOwn(presets,name)?presets[name]:[name,"General","Original independent voice"];
  const subset=(v,keys)=>Object.fromEntries(Object.keys(keys).filter(k=>Object.hasOwn(v,k)).map(k=>[k,v[k]]));
  const format="Spindle numerical design 2.9";
  let current=4;
  function check(n){
    if(!Number.isInteger(n)||n<1||n>32)throw Error("Invalid training checkpoint.");
    return n;
  }
  function voice(name="Reed",settings={}){
    if(!names.includes(name)||!settings||typeof settings!=="object"||Array.isArray(settings)||
       Object.keys(settings).some(k=>!Object.hasOwn(controls,k)))throw Error("Use an independent preset and numerical settings only.");
    const [parent,,,defaults]=profile(name),merged={...defaults,...settings};
    const v=base.voice(parent,subset(merged,base.controls));
    for(const k of labels){
      const value=Object.hasOwn(merged,k)?merged[k]:extra[k][1];
      if(!Number.isInteger(value)||value<0||value>100)throw Error("Invalid "+controls[k]+".");
      v[k]=value;
    }
    return v;
  }
  function direction(input={}){
    const region=input.region===undefined?"Preset":input.region;
    if(!["Preset","General","Southern British","American","Irish","Australian"].includes(region))throw Error("Unknown pronunciation.");
    if(!input||typeof input!=="object"||Array.isArray(input))throw Error("Invalid direction.");
    return {...base.direction({...input,region:"General"}),region};
  }
  function design(d){
    if(d?.format!==format){
      const old=base.design(d);
      return {format,voice:old.voice,values:voice(old.voice,old.values),direction:direction(old.direction),epochs:old.epochs};
    }
    if(Object.keys(d).sort().join()!=="direction,epochs,format,values,voice"||Object.keys(d.values).length!==68||
       !names.includes(d.voice)||!d.direction)throw Error("Use a saved 68-control design.");
    return {format,voice:d.voice,values:voice(d.voice,d.values),direction:direction(d.direction),epochs:check(d.epochs)};
  }
  // Neutral equivalents for listening comparisons with the older engines.
  function baseline(s){
    const [parent,region]=profile(s.voice);
    const r=s.direction.region==="Preset"?region:s.direction.region;
    return {voice:parent,values:subset(s.values,base.controls),epochs:s.epochs,
      direction:{...s.direction,region:r==="Australian"?"Southern British":r==="Irish"?"General":r}};
  }
  const lexicon={
    "you're":"Y UH R","i'd":"AY D","alive":"AX L AY V",money:"M AH N IY",never:"N EH V ER",
    lost:"L AO S T",thought:"TH AO T",found:"F AW N D",finally:"F AY N AX L IY",again:"AX G EH N",
    through:"TH R UW",light:"L AY T",door:"D AO R",ocean:"OW SH AX N",quiet:"K W AY AX T",
    "couldn't":"K UH D AX N T",away:"AX W EY",storm:"S T AO R M",nothing:"N AH TH IH NG",
    believe:"B IH L IY V",suddenly:"S AH D AX N L IY",together:"T AX G EH DH ER",returned:"R IH T ER N D",
    gently:"JH EH N T L IY",answer:"AE N S ER",tomorrow:"T AX M AA R OW",remember:"R IH M EH M B ER"
  };
  function parse(text,rules=""){
    const items=base.parse(text,rules);
    for(const w of items){
      if(!w.rule&&Object.hasOwn(lexicon,w.word)){w.phones=lexicon[w.word].split(" ");w.guess=false;}
      if(/^(alive|believe|returned|together|remember|behind|forgot|return|without|between|begin)$/.test(w.word))w.stress29=1;
    }
    return items;
  }
  const weak=/^(a|of|an|and|to|for|was|can|have|the|as|than|but|from|would|could|should|were|had|some|your|that)$/;
  function planWords(items,v,region){
    for(const [i,w] of items.entries()){
      const prev=items[i-1],next=items[i+1];
      w.focus29=!!prev&&!prev.pause&&/^(never|only|really|even|instead|actually|not|but)$/.test(prev.word)&&!weak.test(w.word);
      if(w.rule)continue;
      if(!w.accent&&!w.full34&&!w.pause&&next&&weak.test(w.word)&&v.reduction>58){
        const k=w.phones.findIndex(vowel);
        if(k>=0&&!(w.word==="the"&&vowel(next.phones[0])))w.phones[k]="AX";
      }
      if(region==="Irish"){
        if(/^(this|that|there|those|then|these)$/.test(w.word)&&w.phones[0]==="DH")w.phones[0]="D";
        if(/^(last|bath|path|after|ask|past|glass)$/.test(w.word))w.phones=w.phones.map(p=>p==="AA"?"AE":p);
      }
      if(region==="Australian"){
        if(/^(dance|chance|plant|answer|glass)$/.test(w.word))w.phones=w.phones.map(p=>p==="AE"?"AA":p);
        if(/^(water|better|little|city)$/.test(w.word))w.phones=w.phones.map(p=>p==="T"?"D":p);
      }
    }
  }


  // Second network learns acoustic control targets for linked sounds.
  // Only fixed, original exercises enter this generator. No caller data.
  const exercises=[
    "A warm breeze moved the sail.","The little gate is open.","Why are we waiting?",
    "Quick, there is a light!","Do you still have the key?","I can see the blue hill.",
    "Just a quiet word, please.","The path was wet and cold.","We will go together.",
    "He put the box on the grass.","Stop! The glass is falling.","You found the boat!",
    "I was afraid, but now we are safe.","She held the red ribbon.","It is almost time.",
    "Could you come inside?","We must cross the bridge.","A soft voice called again.",
    "Look at the yellow leaves!","The sky grew dark, then bright.","Tell me where to go.",
    "Will the rain stop soon?","The light returned.","I thought I lost you!"
  ];
  const seed=290513;
  function features(plan,i,v){
    const e=plan[i],a=plan[i-1],b=plan[i+1];
    return [1,+vowel(e.p),+vowel(a?.p),+vowel(b?.p),+!!SpindleSpeech.hiss[e.p],
      +(!a||a.p==="_"),+(!b||b.p==="_"),+!!e.strong,cap(e.ms/180),
      v.pressure/100,v.closure/100,v.blending/100,v.elasticity/100,v.effort/100,
      cap((e.hz-(a?.end??e.hz))/60,-1,1),cap(.5+e.push)];
  }
  function target(x){
    const [,v,left,right,hiss,first,last,strong,duration,air,seal,blend,spring,effort,jump,push]=x;
    const connected=(left+right)*.5*blend;
    const impact=seal*(air+.45*effort)+.35*push;
    return [.12+.42*connected-.08*(first+last)-.09*hiss,
      .06+.22*impact+.08*hiss-.07*spring,
      .09*strong+.16*push+.07*first-.11*last-.09*impact,
      .12*strong+.07*last-.11*(1-duration)*connected-.04*hiss,
      -.42*jump*blend-.09*last+.09*strong+.05*v];
  }
  let corpus;
  function data(){
    if(corpus)return corpus;
    const train=[],test=[];
    let state=seed;
    const random=n=>Math.floor(n*(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<1152;i++){
      const k=i%exercises.length;
      const v=voice(names[(k+Math.floor(i/exercises.length))%names.length]);
      for(const key of [...labels,"pitch","pace","energy","expression"])v[key]=random(101);
      const {plan}=base.score(parse(exercises[k]),v,base.direction({lead:Object.keys(moods)[random(Object.keys(moods).length)]}),1);
      const indices=plan.flatMap((e,j)=>e.p==="_"?[]:[j]);
      for(let j=0;j<6;j++){
        const x=features(plan,indices[random(indices.length)],v);
        (k<20?train:test).push({x,y:target(x)});
      }
    }
    return corpus={train,test};
  }
  const net=base.makeTrainer(data,16,24,5,seed);
  function report(n=current){
    const trained=net.train(check(n));
    return {recipe:"Independent transitions 29.1",seed,plans:1152,trainingFrames:data().train.length,
      validationFrames:data().test.length,heldOutSentences:4,layers:[16,24,5],epochs:n,
      error:net.loss(trained),initialError:net.loss(net.initialise()),foundation:base.report(n)};
  }
  async function provenance(n=current){
    const summary=report(n);
    const [foundation,transitions]=await Promise.all([base.provenance(n),net.provenance(n)]);
    return {...summary,foundation:{...summary.foundation,...foundation},...transitions,
      inputs:"Original procedural plans 28.1 and 29.1. Validation uses the last four exercises of each set.",
      recordings:0,externalWeights:0,manuscriptTraining:false,benchmarkTraining:false};
  }

  // Smooth changes in intent, while keeping the selected speaker's anatomy.
  const feeling=[
    ["Fear",/^(afraid|scared|fear|terrified|danger|panic)$/],
    ["Sadness",/^(lost|gone|tears|goodbye|grief|cried)$/],
    ["Surprise",/^(alive|wow|surprise|suddenly|amazed)$/],
    ["Relief",/^(safe|finally|relief|home|found|sighed)$/],
    ["Anger",/^(angry|rage|hate|furious|shouted)$/],
    ["Affection",/^(love|dear|darling|gently)$/],
    ["Joy",/^(happy|laughed|wonderful|delighted)$/]
  ];
  function perform(score,items,v,d,region,n){
    const {plan,phrases}=score;
    const amount=v.refine/100,model=amount?net.train(n):null;
    const starts=new Map(phrases.map(q=>[q.start,q]));
    let frames=0,phrase,previous,goal,level=0,rush=0,air=0,push=0,lastWord=-1;
    const moves=plan.map((e,i)=>model&&e.p!=="_"?Array.from(net.predict(model,features(plan,i,v))):[0,0,0,0,0]);
    for(const [i,e] of plan.entries()){
      const next=starts.get(e.start);
      if(next){
        phrase=next;phrase.start=frames;goal=phrase.mood;
        phrase.arc=[goal];
      }
      e.start=frames;
      const w=items[e.word];
      if(e.p==="_"){
        if(!e.kind&&e.ms>90&&/\.{2}|—/.test(w.pause))e.ms*=1+v.vulnerability*.004;
        previous=null;
      }else{
        if(lastWord!==e.word){
          lastWord=e.word;
          if(d.lead==="Auto"&&phrase.cue?.source!=="Context"){
            const cue=feeling.find(([,re])=>re.test(w.word))?.[0];
            if(cue&&cue!==goal){
              goal=cue;phrase.arc.push(goal);
            }
          }
        }
        const [joint,damping,drive,length,bend]=moves[i];
        const target=moods[goal],origin=moods[phrase.mood];
        const sensitivity=v.vulnerability/100,transition=1-Math.exp(-e.ms/(26+(100-v.shift)*3.6));
        const intensity=v.depth*.014*(1-v.restraint*.008)*(1-d.blend/100);
        const aim=k=>(target[k]-.55*origin[k])*intensity;
        level+=(aim(0)-level)*transition;
        rush+=(aim(1)-rush)*transition;
        push+=(aim(2)-push)*transition;
        air+=(aim(3)-air)*transition;
        const light=!w.accent&&weak.test(w.word)&&phrase.focus!==e.word;
        const stress=e.strong?1:light?-.9:-.24;
        const rise=region==="Irish"?.18:region==="Australian"?.27:0;
        const affect=cap(air+Math.abs(level)*.08);
        const scale=2**((level*.56+amount*bend+rise*stress+(v.shift-50)*.002*stress)/12);
        e.hz*=scale;e.peak=cap(e.peak*scale,58,435);e.end=cap(e.end*scale,58,435);
        if(previous)e.hz+=(previous.end-e.hz)*v.blending*.005;
        e.joint=cap(joint,0,.5)*amount;
        e.damping=cap(damping,0,.48)*amount;
        e.drive=cap(drive,-.4,.4)*amount+push*.4;
        e.push+=push*.5;
        e.air=cap(e.air+air*.5+sensitivity*(.04+.38*affect),-.06,.85);
        e.shake+=sensitivity*affect*.16;
        e.ms*=cap(1+stress*v.stretch*.0022+amount*length*.45-rush*.62-
          (light?v.reduction*.0026:!e.strong&&vowel(e.p)?v.reduction*.00045:0),.56,1.5);
        e.amp*=cap(1+.09*e.drive+.07*stress-.09*sensitivity*affect,.65,1.18);
        previous=e;
      }
      e.n=Math.max(1,Math.round(rate*e.ms/1000));frames+=e.n;
      if(frames>rate*360)throw Error("Split passages longer than six minutes.");
    }
    score.frames=frames;
    for(const [i,q] of phrases.entries())q.end=phrases[i+1]?.start??frames;
  }


  function review(pcm,plan,items,phrases){
    const m=base.analyze(pcm,plan,items);
    base.critic(pcm,plan,m);
    const active=plan.filter(e=>e.p!=="_"),pitch=active.flatMap(e=>[e.hz,e.peak,e.end]);
    let delta=0,energy=0,high=0,low=0,body=0,steps=0;
    for(let i=1;i<pcm.length;i++){
      low+=.26*(pcm[i]-low);body+=low*low;
      high+=(pcm[i]-low)**2;energy+=pcm[i]*pcm[i];
      delta+=(pcm[i]-pcm[i-1])**2;
    }
    const jumps=[],changes=[];
    // Compare adjacent 8 ms windows on voiced joins, using high/low energy
    // as a coarse spectral balance proxy. No speaker identification.
    const colour=start=>{
      let x=0,y=0;
      for(let j=start;j<start+192;j++){x+=pcm[j]**2;y+=(pcm[j]-pcm[j-1])**2;}
      return 10*Math.log10((y+1e-8)/(x+1e-8));
    };
    for(const [i,e] of plan.entries()){
      const prior=plan[i-1];
      if(!prior||e.p==="_"||prior.p==="_")continue;
      if(vowel(prior.p)&&vowel(e.p)){
        if(prior.n>192&&e.n>=192)changes.push(Math.abs(colour(e.start)-colour(e.start-192)));
        jumps.push(Math.abs(12*Math.log2(e.hz/prior.end)));
      }
      if(e.strong)steps++;
    }
    const avg=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2):null;
    const durations=active.map(e=>e.ms),mean=avg(durations);
    return Object.assign(m,{
      plannedHz:[Math.round(Math.min(...pitch)),Math.round(Math.max(...pitch))],
      breaths:plan.filter(e=>["catch","exhale","inhale","sigh"].includes(e.kind)).length,
      midWordBreaths:plan.filter((e,i)=>e.kind==="inhale"&&plan[i-1]?.word===e.word).length,
      vowelJoinDb:avg(changes),pitchJoinSemitones:avg(jumps),stressCount:steps,
      rhythmSpread:Math.round(100*Math.sqrt(avg(durations.map(t=>(t-mean)**2)))/mean),
      spectralBalanceDb:+(10*Math.log10((body+1e-8)/(high+1e-8))).toFixed(2),
      smoothnessRms:+Math.sqrt(delta/Math.max(energy,1e-8)).toFixed(4),
      moodChanges:phrases.reduce((s,q,i)=>s+q.arc.length-1+Number(i>0&&q.mood!==phrases[i-1].arc.at(-1)),0)
    });
  }
  function prepare(text,name="Reed",settings={},rules="",speed=1,options={},epochs=current,performance){
    check(epochs);
    const values=voice(name,settings),d=direction(options);
    const region=d.region==="Preset"?profile(name)[1]:d.region;
    const items=performance?performance.parse(text,rules):parse(text,rules),v={...values},strength=v.refine/100;
    planWords(items,v,region);
    const tune=(k,change)=>v[k]=cap(v[k]+strength*change,0,100);
    tune("flow",.45*(v.transition-35));tune("diction",.28*(v.consonant-50));
    tune("variation",.55*(v.organic-30));tune("micro",.26*v.robotic);
    tune("richness",.34*(v.vowels-30));tune("warmth",.45*(v.resonance-45));
    tune("gentleness",.4*(v.softness-40));tune("restraint",.32*(v.emotion-45));
    tune("stability",-.14*v.robotic);tune("breath",.09*v.breathing);
    const score=base.score(items,v,{...d,region:region==="Australian"?"Southern British":region},speed,performance);
    if(strength)base.refinePlan(score,v,strength,epochs);
    perform(score,items,v,d,region,epochs);
    return {items,values,direction:d,v,score,strength};
  }
  function render(...args){
    const {items,values,direction:d,v,score,strength}=prepare(...args);
    const {plan,phrases}=score,pcm=base.synth(score,v);
    if(strength)base.shape(pcm,plan,v,strength);
    return {items,values,direction:d,plan,phrases,pcm,metrics:review(pcm,plan,items,phrases)};
  }
  globalThis.SpindleVoice29=Object.freeze({...base,profile,baseline,names,labels,controls,extra:{...base.extra,...extra},
    voice,direction,design,parse,prepare,review,render,report,provenance,set:n=>{current=check(n);},epochs:()=>current,
    release:()=>{current=4;corpus=null;net.clear();base.release();}});
})();

