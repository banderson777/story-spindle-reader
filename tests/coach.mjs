import assert from "node:assert/strict";
import {coach,controlsFor,learn,actorRequest,assemble,gapFrames,axes,pcm,waveHeader,reaction} from "../extension/actor.js";
const settings={intensity:65,autoAct:true,style:"Warm",actingMode:"natural",learn:true};
const role={name:"Mara",profile:"",aliases:[],psychology:{relationship:"Protective of Ellis",restraint:85}};
const l={speaker:"Mara",text:"We're safe.",dialogue:true,stage:"relieved",direction:"relieved",intent:"calm Ellis",number:1,
  mind:{underlying:"fear",surface:"relief",delivery:"Release tension"}};
const raw={pace:100,mix:{fear:85,anger:70},emphasis:2};
const frame=()=>({text:l.text,performance:raw,pause:150});
const v=controlsFor(role,settings,{});
const take=coach(frame(),l,role,v,settings);
assert.equal(take.text,l.text);
assert.equal(take.performance.projection,-27);
assert.equal(take.performance.emphasis,0);
assert(!take.performance.mix.anger);
assert.equal(raw.mix.anger,70);
assert.equal(coach(frame(),{...l,acting:raw},role,v,settings).performance.mix.anger,70);
assert.equal(Object.keys(axes).length,16);
for(const key of Object.keys(axes)){
  const high={...v,[key]:100};
  if(key==="reaction")assert.ok(reaction(l,role,high,150)>150);
  else assert.notDeepEqual(coach(frame(),l,role,high,settings),take,key);
}
assert.equal(reaction({...l,stage:"interrupting"},role,v,400),-280);
const past={...l,directed:"Gemma",listener:"Ellis"};
const request=actorRequest([past,l],[role],{start:1,end:2},true);
assert.match(request.known[0][2],/Protective of Ellis/);
assert.match(request.known[0][2],/fear/);
let prefs={};
for(let i=0;i<100;i++)prefs=learn(prefs,"Too fast",v);
assert.equal(controlsFor(role,settings,prefs).speed,20);
assert.equal(controlsFor(role,{...settings,learn:false},prefs).speed,50);
function wav(n,x){return new Blob([waveHeader(n),new Int16Array(n).fill(x)]);}
const mix=await assemble([{audio:wav(1000,9000),pause:-300},{audio:wav(400,12000),pause:0}]);
const a=new Int16Array(await (await pcm(mix)).arrayBuffer());
assert.equal(a.length,1400+gapFrames(-300,1000,400));
assert.equal(a[799],9000);assert.equal(a[800],21000);assert.equal(a.at(-1),12000);
console.log("All 16 controls, manual priority, emotional memory, bounded feedback and short replies passed.");
