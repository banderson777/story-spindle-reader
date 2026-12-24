// Local end-to-end checks for the packaged collection and Accent Designer.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(".test-output/world");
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
  await page.waitForSelector("#generate:enabled",{timeout:300000});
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
    args:["--disable-extensions-except="+ext,"--load-extension="+ext]});
  ctx.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
  const d=await ctx.newPage();
  await d.goto(endpoint+"designer.html");await ready(d);
  await d.click("#worldMode");
  assert.equal(await d.locator("#worldCards article").count(),40);
  await d.selectOption("#worldKind","Character");
  await d.screenshot({path:path.join(out,"collection.png"),fullPage:true});
  await width(d);
  await d.selectOption("#worldRegion","Ireland");
  assert.equal(await d.locator("#worldCards article").count(),2);
  await d.click('[data-key="maeve"] button');
  await d.waitForFunction(()=>!document.querySelector("#player").paused);
  await d.click('[data-key="maeve"] .primary');await ready(d);
  const ref=await d.inputValue("#starting");
  assert.ok(fs.readFileSync(path.join(home,"Voices",ref+".wav")).equals(fs.readFileSync("native/collection/maeve.wav")));
  if(!full){await d.click("#analysisOptions summary");await d.uncheck("#useAI");}
  await d.click("#analyze");await ready(d);
  console.log(await d.innerText("#heardAccent"));
  if(full)assert.equal(await d.innerText("#engine"),"Acoustic + Gemma");
  if(await d.isVisible("#acceptAccent"))await d.click("#acceptAccent");
  if(!await d.isVisible("#language"))await d.click("#accentBox summary");
  await set(d,"preserveAccent",0);
  assert.equal(await d.locator("#accentSliders input").count(),6);
  assert.equal(await d.locator("#language option").count(),30);
  await d.selectOption("#language","French");
  assert.ok(await d.isVisible("#languageNote"));
  await d.selectOption("#language","English");
  await d.selectOption("#accent","Irish");
  await d.selectOption("#secondary","Boston");
  await set(d,"accentMix",30);await set(d,"dial-strength",78);await set(d,"dial-rhoticity",74);
  assert.equal(await d.inputValue("#strength"),"Strong");
  await d.fill("#line","The old road curved around the lake. We were almost home.");
  await d.click("#saveProfile");await ready(d);
  await width(d);
  await d.locator(".editor").screenshot({path:path.join(out,"accent.png")});
  const s=await ctx.newPage();
  await s.goto(site+"/designer.html");await ready(s);
  await s.click("#variation");await ready(s);
  await s.click("#loadProfile");await ready(s);
  assert.equal(await s.inputValue("#secondary"),"Boston");
  assert.equal(await s.inputValue("#accentMix"),"30");
  assert.equal(await s.inputValue("#dial-rhoticity"),"74");
  await s.click("#worldMode");await s.fill("#worldFind","michael");
  assert.equal(await s.locator("#worldCards article").count(),1);
  await s.click("#worldCards button");
  await s.waitForFunction(()=>!document.querySelector("#player").paused);
  await s.click("#worldCards .primary");await ready(s);
  const other=await s.inputValue("#starting");
  const reader=await ctx.newPage();
  await reader.goto(endpoint+"studio.html");
  await reader.waitForFunction(k=>[...document.querySelector("#narrator").options].some(o=>o.value==="custom-"+k),other);
  await reader.selectOption("#narrator","am_michael");
  assert.equal(await reader.inputValue("#narrator"),"am_michael");
  console.log("40 voices, previews, filtering, add, Studio settings recall, mobile width and cross-app casting passed.");
  if(full){
    await d.bringToFront();
    await d.selectOption("#count","1");await d.uncheck("#compare");
    await d.click("#generate");await ready(d);
    assert.match(await d.locator("#description").textContent(),/Irish 70% and Boston 30%/);
    await d.fill("#name","Maeve in Boston");await d.click("#save");await ready(d);
    const take=await d.inputValue("#list");
    assert.notEqual(take,ref);
    const info=JSON.parse(fs.readFileSync(path.join(home,"Voices",take+".json"),"utf8"));
    assert.equal(info.reference,ref);assert.equal(info.profile.dialect.mix,30);
    fs.copyFileSync(path.join(home,"Voices",take+".wav"),path.join(out,"blended.wav"));
    console.log("Rendered and saved a mixed-accent audition locally.");
  }
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
