const assert=require("node:assert/strict");
const fs=require("node:fs");
for(const file of ["register26","wave26","english26","speech26"])require("../extension/"+file+".js");
const voice=SpindleSpeech,wave=SpindleWave;
const example="Can you hear the river?";
const data=pcm=>Buffer.from(pcm.buffer);
(async()=>{
  await wave.checkRegister(SpindleRegister);
  const preset=voice.render(example),baseline=data(preset.pcm);
  assert.equal(Object.keys(preset.values).length,24);
  assert.ok(data(voice.render(example).pcm).equals(baseline));
  for(const key of Object.keys(preset.values)){
    const sample=voice.render(example,"Reed",{[key]:100});
    assert.ok(!data(sample.pcm).equals(baseline),key);
    assert.equal(sample.metrics.clipped,0);
    assert.throws(()=>voice.render(example,"Reed",{[key]:121}));
  }
  assert.throws(()=>voice.render(example,"bm_george"));
  assert.throws(()=>voice.render(example,"Reed",{reference:"unreviewed"}));
  assert.throws(()=>voice.render(example,"Reed",{},"hear = INVALID"));
  assert.throws(()=>voice.render("a".repeat(6001)));
  assert.throws(()=>voice.analyze(new Float32Array(200),[],[]));
  assert.throws(()=>voice.analyze(Float32Array.of(NaN),[],[]));
  assert.deepEqual(SpindleEnglish.parse("River.","river = R AY V ER")[0].phones,["R","AY","V","ER"]);
  assert.equal(SpindleEnglish.parse("12.5").map(item=>item.word).join(" "),"twelve point five");
  assert.ok(voice.render(example,"Reed",{},"",1.5).pcm.length<baseline.length/4);
  const parts=voice.names.map(name=>voice.render(example,name).pcm);
  const samples=wave.pcm16(wave.join(parts));
  const info="Story Spindle 2.6 • Independent English • no weights or recordings. "+voice.names.join(", ")+"\nPCM SHA-256 "+await wave.digest(samples);
  const audio=Buffer.from(await wave.wav(samples,info).arrayBuffer());
  const blob=new Blob([samples]);
  assert.ok(Buffer.from(await wave.wav(blob,info).arrayBuffer()).equals(audio));
  assert.equal(wave.read(audio.buffer.slice(audio.byteOffset,audio.byteOffset+audio.byteLength)).length,samples.length);
  if(process.argv.includes("--preview"))fs.writeFileSync("docs/independent-2.6-demo.wav",audio);
  console.log("Passed all 24 controls, bounds, deterministic audio, pronunciation, numbers, review and both WAV paths.");
})().catch(e=>{console.error(e);process.exitCode=1;});
