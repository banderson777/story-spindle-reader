// Local end-to-end checks for AI Voice Actor, timed exports and the Studio handoff.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const expressive=process.argv.includes("--vox");
const acting=process.argv.includes("--acting");
const out=path.resolve(".test-output/critic");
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
  assert.equal(await a.locator("#benchScene option").count(),100,await a.innerText("#status"));
  await a.click("#example");await a.click("#pasteLoad");await idle(a);
  await a.selectOption("#engine","kokoro");
  await a.uncheck("#auto");await a.click("#directCast");await idle(a);
  await a.click("#next");await a.click("#next");await a.click("#next");
  await a.selectOption("#evaluation","professional");
  await a.click("#criticPanel summary");await a.click("#refsBox summary");
  await a.setInputFiles("#refAudio",path.resolve("docs/acting-v2.1.wav"));
  await a.fill("#refName","Last train");await a.check("#refConsent");
  await a.click("#captureRef");await idle(a);
  assert.ok(await a.inputValue("#fingerprint"));
  await a.click("#refsBox summary");
  await a.selectOption("#attempts","1");
  await a.click("#compare");await idle(a);
  assert.equal(await a.locator("#ranked article").count(),2);
  assert.equal(await a.locator(".criticGrid b").count(),14,await a.innerText("#ranked"));
  await a.locator("#ranked details summary").first().click();
  await a.locator("#ranked .curve select").first().selectOption({label:"Positivity"});
  await a.evaluate(()=>window.scrollTo(0,0));
  await a.locator("#criticPanel").screenshot({path:path.join(out,"review.png")});
  console.log("Professional review passed",await a.innerText("#ranked"));
  await a.click("#coachAdvice button");await idle(a);
  console.log("Gemma",await a.textContent("#coachAdvice p"));
  await a.locator("#ranked article").nth(1).getByText("Use take 2").click();await idle(a);
  await a.click("#solo");await idle(a);
  await a.click("#openBench");await a.click("#ownPair");await idle(a);
  async function vote(){
    for(const id of ["playA","playB","pickB"]){await a.click("#"+id);await idle(a);}
  }
  await vote();
  assert.match(await a.innerText("#benchStats"),/1 training vote/);
  await a.selectOption("#benchScene","80");await a.click("#makePair");await idle(a);
  await vote();assert.match(await a.innerText("#benchStats"),/1 training vote/);
  assert.match(await a.innerText("#benchStats"),/Held-out matches/);
  await a.locator("#training").screenshot({path:path.join(out,"train.png")});
  await width(a);
  await a.selectOption("#evaluation","advanced");
  await a.click("#compare");await idle(a);
  assert.equal(await a.locator(".criticGrid b").count(),6);
  const s=await ctx.newPage();await s.goto(site+"/studio.html?actor=1&mode=cast");
  await s.waitForFunction(()=>document.querySelector("#benchScene")?.options.length||document.querySelector("#bar.error"));
  await idle(s);await s.selectOption("#evaluation","professional");
  assert.match(await s.innerText("#modelState"),/installed/);
  assert.equal(await s.locator("#benchScene option").count(),100);
  assert.equal(await s.locator("#fingerprint option").count(),2);
  assert.match(await s.textContent("#benchStats"),/1 training vote/);
  await s.click("#example");await s.click("#pasteLoad");await idle(s);
  await s.selectOption("#engine","kokoro");await s.uncheck("#auto");
  await s.click("#directCast");await idle(s);
  await s.click("#criticPanel summary");
  await s.selectOption("#attempts","1");await s.click("#compare");await idle(s);
  assert.equal(await s.locator(".criticGrid b").count(),14,await s.innerText("#ranked"));
  await width(s);assert.deepEqual(errors,[]);
  console.log("Blind personal ranking, held-out benchmarking, Advanced, shared Studio library and narrow layout passed.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
