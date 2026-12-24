// Local end-to-end checks for the regional pronunciation and cross-app reuse.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(".test-output/performance");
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
  await openPanel(d,"panel");await openPanel(d,"after");
  await d.fill(k("after"),"She whispered, struggling to hold back tears.");
  await d.uncheck(k("ai"));await d.click(k("suggest"));
  await d.waitForFunction(()=>document.querySelector('[data-p=message]').textContent.includes("Review"));
  assert.equal(await d.inputValue(k("pauseAfter")),"2");
  assert.equal(await d.inputValue(k("whisper")),"80");
  await d.selectOption(k("end"),"relief");
  await d.locator(k("after")).evaluate(el=>el.closest("details").open=false);
  await openPanel(d,"library");
  await d.waitForFunction(()=>document.querySelector('[data-p=message]').textContent.includes("No saved"));
  await d.fill(k("name"),"Quiet relief");await d.fill(k("character"),"William");
  await d.click(k("save"));await d.waitForFunction(()=>document.querySelector('[data-p=message]').textContent.includes("Saved in"));
  await d.locator(k("library")).evaluate(el=>el.closest("details").open=false);
  await d.check(k("compare"));
  await d.click("#generate");await ready(d);
  assert.equal(await d.locator(".take").count(),5);
  console.log(await d.innerText("#takeMonitor"));
  assert.match(await d.innerText("#takeMonitor"),/dBFS/);
  await d.locator("#takes button").nth(3).click();
  await d.fill("#name","William at the gate");
  await d.locator(".side .sheet").first().screenshot({path:path.join(out,"director.png")});
  await d.click("#save");await ready(d);
  const take=await d.inputValue("#list");
  const match=JSON.parse(fs.readFileSync(path.join(home,"Voices",take+".json")));
  assert.equal(match.profile.performance.style,"Cinematic");
  for(const id of fs.readdirSync(path.join(home,"Auditions")).filter(f=>f.endsWith(".json"))){
    const m=JSON.parse(fs.readFileSync(path.join(home,"Auditions",id)));
    if(m.kind==="take")fs.copyFileSync(path.join(home,"Auditions",id.replace(".json",".wav")),path.join(out,m.profile.performance.style+".wav"));
  }
  await width(d);
  const s=await ctx.newPage();await s.goto(site+"/designer.html");await ready(s);
  await s.selectOption("#list",take);await s.click("#recall");await ready(s);
  assert.equal(await s.inputValue(k("style")),"Cinematic");
  const a=await ctx.newPage();await a.goto(endpoint+"studio.html?mode=cast");
  await a.waitForSelector("#load:enabled");
  async function book(){
    await a.setInputFiles("#file",{name:"test.txt",mimeType:"text/plain",buffer:Buffer.from("“I thought you were dead,” William whispered, struggling to hold back tears.")});
    await a.waitForSelector("#play:enabled");
  }
  await book();await a.selectOption("#engine","kokoro");
  await openPanel(a,"panel");await openPanel(a,"library");
  await a.waitForSelector(k("library")+" option",{state:"attached"});
  await a.click(k("load"));assert.equal(await a.inputValue(k("whisper")),"80");
  await a.click("#actorDefault");await a.selectOption(k("style"),"Cinematic");
  await a.click("#checkVoice");await a.waitForSelector("#voiceReport:visible",{timeout:100000});
  await a.reload();await a.waitForSelector("#load:enabled");await book();
  assert.equal(await a.inputValue(k("style")),"Cinematic");
  await a.click("#inherit");assert.equal(await a.inputValue(k("style")),"Natural");
  assert.deepEqual(errors,[]);
  console.log("Five auditions, library, Reader speaker defaults, quality report, saved passage and Studio recall passed.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
