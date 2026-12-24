// Offline numerical regressions. Audio and measurement reports stay in an ignored directory.
const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
for(const f of ["english26","speech26","speech27","neural28","engine29","wave26","purity31","waveform30",
  "context32","weights32","weights33","resonance33","actor32"])require("../extension/"+f);
const n=SpindleResonance33,base=SpindleActor32,report=n.training,dir=".test-output/performance33";
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const preview=process.argv.includes("--preview");
const treatments=["Studio Clean","Neural Studio",...SpindleHarmonics.treatments];
const line="The storm is over. We are safe.";
const take=(treatment="Studio Resonance",text=line,values={},name="Rowan")=>n.render(text,name,values,"",1,{mode:"Neural Master",treatment});
async function save(file,pcm,rate,description){
  if(!preview)return;
  const samples=SpindleWave.pcm16(pcm);
  const wav=Buffer.from(await SpindleWave.wav(samples,"Story Spindle 3.3 · Independent numerical Rowan · "+description+" · "+hash(samples),rate).arrayBuffer());
  assert.equal(wav.readUInt32LE(24),rate);
  assert.equal(hash(wav.subarray(44,44+samples.byteLength)),hash(samples));
  fs.writeFileSync(dir+"/"+file+".wav",wav);
}
function survey(lines){
  return treatments.map(treatment=>{
    const rows=lines.map(text=>take(treatment,text).metrics);
    const sum=f=>rows.reduce((v,r)=>v+f(r),0),avg=f=>+(sum(f)/rows.length).toFixed(5);
    return {treatment,roughness:avg(r=>r.monitor32.vowelRoughness),periodicity:avg(r=>r.monitor33.periodicity),
      step:avg(r=>r.acoustic.after.maxStep),flags:sum(r=>r.acoustic.after.flags),clipped:sum(r=>r.clipped)};
  });
}
(async()=>{
  if(preview)fs.mkdirSync(dir,{recursive:true});
  assert.equal(report.id,"independent-33.1");
  for(const [file,sha] of Object.entries(report.sourceFiles))
    assert.equal(hash(fs.readFileSync(file,"utf8").replace(/\r\n/g,"\n")),sha,file);
  for(const key of ["acoustic","excitation"]){
    assert.equal(hash(Float32Array.from(SpindleWeights33[key].flat(Infinity))),report[key].sha256);
    assert.ok(report[key].validationMSE<report[key].zeroMSE);
  }
  assert.equal(report.externalWeights+report.humanRecordings,0);
  assert.equal(report.manuscriptTraining||report.benchmarkTraining,false);
  assert.ok(report.teacher.parameters>=1e7&&report.teacher.parameters<=15e6);
  const c=report.corpus;
  assert.deepEqual([c.lines,c.readings,c.styles],[50000,150000,48]);
  assert.ok(c.streamedActiveSamples/86400000>=100&&c.streamedActiveSamples/86400000<=150);
  assert.equal(n.labels.length,16);assert.equal(Object.keys(n.controls).length,116);
  const takes=treatments.map(t=>take(t)),studio=takes.at(-1);
  assert.equal(new Set(takes.map(r=>hash(r.pcm))).size,5);
  for(const r of takes){
    assert.ok(r.pcm.every(Number.isFinite));assert.equal(r.metrics.clipped,0);
    assert.ok(r.metrics.monitor33.frames>0&&r.metrics.monitor33.measuredHz>65);
    assert.equal(r.pitchTrace33.length,r.metrics.monitor33.frames);
    assert.ok(r.pitchTrace33.every(p=>p.centre>0&&p.centre<r.pcm.length&&Number.isFinite(p.hz)));
    assert.ok(r.metrics.monitor33.jitterPct>0&&r.metrics.monitor33.shimmerPct>0);
    assert.equal(r.phrases.at(-1).end,r.pcm.length);
  }
  assert.ok(studio.native48.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  assert.equal(studio.native48.length,2*studio.pcm.length);
  await save("Rowan five treatments",SpindleWave.join(takes.flatMap((r,i)=>i?[new Float32Array(9600),r.pcm]:[r.pcm])),24000,treatments.join(", "));
  await save("Rowan Studio Resonance",studio.native48,48000,"Studio Resonance · 48 kHz");
  const d={format:n.format,values:studio.values,voice:"Rowan",direction:studio.direction,epochs:4};
  assert.deepEqual(n.design(JSON.parse(JSON.stringify(d))),d);
  for(const tag of ["audio","actor","file","sample","weights","recording","text","url"]){
    assert.throws(()=>n.design({...d,[tag]:"x"}));
    assert.throws(()=>n.design({...d,values:{...d.values,[tag]:1}}));
    assert.throws(()=>n.design({...d,direction:{...d.direction,[tag]:1}}));
  }
  for(const voice of ["__proto__","bm_george","bf_isabella"])assert.throws(()=>n.design({...d,voice}));
  for(const treatment of base.treatments){
    const old={format:base.format,values:base.voice("Rowan"),voice:"Rowan",direction:base.direction({treatment}),epochs:4};
    const saved=n.design(old);
    const play=(engine,s)=>hash(engine.render(line,s.voice,s.values,"",1,s.direction,s.epochs).pcm);
    assert.equal(play(n,saved),play(base,old));
  }
  const sample="I thought YOU were gone. Finally we are safe. Can you hear the river?";
  const render=v=>hash(take("Studio Resonance",sample,v).pcm),standard=render({});
  for(const key of Object.keys(n.controls)){
    assert.throws(()=>n.voice("Rowan",{[key]:128}));
    assert.notEqual(render({[key]:n.voice()[key]>75?8:96}),standard,key);
  }
  const voices=["Rowan",...n.names.filter(name=>name!=="Rowan")].map(name=>{
    const r=take("Studio Resonance",line,{},name);
    assert.ok(r.pcm.every(Number.isFinite));assert.equal(r.metrics.clipped,0);
    const passages=[sample,"Please shut the gate. Is the frost still there? Yes, we should be home by six.",line];
    const score=treatment=>{
      const trials=passages.map(text=>take(treatment,text,{},name).metrics);
      const mean=f=>trials.reduce((s,t)=>s+f(t),0)/trials.length;
      return {roughness:mean(t=>t.monitor32.vowelRoughness),periodicity:mean(t=>t.monitor33.periodicity),
        clipped:trials.reduce((s,t)=>s+t.clipped,0)};
    };
    const previous=score("Neural Studio"),current=score("Studio Resonance");
    assert.equal(current.clipped,0);
    assert.ok(current.roughness<previous.roughness,name);
    return {name,previous,current,roughness:r.metrics.monitor32.vowelRoughness,periodicity:r.metrics.monitor33.periodicity,
      cues:r.metrics.acoustic.after.flags,hash:hash(r.pcm)};
  });
  assert.equal(new Set(voices.map(v=>v.hash)).size,12);
  console.log("Passed 116 controls, twelve voices, prior treatments, training provenance and design restrictions.");
  const fresh=["We rode beside the lake until the moon was high.","I hear a noise behind that door.",
    "Do you believe the news?","Keep the blue wool warm and dry.","Why would I tell you a lie?",
    "No one knew which way to run.","She drew a deep breath and let it go.","Easy now. Hold the rope.",
    "A robin flew over the garden wall.","He opened his eyes and smiled.","Please read the note aloud.","Wait for me at the end of the lane."];
  const rows=survey(fresh);
  console.table(rows);
  assert.ok(rows.every(r=>r.clipped===0));
  assert.ok(rows.at(-1).roughness<rows[1].roughness);
  if(preview)fs.writeFileSync(dir+"/measurements.json",JSON.stringify({fresh,rows,voices},null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
