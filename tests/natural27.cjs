const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const {pathToFileURL}=require("node:url");
const home=fs.mkdtempSync(path.join(os.tmpdir(),"spindle27-"));
const env={...process.env,STORY_READER_EXPORTS:home,STORY_READER_HOME:home,STORY_SPINDLE_DATA:path.join(home,"movie")};
const py=path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
const out=path.resolve(".test-output/performance27");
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

let design;
async function test(url,licensed=false){
  const p=await ctx.newPage(),requests=[];
  p.setDefaultTimeout(18000);
  p.on("request",r=>requests.push(r.url()));
  await p.goto(url+(licensed?"compare27":"natural")+".html");
  const $=s=>p.locator(s);
  const heard=async n=>{
    await p.waitForFunction(()=>document.querySelector("#listen button")||document.querySelector("#labStatus").textContent.includes("Error"),null,{timeout:60000}).catch(async e=>{throw Error(e.message+await p.innerText("#labStatus"));});
    assert.equal(await $("#listen button").count(),n);
    assert.ok(await p.isDisabled("#reveal"));
    for(let i=0;i<n;i++){
      const b=$("#listen button").nth(i);await b.click();
      await b.locator("strong",{hasText:"Heard"}).waitFor();
      if(!i)await $("#ratings select").first().selectOption("4");
    }
    await p.click("#reveal");
    const score=JSON.parse(await save(p,"scorecard"));
    assert.equal(score.results[0].scores.Clarity,4);
    assert.equal(score.results.length,n);
    return score;
  };
  await p.fill("#words","Hello.");
  if(licensed){
    assert.equal(await $("#memory").count(),0);
    await p.setInputFiles("#profile",{name:"mine.json",mimeType:"application/json",buffer:design});
    await p.waitForFunction(()=>document.getElementById("loaded").textContent.includes("ready"));
    await p.check("#consent");await p.click("#prepare");
    const report=await heard(7);
    for(const s of ["George","Isabella"]){
      const r=report.results.find(t=>t.name===s);assert.ok(r&&!r.metrics);
    }
    assert.ok(!JSON.stringify(report).includes("Hello."));
    assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes("tuning")).length),0);
  }else{
    assert.equal(await $("#controls input").count(),40);
    assert.equal(await $("#effects input").count(),20);
    assert.ok(await p.isDisabled("#prepare"));assert.ok(await p.isDisabled("#render"));
    const old=await p.evaluate(()=>({format:"Spindle numerical design 2.6",voice:"Fern",values:SpindleSpeech.voice("Fern")}));
    await p.setInputFiles("#loadDesign",{name:"old.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(old))});
    await p.waitForFunction(()=>document.getElementById("voice").value==="Fern");
    await p.selectOption("#lead","Joy");await p.selectOption("#shade","Relief");await p.fill("#blend","30");
    design=await save(p,"saveDesign");
    assert.equal(Object.keys(JSON.parse(design).values).length,40);
    await p.click("#reset");
    await p.setInputFiles("#loadDesign",{name:"new.json",mimeType:"application/json",buffer:design});
    await p.waitForFunction(()=>document.getElementById("lead").value==="Joy");
    await p.check("#consent");await p.click("#render");await wait(p);
    await p.check("#release");const report=JSON.parse(await save(p,"report")),wav=await save(p,"wav");
    assert.equal(report.direction.blend,30);assert.equal(report.version,"2.7.0");
    assert.equal(report.pcmSha256,crypto.createHash("sha256").update(wav.subarray(44,44+wav.readUInt32LE(40))).digest("hex"));
    assert.match(await p.innerText("#phrasing"),/Joy/);assert.deepEqual(report.models,[]);
    if(url===endpoint){
      await p.click("#reader26");
      await p.waitForFunction(()=>document.querySelector("#profileNote").textContent.startsWith("Design saved"));
      await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:path.join(out,"workspace.png")});
    }
    await p.click("#prepare");await heard(3);
    await p.check("#remember");await p.click("#prefer");
    assert.ok(await p.isEnabled("#applyPref"));assert.ok(await p.isDisabled("#wav"));
    const pref=await p.evaluate(()=>JSON.parse(localStorage.getItem("spindle.27.tuning.Fern")));
    assert.equal(Object.keys(pref.values).length,16);assert.deepEqual(Object.keys(pref).sort(),["count","values"]);
    await p.click("#applyPref");await p.click("#forget");assert.ok(await p.isDisabled("#applyPref"));
    await p.selectOption("#session","classic");await p.click("#prepare");await heard(2);
    if(url===endpoint){
      await $("#lab").screenshot({path:path.join(out,"lab.png")});
      await p.selectOption("#session","voices");await p.click("#prepare");await heard(5);
    }
    assert.ok(requests.every(u=>u.startsWith(url)&&!u.includes("kokoro")),requests.join(","));
    assert.equal(await p.evaluate(()=>typeof SpindleKokoro),"undefined");
  }
  await p.fill("#words","Changed");assert.equal(await $("#listen button").count(),0);
  assert.ok(await p.isDisabled("#prepare"));assert.ok(!await p.isChecked("#consent"));
  await p.setViewportSize({width:375,height:800});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log("Passed",url.split(":")[0],licensed?"benchmark":"strict");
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
