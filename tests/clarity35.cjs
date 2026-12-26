// Run with Node from the project root. Uses authored sentences and numerical voices only.
const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs");
for(const file of ["english26","speech26","speech27","neural28","engine29","wave26","purity31","waveform30",
  "context32","weights32","weights33","resonance33","weights34","director34","weights35","monitor35","clarity35","actor32"])
  require("../extension/"+file);
const n=SpindleClarity35,old=SpindlePhrasing34,dir=".test-output/performance35";
const opts={mode:"Neural Master",treatment:"Studio Resonance",director:"Auto"};
const take=(text,reconstruction="Natural Speech",name="Rowan",d={})=>n.render(text,name,{},"",1,{...opts,reconstruction,...d},4);
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const {report,params}=SpindleWeights35;
assert.equal(hash(Float32Array.from(params.flat(Infinity))),report.parameterSHA256);
assert.equal(report.humanRecordings+report.externalWeights,0);
assert.equal(report.manuscriptTraining||report.benchmarkTraining,false);
assert.ok(report.validationRMSE<.004);
assert.equal(Object.keys(n.controls).length,132);
const sample={format:n.format,voice:"Rowan",values:n.voice("Rowan"),direction:n.direction(opts),epochs:4};
assert.deepEqual(n.design(sample),sample);
assert.equal(sample.direction.reconstruction,"Natural Speech");
assert.ok(JSON.stringify(sample,null,2).length<=4500);
assert.equal(n.design({...sample,format:old.format,direction:old.direction(opts)}).direction.reconstruction,"Legacy");
for(const bad of [{recording:"x"},{direction:old.direction(opts)},{direction:{...sample.direction,reconstruction:"other"}},
  {voice:"bm_george"},{values:{...sample.values,model:"unknown"}}])assert.throws(()=>n.design({...sample,...bad}));
const phones=n.parse("Keys. Shoes. Watches. Borrowed. Looked. Key. Key.","key#2 = K EY");
assert.deepEqual(phones.map(t=>t.phones.join(" ")),["K IY Z","SH UW Z","W AA CH IH Z","B AA R OW D","L UH K T","K IY","K EY"]);
assert.throws(()=>n.parse("Key","key#2 = K EY"));
const {errors}=SpindleMonitor35;
assert.deepEqual(errors("Take the blue key.","TAKE a blue key!"),{words:4,errors:1,wer:25});
assert.equal(errors("An old case.","").wer,100);
assert.equal(errors("One","One two three").wer,200);
assert.equal(errors("We’re home.","We're home").wer,0);
function check(r){
  assert.ok(r.pcm.length&&r.pcm.every(Number.isFinite));
  assert.equal(r.native48.length,2*r.pcm.length);
  assert.ok(r.native48.every(x=>Math.abs(x)<1));
  assert.equal(r.metrics.clipped,0);
  let end=0;
  for(const e of r.plan){assert.equal(e.start,end);end+=e.n;}
  assert.equal(end,r.pcm.length);
  assert.equal(r.phrases.at(-1).end,end);
  assert.ok(r.metrics.clarity35.count>0);
}
const phrase="Turn the key. Pack the case.";
const control=old.render(phrase,"Rowan",{},"",1,opts,4);
const legacy=take(phrase,"Legacy");
assert.equal(hash(control.pcm),hash(legacy.pcm));
assert.equal(hash(control.native48),hash(legacy.native48));
const off=take(phrase,"Crystal Clear","Rowan",{director:"Off"});
assert.ok(!off.metrics.model34&&off.metrics.model35);
assert.ok(off.plan.some(e=>e.long35));
const dry=take(phrase,"Natural Speech","Rowan",{treatment:"Original"});
assert.equal(dry.direction.reconstruction,"Legacy");
assert.ok(!dry.metrics.model35);
const voices=["Rowan",...n.names.filter(name=>name!=="Rowan")];
for(const name of voices){
  const rows=n.reconstructions.map(label=>take(phrase,label,name));
  assert.equal(new Set(rows.map(r=>hash(r.pcm))).size,4);
  for(const [i,r] of rows.entries()){
    check(r);
    assert.equal(r.metrics.model35,i?report.id:undefined);
    if(i){
      assert.ok(r.plan.some(e=>e.p==="K"&&e.release35>0));
      assert.ok(r.metrics.clarity35.presence>rows[0].metrics.clarity35.presence);
    }
  }
  console.log(name,"vowel presence (dB)",rows.map(r=>r.metrics.clarity35.presence).join(" / "));
}
if(process.argv.includes("--preview"))(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const text="Who borrowed the blue coat? Nell borrowed the blue coat. Please pack the red case. Keep the spare key by the gate. Take it back.";
  for(const [i,label] of n.reconstructions.entries()){
    const r=take(text,label);
    check(r);
    const {presence,detail,alerts}=r.metrics.clarity35;
    console.log(label,{presence,detail,alerts,flags:r.metrics.acoustic.after.flags});
    const bytes=SpindleWave.wav(SpindleWave.pcm16(r.native48),"Independent Rowan "+label,48000);
    fs.writeFileSync(dir+"/Rowan-"+i+".wav",Buffer.from(await bytes.arrayBuffer()));
  }
})();
