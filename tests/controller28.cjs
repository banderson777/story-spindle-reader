const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs");
for(const f of ["english26","speech26","speech27","neural28","wave26"])require("../extension/"+f);
const n=SpindleNeural;
const line="I thought YOU were gone. Finally, we are safe. Can you hear the river?";
const run=(v={},epochs=4)=>n.render(line,"Reed",v,"",1,{},epochs);
const hash=r=>crypto.createHash("sha256").update(r.pcm).digest("hex");
const baseline=run(),identity=hash(baseline);
assert.equal(n.labels.length,12);assert.equal(Object.keys(n.controls).length,52);
for(const k of Object.keys(n.controls)){
  assert.notEqual(identity,hash(run({[k]:93})),k);
  assert.throws(()=>run({[k]:999}));
}
assert.equal(hash(run({refine:0})),hash(SpindleNatural.render(line)));
assert.notEqual(identity,hash(run({},8)));
n.release();assert.equal(identity,hash(run()));
const report=n.report(4);
assert.equal(report.trainingFrames,8192);
assert.equal(report.validationFrames,2048);
assert.ok(report.error<report.initialError&&n.report(8).error<report.error);
assert.throws(()=>n.design({format:"Spindle numerical design 2.8",values:n.voice(),voice:"Reed",direction:{},epochs:4,weights:[]}));
assert.throws(()=>n.set(50));assert.throws(()=>n.render(line,"bm_george"));
assert.throws(()=>n.render(line,"Reed",{audio:[]}));
for(const name of n.names){
  const r=n.render(line,name);
  assert.equal(r.metrics.clipped,0);assert.ok(r.pcm.every(Number.isFinite));
  assert.equal(r.pcm.length,r.phrases.at(-1).end);
  assert.ok(r.plan.every((p,i)=>!i||p.start===r.plan[i-1].start+r.plan[i-1].n));
}
console.log("All 52 controls, held-out error, rollback, bypass, source exclusions, signal and plan boundaries passed.");
if(process.argv.includes("--demo")){
  const clips=[SpindleNatural.render("Can you hear the river?"),n.render("Can you hear the river?"),
    n.render("I thought YOU were gone.","Fern",{},"",1,{lead:"Relief"}),n.render("I thought YOU were gone.","Fern",{},"",1,{lead:"Surprise"})];
  const pcm=SpindleWave.pcm16(SpindleWave.join(clips.map(r=>r.pcm)));
  const blob=SpindleWave.wav(pcm,"Story Spindle • Synthetic speech only. Reed Natural 2.7, Reed Neural 2.8, Fern Neural 2.8 relief and surprise. Synthetic plans 28.1, four epochs.");
  blob.arrayBuffer().then(b=>fs.writeFileSync(".test-output/performance28/demo.wav",Buffer.from(b)));
}
