// Local end-to-end checks for the packaged collection and Accent Designer.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(".test-output/accents");
fs.mkdirSync(out,{recursive:true});
const home=fs.mkdtempSync(path.join(out,"browser-"));
const env={...process.env,STORY_READER_HOME:home,STORY_SPINDLE_DATA:path.join(home,"movie")};
const py=path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
const server=spawn(py,["-B","-u","-m","studio.server","--port","0","--data",env.STORY_SPINDLE_DATA],
 {cwd:path.resolve("../Local Image and Video Generation"),env,windowsHide:true,stdio:["ignore","pipe","ignore"]});
const ext=path.resolve("extension");
const endpoint="chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/";
const full=process.argv.includes("--render");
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
  d.setDefaultTimeout(12000);
  await d.goto(endpoint+"designer.html");await ready(d);

  async function done(p){
    await p.waitForSelector("#acRefresh:enabled",{timeout:180000});
    assert.equal(await p.locator("#accentStatus.error").count(),0,await p.innerText("#accentStatus"));
  }
  await d.click("#accentsMode");await done(d);
  assert.ok(await d.isDisabled("#acChoose"));
  await d.check("#acPermit");
  await d.setInputFiles("#acFiles",["native/collection/maeve.wav","native/collection/maeve.wav"]);await done(d);
  assert.equal(await d.locator(".acClip").count(),2);
  await d.locator(".acClip input").first().fill("0.15");
  await d.check("#acClean");await d.locator(".acClip button").first().click();await done(d);
  await d.waitForFunction(()=>!document.querySelector("#player").paused);
  await d.selectOption("#acLevel","detailed");
  if(full&&!process.argv.includes("--acoustic"))await d.check("#acAI");
  await d.click("#acAnalyze");await done(d);
  console.log(await d.innerText("#acReport"));
  await d.fill("#acName","Harbour");await d.fill("#acRegion","Ireland");await d.selectOption("#acPrimary","Irish");
  await set(d,"acV-strength",85);
  await d.check("#acKeep");
  await width(d);
  await d.screenshot({path:path.join(out,"capture.png"),fullPage:true});
  await d.click("#acSave");await done(d);
  const first=await d.inputValue("#acList");
  await d.click("#acPreview");await done(d);
  await d.waitForFunction(()=>!document.querySelector("#player").paused);
  const download=d.waitForEvent("download");await d.click("#acExport");
  const file=path.join(out,"profile.json");await (await download).saveAs(file);
  const profile=JSON.parse(fs.readFileSync(file,"utf8"));
  assert.deepEqual(Object.keys(profile).sort(),["format","name","primary","region","values"]);
  await d.setInputFiles("#acJson",file);await done(d);
  await d.fill("#acName","Bay");await d.fill("#acRegion","USA");await d.selectOption("#acPrimary","Boston");
  await d.click("#acSave");await done(d);
  const second=await d.inputValue("#acList");
  assert.ok(await d.isDisabled("#acPreview"));
  await d.selectOption("#acFilter","Ireland");assert.equal(await d.inputValue("#acList"),first);
  await d.selectOption("#acTarget","add:bm_george");await d.click("#acApply");await ready(d);
  const ref=await d.inputValue("#starting");
  assert.equal(await d.inputValue("#acFirst"),first);
  assert.ok(await d.isDisabled("#preserveAccent"));
  await d.selectOption("#acSecond",second);await set(d,"acW-mix",25);
  await d.check("#acOnly");assert.ok(await d.isDisabled("#acW-rhythm"));
  await d.uncheck("#acOnly");
  await width(d);await d.locator("#modifyBox").screenshot({path:path.join(out,"transfer.png")});
  const s=await ctx.newPage();
  await s.goto(site+"/designer.html");await ready(s);
  await s.click("#accentsMode");await done(s);assert.equal(await s.innerText("#acCount"),"2 saved");
  await s.selectOption("#acList",first);await s.click("#acEdit");await s.fill("#acName","Renamed");
  await s.click("#acSave");await done(s);
  await s.check("#acPermit");await s.click("#acRecord");await s.waitForSelector("#acRecord:has-text('Stop recording')");
  await s.waitForTimeout(3200);await s.click("#acRecord");await done(s);
  await s.click("#acAnalyze");await done(s);assert.ok(await s.isVisible("#acEditor"));
  await s.click("#acApply");await ready(s);assert.equal(await s.inputValue("#starting"),ref);
  await s.click("#analysisOptions summary");await s.uncheck("#useAI");await s.click("#analyze");await ready(s);
  await set(s,"vd-pitch",61);await s.click("#lock-pitch");await s.click("#acOpen");await done(s);
  await s.click("#acApply");await ready(s);assert.equal(await s.inputValue("#vd-pitch"),"61");
  assert.ok(await s.isDisabled("#vd-pitch"));assert.ok(await s.isVisible("#profileResult"));
  console.log("Extension and Studio capture, synthetic mic, analysis, preview, edit, export/import, casting and mobile widths passed.");
  if(full){
    await d.bringToFront();
    await d.selectOption("#count","1");
    await d.fill("#line","At half past four, we parked the car beside the old stone bridge.");
    await d.click("#generate");await ready(d);
    console.log(await d.textContent("#description"));
    assert.match(await d.textContent("#description"),/Irish 75% blended with Boston 25%/);
    await d.fill("#name","George abroad");await d.click("#save");await ready(d);
    const take=await d.inputValue("#list");
    assert.notEqual(take,ref);
    const info=JSON.parse(fs.readFileSync(path.join(home,"Voices",take+".json"),"utf8"));
    assert.equal(info.reference,ref);assert.equal(info.profile.transfer.mix,25);
    fs.copyFileSync(path.join(home,"Voices",take+".wav"),path.join(out,"blended.wav"));
    const drafts=path.join(home,"Auditions");
    const baseline=fs.readdirSync(drafts).find(f=>f.endsWith(".json")&&JSON.parse(fs.readFileSync(path.join(drafts,f),"utf8")).kind==="baseline");
    fs.copyFileSync(path.join(drafts,baseline.replace(".json",".wav")),path.join(out,"before.wav"));
    await s.click("#refresh");await ready(s);await s.selectOption("#list",take);await s.click("#recall");await ready(s);
    assert.equal(await s.inputValue("#acFirst"),"snapshot");
    assert.match(await s.innerText("#acActive"),/Harbour/);
    const reader=await ctx.newPage();await reader.goto(endpoint+"studio.html");
    await reader.waitForFunction(k=>[...document.querySelector("#narrator").options].some(o=>o.value==="custom-"+k),take);
    console.log("Local paired rendering, take persistence, snapshot recall in Studio and Reader casting passed.");
  }
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
