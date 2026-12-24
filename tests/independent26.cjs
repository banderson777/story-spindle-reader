const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const {pathToFileURL}=require("node:url");
const home=fs.mkdtempSync(path.join(os.tmpdir(),"spindle26-"));
const env={...process.env,STORY_READER_EXPORTS:home,STORY_READER_HOME:home,STORY_SPINDLE_DATA:path.join(home,"movie")};
const py=path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
const out=path.resolve(".test-output/performance26");
fs.mkdirSync(out,{recursive:true});
const ext=path.resolve("extension"),endpoint="chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/";
const errors=[];
let server,ctx;
const crypto=require("node:crypto");
async function save(p,button){
  const event=p.waitForEvent("download");
  await p.click("#"+button);
  return fs.readFileSync(await (await event).path());
}
async function wait(p){
  await p.waitForFunction(()=>document.querySelector("#status.error")||!document.querySelector("#play").disabled);
  assert.ok(await p.isEnabled("#play"),await p.innerText("#status"));
}
async function test(url,licensed=false){
  const p=await ctx.newPage(),requests=[];
  p.setDefaultTimeout(30000);
  p.on("request",r=>requests.push(r.url()));
  await p.goto(url+(licensed?"licensed":"independent")+".html");
  assert.equal(await p.locator("#voice option").count(),licensed?28:4);
  assert.equal(await p.locator("#ledger article").count(),11);
  if(licensed){
    if(url!==endpoint)await p.selectOption("#voice","bf_isabella");
    await p.fill("#words","The river is quiet.");
  }else{
    assert.equal(await p.locator("#controls input").count(),24);
    await p.click("#sample");
    const design=await save(p,"saveDesign");
    await p.setInputFiles("#loadDesign",{name:"bad.json",mimeType:"application/json",buffer:Buffer.from('{"recording":"bad"}')});
    await p.waitForSelector("#status.error");
    await p.setInputFiles("#loadDesign",{name:"good.json",mimeType:"application/json",buffer:design});
    await p.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Loaded"));
    if(url===endpoint){
      await p.click("#reader26");
      await p.waitForFunction(()=>document.querySelector("#profileNote").textContent.startsWith("Design saved"));
    }
  }
  assert.ok(await p.isDisabled("#render"));
  await p.check("#consent");await p.click("#render");await wait(p);
  assert.ok(await p.isDisabled("#wav"));await p.check("#release");
  const report=JSON.parse(await save(p,"report")),wav=await save(p,"wav");
  assert.equal(report.policy,licensed?"licensed":"strict");
  assert.equal(wav.readUInt32LE(4)+8,wav.length);
  assert.equal(report.pcmSha256,crypto.createHash("sha256").update(wav.subarray(44,44+wav.readUInt32LE(40))).digest("hex"));
  assert.ok(wav.includes(Buffer.from(licensed?"SIWIS":"Synthetic speech")));
  if(licensed)assert.ok(wav.includes(Buffer.from("Apache License")));
  if(url===endpoint)await p.screenshot({path:path.join(out,report.policy+".png")});
  await p.click("#play");await p.click("#stop");
  await p.fill("#words","Changed.");assert.ok(await p.isDisabled("#wav"));assert.ok(await p.isDisabled("#render"));
  if(!licensed){
    assert.deepEqual(report.models,[]);
    await p.evaluate(()=>{SpindleRegister.sources[0].name="Unverified source";});
    await p.click("#sample");await p.check("#consent");await p.click("#render");
    await p.waitForSelector("#status.error");assert.match(await p.innerText("#status"),/register changed/);
    assert.ok(await p.isDisabled("#wav"));
    await p.evaluate(()=>{SpindleRegister.sources[0].name="Independent English";});
    await p.click("#batch");await wait(p);await p.check("#release");
    const batch=JSON.parse(await save(p,"report"));
    assert.equal(batch.examples.length,12);
    let end=0;
    for(const sample of batch.examples){
      assert.equal(sample.start,end);end=sample.end;
      for(const word of sample.words)assert.ok(word.phones.length&&word.phones.every(([,a,b])=>a>=sample.start&&a<b&&b<=end));
    }
    assert.ok(requests.every(u=>u.startsWith(url)&&/\/(independent.html|[a-z]+26\.(css|js))$/.test(u)),requests.join(","));
  }
  await p.setViewportSize({width:375,height:800});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log("Verified",url.split(":")[0],report.voice,report.metrics.seconds);
  await p.close();
}
async function docs(){
  const fixture=fs.readFileSync("tests/editor.html","utf8"),context=ctx;
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    // Only synthetic documents, with the real extension and its registered speech host.
    await context.route(/^https?:/,route=>{
      const url = new URL(route.request().url());
      if(url.hostname === "docs.google.com") return route.fulfill({contentType:"text/html",
        body:fixture});
      return route.abort();
    });
    await page.goto("https://docs.google.com/document/d/sample/edit");
    await page.bringToFront();
    const open = () => context.serviceWorkers()[0].evaluate(async()=>{
      const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
      await chrome.tabs.sendMessage(tab.id,{type:"open"});
    });
    const tree = async()=> (await cdp.send("Accessibility.getFullAXTree")).nodes.map(n=>n.name?.value).filter(Boolean).join("|");
    async function waitFor(text) {
      const until=Date.now()+24000;
      while (Date.now()<until) {
        const s=await tree();
        if (s.includes(text)) return;
        if (/Run Setup|could not|Could not/.test(s)) throw new Error(s);
        await page.waitForTimeout(100);
      }
      throw new Error("Waiting for "+text+" in "+await tree());
    }
    async function click(name) {
      const nodes=(await cdp.send("Accessibility.getFullAXTree")).nodes;
      const n=nodes.find(n=>n.name?.value===name && ["button","combobox","checkbox"].includes(n.role.value));
      assert.ok(n,"Missing "+name+" in "+await tree());
      const {model:{content:b}}=await cdp.send("DOM.getBoxModel",{backendNodeId:n.backendDOMNodeId});
      await page.mouse.click((b[0]+b[4])/2,(b[1]+b[5])/2);
    }
  await page.evaluate(()=>setCursor(9));await open();await waitFor("A quiet train");await waitFor("My design");
  const all=(await cdp.send("Accessibility.getFullAXTree")).nodes;
  const check=all.find(n=>n.role.value==="checkbox"&&n.name.value.includes("rights"));
  assert.ok(check,await tree());await click(check.name.value);await click("Play");await waitFor("Reading independently");
  await click("Pause");await waitFor("Paused");await click("Standard");await waitFor("Local Kokoro speech");
  await page.close();console.log("Passed strict cursor, saved design, consent, playback and return to Standard.");
}
(async()=>{
  ctx=await chromium.launchPersistentContext("",{env,channel:"chromium",headless:true,viewport:{width:1260,height:890},
    args:["--disable-extensions-except="+ext,"--load-extension="+ext,"--disable-background-networking"]});
  ctx.on("page",p=>{p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
    p.on("console",m=>{if(m.type()==="error")console.log(m.location().url,m.text().slice(0,210));});});
  await ctx.setOffline(true);
  await test(pathToFileURL(ext).href+"/");await test(endpoint);
  await test(endpoint,true);
  await ctx.setOffline(false);
  server=spawn(py,["-B","-u","-m","studio.server","--port","0","--data",env.STORY_SPINDLE_DATA],
    {cwd:path.resolve("../Local Image and Video Generation"),env,windowsHide:true,stdio:["ignore","pipe","ignore"]});
  const [line]=await once(server.stdout,"data");
  const site=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]+"/";
  await test(site);await test(site,true);await docs();
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server?.kill();});
