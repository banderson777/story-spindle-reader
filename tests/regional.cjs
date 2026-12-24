// Local end-to-end checks for the regional pronunciation and cross-app reuse.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(".test-output/regional");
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
  await d.check("#acPermit");await d.check("#acLearn");
  await d.setInputFiles("#acFiles",["native/collection/maeve.wav","native/collection/maeve.wav"]);await done(d);
  await d.locator(".acClip textarea").first().fill("The rain had stopped. I could see the little red boat at the far end of the harbour.");
  await d.click("#acAnalyze");await done(d);
  console.log(await d.textContent("#acEvidence"));
  assert.match(await d.textContent("#acEvidence"),/2 of 2/);
  assert.equal(await d.locator("#acSounds select").count(),21);
  await d.fill("#acName","West coast");await d.fill("#acRegion","Ireland");await d.selectOption("#acPrimary","Irish");
  await d.selectOption('#acSounds [data-key="goat"]',"oː");
  await d.selectOption('#acSounds [data-key="start"]',"aɹ");
  await d.click('[aria-label="Hear start before and after"]');await done(d);
  await d.waitForFunction(()=>!document.querySelector("#player").paused);
  await width(d);
  await d.locator("#acMap").screenshot({path:path.join(out,"map.png")});
  await d.click("#acSave");await done(d);
  const key=await d.inputValue("#acList");
  const record=JSON.parse(fs.readFileSync(path.join(home,"Accents",key+".json")));
  assert.equal(record.profile.phones.start,"aɹ");
  assert.ok(!JSON.stringify(record).includes("rain"));
  assert.ok(!fs.existsSync(path.join(home,"Accents",key+".wav")));
  await d.selectOption("#acTarget","add:bm_george");await d.click("#acApply");await ready(d);
  assert.equal(await d.inputValue("#acEngine"),"regional");
  await d.check("#acOnly");
  await d.selectOption("#count","1");await d.fill("#line","At half past four, we parked the car beside the old stone bridge.");
  assert.equal(await d.getAttribute('[data-quality=fidelity]','aria-pressed'),'true');
  for(const id of ["george","isabella"]){
    await d.click("#"+id);await ready(d);
    await d.waitForFunction(()=>!document.querySelector("#player").paused);
  }
  await d.click('[data-quality=original]');
  assert.ok(await d.isHidden("#compareBox"));
  await d.click('[data-quality=character]');
  assert.ok(await d.isVisible("#comparisonOptions"));
  await d.click('[data-quality=fidelity]');
  await d.click("#generate");await ready(d);
  await d.click("#basePlay");await ready(d);
  await d.click("#takes button");await ready(d);
  const download=d.waitForEvent("download");
  await d.click("#master");
  await (await download).saveAs(path.join(out,"master.wav"));await ready(d);
  await d.locator(".side .sheet").first().screenshot({path:path.join(out,"quality.png")});
  assert.match(await d.innerText("#acRoute"),/bm_george/);
  assert.match(await d.innerText("#acChanged"),/start/);
  console.log(await d.innerText("#acChanged"));
  await d.fill("#name","George · West coast");await d.click("#save");await ready(d);
  const take=await d.inputValue("#list");
  const drafts=path.join(home,"Auditions");
  const before=fs.readdirSync(drafts).find(f=>f.endsWith(".json")&&JSON.parse(fs.readFileSync(path.join(drafts,f),"utf8")).kind==="baseline");
  fs.copyFileSync(path.join(drafts,before.replace(".json",".wav")),path.join(out,"before.wav"));
  fs.copyFileSync(path.join(home,"Voices",take+".wav"),path.join(out,"after.wav"));
  const s=await ctx.newPage();await s.goto(site+"/designer.html");await ready(s);
  await s.selectOption("#list",take);await s.click("#recall");await ready(s);
  assert.equal(await s.inputValue("#acEngine"),"regional");
  assert.equal(await s.inputValue("#acFirst"),key);
  assert.equal(await s.getAttribute('[data-quality=fidelity]','aria-pressed'),'true');
  await width(s);
  await s.click("#acOpen");await done(s);
  await s.selectOption("#acTarget","add:maeve");await s.click("#acApply");await ready(s);
  await s.selectOption("#count","1");await s.uncheck("#compare");
  await s.fill("#line","The farm is just over the hill.");
  await s.click("#generate");await ready(s);
  assert.match(await s.innerText("#acRoute"),/OpenVoice/);
  console.log("Passed Irish profile learning, corrections, paired Kokoro takes, Studio recall and converted speech.");
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server.kill();});
