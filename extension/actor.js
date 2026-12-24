// Attribution is metadata. Only the original line text reaches synthesis.
import {addPerson,resolveName} from "./book.js";

export function sceneBatches(lines){
  const batches=[];
  for(let i=0;i<lines.length;){
    const start=i;
    let size=0;
    while(i<lines.length&&lines[start].scene===lines[i].scene&&i-start<12&&size<2100)size+=lines[i++].text.length;
    batches.push({start,end:i,chapter:lines[start].chapter});
  }
  return batches;
}
const clearName=name=>typeof name==="string"&&name.trim().length>0&&name.length<=70&&
  !/^(unknown|narrator|speaker(?: \d+)?|he|she|they|i|we|you|it|none|null|unspecified)$/i.test(name.trim());

export function castTurns(lines,cast,start=0,end=lines.length){
  const history=[],pinned=new Map();
  for(let i=start;i<end;i++){
    const l=lines[i];
    if(l.dialogue&&l.manual&&l.speaker!=="Unknown")pinned.set(l.turn,l.speaker);
    if(l.attribution&&!l.manual)addPerson(cast,{name:l.attribution});
  }
  let from=start;
  while(from>0&&lines[from-1].scene===lines[start].scene&&start-from<40)from--;
  let scene=-1;
  for(let i=from;i<end;i++){
    const line=lines[i];
    if(scene!==line.scene){scene=line.scene;history.length=0;}
    if(!line.dialogue){
      if(i>=start&&!line.manual)Object.assign(line,{speaker:"Narrator",review:false,evidence:line.label?"Script label":"Narration"});
      continue;
    }
    const last=history.at(-1),previous=history.at(-2);
    const vocative=line.text.match(/^([\p{Lu}][\p{L}’'-]+)[,!]/u);
    const explicit=vocative&&resolveName(cast,vocative[1]);
    if(i>=start&&!line.manual){
      let name="",evidence="",review=false;
      const model=line.proposal,manual=pinned.get(line.turn);
      const recent=last&&i-last.index<=3;
      const localPair=recent&&previous&&last.paragraph-previous.paragraph<=3&&
        previous.name!==last.name&&clearName(last.name)&&clearName(previous.name)&&
        new Set(history.slice(-5).map(t=>t.name)).size===2;
      if(manual){name=manual;evidence="Corrected turn";}
      else if(line.attribution){name=line.attribution;evidence=line.label?"Script label":"Dialogue tag";}
      else if(last?.turn===line.turn&&clearName(last.name)){
        name=last.name;evidence="Same quotation";review=last.review;
      }else if(last&&line.paragraph===last.paragraph&&i===last.index+2&&
          !lines[i-1].dialogue&&/[,—]\s*$/.test(lines[i-1].text)&&clearName(last.name)){
        name=last.name;evidence="Interrupted line";review=last.review;
      }else if(clearName(model?.speaker)&&(!explicit||explicit!==resolveName(cast,model.speaker))){
        name=model.speaker;evidence="Gemma context";review=model.review!==false||!resolveName(cast,name);
      }else if(localPair&&line.paragraph!==last.paragraph&&line.turn!==last.turn&&previous.name!==explicit?.name){
        name=previous.name;evidence="Alternating turns";review=true;
      }
      const actor=name==="Narrator"?{name}:clearName(name)&&addPerson(cast,{name});
      line.speaker=actor?.name||"Unknown";
      line.evidence=actor?evidence:"Unresolved";
      line.review=!actor||review;
    }
    if(i>=start){
      const addressed=resolveName(cast,line.proposal?.listener);
      const other=history.slice(-6).reverse().find(t=>t.name!==line.speaker&&clearName(t.name)&&i-t.index<=8);
      const who=explicit?.name||addressed?.name||other?.name;
      line.listener=who&&who!==line.speaker?who:"";
      line.listenerInferred=!!line.listener&&!explicit;
    }
    const turn={index:i,name:line.speaker,paragraph:line.paragraph,turn:line.turn,review:line.review};
    if(last?.turn===line.turn||(last?.paragraph===line.paragraph&&last.name===line.speaker))history.pop();
    history.push(turn);
  }
}

export function actorRequest(lines,cast,g,useAI){
  const rows=lines.slice(g.start,g.end);
  const previous=lines.slice(Math.max(0,g.start-6),g.start).filter(l=>l.scene===rows[0].scene);
  const recent=new Map();
  for(let i=g.start-1;i>=0&&recent.size<cast.length;i--){
    const l=lines[i];
    if(l.dialogue&&l.directed&&!recent.has(l.speaker))recent.set(l.speaker,
      [l.listener,l.mind?.underlying,l.mind?.surface,l.intent].filter(Boolean).join(" / ").slice(0,120));
  }
  const focus=new Set([...rows,...previous].map(l=>l.speaker));
  let remaining=4600;
  const known=[...cast].sort((a,b)=>Number(focus.has(b.name))-Number(focus.has(a.name))).slice(0,50).map(a=>{
    const notes=[a.profile.slice(0,120)];
    if(focus.has(a.name)||recent.has(a.name)||a.psychology){
      if(a.psychology)notes.push(Object.entries(a.psychology).filter(([,v])=>v!=="").map(([k,v])=>k+" "+String(v).slice(0,65)).join(", "));
      if(recent.get(a.name))notes.push("Earlier listener, emotions and aim "+recent.get(a.name));
    }
    const summary=notes.filter(Boolean).join(" • ").slice(0,remaining);
    remaining-=summary.length;
    return [a.name,a.aliases.slice(0,4),summary];
  });
  return {op:"vd.performance",action:"scene",ai:useAI,known,
    previous:previous.map(l=>[l.speaker,l.text,l.direction]),
    following:lines.slice(g.end,g.end+2).filter(l=>l.scene===rows[0].scene).map(l=>l.text),
    rows:rows.map((l,j)=>[j,l.dialogue?"D":"N",l.text,l.manual?l.speaker:l.attribution||"",l.stage||l.tag||""])};
}

export function acceptScene(lines,cast,g,result){
  const scene=lines.slice(g.start,g.end);
  const names=scene.map(l=>l.text+" "+(l.attribution||"")).join(" ").toLowerCase();
  for(const person of result.cast||[]){
    if(clearName(person?.name)&&names.includes(person.name.toLowerCase()))addPerson(cast,person);
  }
  for(const [j,line] of scene.entries()){
    const cue=result.cues.find(c=>c.index===j)||{};
    const name=resolveName(cast,cue.speaker)?.name;
    line.proposal={speaker:name||"Unknown",listener:cue.listener,review:cue.review||!line.attribution};
    line.mind=cue.mind;
    line.intent=cue.intent||"";
    line.beat=cue.beat;
    if(!line.manual||line.speakerOnly)line.direction=line.stage||cue.direction||"";
    line.suggestion=cue.performance;
    line.directed=result.method;
  }
  castTurns(lines,cast,g.start,g.end);
}

export function clockTime(frames){
  const ms=Math.round(frames/24);
  const pad=(x,n=2)=>String(x).padStart(n,"0");
  return pad(Math.floor(ms/3600000))+":"+pad(Math.floor(ms/60000)%60)+":"+pad(Math.floor(ms/1000)%60)+"."+pad(ms%1000,3);
}
export function cueSheet(lines,chapters,settings,payload,stamp){
  let frames=0;
  return lines.map((line,i)=>{
    const data=payload(line);
    if(!line.timing||line.timing.key!==stamp(data))throw Error("Time the scene again after changing a voice or direction.");
    const start=frames,end=start+line.timing.frames;
    const gap=gapFrames(data.pause,line.timing.frames,lines[i+1]?.timing?.frames,line.timing,lines[i+1]?.timing);
    frames=end+gap;
    return {passage:line.number+1,chapter:chapters[line.chapter].title,scene:line.scene+1,
      speaker:line.speaker,performedBy:settings.mode==="cast"&&resolveName(settings.cast,line.speaker)?line.speaker:"Narrator",
      voice:data.voice,listener:line.listener||"",review:!!(line.review||line.interpretationReview),basis:line.manual?"Manual":line.evidence,
      start:clockTime(start),end:clockTime(end),startFrame:start,endFrame:end,pauseMs:gap/24,
      ...(data.human?{speechStartFrame:start+line.timing.lead,speechEndFrame:end-line.timing.trail,
        targetGapMs:data.pause,continuation:line.timing.continuation,engine:data.engine}:{}),
      ...(line.mind?{interpretation:line.mind}:{}),
      ...(data.learning?{learningVersion:data.learning.id,actingStyle:data.learning.style,
        outward:data.learning.surface,underlying:data.learning.hidden}:{}),
      direction:line.direction,intent:line.intent||"",text:line.text};
  });
}
export function vtt(sheet){
  const escape=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replace(/[\r\n]/g," ");
  return "WEBVTT\n\n"+sheet.map(c=>c.passage+"\n"+c.start+" --> "+c.end+"\n<v "+escape(c.speaker)+">"+escape(c.text)+"</v>\n").join("\n");
}
export function waveHeader(frames){
  if(frames>2100000000)throw Error("Export a chapter at a time.");
  const header=new ArrayBuffer(44),v=new DataView(header);
  for(const [i,s] of [[0,"RIFF"],[8,"WAVEfmt "],[36,"data"]])new Uint8Array(header,i,s.length).set(new TextEncoder().encode(s));
  for(const [i,n] of [[4,36+frames*2],[16,16],[24,24000],[28,48000],[40,frames*2]])v.setUint32(i,n,true);
  for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true);
  return header;
}
export async function pcm(blob){
  const v=new DataView(await blob.arrayBuffer());
  for(let i=12;i+8<=v.byteLength;){
    const size=v.getUint32(i+4,true);
    if(v.getUint32(i)===0x64617461&&size>0&&i+8+size<=v.byteLength)return blob.slice(i+8,i+8+size);
    i+=8+size+(size&1);
  }
  throw Error("Invalid local audio. Try another take.");
}

// Shared by the extension and the loopback Studio page.
export const axes={
 intensity:["Emotional intensity","Subtle","Powerful"],
 restraint:["Emotional restraint","Open","Guarded"],
 variation:["Natural variation","Steady","Spontaneous"],
 rhythm:["Conversational rhythm","Formal","Casual"],
 breathing:["Breathing","Quiet","Audible"],
 hesitation:["Hesitation","Certain","Uncertain"],
 tension:["Vocal tension","Relaxed","Tense"],
 leakage:["Emotional leakage","Hidden","Revealing"],
 pitch:["Pitch variation","Level","Animated"],
 dynamics:["Dynamic range","Even","Wide"],
 reaction:["Reaction time","Quick","Considered"],
 intimacy:["Intimacy","Distant","Close"],
 articulation:["Articulation","Casual","Precise"],
 vulnerability:["Vulnerability","Guarded","Exposed"],
 emphasis:["Dramatic emphasis","Light","Strong"],
 consistency:["Performance consistency","Flexible","Steady"]
};
export const traits=["confidence","openness","anxiety","impulsiveness","sarcasm","restraint"];
const bound=(n,a=0,b=100)=>Math.min(b,Math.max(a,Math.round(n)));
const adjust=(base,offset)=>bound(base+offset);
export const feedback={
 "Too dramatic":{intensity:-9,restraint:6,emphasis:-6},
 "Too robotic":{variation:9,rhythm:7,pitch:5,consistency:-4},
 "Too emotional":{restraint:9,leakage:-8},
 "Insufficient emotion":{intensity:8,leakage:6},
 "Too fast":{speed:-5,reaction:6},
 "Unnatural pauses":{hesitation:-7,reaction:-4},
 "Incorrect interpretation":{restraint:4,intensity:-4},
 "Perfect performance":{}
};
export function learn(previous,choice,current){
  const out={...previous};
  for(const [k,v] of Object.entries(feedback[choice]))out[k]=bound((out[k]||0)+v,-30,30);
  if(choice==="Perfect performance"){
    for(const k of Object.keys(axes))out[k]=bound(((out[k]||0)*2+(current[k]??50)-50)/3,-30,30);
  }
  return out;
}
export function controlsFor(role,settings,global){
  const v={};
  for(const k of [...Object.keys(axes),"speed"]){
    const bias=settings.learn?(global[k]||0)+(role.likes?.[k]||0):0;
    v[k]=adjust(role.controls?.[k]??50,bias);
  }
  return v;
}
export function reaction(next,role,v,ms){
  if(!next?.dialogue)return ms;
  if(/\b(interrupts?|interrupting|cuts? in|cutting in|overlapping)\b/i.test(next.stage||""))return -280;
  return bound(ms+(v.reaction-50)*6-((role.psychology?.impulsiveness??50)-50)*2,0,5000);
}
export function coach(data,line,role,v,settings,take=0){
  // Never mutate the editor's performance, delivery guide or saved voice.
  const manual="acting" in line||line.manual&&!line.speakerOnly||"defaultActing" in role;
  const p={style:"Natural",pace:100,pauseAfter:0,pauseMs:250,notes:"",emphasis:0,end:"",turn:60,...data.performance};
  const mix=p.mix={...p.mix};
  const m=line.mind||{},psych=role.psychology||{};
  const explicitly=line.stage||line.tag||"";
  const context=[explicitly,line.direction,m.surface,line.intent].join(" ").toLowerCase();
  const soft=/relie|reassur|comfort|calm|sooth|gentle/.test(context);
  const whisper=!!mix.whisper||/whisper|hush/.test(context);
  const loud=!!mix.shout||/\b(shout|yell|scream)/.test(explicitly.toLowerCase());
  const restraint=bound(v.restraint+((psych.restraint??m.restraint??50)-50)*.5-((psych.openness??50)-50)*.3);
  const energy=(.58+v.intensity/110)*(1.25-restraint/155)*settings.intensity/65;
  if(!manual&&settings.autoAct){
    if(soft&&!loud){
      for(const key of ["anger","fear","distress","excitement","tremble","stutter","frustration"])
        if(!explicitly.toLowerCase().includes(key))delete mix[key];
      mix.relief=Math.max(mix.relief||0,48);
      p.emphasis=0;
      p.end="";
    }
    for(const k of Object.keys(mix)){
      if(k==="whisper"||k==="shout")continue;
      mix[k]=bound(mix[k]*energy*(take===1?.7:1),0,soft?62:87);
    }
    const bias=(k,n)=>{if(n>0)mix[k]=bound((mix[k]||0)+n);};
    bias("confidence",((psych.confidence??50)-50)*.36);
    bias("nervousness",((psych.anxiety??50)-50)*.42);
    bias("sarcasm",((psych.sarcasm??50)-50)*.28);
    bias("vulnerability",(v.vulnerability-50)*.6);
    bias("hesitation",(v.hesitation-50)*.55);
    const hidden=(m.underlying||"").toLowerCase();
    if(v.leakage>50&&hidden)for(const k of ["anger","sadness","fear","pain","nervousness","relief","surprise"])
      if(hidden.includes(k))bias(k,(v.leakage-50)*.65);
    if(!settings.intensity)for(const k of Object.keys(mix))delete mix[k];
    const emphasis=soft&&!loud?"Low conversational voice, release tension gently, soften the last words":
      whisper?"A close quiet whisper":loud?"Project clearly":
      restraint>62?"Underplay the emotion, keep control":"Speak to one listener at conversational volume";
    const style=take===1?"Understated and unhurried":take===2?"Respond spontaneously with a gentle finish":
      take===3?"Speak simply with minimal stress":psych.style;
    const cue=whisper?"Whisper softly":emphasis;
    const note=[cue,style,v.tension<34?"Loose and relaxed":v.tension>66?"Tight and tense":"",
      v.leakage>65&&hidden?"Hint of "+hidden:"",m.delivery||line.direction].filter(Boolean).join(", ");
    p.notes=settings.intensity?note.slice(0,140):"Even neutral reading";
    data.hint=settings.intensity?[line.stage,line.intent,psych.motivation,settings.style==="Custom"?settings.custom:settings.style].filter(Boolean).join(". "):"Neutral";
    if(soft&&!loud)p.pace=Math.min(p.pace,99);
    if(!p.pauseAfter&&v.hesitation>75&&line.text.split(/\s+/).length>2){p.pauseAfter=1;p.pauseMs=130;}
  }
  const val={...p.natural?.values};
  for(const [key,k] of Object.entries({breathing:"breathing",pitch:"pitch",rhythm:"rhythm",stress:"emphasis",
    articulation:"articulation",hesitation:"hesitation",emotion:"dynamics",texture:"variation",ending:"tension"})){
    val[key]=adjust(val[key]??50,(v[k]-50)*(key==="texture"?1.5-v.consistency/100:1));
  }
  const variation=(v.variation-50)*(100-v.consistency)/500;
  const delta=(v.speed-50)+(v.tension-50)*.09+variation*Math.sin(2.4*(line.number+1))+(take===1?-4:take===2?3:0);
  p.pace=bound(p.pace+delta,65,140);
  val.texture=bound(val.texture-(v.consistency-50)*.25);
  p.natural={...p.natural,values:val};
  if(settings.actingMode==="cut"||take)p.natural.retries=0;
  const base=whisper?-33:loud?-18:soft?-27:-23;
  const distance=/\b(distant|far away|across the room)\b/i.test(explicitly)?-5:0;
  p.projection=bound(-23+(base+23)*(.55+v.dynamics*.009)+(v.intimacy-50)*.08+(v.tension-50)*.045+distance,-42,-13);
  if(take)data.variant=(data.variant||0)+take*100000;
  data.performance=p;
  return data;
}

export function gapFrames(ms,n,next,a,b){
  const frames=ms*24-(a?.trail!=null&&b?.lead!=null?a.trail+b.lead:0);
  return frames>=0?frames:-Math.min(-frames,Math.floor(n/2),Math.floor((next||0)/2));
}
export async function assemble(chunks){
  const parts=[];let total=0,tail=new Int16Array();
  for(const {audio,pause,gap=pause*24} of chunks){
    const raw=await pcm(audio);
    const n=raw.size/2;
    const overlap=Math.min(tail.length,Math.floor(n/2));
    const hold=Math.min(Math.floor(n/2),Math.max(0,-gap));
    if(overlap){
      const b=new Int16Array(await raw.slice(0,2*overlap).arrayBuffer());
      const a=tail.slice(-overlap),sum=new Int32Array(overlap);
      let max=32000;
      for(let i=0;i<overlap;i++){sum[i]=a[i]+b[i];max=Math.max(max,Math.abs(sum[i]));}
      const scale=32000/max;
      for(let i=0;i<overlap;i++)a[i]=Math.trunc(sum[i]*scale);
      parts.push(tail.slice(0,-overlap),a);
    }else if(tail.length)parts.push(tail);
    parts.push(raw.slice(overlap*2,(n-hold)*2));
    tail=hold?new Int16Array(await raw.slice(-hold*2).arrayBuffer()):new Int16Array();
    if(gap>0)parts.push(new Uint8Array(gap*2));
    total+=n+Math.max(0,gap)-overlap;
    if(total>2100000000)throw Error("Export a chapter at a time.");
  }
  return new Blob([waveHeader(total),...parts,tail],{type:"audio/wav"});
}
