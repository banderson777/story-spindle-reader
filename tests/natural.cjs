// Local end-to-end checks for capture, identity and long-form review.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(".test-output/natural");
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
  d.setDefaultTimeout(35000);
  await d.goto(endpoint+"designer.html");await ready(d);

  async function done(p){
    await p.waitForSelector("#acRefresh:enabled",{timeout:180000});
    assert.equal(await p.locator("#accentStatus.error").count(),0,await p.innerText("#accentStatus"));
  }

  await d.click("#worldMode");await d.fill("#worldFind","george");
  await d.click("#worldCards .primary");await ready(d);
  await d.fill("#line","I thought you were dead.");
  const k=id=>'[data-p="'+id+'"]';
  async function openPanel(p,id){await p.locator(k(id)).evaluate(el=>el.closest("details").open=true);}
  const lineText="The rain had stopped. I could see the little red boat at the far end of the harbour.";
  await d.fill("#line",lineText);
  for(const id of ["panel","naturalPanel","speech","capture"])await openPanel(d,id);
  await d.check(k("lock"));await d.check(k("permission"));
  await d.setInputFiles(k("file"),"native/collection/bf_isabella.wav");
  await d.waitForSelector('[data-p=contour] span');
  assert.equal(await d.locator('[data-p=contour] span').count(),18);
  assert.equal(await d.locator('[data-p=speech] input').count(),10);
  await d.locator(k("ns-rhythm")).press("ArrowRight");
  await width(d);
  await d.locator(k("naturalPanel")).screenshot({path:path.join(out,"controls.png")});
  await d.locator(k("threshold")).press("End");
  await d.selectOption(k("retries"),"1");
  await d.fill("#line","Different words.");
  await d.waitForFunction(()=>document.querySelector('[data-p=captureStatus]').textContent.includes("bypassed"));
  await d.fill("#line",lineText);
  await openPanel(d,"library");await d.waitForTimeout(1300);
  await d.fill(k("name"),"Test direction");await d.click(k("save"));
  await d.waitForFunction(()=>document.querySelector('[data-p=message]').textContent.includes("Saved in"));
  await d.selectOption("#count","1");await d.uncheck("#compare");
  await d.click("#generate");await ready(d);
  console.log(await d.innerText("#takeMonitor"));
  assert.equal(await d.locator(".take").count(),2);
  assert.match(await d.innerText("#takes"),/★/);
  await d.fill("#name","George · performance");await d.click("#save");await ready(d);
  const take=await d.inputValue("#list");
  const s=await ctx.newPage();await s.goto(site+"/designer.html");await ready(s);
  await s.selectOption("#list",take);await s.click("#recall");await ready(s);
  assert.ok(await s.isChecked(k("lock")));
  assert.equal(await s.inputValue(k("ns-rhythm")),"51");
  const a=await ctx.newPage();
  await a.goto(endpoint+"studio.html?mode=cast");await a.waitForSelector("#load:enabled");
  async function book(){
    await a.setInputFiles("#file",{name:"Continuity.txt",mimeType:"text/plain",buffer:Buffer.from("Chapter One\nThe sun had set over the quiet harbour.\nChapter Two\nI saw a storm coming across the bay.")});
    await a.waitForSelector("#play:enabled");
  }
  await book();await a.selectOption("#engine","kokoro");
  await a.click("#continuityTools summary");await a.check("#continuity");
  await a.selectOption("#auditRange","book");await a.click("#audit");
  await a.waitForFunction(()=>document.querySelector("#status").textContent.includes("Review complete")||document.querySelector("#bar.error"),null,{timeout:120000});
  console.log(await a.innerText("#status"));assert.match(await a.innerText("#status"),/Review complete/);
  await a.click("#recastLine");await a.waitForSelector("#undoTake:enabled",{timeout:60000});
  assert.match(await a.innerText("#actingStatus"),/Take 2/);
  await a.reload();await a.waitForSelector("#load:enabled");await book();
  assert.match(await a.innerText("#actingStatus"),/Take 2/);
  assert.ok(await a.isChecked("#continuity"));await a.click("#continuityTools summary");
  await a.click("#undoTake");await a.waitForSelector("#play:enabled",{timeout:60000});
  await a.waitForFunction(()=>!document.querySelector("#actingStatus").textContent.includes("Take 2"));
  await a.waitForSelector("#next:enabled");
  await openPanel(a,"panel");await openPanel(a,"sadness");
  await a.locator(k("sadness")).press("End");await a.click("#next");
  assert.ok(Number(await a.inputValue(k("sadness")))>0);
  await a.click("#next");
  assert.ok(Number(await a.inputValue(k("sadness")))>0);
  await d.bringToFront();await d.click(k("discard"));
  await d.check(k("permission"));await d.click(k("record"));
  await d.waitForFunction(()=>document.querySelector('[data-p=record]').textContent.includes("Stop"));
  await d.waitForTimeout(3100);await d.click(k("record"));
  await d.waitForSelector('[data-p=contour] span');
  console.log("Microphone capture and emotional continuity across chapters passed.");
  assert.deepEqual(errors,[]);
  console.log("Delivery capture, automatic extra take, shared Studio recall, whole-book review, retry and undo passed.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
