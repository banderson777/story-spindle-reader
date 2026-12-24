// All speech exercises use the bundled independent local engine.
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto");
for(const f of ["english26","speech26","speech27","neural28","engine29","wave26","purity31","waveform30","context32","weights32","actor32"])require("../extension/"+f);
const n=SpindleActor32,proof=n.training,base=SpindlePurity;
const dir=".test-output/performance32",hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const line="The storm is over. We are safe.";
const trial=(options={},settings={},name="Rowan",text=line,state)=>n.render(text,name,settings,"",1,{mode:"Neural Master",...options},4,state);
const listen=["Original","Studio Clean","Neural Natural","Neural Studio"];
function write(name,pcm,rate,details){
  const samples=SpindleWave.pcm16(pcm);
  const notice="Independent numerical speech · Story Spindle 3.2 · "+details+" · PCM SHA-256 "+hash(samples);
  return SpindleWave.wav(samples,notice,rate).arrayBuffer().then(data=>{
    const file=Buffer.from(data);
    assert.equal(file.readUInt32LE(24),rate);
    assert.equal(hash(file.subarray(44,44+samples.byteLength)),hash(samples));
    fs.writeFileSync(dir+"/"+name+".wav",file);
  });
}
(async()=>{
  assert.equal(Object.keys(n.controls).length,100);
  assert.equal(n.labels.length,16);
  assert.equal(n.names.length,12);
  assert.equal(proof.corpus.lines,10000);assert.equal(proof.corpus.styles,24);
  assert.ok(proof.corpus.sevenPhoneSequences>5000);
  assert.ok(proof.corpus.streamedActiveSamples>20*3600*24000);
  assert.ok(proof.teacher.parameters>5000000);
  for(const m of [proof.teacher,proof.acoustic,proof.excitation])assert.ok(m.validationMSE<m.zeroMSE);
  assert.equal(proof.humanRecordings+proof.externalWeights,0);
  assert.equal(proof.manuscriptTraining||proof.benchmarkTraining,false);
  for(const [file,expected] of Object.entries(proof.sourceFiles))
    assert.equal(hash(fs.readFileSync(file,"utf8").replace(/\r\n/g,"\n")),expected,file);
  for(const part of ["acoustic","excitation"]){
    const values=Float32Array.from(SpindleWeights32[part].flat(Infinity));
    assert.equal(hash(values),proof[part].sha256);
  }
  if(process.argv.includes("--survey")){
    const text=["Please shut the gate. Is the frost still there? Yes, we should be home by six.","The storm is over. We are safe.","You came back. I thought you were gone.","All I wanted was one more day.","Listen to me. We have to go!","He ran down the hill and through the trees.","A bird flew by. The road led home.","Where have you been?","A soft wind moved across the stream.","Five little ships slipped past the rocks.","I am sorry. I had no idea.","Something feels strange here."];
    const report=["Studio Clean","Neural Natural","Neural Studio"].map(treatment=>{
     const z=text.map(t=>n.render(t,"Rowan",{},"",1,{mode:"Neural Master",treatment}).metrics);
     const sum=f=>z.reduce((v,m)=>v+f(m),0),avg=f=>+(sum(f)/z.length).toFixed(5);
     return {treatment,flags:sum(m=>m.acoustic.after.flags),step:avg(m=>m.acoustic.after.maxStep),rough:avg(m=>m.monitor32.vowelRoughness),periodicity:avg(m=>m.monitor32.vowelPeriodicity),clipped:sum(m=>m.clipped),level:avg(m=>m.average)}
    });console.table(report);
    if(process.argv.includes("--preview"))fs.writeFileSync(dir+"/survey.json",JSON.stringify({text,report},null,2));
    assert.ok(report.every(r=>!r.clipped));
    assert.ok(report[2].flags<=report[0].flags&&report[2].step<report[0].step);
  }
  const rows=listen.map(treatment=>trial({treatment}));
  for(const r of rows){
    assert.ok(r.pcm.every(Number.isFinite));
    assert.equal(r.metrics.clipped,0);
    assert.ok(r.phrases.at(-1).end===r.pcm.length);
    assert.ok(r.plan.every((e,i)=>e.start===(i?r.plan[i-1].start+r.plan[i-1].n:0)));
  }
  assert.equal(new Set(rows.map(r=>hash(r.pcm))).size,4);
  const studio=rows.at(-1);
  assert.equal(studio.native48.length,studio.pcm.length*2);
  assert.ok(studio.native48.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
  assert.ok(studio.metrics.acoustic.after.maxStep<rows[0].metrics.acoustic.after.maxStep);
  const data=rows.map(({metrics:m,direction:d,pcm})=>({treatment:d.treatment,pcmSHA256:hash(pcm),peak:m.peak,level:m.average,
    maxStep:m.acoustic.after.maxStep,cues:m.acoustic.after.flags,...m.monitor32}));
  console.table(data.map(({pcmSHA256,...rest})=>rest));
  if(process.argv.includes("--preview")){
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(dir+"/comparison.json",JSON.stringify(data,null,2));
    const pause=new Float32Array(9600);
    const join=a=>SpindleWave.join(a.flatMap((r,i)=>i?[pause,r.pcm]:[r.pcm]));
    await write("Rowan comparison",join(rows),24000,"Rowan · Neural Master · "+listen.join(", "));
    await write("Rowan Neural Studio",studio.native48,48000,"Rowan · Neural Studio");
    const scenes=[{intent:"Reassure",relationship:"Close",delivery:"Inner thought",lead:"Relief"},
      {intent:"Conceal",relationship:"Formal",delivery:"Dialogue",lead:"Suspicion"},
      {intent:"Challenge",relationship:"Hostile",delivery:"Out of breath",lead:"Anger"}];
    const spoken=scenes.map(s=>trial({...s,treatment:"Neural Studio"},{},"Rowan","You came back. I thought you were gone."));
    assert.equal(new Set(spoken.map(r=>hash(r.pcm))).size,3);
    await write("Rowan performances",join(spoken),24000,"Rowan · Relief, suspicion, anger");
  }
  for(const mode of base.modes)for(const treatment of base.treatments){
    const d=base.direction({mode,treatment}),old={format:base.format,voice:"Rowan",values:base.voice("Rowan"),direction:d,epochs:4};
    const converted=n.design(old);
    assert.equal(hash(trial(converted.direction,converted.values).pcm),hash(base.render(line,"Rowan",{},"",1,d).pcm));
  }
  const saved={format:n.format,values:studio.values,direction:studio.direction,epochs:4,voice:"Rowan"};
  assert.deepEqual(n.design(saved),saved);
  for(const key of ["weights","file","text","actor","microphone","recording","url","benchmark"]){
    assert.throws(()=>n.design({...saved,[key]:true}));
    assert.throws(()=>n.design({...saved,direction:{...saved.direction,[key]:true}}));
    assert.throws(()=>n.design({...saved,values:{...saved.values,[key]:0}}));
  }
  for(const voice of ["bm_george","bf_isabella","__proto__"])assert.throws(()=>n.design({...saved,voice}));
  for(const opt of [{treatment:"Other"},{mode:"Classic",treatment:"Neural Studio"},{intent:"file"},{relationship:"actor"},{delivery:"Recording"}])
    assert.throws(()=>n.direction(opt));
  const context={};
  trial({},{},"Rowan","I am afraid.",context);
  assert.ok(context.feeling<0);
  const cont=trial({},{},"Rowan",line,context);
  assert.notEqual(hash(cont.pcm),hash(trial().pcm));
  assert.deepEqual(Object.keys(context),["feeling"]);
  const text="I thought YOU were gone. Finally we are safe. Can you hear the river?";
  const render=v=>hash(n.render(text,"Rowan",v).pcm),zero=render({});
  for(const k of Object.keys(n.controls)){
    assert.throws(()=>n.voice("Rowan",{[k]:128}));
    assert.notEqual(render({[k]:n.voice()[k]>75?8:96}),zero,k);
  }
  for(const name of n.names){
    const r=trial({treatment:"Neural Studio"},{},name);
    assert.ok(r.pcm.every(Number.isFinite));
    assert.equal(r.metrics.clipped,0);
  }
  assert.equal(hash(studio.pcm),hash(trial(studio.direction,studio.values).pcm));
  console.log("Passed model hashes, corpus, 100 controls, 12 presets, context, 48 kHz, compatibility, validation and source exclusions.");
})().catch(e=>{console.error(e);process.exitCode=1;});
