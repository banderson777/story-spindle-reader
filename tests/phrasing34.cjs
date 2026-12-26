// All text here is original test material. No network, recordings or external voices.
const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs");
for(const file of ["english26","speech26","speech27","neural28","engine29","wave26","purity31","waveform30",
  "context32","weights32","weights33","resonance33","weights34","director34","actor32"])require("../extension/"+file);
const n=SpindlePhrasing34,old=SpindleResonance33,dir=".test-output/performance34";
const opts={mode:"Neural Master",treatment:"Studio Resonance"};
const take=(text,v={},d={},state,name="Rowan",rules="")=>n.render(text,name,v,rules,1,{...opts,...d},4,state);
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const {report,params}=SpindleWeights34;
assert.equal(hash(Float32Array.from(params.flat(Infinity))),report.parameterSHA256);
assert.equal(report.humanRecordings+report.externalWeights,0);
assert.equal(report.manuscriptTraining||report.benchmarkTraining,false);
assert.ok(report.validationRMSE<report.constantRMSE);
assert.equal(n.labels.length,16);assert.equal(Object.keys(n.controls).length,132);
const example="I read it yesterday. I will read it tomorrow. The wind is cold. Wind the clock. Who borrowed the blue coat? Nell borrowed the blue coat.";
const phones=(items,word)=>items.filter(t=>t.word===word).map(t=>t.phones.join(" "));
const check=r=>{
  assert.ok(r.pcm.length&&r.pcm.every(Number.isFinite));
  assert.equal(r.native48.length,2*r.pcm.length);
  assert.equal(r.metrics.clipped,0);
  assert.equal(r.metrics.model34,report.id);
  let frames=0;
  for(const e of r.plan){assert.equal(e.start,frames);frames+=e.n;}
  assert.equal(frames,r.pcm.length);
  assert.equal(r.phrases.at(-1).end,frames);
  assert.ok(r.phrases.every(q=>q.start<q.end&&q.focus>=q.cue.start&&q.focus<=q.cue.end));
};
const focus=r=>r.phrases.map(q=>r.items[q.focus].word).at(-1);
const mood=r=>r.phrases.at(-1).mood;
const voice=n.voice(),sample={format:n.format,voice:"Rowan",values:voice,direction:n.direction(opts),epochs:4};
assert.deepEqual(n.design(sample),sample);
assert.ok(JSON.stringify(sample,null,2).length<=4500);
for(const bad of [{recording:"x"},{direction:{...sample.direction,director:"download"}},{voice:"bm_george"},
  {values:{...voice,focus34:101}},{values:{...voice,model:"unknown"}},{values:{...voice,link34:null}}])
  assert.throws(()=>n.design({...sample,...bad}));
assert.throws(()=>n.parse("One","one#2 = W AH N"));
assert.throws(()=>n.parse("One","one#1 = INVALID"));
const rules="read = R IY D\nread#2 = R EH D";
assert.deepEqual(phones(take("Read and read.",{},{},{},"Rowan",rules).items,"read"),["R IY D","R EH D"]);
const pairs=n.parse("I will record a song. A record. I held it close. Close the gate. The lead pipe. Lead the way.");
assert.deepEqual(phones(pairs,"close"),["K L OW S","K L OW Z"]);
assert.deepEqual(phones(pairs,"lead"),["L EH D","L IY D"]);
assert.deepEqual(pairs.filter(t=>t.word==="record").map(t=>t.stress29),[1,0]);
assert.equal(focus(take("Who took it? She took it.")),"she");
assert.equal(focus(take("Who took it? Nell took IT.")),"it");
assert.equal(focus(take("What colour was the coat? Nell borrowed the blue coat.")),"blue");
assert.equal(focus(take("Who took it? Nell took it.",{},{director:"Manual"})),"took");
assert.equal(focus(take("Who took the coat? Lee asked. Nell took the coat.")),"nell");
assert.equal(mood(take("Lee: Listen.\nNell: You lied.\nLee: You came back.")),"Suspicion");
assert.equal(mood(take("You came back.",{},{},{role34:"Nell",stage34:"whispered"})),"Whisper");
let state={};
take("Who took the coat?",{},{},state);
assert.equal(focus(take("Nell took the coat.",{},{},state)),"nell");
assert.equal(mood(take("The villain returned. You came back.")),"Fear");
assert.equal(mood(take("The villain returned.\n\nYou came back.")),"Neutral");
assert.equal(mood(take("The villain returned. You came back.",{continuity34:0})),"Neutral");
assert.equal(mood(take("The villain returned. You came back.",{},{lead:"Joy"})),"Joy");
assert.equal(mood(take("Nell: I am afraid.\nLee: I am delighted.\nNell: You came back.")),"Fear");
assert.equal(mood(take("I am afraid. You came back.",{},{director:"Manual"})),"Neutral");
assert.equal(mood(take("You came back.",{},{relationship:"Hostile"})),"Suspicion");
const line="The storm is over. We are safe.";
const saved=old.design({format:old.format,voice:"Rowan",values:old.voice(),direction:old.direction(opts),epochs:4});
const migrated=n.design(saved);
assert.equal(migrated.direction.director,"Off");
assert.equal(hash(old.render(line,"Rowan",saved.values,"",1,saved.direction,4).pcm),hash(take(line,migrated.values,migrated.direction).pcm));
for(const treatment of old.treatments){
  const legacy=old.render("Home.","Rowan",{},"",1,{...opts,treatment},4);
  assert.equal(hash(take("Home.",{},{director:"Off",treatment}).pcm),hash(legacy.pcm),treatment);
}
for(const k of n.labels){
  const a=take(line,{[k]:0}),b=take(line,{[k]:100});
  check(a);check(b);
  assert.notEqual(hash(a.pcm),hash(b.pcm),k);
}
console.log("Rowan passed all 16 controls, scene and rule tests, numerical migration and 3.3 bypass.");
const rows=[];
for(const name of ["Rowan",...n.names.filter(x=>x!=="Rowan")]){
  const r=take(example,{},{},{},name);
  check(r);
  assert.deepEqual(phones(r.items,"read"),["R EH D","R IY D"]);
  assert.deepEqual(phones(r.items,"wind"),["W IH N D","W AY N D"]);
  assert.equal(focus(r),"nell");
  rows.push({name,clipped:r.metrics.clipped,periodicity:r.metrics.monitor33.periodicity,roughness:r.metrics.monitor32.vowelRoughness,cues:r.metrics.acoustic.after.flags});
}
console.table(rows);
if(process.argv.includes("--preview")){
  fs.mkdirSync(dir,{recursive:true});
  const text="Who borrowed the blue coat? Nell borrowed the blue coat. I read the letter yesterday. I will read it tomorrow. The storm is over. We are safe.";
  (async()=>{
    for(const [version,director] of [["33","Off"],["34","Auto"]]){
      const r=take(text,{},{director});
      const pcm=SpindleWave.pcm16(r.native48);
      const wav=await SpindleWave.wav(pcm,"Independent Rowan · 3."+version.at(-1)+" · original test · "+hash(pcm),48000).arrayBuffer();
      assert.equal(hash(Buffer.from(wav,44,pcm.byteLength)),hash(pcm));
      fs.writeFileSync(dir+"/Rowan-"+version+".wav",Buffer.from(wav));
    }
  })();
}
