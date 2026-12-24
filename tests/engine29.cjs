const assert=require("node:assert/strict"),crypto=require("node:crypto");
for(const f of ["english26","speech26","speech27","neural28","engine29","wave26"])require("../extension/"+f);
const n=SpindleVoice29;
const digest=r=>crypto.createHash("sha256").update(r.pcm).digest("hex");
const line="I thought YOU were gone. Finally, we are safe. Can you hear the river?";
(async()=>{
  assert.equal(n.names.length,12);
  assert.equal(Object.keys(n.controls).length,68);
  assert.equal(n.labels.length,16);
  const baseline=n.render(line),original=digest(baseline);
  for(const k of Object.keys(n.controls)){
    assert.throws(()=>n.voice("Reed",{[k]:121}),Error,k);
    assert.notEqual(original,digest(n.render(line,"Reed",{[k]:94})),k);
  }
  const identities=new Set();
  for(const name of n.names){
    const r=n.render(line,name);
    identities.add(digest(r));
    assert.ok(r.pcm.every(Number.isFinite));
    assert.equal(r.metrics.clipped,0);
    assert.equal(r.phrases.at(-1).end,r.pcm.length);
    assert.ok(r.plan.every((e,i)=>i===0||e.start===r.plan[i-1].start+r.plan[i-1].n));
    assert.ok(r.phrases.every((e,i)=>i===0||e.start===r.phrases[i-1].end));
    const d=n.design({format:"Spindle numerical design 2.9",voice:name,values:r.values,direction:r.direction,epochs:4});
    assert.equal(digest(r),digest(n.render(line,d.voice,d.values,"",1,d.direction,d.epochs)));
    for(const extra of [{reference:"voice"},{weights:[]},{text:"text"},{recording:"a"}]){
      assert.throws(()=>n.design({...d,...extra}));
      assert.throws(()=>n.design({...d,values:{...d.values,...extra}}));
    }
  }
  assert.equal(identities.size,12);
  for(const v of ["bm_george","bf_isabella","constructor","__proto__"])assert.throws(()=>n.voice(v));
  for(const engine of [SpindleSpeech,SpindleNatural,SpindleNeural]){
    const v=engine.voice("Reed"),k=Object.keys(v).length;
    const d=n.design({format:"Spindle numerical design "+({24:"2.6",40:"2.7",52:"2.8"})[k],voice:"Reed",values:v,
      ...(k>=40?{direction:{}}:{}),...(k===52?{epochs:8}:{})});
    for(const key of Object.keys(v))assert.equal(d.values[key],v[key]);
  }
  assert.throws(()=>n.render(line,"Rowan",{},"",1,{region:"imported"}));
  assert.throws(()=>n.render(line,"Rowan",{},"",1,{},33));
  const performance=n.render("We were afraid but finally safe.");
  assert.ok(performance.metrics.moodChanges>0);
  assert.equal(n.render("We were afraid but finally safe.","Mae",{},"",1,{lead:"Joy"}).metrics.moodChanges,0);
  assert.equal(n.render("Can I go?","Hudson",{},"can = K AE N").items[0].phones.join(" "),"K AE N");
  const p=await n.provenance();
  assert.equal(p.trainingFrames,5760);assert.equal(p.validationFrames,1152);
  assert.ok(p.error<p.initialError&&n.report(8).error<p.error);
  assert.equal(p.externalWeights,0);
  assert.notEqual(digest(n.render(line,"Reed",{},"",1,{},8)),original);
  n.release();
  assert.equal(digest(n.render(line)),original);
  assert.deepEqual(await n.provenance(),p);
  if(process.argv.includes("--preview")){
    // Short original test line from the built-in independent practice set.
    const fs=require("node:fs"),voices=n.names.slice(4),prompt="Can you hear the river?";
    const takes=voices.map(name=>n.render(prompt,name).pcm);
    const samples=SpindleWave.pcm16(SpindleWave.join(takes));
    const hash=await SpindleWave.digest(samples);
    const notice=["Story Spindle 2.9. Original independent synthetic speech only.",
      voices.join(", "),"Plans 28.1 and 29.1, four passes. PCM SHA-256 "+hash].join("\n");
    const wav=Buffer.from(await SpindleWave.wav(samples,notice).arrayBuffer());
    assert.equal(crypto.createHash("sha256").update(wav.subarray(44,44+samples.byteLength)).digest("hex"),hash);
    fs.mkdirSync(".test-output/performance29",{recursive:true});
    fs.writeFileSync(".test-output/performance29/new-voices.wav",wav);
    console.log(voices.join(", "),samples.length/n.rate,"seconds");
  }
  console.log("12 presets, 68 effective controls, cue arcs, time alignment, prior designs, rejected sources and reproducible training passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
