const assert=require("node:assert/strict"),crypto=require("node:crypto");
for(const module of ["english26","speech26","speech27"])require("../extension/"+module);
const n=SpindleNatural,hash=r=>crypto.createHash("sha256").update(r.pcm).digest("hex");
const text="Finally, I thought YOU were gone. Are you sure?";
const speak=(values={},opts={},s=text)=>n.render(s,"Reed",values,"",1,opts);
const plain=speak(),baseline=hash(plain);
assert.equal(hash(speak()),baseline);
assert.equal(Object.keys(n.controls).length,40);
assert.equal(n.labels.length,16);
for(const k of Object.keys(n.controls)){
  assert.notEqual(hash(speak({[k]:100})),baseline,k);
  assert.throws(()=>speak({[k]:-1}));
  assert.throws(()=>speak({[k]:Infinity}));
}
for(const name of n.names){
  for(const limit of [0,100]){
    const v=n.voice(name);
    for(const k of Object.keys(v))v[k]=k==="age"?(limit?120:1):limit;
    const {metrics:m,plan,pcm}=n.render(text,name,v);
    assert.equal(m.clipped,0);assert.ok(pcm.every(Number.isFinite));
    assert.equal(pcm.length,plan.reduce((total,e)=>total+e.n,0));
  }
}
assert.equal(plain.items[plain.phrases[1].focus].word,"you");
assert.equal(plain.phrases[0].mood,"Relief");
assert.notEqual(hash(speak({}, {}, "I thought YOU were gone.")),hash(speak({}, {}, "I thought you were gone.")));
const test="I thought you were gone.";
assert.equal(new Set(Object.keys(n.moods).map(lead=>hash(speak({},{lead},test)))).size,Object.keys(n.moods).length);
assert.equal(hash(speak({},{lead:"Joy",shade:"Fear",blend:100})),hash(speak({},{lead:"Fear"})));
assert.equal(speak({casual:100},{},"Would you like a cup of tea?").items[0].phones.at(-1),"JH");
assert.equal(speak({},{region:"Southern British"},"Last").items[0].phones[1],"AA");
assert.equal(n.render("Last","Reed",{},"last = L AE S T",1,{region:"Southern British"}).items[0].phones[1],"AE");
for(const [k,mood] of Object.entries({inhale:"Neutral",exhale:"Neutral",sigh:"Relief",catch:"Fear",laugh:"Joy",break:"Sadness",whisper:"Whisper",tremble:"Fear",wait:"Neutral",tire:"Neutral"})){
  const take=chance=>hash(speak({hesitate:100,fatigue:90},{lead:mood,effects:{[k]:[100,chance]}},test));
  assert.notEqual(take(100),take(0),k);
}
assert.throws(()=>n.design({format:"Spindle numerical design 2.7",values:n.voice(),voice:"Reed",direction:{reference:"bad"}}));
assert.throws(()=>speak({},{lead:"George"}));
assert.throws(()=>speak({},{effects:{laugh:[200,1]}}));
assert.throws(()=>speak({},{model:"Kokoro"}));
assert.throws(()=>speak({},{}, "A ".repeat(3001)));
console.log("All 40 controls, extrema, 10 cues, focus, direction blends, articulation, design validation and boundaries passed.");
