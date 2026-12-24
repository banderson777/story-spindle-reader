// Keep the author's text separate from model output. Only metadata is editable.
export function parseBook(text,{labels=false}={}) {
  const lines = [], chapters = [];
  let paragraph=0,turn=0,scene=0;
  const sentences = new Intl.Segmenter("en-GB",{granularity:"sentence"});
  function append(fragment, dialogue) {
    for (const {segment} of sentences.segment(fragment)) {
      let s = segment.trim();
      while (s) {
        let n = s.length;
        if (n > 290) {
          const space = s.lastIndexOf(" ",290);
          n = space > 90 ? space : /[\uD800-\uDBFF]/.test(s[289]) ? 289 : 290;
        }
        const part = s.slice(0,n).trim();
        if (/[\p{L}\p{N}]/u.test(part)) {
          lines.push({text:part, dialogue, chapter:chapters.length-1,paragraph,scene,turn:dialogue?turn:null,speaker:dialogue?"Unknown":"Narrator",
                      direction:part.endsWith("?")?"Curious, gently rising.":part.endsWith("!")?"Emphatic, clear.":"", review:dialogue});
        }
        s = s.slice(n).trimStart();
      }
    }
  }
  for (let para of text.split(/\r\n?|\n/)) {
    para = para.trim();
    if (!para) continue;
    paragraph++;
    if(/^(?:\*\s*){3,}$|^(?:-\s*){3,}$|^scene\s+\w+/i.test(para))scene++;
    const heading = para.length < 120 && /^(?:#{1,3}\s+|(?:chapter|part|book)\s+[\w-]+|prologue\b|epilogue\b)/i.test(para);
    if (!chapters.length || heading) chapters.push({title:heading?para.replace(/^#+\s*/,""):"Opening", start:lines.length});
    if(heading)scene++;
    const label=labels&&!heading&&para.match(/^([\p{L}][\p{L}\p{N} .’'_-]{0,54}?)\s*(?:\(([^()]{1,100})\)|\[([^\[\]]{1,100})\])?\s*:\s+(.+)$/u);
    if(label){
      const first=lines.length,name=label[1].trim();
      turn++;
      append(label[4].replace(/^(?:“(.*)”|"(.*)")$/u,(_,a,b)=>a??b),!/^narrator$/i.test(name));
      for(const line of lines.slice(first)){
        line.label=name;line.stage=label[2]||label[3]||"";
        if(line.dialogue)line.attribution=name;
      }
      continue;
    }
    let pos=0;
    const quotes = /“[^”]*”|"[^"]*"|‘.*?’(?!\p{L})|(?<!\p{L})'.+?'(?!\p{L})/gu;
    for (const match of para.matchAll(quotes)) {
      const before=para.slice(pos,match.index);
      append(before,false);
      turn++;
      const first = lines.length;
      append(match[0].slice(1,-1),true);
      pos = match.index + match[0].length;
      // A direct attribution in the same paragraph takes priority over a
      // speculative model assignment, including when a scene ends here.
      const after = para.slice(pos).trimStart();
      const named = after.match(/^(\p{Lu}[\p{L}’'-]*(?: \p{Lu}[\p{L}’'-]*){0,2})\s+(?:said|whispered|replied|asked|answered|cried|murmured|shouted|called|added|insisted|explained|muttered|yelled|exclaimed|continued)\b/u)
        || after.match(/^(?:said|whispered|replied|asked|answered|cried|murmured|shouted|called|added|insisted|explained|muttered|yelled|exclaimed|continued)\s+(\p{Lu}[\p{L}’'-]*(?: \p{Lu}[\p{L}’'-]*){0,2})\b/u);
      const prefix=before.trim().match(/(?:^|[.!?]\s+|,\s+)(\p{Lu}[\p{L}’'-]*(?: \p{Lu}[\p{L}’'-]*){0,2})\s+(?:said|whispered|replied|asked|answered|cried|murmured|shouted|called|added|insisted|explained|muttered|yelled|exclaimed|continued|warned|sighed|screamed|snapped|began|promised)(?:\s+\w+ly)?[,：:]\s*$/u);
      const extra=after.match(/^(\p{Lu}[\p{L}’'-]*(?: \p{Lu}[\p{L}’'-]*){0,2})\s+(?:warned|sighed|screamed|snapped|began|promised|gasped|demanded)\b/u);
      const name=(named||extra||prefix)?.[1];
      for(let i=first;i<lines.length;i++){
        if(name&&!/^(?:He|She|They|I|We|You|It|The|His|Her|A|An)$/i.test(name))lines[i].attribution=name;
        lines[i].tag=(named||extra)?after.split(/[.!?]/)[0].slice(0,120):prefix?prefix[0].trim():"";
      }
    }
    append(para.slice(pos),false);
  }
  if (!lines.length) throw new Error("No readable text. Choose another passage.");
  return {lines,chapters};
}

// Numbers refer to the displayed list, including an Opening or Prologue.
// Filtering the original lines by membership keeps manuscript order.
export function parseChapterRange(value,count) {
  if(!count)throw Error("Load a manuscript first.");
  if(!value.trim())throw Error("Enter chapter numbers or ranges, such as 1-3, 6.");
  if(value.length>500)throw Error("Use at most 500 characters.");
  const selected=new Set();
  for(const part of value.split(",")){
    const match=part.trim().match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/);
    if(!match)throw Error("Separate chapters with commas and use a dash for a range.");
    const first=Number(match[1]),last=Number(match[2]??match[1]);
    if(first<1||first>count||last<1||last>count)
      throw Error("Use chapter numbers from 1 to "+count+".");
    if(first>last)throw Error("Put the lower number first in each range.");
    for(let i=first-1;i<last;i++)selected.add(i);
  }
  return selected;
}

export function chapterPicker($) {
  const field=$("chapterList"),list=$("chapterNumbers"),info=$("chapterInfo");
  function update(){
    const active=$("range").value==="custom";
    $("chapterRanges").hidden=!active;
    field.setCustomValidity("");
    if(!active)return null;
    let selected;
    try{
      selected=parseChapterRange(field.value,list.childElementCount);
      info.textContent=selected.size+" of "+list.childElementCount+" chapters in manuscript order · 1 file";
    }catch(e){
      selected=new Set();
      field.setCustomValidity(e.message);
      info.textContent=e.message;
    }
    field.setAttribute("aria-invalid",String(!selected.size));
    Array.from(list.children).forEach((item,i)=>item.classList.toggle("included",selected.has(i)));
    return selected;
  }
  function reset(chapters){
    field.value="";
    list.replaceChildren(...chapters.map(({title})=>{
      const item=document.createElement("li");
      item.textContent=title;
      return item;
    }));
    update();
  }
  return {reset,update};
}

export function batches(lines) {
  const groups=[];
  for (let i=0;i<lines.length;) {
    const start=i;
    let chars=0;
    while(i<lines.length && lines[i].chapter===lines[start].chapter && i-start<16 && chars<2600) {
      chars+=lines[i++].text.length;
    }
    groups.push({start,end:i,chapter:lines[start].chapter});
  }
  return groups;
}

export function resolveName(cast,name) {
  const same = s => s.toLowerCase()===String(name).trim().toLowerCase();
  return cast.find(c=>same(c.name)) || cast.find(c=>c.aliases.some(same));
}
export function addPerson(cast, raw) {
  const name = String(raw.name||"").trim().slice(0,70);
  if (!name || /^(?:narrator|unknown|none|null|unspecified)$/i.test(name)) return;
  let actor=resolveName(cast,name);
  if (!actor) {
    actor = {name,aliases:[],profile:"",voice:["bm_george","bf_isabella","bm_lewis","bf_emma"][cast.length] || "design",design:""};
    cast.push(actor);
  }
  if (!actor.profile) actor.profile=String(raw.profile||"").slice(0,300);
  for (const alias of Array.isArray(raw.aliases)?raw.aliases:[]) {
    if (typeof alias==="string" && alias.trim() && !resolveName(cast,alias)) actor.aliases.push(alias.trim().slice(0,70));
  }
  return actor;
}
export function applyScene(lines,cast,result) {
  for (const raw of result.cast || []) if (raw?.name) addPerson(cast,raw);
  const cues=new Map(result.cues.map(c=>[c.index,c]));
  lines.forEach((line,i)=>{
    const cue=cues.get(i);
    const actor=line.dialogue && addPerson(cast,{name:line.attribution||cue?.speaker});
    line.speaker=line.dialogue?actor?.name||"Unknown":"Narrator";
    line.review=Boolean(line.dialogue && (!actor || (!line.attribution && cue?.review)));
    line.direction=String(cue?.direction||line.direction).slice(0,160);
  });
}
export function performance(line, settings) {
  const actor = settings.mode==="cast" && resolveName(settings.cast,line.speaker);
  const voice=actor?.voice||settings.narrator;
  const intensity=Number(settings.intensity);
  const strength = intensity<25?"restrained":intensity<60?"natural":intensity<85?"expressive":"highly dramatic";
  const style=settings.style==="Custom"?settings.custom:
    settings.style==="Classic storyteller"?(/^b[fm]_/.test(voice)?"Classic British storyteller":"Classic storyteller, retain the reference accent"):settings.style;
  const direction=intensity===0?"Even, neutral reading":strength+" "+style+". "+line.direction;
  return {voice,text:line.text,hint:direction,design:actor?.design||("Distinct voice for "+(actor?.name||"narrator")+". "+(actor?.profile||"")),
          speed:Number(settings.speed),pause:line.dialogue?140:240};
}
