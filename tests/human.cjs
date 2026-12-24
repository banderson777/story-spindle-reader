// Local end-to-end checks for AI Voice Actor, timed exports and the Studio handoff.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const expressive=process.argv.includes("--vox");
const acting=process.argv.includes("--acting");
const out=path.resolve(".test-output/human");
fs.mkdirSync(out,{recursive:true});
const home=fs.mkdtempSync(path.join(out,"browser-"));
const env={...process.env,STORY_READER_EXPORTS:home,STORY_READER_HOME:home,STORY_SPINDLE_DATA:path.join(home,"movie")};
const py=path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
const server=spawn(py,["-B","-u","-m","studio.server","--port","0","--data",env.STORY_SPINDLE_DATA],
 {cwd:path.resolve("../Local Image and Video Generation"),env,windowsHide:true,stdio:["ignore","pipe","ignore"]});
const ext=path.resolve("extension");
const endpoint="chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/";
const full=process.argv.includes("--gemma");
const errors=[];
let ctx;
async function ready(page){
  await page.waitForSelector("#generate:enabled",{timeout:540000});
  assert.equal(await page.locator("#status.error").count(),0,await page.innerText("#status"));
}
async function width(page){
  await page.setViewportSize({width:375,height:810});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1320,height:980});
}
async function set(page,id,v){
  await page.locator("#"+id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event("input"));},v);
}
(async()=>{
  const [line]=await once(server.stdout,"data");
  const site=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  ctx=await chromium.launchPersistentContext("",{env,channel:"chromium",headless:true,viewport:{width:1320,height:980},
    args:["--disable-extensions-except="+ext,"--load-extension="+ext,"--use-fake-device-for-media-stream",
          "--use-fake-ui-for-media-stream","--use-file-for-fake-audio-capture="+path.resolve("docs/gentle-storyteller.wav")]});
  ctx.on("page",p=>p.on("pageerror",e=>console.error(e.message)||errors.push(e.message)));
  const d=await ctx.newPage();
  d.setDefaultTimeout(35000);
  await d.goto(endpoint+"designer.html");await ready(d);

  async function idle(a){
    await a.waitForSelector("#load:enabled",{timeout:540000});
    assert.equal(await a.locator("#bar.error").count(),0,await a.innerText("#status"));
  }

  const entry=ctx.waitForEvent("page");await d.click("#actorMode");
  const a=await entry;
  await a.waitForFunction(()=>document.querySelector("#benchScene")?.options.length||document.querySelector("#bar.error"));

  await idle(a);
  async function load(page){
    await page.click("#example");await page.fill("#sceneName","A sound on the platform");
    await page.fill("#sceneText","Mara (terrified, running): Did you hear that?\nEllis (interrupting): It's only the last train.\nMara: I thought we were alone.");
    await page.click("#pasteLoad");await idle(page);
    await page.selectOption("#engine","kokoro");await page.uncheck("#auto");
    await page.selectOption("#profile23","talk");
    await page.click("#directCast");await idle(page);
    console.log(await page.innerText("#humanState"));
    assert.match(await page.innerText("#humanState"),/running/);
    assert.equal(await page.locator("#humanAxes input").count(),16);
  }
  async function download(page,id,name){
    const pending=page.waitForEvent("download",{timeout:360000});await page.click(id);
    const file=await pending;await file.saveAs(path.join(out,name));return fs.readFileSync(path.join(out,name));
  }
  if(expressive){
    await a.click("#example");
    await a.fill("#sceneName","The platform");
    await a.fill("#sceneText","Mara (nervous): Did you hear that noise outside the station?\nEllis (hesitating): I thought we were alone.\nMara (relieved): It's only the last train.");
    await a.click("#pasteLoad");await idle(a);
    await a.uncheck("#auto");await a.selectOption("#engine","vox");await a.selectOption("#profile23","talk");
    await a.click("#directCast");await idle(a);
    await a.selectOption('[aria-label="Voice for Mara"]',"bf_isabella");
    await a.selectOption('[aria-label="Voice for Ellis"]',"bm_george");
    await a.selectOption("#format","WAV");await a.click("#export");await idle(a);
    fs.copyFileSync((await a.innerText("#status")).slice("Saved to ".length),path.join(out,"platform.wav"));
    const sheet=JSON.parse(await download(a,"#sheet","platform.json")).cues;
    console.log(sheet.map(c=>[c.voice,c.continuation,c.targetGapMs]));
    assert.match(sheet[2].continuation,/^(Continued from prior turn|Quality guard reset · (clipping|low level|word match|voice match)|Prior words uncertain|Prior voice differs)$/);
    assert.deepEqual(errors,[]);return;
  }
  await load(a);
  await a.click("#humanSliders summary");
  await a.locator("#expr-pitch").press("End");
  await width(a);
  await a.locator("#humanPanel").screenshot({path:path.join(out,"controls.png")});
  await a.click("#next");await a.click("#next");
  assert.match(await a.innerText("#humanState"),/Memory/);
  await a.check("#resetHuman");assert.doesNotMatch(await a.innerText("#humanState"),/Memory/);await a.uncheck("#resetHuman");
  await a.click("#prev");await a.click("#prev");
  assert.equal(await a.inputValue("#expr-pitch"),"100");
  await a.selectOption("#format","WAV");await a.click("#export");await idle(a);
  const wav=fs.readFileSync((await a.innerText("#status")).slice("Saved to ".length));
  const sheet=JSON.parse(await download(a,"#sheet","human.json")).cues;
  assert.ok(sheet[0].targetGapMs<0);
  assert.equal(sheet[1].speechStartFrame-sheet[0].speechEndFrame,sheet[0].targetGapMs*24);
  assert.equal(wav.length,44+2*(sheet.at(-1).endFrame+sheet.at(-1).pauseMs*24));
  fs.writeFileSync(path.join(out,"scene.wav"),wav);
  console.log("Native export and speech edges passed");
  await a.click("#engineManager summary");await a.click("#hearEngine");await idle(a);
  await a.click("#scanDesktop");await idle(a);
  console.log(await a.innerText("#engineReport"));
  if(await a.locator("#compareEngine option").count()>4){
    await a.selectOption("#compareEngine",{index:4});await a.click("#hearEngine");await idle(a);
  }
  await a.click("#humanTrial summary");await a.setInputFiles("#humanFile","docs/acting-v2.1.wav");
  await a.check("#humanConsent");await a.click("#makeTrial");await idle(a);
  for(const k of ["A","B"]){
    await a.click("#listen"+k);await idle(a);
    for(let i=0;i<7;i++)await a.selectOption("#"+k+i,"4");
  }
  await a.selectOption("#origin23","Unsure");await a.click("#reveal23");await idle(a);
  assert.match(await a.innerText("#stats23"),/1 unsure/);
  await a.click("#criticPanel summary");await a.click("#refLibrary summary");
  await a.check("#refConsent");await a.click("#record23");await a.waitForFunction(()=>document.querySelector("#record23").textContent.startsWith("Stop"));
  await a.waitForTimeout(1800);await a.click("#record23");await a.waitForFunction(()=>document.querySelector("#refAudio").files.length>0);
  const scene=fs.readFileSync("docs/acting-v2.1.wav");
  const last=JSON.parse(fs.readFileSync("docs/acting-v2.1.json")).cues.at(-1);
  const offset=scene.indexOf("data")+8;
  const single=Buffer.concat([scene.subarray(0,offset),scene.subarray(offset+2*last.startFrame,offset+2*last.endFrame)]);
  single.writeUInt32LE(single.length-8,4);single.writeUInt32LE(single.length-offset,offset-4);
  await a.setInputFiles("#refAudio",{name:"phrase.wav",mimeType:"audio/wav",buffer:single});
  await a.fill("#refName","Test reference");await a.fill("#refWords","It's only the last train.");
  await a.click("#captureRef");await idle(a);
  await a.selectOption("#compareEngine","reference");await a.selectOption("#roleEngine","kokoro");
  await a.click("#solo");await idle(a);
  await a.click("#play");await idle(a);
  await a.reload();await a.waitForFunction(()=>document.querySelector("#benchScene")?.options.length);await idle(a);
  await a.fill("#sceneName","A sound on the platform");await a.check("#scriptLabels");
  await a.fill("#sceneText","Mara (terrified, running): Did you hear that?\nEllis (interrupting): It's only the last train.\nMara: I thought we were alone.");
  await a.click("#pasteLoad");await idle(a);
  assert.equal(await a.inputValue("#expr-pitch"),"100");assert.equal(await a.inputValue("#profile23"),"talk");
  await a.selectOption("#profile23","");assert.ok(await a.isHidden("#humanPanel"));
  console.log("Engine comparison, synthetic blind workflow, reference, mic, persistence passed");
  const s=await ctx.newPage();await s.goto(site+"/studio.html?actor=1&mode=cast");
  await s.waitForFunction(()=>document.querySelector("#benchScene")?.options.length||document.querySelector("#bar.error"));
  await idle(s);await load(s);await width(s);
  const film=await download(s,"#export","studio.wav");await idle(s);
  const c=JSON.parse(await download(s,"#sheet","studio.json")).cues;
  assert.equal(film.length,44+2*(c.at(-1).endFrame+c.at(-1).pauseMs*24));
  assert.equal(c[1].speechStartFrame-c[0].speechEndFrame,c[0].targetGapMs*24);
  assert.deepEqual(errors,[]);
  console.log("Local Studio integration and measured mix passed");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
