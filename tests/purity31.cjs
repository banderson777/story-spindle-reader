// Offline regression and optional local listening pack. No external sources.
const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
for(const f of ["english26","speech26","speech27","neural28","engine29","wave26","purity31","waveform30"])require("../extension/"+f);
const n=SpindlePurity,legacy=SpindleWaveform,line="The storm is over. We are safe.";
const take=(treatment,mode="Neural Master",name="Rowan")=>n.render(line,name,{},"",1,{mode,treatment});
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const join=clips=>SpindleWave.pcm16(SpindleWave.join(clips.map(r=>r.pcm)));
const rms=(pcm,e)=>Math.sqrt(pcm.subarray(e.start,e.start+e.n).reduce((a,x)=>a+x*x,0)/e.n);
(async()=>{
  assert.equal(n.names.length,12);
  assert.equal(Object.keys(n.controls).length,84);
  assert.deepEqual(n.treatments,["Original","Clean","Studio Clean"]);
  assert.equal(n.direction().treatment,"Clean");
  const proof=await n.provenance();
  assert.equal(proof.id,"waveform-31.1");
  assert.equal(proof.externalWeights+proof.humanRecordings,0);
  assert.equal(proof.manuscriptTraining,false);assert.equal(proof.benchmarkTraining,false);
  assert.equal(proof.trainingFrames,9216);assert.equal(proof.validationFrames,3072);
  assert.ok(proof.error<proof.unprocessedError&&n.report(8).error<proof.error);
  const clips=["Rowan","Elowen"].flatMap(name=>["Natural","Neural Master"].map(mode=>take("Original",mode,name)));
  const reference=".test-output/performance30/comparison.wav";
  const old=join(clips);
  if(fs.existsSync(reference)){
    const prior=fs.readFileSync(reference);
    assert.equal(hash(old),hash(prior.subarray(44,44+old.byteLength)));
    console.log("Matched previous comparison PCM",hash(old));
  }
  const saved={format:legacy.format,voice:"Rowan",values:legacy.voice("Rowan"),direction:legacy.direction(),epochs:4};
  const upgraded=n.design(saved);
  assert.equal(upgraded.direction.treatment,"Original");
  for(const treatment of ["unknown","George",null,{},123])assert.throws(()=>n.direction({treatment}));
  for(const k of ["file","weights","benchmark","recording","url","text","speaker"]){
    assert.throws(()=>n.design({...upgraded,[k]:1}));
    assert.throws(()=>n.design({...upgraded,direction:{...upgraded.direction,[k]:1}}));
  }
  for(const voice of ["bm_george","bf_isabella","constructor"])assert.throws(()=>n.design({...upgraded,voice}));
  assert.throws(()=>n.design({...saved,format:n.format}));
  assert.throws(()=>legacy.direction({treatment:"Clean"}));
  const rows=[];
  for(const mode of n.modes){
    const results=n.treatments.map(t=>take(t,mode)),[original,clean,studio]=results;
    assert.equal(hash(original.pcm),hash(legacy.render(line,"Rowan",{},"",1,{mode}).pcm));
    assert.equal(new Set(results.map(r=>hash(r.pcm))).size,3);
    for(const r of results){
      assert.equal(r.pcm.length,original.pcm.length);
      assert.equal(r.metrics.clipped,0);
      assert.ok(r.pcm.every(Number.isFinite));
      rows.push({mode,...r.metrics.acoustic});
    }
    if(mode==="Classic")continue;
    const [a,b,c]=results.map(r=>r.metrics.acoustic.after);
    assert.ok(a.maxStep>b.maxStep&&b.maxStep>c.maxStep);
    assert.ok(a.flags>b.flags&&a.flags>c.flags);
    assert.ok(studio.metrics.acoustic.regenerated>0);
    for(const e of original.plan.filter(e=>SpindleSpeech.hiss[e.p])){
      for(const r of [clean,studio])assert.ok(rms(r.pcm,e)>.45*rms(original.pcm,e),e.p+" too quiet");
    }
  }
  const signal=new Float32Array(2400);
  const plan=[{p:"S",n:2400,start:0,word:4}];
  assert.equal(SpindleRestoration.scan(signal,plan).flags,0);
  signal[200]=.7;
  const cue=SpindleRestoration.scan(signal,plan).issues[0];
  assert.equal(cue.word,5);assert.equal(cue.kind,"Sharp transient");assert.equal(cue.time,200/n.rate);
  for(const name of n.names){
    const r=take("Studio Clean","Neural",name);
    assert.ok(r.pcm.every(Number.isFinite));assert.equal(r.metrics.clipped,0);
    const d=n.design({format:n.format,voice:name,values:r.values,direction:r.direction,epochs:4});
    assert.equal(hash(r.pcm),hash(n.render(line,d.voice,d.values,"",1,d.direction,d.epochs).pcm));
  }
  // A separate line exercises a different mix of stops and sustained fricatives.
  const passage="Please shut the gate. Is the frost still there? Yes, we should be home by six.";
  const survey=n.treatments.map(treatment=>{
    let flags=0,step=0,power=0;
    for(const name of n.names){
      const {pcm,metrics}=n.render(passage,name,{},"",1,{mode:"Neural Master",treatment});
      assert.equal(metrics.clipped,0);
      flags+=metrics.acoustic.after.flags;
      step+=metrics.acoustic.after.maxStep/n.names.length;
      power+=pcm.reduce((sum,x)=>sum+x*x,0)/pcm.length/n.names.length;
    }
    return {treatment,flags,meanMaxStep:step,meanPower:power};
  });
  for(const row of survey.slice(1)){
    assert.ok(row.flags<survey[0].flags&&row.meanMaxStep<survey[0].meanMaxStep);
    assert.ok(Math.abs(10*Math.log10(row.meanPower/survey[0].meanPower))<1);
  }
  console.log("All presets",survey);
  const pack=n.treatments.map(t=>take(t));
  const defaultHash=hash(pack[1].pcm);
  n.release();
  assert.equal(hash(take("Clean").pcm),defaultHash);
  assert.equal((await n.provenance()).sha256.parameters,proof.sha256.parameters);
  console.table(rows.map(({mode,treatment,after,regenerated})=>({mode,treatment,maxStep:after.maxStep,flags:after.flags,regenerated})));
  if(process.argv.includes("--preview")){
    const dir=".test-output/performance31";
    fs.mkdirSync(dir,{recursive:true});
    for(const [name,samples] of [["Rowan comparison",join(pack)],...pack.map(r=>["Rowan "+r.direction.treatment,SpindleWave.pcm16(r.pcm)])]){
      const note="Independent synthetic Rowan · Neural Master 3.1 · "+(name.endsWith("comparison")?n.treatments.join(", "):name)+" · PCM SHA-256 "+hash(samples);
      const wav=Buffer.from(await SpindleWave.wav(samples,note).arrayBuffer());
      assert.equal(hash(wav.subarray(44,44+samples.byteLength)),hash(samples));
      fs.writeFileSync(dir+"/"+name+".wav",wav);
    }
    fs.writeFileSync(dir+"/all-presets.json",JSON.stringify(survey,null,2));
    fs.writeFileSync(dir+"/metrics.json",JSON.stringify(rows,null,2));
    fs.writeFileSync(dir+"/training.json",JSON.stringify(proof,null,2));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
