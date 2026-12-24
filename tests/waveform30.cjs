// Independent waveform regression suite. No stock engine or human reference data.
const assert=require("node:assert/strict"),crypto=require("node:crypto");
for(const f of ["english26","speech26","speech27","neural28","engine29","wave26","waveform30"])require("../extension/"+f);
const n=SpindleWaveform,base=SpindleVoice29;
const line="I thought YOU were gone. Finally we are safe. Can you hear the river?";
const hash=r=>crypto.createHash("sha256").update(r.pcm).digest("hex");
const take=(values={},name="Reed",mode="Neural",passes=4)=>n.render(line,name,values,"",1,{mode},passes);
(async()=>{
  const proof=await n.provenance();
  assert.equal(proof.trainingFrames,9216);assert.equal(proof.validationFrames,3072);
  assert.equal(proof.manuscriptTraining,false);assert.equal(proof.benchmarkTraining,false);
  assert.equal(proof.humanRecordings+proof.externalWeights,0);
  assert.ok(proof.error<proof.unprocessedError&&n.report(8).error<proof.error);
  assert.ok(proof.foundation.foundation.sha256.parameters);
  assert.equal(n.names.length,12);assert.equal(n.labels.length,16);
  assert.equal(Object.keys(n.controls).length,84);
  const normal=take(),before=hash(normal),identities=new Set();
  for(const k of Object.keys(n.controls)){
    assert.throws(()=>n.voice("Reed",{[k]:121}));
    assert.notEqual(before,hash(take({[k]:95})),k);
  }
  for(const name of n.names){
    const r=take({},name);
    identities.add(hash(r));
    assert.equal(r.metrics.passes,1);
    assert.equal(r.metrics.clipped,0);
    assert.ok(r.pcm.every(Number.isFinite));
    assert.equal(r.phrases.at(-1).end,r.pcm.length);
    assert.ok(r.plan.every((e,i)=>e.start===(i?r.plan[i-1].start+r.plan[i-1].n:0)));
    assert.equal(hash(take({},name,"Natural")),hash(base.render(line,name)));
    const master=take({},name,"Neural Master");
    assert.equal(master.metrics.passes,2);
    assert.ok(master.metrics.refinedSamples>0);
    assert.notEqual(hash(master),hash(r));
    assert.equal(master.metrics.clipped,0);
    const d=n.design({format:n.format,voice:name,values:master.values,direction:master.direction,epochs:4});
    assert.equal(hash(n.render(line,d.voice,d.values,"",1,d.direction,d.epochs)),hash(master));
  }
  assert.equal(identities.size,12);
  assert.equal(hash(take({},"Reed","Classic")),hash(SpindleSpeech.render(line,"Reed")));
  const saved={format:n.format,voice:"Reed",values:normal.values,direction:normal.direction,epochs:4};
  for(const tag of ["recording","actor","text","weights","file","url","benchmark"]){
    assert.throws(()=>n.design({...saved,[tag]:"outside"}));
    assert.throws(()=>n.design({...saved,values:{...saved.values,[tag]:32}}));
    assert.throws(()=>n.design({...saved,direction:{...saved.direction,[tag]:1}}));
  }
  for(const name of ["bm_george","bf_isabella","__proto__"])assert.throws(()=>n.voice(name));
  for(const count of [0,1,3,33,NaN])assert.throws(()=>n.set(count));
  for(const mode of ["Kokoro","recording","master"])assert.throws(()=>n.direction({mode}));
  assert.equal(take({waveform:0}).metrics.passes,0);
  assert.ok(take({identity:100}).metrics.identityShiftSt<take({identity:0}).metrics.identityShiftSt);
  const old=n.design({format:"Spindle numerical design 2.9",voice:"Mae",values:base.voice("Mae"),direction:base.direction(),epochs:4});
  assert.equal(Object.keys(old.values).length,84);
  assert.equal(old.values.pitch,base.voice("Mae").pitch);
  assert.equal(hash(await n.renderGPU(line)),before);
  assert.notEqual(hash(take({},"Reed","Neural",8)),before);
  n.release();assert.equal(hash(take()),before);assert.deepEqual(await n.provenance(),proof);
  console.log("Passed 84 controls, 12 voices, four modes, identity bounds, audio integrity, validation, CPU fallback, source isolation and deterministic reconstruction.");
  if(process.argv.includes("--preview")){
    const fs=require("node:fs"),dir=".test-output/performance30";
    fs.mkdirSync(dir,{recursive:true});
    const voices=["Rowan","Elowen"],modes=["Natural","Neural Master"],sample="The storm is over. We are safe.";
    const clips=voices.flatMap(v=>modes.map(mode=>n.render(sample,v,{},"",1,{mode})));
    const samples=SpindleWave.pcm16(SpindleWave.join(clips.map(r=>r.pcm)));
    const sha=await SpindleWave.digest(samples);
    const wav=Buffer.from(await SpindleWave.wav(samples,"Story Spindle 3.0 · synthetic only · Rowan then Elowen, each Natural 2.9 then Neural Master 3.0 · PCM SHA-256 "+sha).arrayBuffer());
    assert.equal(crypto.createHash("sha256").update(wav.subarray(44,44+samples.byteLength)).digest("hex"),sha);
    fs.writeFileSync(dir+"/comparison.wav",wav);
    fs.writeFileSync(dir+"/training.json",JSON.stringify(proof,null,2));
    console.log(clips.map(c=>c.metrics.seconds));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
