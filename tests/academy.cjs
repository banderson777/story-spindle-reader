// First run tests/academy.py to create the disposable, synthetic speech fixtures.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const expressive=process.argv.includes("--vox");
const acting=process.argv.includes("--acting");
const out=path.resolve(".test-output/academy");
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

  const tab=async(p,id)=>p.click('[data-tab="'+id+'24"]');
  const action=async(p,id)=>{await p.click("#"+id+"24");await idle(p);};
  a.on("dialog",d=>d.accept());
  await a.click("#example");await a.click("#pasteLoad");await idle(a);
  await a.selectOption("#engine","kokoro");await a.uncheck("#auto");await a.click("#directCast");await idle(a);
  await a.selectOption("#narrator","bm_george");
  await a.selectOption('[aria-label="Voice for Ellis"]',"bm_lewis");
  await a.click("#training24 > summary");
  await width(a);
  assert.equal(await a.locator("#exercise24 option").count(),80,await a.innerText("#status"));
  await tab(a,"scripts");
  const got=a.waitForEvent("download");await a.click("#csv24");const dl=await got;
  const file=path.join(out,"curriculum.csv");await dl.saveAs(file);
  assert.equal(fs.readFileSync(file,"utf8").split("\r\n").length,801);
  await tab(a,"library");
  await a.selectOption("#source24","Own performance");
  await a.fill("#holder24","Synthetic test");await a.fill("#performer24","Synthetic actors");
  await a.fill("#agreement24","Test only");await a.fill("#until24","2099-12-31");
  await a.setInputFiles("#proof24",{name:"fixture.txt",mimeType:"text/plain",buffer:Buffer.from("Test fixtures only. No human recordings.")});
  await a.click("#register24");await a.waitForSelector("#bar.error");
  for(const id of ["recording24","script24","performers24","training24ok","outputs24","comparison24"])await a.check("#"+id);
  await action(a,"register");
  await a.check("#cleared24");await a.click("#mic24");
  await a.waitForFunction(()=>document.querySelector("#mic24").textContent.includes("Stop"));
  await a.waitForTimeout(1500);await a.click("#mic24");
  await a.waitForFunction(()=>document.querySelector("#files24").files[0]?.size>1000);
  console.log("Authorised synthetic microphone capture passed");
  await a.setInputFiles("#files24",[0,1,2].map(i=>path.join(out,"test"+i+".wav")));
  await a.check("#cleared24");await a.uncheck("#split24");await action(a,"import");
  assert.equal(await a.locator("#clip24 option").count(),3);
  assert.equal(await a.locator("#metrics24 div").count(),50);
  const phrases=["The gardener hid behind the empty shed.","We should have left for home by now.","You could see the distant lights below us."];
  for(let i=0;i<3;i++){
    const idx=+(await a.locator("#clip24 option:checked").innerText()).match(/test(\d)/)[1];
    await a.fill("#transcript24",phrases[idx]);await a.selectOption("#surface24","fear");
    await a.selectOption("#hidden24","anger");await a.setChecked("#hold24",idx===2);
    await a.check("#verified24");await action(a,"approve");
  }
  await tab(a,"model");await action(a,"fit");
  assert.match(await a.innerText("#validation24"),/2 training turns/);
  await tab(a,"direct");await a.check("#enable24");assert.equal(await a.locator("#sliders24 input").count(),8);
  await a.selectOption("#shown24","fear");await idle(a);await a.selectOption("#under24","anger");await idle(a);
  await a.locator("#axis24restraint").press("End");
  await a.locator("#academy24").evaluate(el=>el.scrollIntoView({block:"start"}));
  await action(a,"inspect");assert.match(await a.innerText("#fitReport24"),/Learned fit/);
  await width(a);
  await a.locator("#academy24").screenshot({path:path.join(out,"direction.png")});
  await a.selectOption("#choice24","Too mechanical");await action(a,"feedback");
  assert.equal(await a.locator("#versions24 option").count(),3);
  await tab(a,"test");await action(a,"shuffle");
  await action(a,"a");await action(a,"b");await action(a,"tie");
  assert.match(await a.innerText("#trials24"),/tie/);
  console.log("Register, review, training, controls, feedback, blind voting and curriculum passed.");
  await a.selectOption("#format","WAV");await a.click("#export");await idle(a);
  const result=await a.innerText("#status");assert.match(result,/Saved to/);
  await a.click("#play");await idle(a);
  const s=await ctx.newPage();s.on("dialog",d=>d.accept());
  await s.goto(site+"/studio.html?actor=1&mode=cast");
  await s.waitForFunction(()=>document.querySelector("#exercise24")?.options.length||document.querySelector("#bar.error"));
  await idle(s);await s.click("#training24 > summary");await tab(s,"model");
  assert.equal(await s.locator("#versions24 option").count(),3);
  await width(s);
  await s.click("#example");await s.click("#pasteLoad");await idle(s);
  await s.selectOption("#engine","kokoro");await s.uncheck("#auto");
  await s.selectOption("#narrator","bm_george");await s.click("#directCast");await idle(s);
  await tab(s,"direct");await s.check("#enable24");await action(s,"inspect");
  assert.match(await s.innerText("#fitReport24"),/Learned fit/);
  await tab(s,"library");await action(s,"revoke");
  assert.equal(await s.locator("#clip24 option").count(),0);
  await tab(a,"test");await a.click("#learned24");await a.waitForSelector("#bar.error");
  await tab(a,"model");await action(a,"refresh");
  assert.equal(await a.locator("#versions24 option").count(),1);
  await a.click("#solo");await idle(a);
  assert.deepEqual(errors,[]);console.log("Chrome export, Studio inference, cross-app revocation, fallback passed.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
