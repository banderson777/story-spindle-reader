const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const {pathToFileURL}=require("node:url");
const home=fs.mkdtempSync(path.join(os.tmpdir(),"spindle25-"));
const env={...process.env,STORY_READER_EXPORTS:home,STORY_READER_HOME:home,STORY_SPINDLE_DATA:path.join(home,"movie")};
const py=path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
const out=path.resolve(".test-output/performance25");
fs.mkdirSync(out,{recursive:true});
const ext=path.resolve("extension"),endpoint="chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/";
const errors=[];
let server,ctx;
async function lab(url,file){
  const p=await ctx.newPage(),requests=[];
  p.on("request",r=>requests.push(r.url()));
  await p.goto(url+"rehearsal.html");
  await p.waitForSelector("#scores div",{timeout:5000});
  assert.equal(await p.locator("#scores div").count(),8);
  assert.equal(await p.locator("#series button").count(),3);
  assert.equal(await p.locator("#takes button").count(),3);
  assert.equal(await p.locator('input:not([type=range]),textarea,form,iframe').count(),0);
  assert.equal(await p.locator("#scene option").count(),11);
  await p.click("#preview");await p.waitForFunction(()=>document.getElementById("status").textContent==="Finished");
  await p.click("#series button");await p.click("#stop");
  if(file)await p.screenshot({path:path.join(out,"lab.png"),fullPage:true});
  await p.selectOption("#mode","standard");
  assert.equal(await p.locator("#takes button").count(),1);
  await p.selectOption("#mode","pro");
  await p.click("summary");
  await p.locator("#tempo").fill("12");
  await p.selectOption("#region","en-NZ");
  assert.equal(await p.inputValue("#tempo"),"0");
  await p.selectOption("#region","en-GB");
  assert.equal(await p.inputValue("#tempo"),"12");
  const download=p.waitForEvent("download");await p.click("#report");
  const report=JSON.parse(fs.readFileSync(await (await download).path(),"utf8"));
  assert.equal(report.externalSources,0);assert.equal(report.training,false);
  assert.equal(report.settings.tempo,12);assert.equal(report.humanRecordings,0);
  await p.click("#reset");assert.equal(await p.inputValue("#tempo"),"0");
  await p.setViewportSize({width:375,height:800});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(requests.every(r=>r.startsWith(url)&&/\/(rehearsal\.(js|css|html)|motion.js)$/.test(r)),requests.join("\n"));
  console.log("Lab passed",url.split(":")[0]);await p.close();
}
(async()=>{
  ctx=await chromium.launchPersistentContext("",{env,channel:"chromium",headless:true,viewport:{width:1260,height:890},
    args:["--disable-extensions-except="+ext,"--load-extension="+ext,"--disable-background-networking"]});
  ctx.on("page",p=>{p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
    p.on("console",m=>{if(m.type()==="error")console.log(m.location().url,m.text().slice(0,210));});});
  await ctx.setOffline(true);
  await lab(pathToFileURL(ext).href+"/",true);await lab(endpoint);
  await ctx.setOffline(false);
  server=spawn(py,["-B","-u","-m","studio.server","--port","0","--data",env.STORY_SPINDLE_DATA],
    {cwd:path.resolve("../Local Image and Video Generation"),env,windowsHide:true,stdio:["ignore","pipe","ignore"]});
  const [line]=await once(server.stdout,"data");
  const site=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]+"/";
  await lab(site);
  for(const url of [endpoint,site]){
    const page=await ctx.newPage();
    page.setDefaultTimeout(16000);
    await page.goto(url+"designer.html");await page.waitForSelector("#generate:enabled");
    await page.click("#cloneMode");
    assert.equal(await page.locator('#importBox input[type=file]').count(),0);
    assert.ok(await page.isDisabled("#record"));await page.check("#consent");assert.ok(await page.isEnabled("#record"));
    await page.goto(url+"studio.html?actor=1&mode=cast");
    await page.waitForSelector("#load:enabled");await page.fill("#sceneText","M: Aa aa oo ee aa.");
    await page.click("#pasteLoad");await page.waitForSelector("#play:enabled");
    await page.click("#motion25 summary");
    assert.equal(await page.inputValue("#mode25"),"standard");
    await page.selectOption("#mode25","master");await page.selectOption("#scene25","guarded");
    assert.match(await page.innerText("#summary25"),/Studio Master/);
    await page.selectOption("#region25","en-AU");
    await page.setViewportSize({width:375,height:800});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.setViewportSize({width:1260,height:890});
    if(url===site){
      const requests=[];
      await page.route("**/api/voice-designer",async route=>{
        const body=route.request().postDataJSON();
        if(body.operation!=="monitor")return route.continue();
        requests.push(body);
        const i=requests.length;
        await route.fulfill({json:{monitor:{critic:{score:[62,97,88][i-1],fit:80,timing:90,quality:90,level:-22,
          target:-23,rate:160,notes:[],motion25:{Rhythm:83},retry:false,fix:"slow"}}}});
      });
      await page.uncheck("#auto");await page.click("#directCast");await page.waitForSelector("#load:enabled");
      await page.click("#criticPanel > summary");await page.click("#compare");await page.waitForSelector("#load:enabled");
      assert.equal(requests.length,3,await page.innerText("#status"));
      assert.equal(requests[0].motion25.scene,"guarded");assert.equal(requests[0].motion25.region,"en-AU");
      assert.match(await page.innerText("#ranked article.selected"),/Take 2/);
      assert.match(await page.innerText("#ranked article.selected"),/Rhythm 83/);
    }
    await page.selectOption("#mode25","standard");await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Passed Chrome & Studio clone UI, Actor modes, simulated critic ranking, narrow layouts and isolated lab.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server?.kill();});
