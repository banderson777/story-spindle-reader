// Isolated import and cross-app tests. Chromium supplies synthetic microphone audio.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(".test-output/advanced");
fs.mkdirSync(out,{recursive:true});
const home=fs.mkdtempSync(path.join(out,"browser-"));
const env={...process.env,STORY_READER_HOME:home,STORY_SPINDLE_DATA:path.join(home,"movie")};
const py=path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
const server=spawn(py,["-B","-u","-m","studio.server","--port","0","--data",env.STORY_SPINDLE_DATA],
 {cwd:path.resolve("../Local Image and Video Generation"),env,windowsHide:true,stdio:["ignore","pipe","ignore"]});
const ext=path.resolve("extension");
const endpoint="chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/";
const audio=path.resolve("native/collection/bm_george.wav");
const full=process.argv.includes("--render");
const studioLine=require("./advanced_studio.cjs");
const errors=[];
let ctx;
async function ready(page){
  await page.waitForSelector("#generate:enabled",{timeout:200000});
  assert.equal(await page.locator("#status.error").count(),0,await page.innerText("#status"));
}
async function captured(page,selector){
  await page.waitForSelector(selector+", #captureStatus.error",{timeout:30000});
  assert.equal(await page.locator("#captureStatus.error").count(),0,await page.innerText("#captureStatus"));
}
async function checkWidth(page){
  await page.setViewportSize({width:375,height:810});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1320,height:1000});
}
async function play(page,selector){
  await page.click(selector);
  await page.waitForFunction(()=>!document.querySelector("#player").paused);
}
(async()=>{
  const [line]=await once(server.stdout,"data");
  const site=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  ctx=await chromium.launchPersistentContext("",{env,channel:"chromium",headless:true,viewport:{width:1320,height:1000},
    args:["--disable-extensions-except="+ext,"--load-extension="+ext,"--use-fake-device-for-media-stream",
          "--use-fake-ui-for-media-stream","--use-file-for-fake-audio-capture="+audio]});
  ctx.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
  const d=await ctx.newPage();
  await d.goto(endpoint+"designer.html");
  await ready(d);
  async function capture(name){
    await d.click("#cloneMode");await d.check("#consent");
    await d.setInputFiles("#file",audio);await captured(d,"#cut");
    await d.click("#bestSpan");
    assert.ok((await d.innerText("#spanInfo")).includes("active"));
    await d.fill("#start","0");
    await d.locator("#end").evaluate(el=>{el.value=String(Math.floor(Number(el.max)*100)/100);el.dispatchEvent(new Event("input"));});
    await d.click("#prepare");await captured(d,"#clean");
    await d.fill("#familyName",name);await d.uncheck("#autoProfile");
    await d.click("#createFamily");await captured(d,"#modifyBox");await ready(d);
    assert.ok(await d.isChecked("#advanced"));
  }
  await capture("George A");await capture("George B");
  const id=await d.inputValue("#starting");
  await d.check("#cloneRefs input");await d.click("#checkBlend");await ready(d);
  assert.match(await d.innerText("#blendInfo"),/identical/);
  await d.click("#draftText");await ready(d);
  assert.ok((await d.inputValue("#refText")).length);
  assert.ok(!(await d.isChecked("#useText")));
  const transcript="The rain had stopped. I could see the little red boat at the far end of the harbour.";
  await d.fill("#refText",transcript);await d.check("#useText");
  await checkWidth(d);
  await d.locator("#clonePanel").screenshot({path:path.join(out,"controls.png")});
  await d.fill("#line","We reached the station just before the last train left for London.");
  await d.check("#classicCompare");await d.check("#monitor");await d.selectOption("#count","2");
  await d.click("#generate");
  await d.waitForFunction(()=>document.querySelector("#status.error,.take"),null,{timeout:550000});
  await ready(d);
  assert.equal(await d.innerText("#basePlay"),"Play v1.7");
  assert.match(await d.innerText("#takes"),/★/);
  await d.fill("#name","George advanced");await d.click("#save");await ready(d);
  const saved=await d.inputValue("#list");
  assert.notEqual(saved,id);
  console.log("Chrome imported two families, checked duplicates, drafted text, monitored two takes, saved recommended take.");
  const s=await ctx.newPage();await s.goto(site+"/designer.html");await ready(s);
  await s.selectOption("#list",saved);await s.click("#recall");await ready(s);
  assert.equal(await s.inputValue("#starting"),id);
  assert.equal(await s.inputValue("#refText"),transcript);
  assert.ok(await s.isChecked("#useText")&&await s.isChecked("#cloneRefs input"));
  console.log("Studio restored the original source, support and checked transcript.");
  if(full)await studioLine(ctx,site,home,saved);
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
