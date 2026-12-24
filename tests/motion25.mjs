import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import "../extension/motion.js";
const M=globalThis.SpindleMotion;
const base={scene:"guarded",mode:"master",region:"en-GB",strength:80,hidden:55,tempo:0,lift:0,gap:0};
for(const bad of [{source:"file"},{media:"x"},{scene:"__proto__"},{strength:101},{region:"en-IE"},{lift:NaN}]){
  assert.throws(()=>M.plan({...base,...bad}));
}
const clean=M.plan({...base,strength:0});
const generated=[];
for(const scene of Object.keys(M.scenes)){
  const spec={...base,scene};
  assert.deepEqual(M.plan({...spec,strength:0}).beats,clean.beats);
  assert.notDeepEqual(M.plan({...spec,hidden:0}).beats,M.plan({...spec,hidden:100}).beats);
  for(const region of Object.keys(M.regions)){
    assert.deepEqual(M.plan({...spec,region}).beats,M.plan(spec).beats);
    for(const strength of [0,50,100])for(const take of [0,1,2]){
      const p={mix:{},natural:{values:{}},pace:100,notes:""};
      const plan=M.direct(p,{...spec,region,strength,tempo:15,lift:3,gap:-80},take);
      for(const b of plan.beats){
        assert.ok(b.duration>0&&b.gap>0&&Object.values(b).every(Number.isFinite));
      }
      for(const n of Object.values({...p.mix,...p.natural.values}))assert.ok(Number.isInteger(n)&&n>=0&&n<=100);
      assert.ok(p.pace>=65&&p.pace<=140&&p.notes.length<=140);
      generated.push(p);
    }
  }
}
for(const file of ["motion.js","rehearsal.js"]){
  const code=readFileSync("extension/"+file,"utf8");
  assert.doesNotMatch(code,/fetch\(|WebSocket|XMLHttpRequest|localStorage|indexedDB|sessionStorage|chrome\.|getUserMedia|speechSynthesis|postMessage|FileReader|https?:/);
}
console.log(generated.length+" direction checks passed, including equal regional baselines and zero-intensity controls.");
