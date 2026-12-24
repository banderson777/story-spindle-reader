import assert from "node:assert/strict";
import {parseChapterRange,parseBook,batches,applyScene,addPerson,resolveName,performance} from "../extension/book.js";

const six=parseBook("Preface\nChapter One\nOak.\nChapter Two\nPine.\nChapter Three\nBirch.\nChapter Four\nAsh.\nEpilogue\nSnow.");
assert.equal(six.chapters[0].title,"Opening");
for(const value of ["1-3, 6","6, 1 - 3, 2-3, 6"," 1–3, 6 ","1—3, 06"]){
  const selected=parseChapterRange(value,six.chapters.length);
  assert.deepEqual(six.lines.filter(l=>selected.has(l.chapter)).map(l=>l.text),
    ["Preface","Chapter One","Oak.","Chapter Two","Pine.","Epilogue","Snow."]);
}
assert.deepEqual([...parseChapterRange("4",6)],[3]);
for(const value of [""," ",",1","1,","1,,2","0","-1","1-0","1-","1.2","1:3","2-1","1-2-3","1,7","1-999999999999999999999","2 4","A","1,".repeat(251)+"3"])
  assert.throws(()=>parseChapterRange(value,6),Error);
assert.throws(()=>parseChapterRange("1",0),/Load/);

const {lines,chapters}=parseBook("Chapter One\n“I'm here,” said Clara. ‘I’m afraid,’ James whispered.\nChapter Two\nShe looked up.\n\"Wait!\"");
assert.equal(chapters.length,2);
assert.deepEqual(lines.filter(l=>l.dialogue).map(l=>l.text),["I'm here,","I’m afraid,","Wait!"]);
assert.deepEqual(batches(lines).map(b=>b.chapter),[0,1]);
const cast=[];
const before=lines.map(l=>l.text);
applyScene(lines,cast,{cast:[{name:"Clara",aliases:["Clare"],profile:"Quiet"}],cues:[]});
assert.deepEqual(before,lines.map(l=>l.text));
assert.deepEqual(lines.map(l=>l.speaker),["Narrator","Clara","Narrator","James","Narrator","Narrator","Narrator","Unknown"]);
assert.equal(lines.at(-1).review,true);
// Keep the explicit speaker even if the local model misses the dialogue tag.
const tagged=parseBook("“Is somebody there?” James whispered.").lines;
const taggedCast=[];
applyScene(tagged,taggedCast,{cast:[{name:"James"}],cues:[
  {index:0,speaker:"Unknown",direction:"Quiet, hesitant, low volume.",review:false},
  {index:1,speaker:"Narrator",direction:"Very soft, slow pace.",review:false}]});
assert.deepEqual(tagged.map(l=>l.speaker),["James","Narrator"]);
assert.equal(tagged[0].review,false);
assert.equal(performance(tagged[0],{mode:"cast",cast:taggedCast}).voice,"bm_george");
assert.equal(resolveName(cast,"clare"),cast[0]);
assert.equal(addPerson(cast,{name:"Clare"}),cast[0]);
const setting={mode:"cast",style:"Custom",custom:"urgent",intensity:85,narrator:"bf_emma",cast,speed:1.1};
assert.equal(performance(lines[1],setting).voice,cast[0].voice);
assert.match(performance(lines[1],setting).hint,/urgent/);
assert.equal(performance(lines[1],{...setting,mode:"story"}).voice,"bf_emma");
const us={...setting,mode:"story",narrator:"af_heart",style:"Classic storyteller"};
assert.match(performance(lines[0],us).hint,/retain the reference accent/);
assert.match(performance(lines[0],{...us,narrator:"bf_emma"}).hint,/British/);
assert.match(performance(lines[0],{...us,style:"Classic British storyteller"}).hint,/British/);
const many=parseBook("A word. ".repeat(120)+"x".repeat(980));
assert.ok(many.lines.every(l=>l.text.length<=290));
assert.ok(batches(many.lines).every(b=>b.end-b.start<=16));
console.log("Book parsing, exact text, dialogue tags, aliases, delivery and bounded scenes passed.");
