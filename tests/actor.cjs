// Local end-to-end checks for AI Voice Actor, timed exports and the Studio handoff.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const expressive=process.argv.includes("--vox");
const acting=process.argv.includes("--acting");
const out=path.resolve((expressive?".test-output/actor-vox":".test-output/actor")+(acting?"-21":""));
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
  async function download(a,id,file){
    const promise=a.waitForEvent("download",{timeout:180000});
    await a.click(id);const dl=await promise;
    await dl.saveAs(path.join(out,file));return fs.readFileSync(path.join(out,file));
  }
  async function example(a,ai=false){
    await idle(a);
    await a.click("#example");await a.click("#pasteLoad");await idle(a);
    await a.selectOption("#engine",ai&&expressive?"vox":"kokoro");
    await a.selectOption('[aria-label="Voice for Mara"]',"bf_isabella");
    await a.selectOption('[aria-label="Voice for Ellis"]',"bm_george");
    await a.setChecked("#auto",ai);await a.click("#directCast");await idle(a);
    if(ai)assert.match(await a.innerText("#directInfo"),/^Gemma/);
    assert.equal(await a.locator("#turns button").count(),4);
    assert.deepEqual(await a.locator("#turns strong").allTextContents(),["Narrator","Mara","Ellis","Mara"]);
    await a.click("#measure");await idle(a);
    assert.ok(await a.isEnabled("#sheet"),await a.innerText("#trackInfo"));
    await a.selectOption("#roleFilter","Mara");await a.click("#nextRole");
    assert.match(await a.innerText("#quote"),/last train/);
    await a.selectOption("#roleFilter","");await a.click("#next");
    await a.click("#solo");await idle(a);
  }
  const entry=ctx.waitForEvent("page");await d.click("#actorMode");
  const a=await entry;
  await example(a,full);
  await a.locator("#track").screenshot({path:path.join(out,"timeline.png")});
  const sheet=JSON.parse(await download(a,"#sheet","cues.json"));
  const captions=String(await download(a,"#captions","scene.vtt"));
  assert.match(captions,/<v Mara>Ellis, did you hear that/);
  assert.equal(sheet.cues[2].startFrame,sheet.cues[1].endFrame+sheet.cues[1].pauseMs*24);
  await a.selectOption("#format","WAV");await a.click("#export");await idle(a);
  const wav=fs.readFileSync((await a.innerText("#status")).slice(9));
  assert.equal(wav.length,44+2*(sheet.cues.at(-1).endFrame+sheet.cues.at(-1).pauseMs*24));
  fs.writeFileSync(path.join(out,"scene.wav"),wav);
  if(acting){
    await a.click("#next");await a.click("#next");
    assert.equal(await a.locator("#axes input").count(),16);
    assert.equal(await a.locator("#psyche input").count(),11);
    await a.click("#criticPanel summary");await a.selectOption("#attempts","2");
    await a.click("#compare");await idle(a);
    assert.equal(await a.locator("#ranked article").count(),3);
    console.log(await a.innerText("#ranked"));
    await a.locator("#coaching").screenshot({path:path.join(out,"critic.png")});
    await a.locator("#ranked article").nth(1).getByText("Use take 2").click();await idle(a);
    await a.click("#learnPanel summary");await a.check("#learn");
    await a.selectOption("#lesson","Too dramatic");await a.click("#applyLesson");await idle(a);
    assert.match(await a.innerText("#bias"),/intensity/i);
    await a.locator("#psyche").evaluate(e=>e.parentElement.open=true);
    await a.fill('[aria-label="Relationships"]',"Protective of Ellis");await a.press('[aria-label="Relationships"]',"Tab");
    await a.fill('[aria-label="Pause after 2"]',"-300");await a.press('[aria-label="Pause after 2"]',"Tab");
    await a.selectOption("#engine","kokoro");
    await a.click("#export");await idle(a);
    const mix=fs.readFileSync((await a.innerText("#status")).slice(9));
    const seq=JSON.parse(await download(a,"#sheet","mix.json")).cues;
    assert.equal(seq[2].startFrame,seq[1].endFrame-7200);
    assert.equal(mix.length,44+2*(seq.at(-1).endFrame+21600));
    console.log("Profile, critique, overrides, feedback and measured overlap passed.");
  }
  await a.uncheck("#auto");
  await a.selectOption('[aria-label="Speaker 2"]',"Ellis");
  assert.ok(await a.isDisabled("#sheet"));
  await a.click("#directCast");await idle(a);
  assert.equal(await a.inputValue('[aria-label="Speaker 2"]'),"Ellis");
  await a.reload();await idle(a);await a.click("#example");await a.click("#pasteLoad");await idle(a);
  assert.equal(await a.inputValue('[aria-label="Speaker 2"]'),"Ellis");
  console.log("Chrome timing, speaker navigation, measured WAV and subtitle export, persistent corrections passed.");
  if(acting){
    await a.click("#next");await a.click("#next");await a.click("#next");
    assert.equal(await a.inputValue('[aria-label="Relationships"]'),"Protective of Ellis");
    await a.click("#learnPanel summary");
    assert.match(await a.textContent("#bias"),/intensity/i);
    await a.selectOption("#actingMode","quick");
    assert.equal(await a.inputValue("#engine"),"kokoro");
    await a.selectOption("#actingMode","cut");await a.selectOption("#engine","kokoro");
    await a.click("#solo");await idle(a);
    assert.ok(await a.locator("#ranked article").count()>=1);
    await a.selectOption("#actingMode","classic");
    assert.ok(await a.isHidden("#coaching"));
    console.log("Recall, Quick Read, automatic Director’s Cut and classic mode passed.");
  }
  await a.locator("#pasteBox summary").click();
  await a.fill("#sceneName","Unresolved dialogue");
  await a.fill("#sceneText","“What happened?”");
  await a.uncheck("#scriptLabels");await a.click("#pasteLoad");await idle(a);
  await a.getByRole("button",{name:"Choose speaker",exact:true}).click();
  assert.equal(await a.inputValue('[aria-label="Speaker 1"]'),"Unknown");
  assert.equal(await a.innerText("#total"),"(1)");
  await a.selectOption('[aria-label="Speaker 1"]',"Narrator");
  assert.equal(await a.innerText("#total"),"(0)");
  const s=await ctx.newPage();await s.goto(site);
  await s.click('aside [data-page="bible"]');await s.click('[data-action="add-entry"]');
  await s.fill('[data-entry-field="name"]',"Mara");await s.click('[data-action="voice-sample"]');
  const filmTab=ctx.waitForEvent("page");await s.click("#open-actors");const actor=await filmTab;
  await example(actor);
  await actor.click("#sendFilm");
  await actor.waitForFunction(()=>document.querySelector("#filmNote").textContent.includes("Sent to"));
  assert.equal(await s.inputValue('#sample-form textarea[name=text]'),"Ellis, did you hear that?");
  assert.equal(await s.locator('[name=character] option:checked').innerText(),"Mara");
  const film=await download(actor,"#export","film.wav");
  assert.equal(film.readUInt32LE(40),film.length-44);
  if(acting){
    await actor.fill('[aria-label="Pause after 2"]',"-300");await actor.press('[aria-label="Pause after 2"]',"Tab");
    const mixed=await download(actor,"#export","mixed.wav");
    const ms=JSON.parse(await download(actor,"#sheet","film.json")).cues;
    assert.equal(ms[2].startFrame,ms[1].endFrame-7200);
    assert.equal(mixed.length,44+2*(ms.at(-1).endFrame+21600));
    await actor.click("#play");
    await actor.waitForFunction(()=>document.querySelector("#currentRole").textContent.includes(" + "),{},{timeout:20000});
    await actor.click("#stop");await idle(actor);
    console.log("Studio overlap playback and timing passed.");
  }
  await width(actor);
  assert.deepEqual(errors,[]);
  console.log("Studio speaker-aware dialogue handoff and measured WAV passed.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
