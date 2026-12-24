// Fixed grammar of original exercises. No files, command line text or recordings.
"use strict";
const crypto=require("node:crypto"),rate=24000;
for(const f of ["english26","speech26","speech27","neural28","engine29","context32"])require("../extension/"+f);
const words=s=>s.split(" ");
const where=words("gate path tide shore steps bridge hill street field woods stream road rock tower wall bend barn village beach house");
const things=words("bird boat horse fox child dog cat kite ship train bell owl bee crow goat hen moth mouse wolf swan");
const looks=words("small red bright lost quiet young swift grey last little dark white black green first blue wild slow good lone");
const time=words("dawn noon dusk night day sunrise sunset midnight daybreak twilight");
function sentence(i){
  const a=where[i%20],b=things[Math.floor(i/20)%20],c=looks[Math.floor(i/400)%20],d=time[Math.floor(i/57)%10];
  const phrase=[
    'At '+d+', we saw the '+c+' '+b+' near the '+a+'.',
    'Was that the '+c+' '+b+' by the '+a+' at '+d+'?',
    'Look! The '+c+' '+b+' is still near the '+a+'.',
    'I thought the '+c+' '+b+' had gone past the '+a+'.',
    'Yes, the '+c+' '+b+' is safe by the '+a+' now.',
    'Oh no! We lost the '+c+' '+b+' near the '+a+'.',
    'Please stay by the '+a+' and watch the '+c+' '+b+'.',
    'Can you see the '+c+' '+b+' from the '+a+'?',
    'By the '+a+', the '+c+' '+b+' was all alone.',
    'We found the '+c+' '+b+' at the '+a+' just before '+d+'.'
  ][Math.floor(i/8000)];
  // Fixed tongue movements, prolonged vowels, changes in expression and whispers.
  return phrase+[""," Oh, wait."," We knew.",""," Why now?",""," Hush.",""," Stay.",""][i%10];

}
const modes=Object.keys(SpindleVoice29.moods),unique=new Set(),combos=new Set(),styles=new Set(),runs=new Set();
const digest=crypto.createHash("sha256"),counts=[0,0];
let frames=0,seed=330173;
const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
const voices=["Rowan",...SpindleVoice29.names.filter(v=>v!=="Rowan")];
const blocks=[];
for(let index=0;index<50000;index++){
  const text=sentence(index*3571%80000);
  if(unique.has(text))throw Error("Duplicate exercise "+text);
  unique.add(text);digest.update(text+"\n");
  for(let trial=0;trial<3;trial++){
    const k=index*3+trial,style=(k*7+Math.floor(index/24))%48;
    const name=trial?voices[((index+trial*5)%11)+1]:"Rowan";
    const direction={lead:modes[style%11],shade:modes[(style*3+2+Math.floor(style/11))%11],blend:[0,22,40,62,78][Math.floor(style/11)]};
    styles.add(JSON.stringify(direction));
    const {v,score,items}=SpindleVoice29.prepare(text,name,{closure:Math.floor(23+rand()*53),elasticity:Math.floor(40+rand()*54),tension:Math.floor(21+rand()*53),pressure:Math.floor(10+rand()*80)},"",.95+.23*rand(),direction,4);
    const rows=[];
    const sustain=trial===2&&index%4===0;
    if(sustain)for(const e of score.plan)if(SpindleEnglish.vowels.includes(e.p)){
      e.ms*=1.5;
      const extra=Math.round(e.n*.5);
      e.n+=extra;frames+=extra;
    }
    frames+=score.frames;
    const phones=score.plan.map(e=>e.p);
    for(let i=0;i+2<phones.length;i++)combos.add(phones.slice(i,i+3).join("-"));
    for(let i=0;i+6<phones.length;i++)runs.add(phones.slice(i,i+7).join("-"));
    SpindleContext32.walk(score,items,v,(e,x)=>{
      if(x.length!==32||!x.every(Number.isFinite))throw Error("Bad score");
      const [a,b,c,d,h,f,g,j,u,s,p,r,t,w,z,hz,amp,ms,air,drive,push,stress,weak,pos,focus,end,ask,left,right,mood,close,pressure]=x;
      const arc=Math.sin(Math.PI*pos),rise=ask*(pos**3),accent=stress*(.33+.45*focus)-weak*.24;
      const energy=.3*drive+.22*pressure+.25*push+.23*accent;
      // Predict a smooth voiced onset and release, with greater articulation
      // on stressed and open vowels and less closing pressure on held vowels.
      const glide=u*(d+w)*.5,soft=u*(.17+.16*close+.09*ms);
      const target=[.38*arc-.32*pos+.3*mood+.2*left+.08*glide,
        accent*(1-.18*glide)+.3*arc+.18*energy+.22*rise,.62*rise-.44*end+.19*right+.17*mood,
        .32*end+.4*accent+.08*glide+.11*arc-.25*weak-.13*energy,
        energy-.19*end-.16*s+.1*mood,.35*air+.2*end-.12*pressure+.12*(1-u),
        .25*(a+p-2*f)+.28*(b+r-2*g)+.19*close-.14*mood-.09*glide,
        .28*(d+w)+.23*u+.16*glide+.12*weak-.26*s,.35*pressure+.38*close+.22*energy-.15*hz-soft];
      rows.push(...x,...target,e.n,Number(index%10===9));
    });
    counts[+(index%10===9)]+=rows.length/43;
    blocks.push(Buffer.from(new Float32Array(rows).buffer));
    if(blocks.length===500){process.stdout.write(Buffer.concat(blocks));blocks.length=0;}
  }
}
console.error(JSON.stringify({seed:330173,lines:unique.size,readings:150000,hours:frames/rate/3600,styles:styles.size,
  voices,sevenPhoneSequences:runs.size,triphones:combos.size,sourceHash:digest.digest("hex"),training:counts[0],validation:counts[1]}));
for(const b of blocks)process.stdout.write(b);
