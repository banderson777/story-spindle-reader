const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const {pathToFileURL}=require("node:url");
const home=fs.mkdtempSync(path.join(os.tmpdir(),"spindle28-"));
const env={...process.env,STORY_READER_EXPORTS:home,STORY_READER_HOME:home,STORY_SPINDLE_DATA:path.join(home,"movie")};
const py=path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
const resonance33=process.argv.includes("--resonance33");
const actor32=resonance33||process.argv.includes("--actor32");
const purity=actor32||process.argv.includes("--purity");
const wave30=purity||process.argv.includes("--waveform");
const out=path.resolve(resonance33?".test-output/performance33":actor32?".test-output/performance32":purity?".test-output/performance31":wave30?".test-output/performance30":process.argv.includes("--voice29")?".test-output/performance29":".test-output/performance28");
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
const latest=wave30||process.argv.includes("--voice29");
const enginePage=resonance33?"voice33":actor32?"voice32":purity?"voice31":wave30?"voice30":latest?"voice29":"neural";
async function test(url,licensed=false){
  const p=await ctx.newPage(),requests=[];
  p.setDefaultTimeout(18000);
  p.on("request",r=>requests.push(r.url()));
  await p.goto(url+(licensed?"compare27":enginePage)+".html");
  const $=s=>p.locator(s);
  const heard=async n=>{
    await p.waitForFunction(()=>document.querySelector("#listen button")||document.querySelector("#labStatus").textContent.includes("Error"),null,{timeout:60000}).catch(async e=>{throw Error(e.message+await p.innerText("#labStatus"));});
    assert.equal(await $("#listen button").count(),n);
    assert.ok(await p.isDisabled("#reveal"));
    for(let i=0;i<n;i++){
      const b=$("#listen button").nth(i);await b.click();
      await b.locator("strong",{hasText:"Heard"}).waitFor();
      if(!i)await $("#ratings select").first().selectOption("4");
      if(latest&&!licensed)await $("#ratings select").nth(1).selectOption(i?"4":"5");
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
    assert.equal(await $("#controls input").count(),resonance33?116:actor32?100:wave30?84:latest?68:52);
    assert.equal(await $("#effects input").count(),20);
    assert.ok(await p.isDisabled("#prepare"));assert.ok(await p.isDisabled("#render"));
    if(purity)assert.equal(await p.inputValue("#treatment"),resonance33?"Natural Resonance":actor32?"Neural Natural":"Clean");
    if(actor32)assert.equal(await p.inputValue("#voice"),"Rowan");
    const old=await p.evaluate(()=>({format:"Spindle numerical design 2.6",voice:"Fern",values:SpindleSpeech.voice("Fern")}));
    await p.setInputFiles("#loadDesign",{name:"old.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(old))});
    await p.waitForFunction(()=>document.getElementById("voice").value==="Fern");
    if(latest){
      assert.equal(await $("#voice option").count(),12);
      if(purity){
        assert.equal(await p.inputValue("#treatment"),"Original");
        await p.selectOption("#treatment",resonance33?"Studio Resonance":actor32?"Neural Studio":"Clean");
      }
      await p.selectOption("#voice",actor32?"Rowan":"Elowen");
      await p.click("#course summary");
    }
    await p.click("#train28");await p.waitForFunction(()=>document.querySelector("#epoch").textContent.startsWith("8 passes"));
    const proof=JSON.parse(await save(p,"proof28"));
    assert.ok(proof.error<proof.initialError&&proof.humanRecordings===0);
    if(latest){
      assert.equal(proof.sha256.training.length,64);
      assert.equal(proof.foundation.sha256.parameters.length,64);
      assert.equal(proof.manuscriptTraining,false);
    }
    if(wave30){
      assert.ok(proof.error<proof.unprocessedError);
      assert.equal(proof.recipeSha256.length,64);
    }
    await p.click("#rollback28");assert.match(await p.innerText("#epoch"),/4 passes/);
    await p.click("#clear28");
    await p.selectOption("#lead","Joy");await p.selectOption("#shade","Relief");await p.fill("#blend","30");
    design=await save(p,"saveDesign");
    assert.equal(Object.keys(JSON.parse(design).values).length,resonance33?116:actor32?100:wave30?84:latest?68:52);
    await p.click("#reset");
    await p.setInputFiles("#loadDesign",{name:"new.json",mimeType:"application/json",buffer:design});
    await p.waitForFunction(()=>document.getElementById("lead").value==="Joy");
    await p.check("#consent");await p.click("#render");await wait(p);
    await p.check("#release");const report=JSON.parse(await save(p,"report")),wav=await save(p,"wav");
    assert.equal(report.direction.blend,30);assert.equal(report.version,resonance33?"3.3.0":actor32?"3.2.0":purity?"3.1.0":wave30?"3.0.0":latest?"2.9.0":"2.8.0");
    assert.equal(report.pcmSha256,crypto.createHash("sha256").update(wav.subarray(44,44+wav.readUInt32LE(40))).digest("hex"));
    assert.match(await p.innerText("#phrasing"),/Joy/);assert.equal(report.models[0].trainingFrames,wave30?9216:latest?5760:8192);
    if(wave30){
      if(purity){
        assert.equal(report.direction.treatment,resonance33?"Studio Resonance":actor32?"Neural Studio":"Clean");
        if(actor32){
          const hi=await save(p,"wav48");
          assert.equal(hi.readUInt32LE(24),48000);
          assert.equal(hi.readUInt32LE(40),2*wav.readUInt32LE(40));
          assert.equal((resonance33?report.models[0].resonance33:report.models[0].actor32).humanRecordings,0);
          if(resonance33)assert.ok(report.metrics.monitor33.frames>0);
        }
        assert.equal(report.models[0].id,"waveform-31.1");
        assert.match(await p.innerText("#summary31"),resonance33?/Studio Resonance/:actor32?/Neural Studio/:/Clean/);
      }
      assert.ok(await p.isVisible("#inspector30"));
      await p.fill("#position30","333");
      assert.match(await p.innerText("#at30"),/s$/);
      if(url===endpoint){
        await p.selectOption("#synthesis","Neural Master");await p.check("#gpu30");
        await p.click("#render");await wait(p);
        console.log("Waveform processor:",await p.innerText("#metrics").then(s=>s.match(/WebGPU|CPU fallback/)?.[0]));
        await p.uncheck("#gpu30");
        await p.selectOption("#synthesis","Neural");
        await p.fill("#longText30","The river was still. ".repeat(32));
        assert.ok(await p.isDisabled("#start30"));
        await p.check("#approve30");await p.click("#start30");
        await p.waitForSelector("#pause30:enabled",{timeout:45000});
        await p.click("#pause30");await p.click("#skip30");await p.click("#stop30");
        await p.click("#erase30");assert.ok(await p.isDisabled("#start30"));
        await p.click("#render");await wait(p);
      }
    }
    if(url===endpoint){
      await p.click("#reader26");
      await p.waitForFunction(()=>document.querySelector("#profileNote").textContent.startsWith("Design saved"));
      await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:path.join(out,"workspace.png")});
    }
    if(actor32){
      if(resonance33){
        assert.equal(await p.inputValue("#session"),"trial33");
        await p.click("#prepare");
        const five=await heard(5);
        assert.deepEqual(five.results.map(r=>r.name).sort(),["Natural Resonance","Neural Studio","Smooth Resonance","Studio Clean","Studio Resonance"]);
        await p.selectOption("#session","trial32");
      }
      assert.equal(await p.inputValue("#session"),"trial32");
      await p.click("#prepare");
      const trial=await heard(4);
      assert.deepEqual(trial.results.map(r=>r.name).sort(),["Neural Natural","Neural Studio","Original","Studio Clean"]);
      await p.selectOption("#session","tune");
    }
    await p.click("#prepare");await heard(3);
    await p.check("#remember");await p.click("#prefer");
    assert.ok(await p.isEnabled("#applyPref"));assert.ok(await p.isDisabled("#wav"));
    const pref=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),resonance33?"spindle.33.tuning.Rowan.Joy.0":actor32?"spindle.32.tuning.Rowan.Joy.0":purity?"spindle.31.tuning.Elowen.Joy.0":wave30?"spindle.30.tuning.Elowen.Joy.0":latest?"spindle.29.tuning.Elowen.Joy.0":"spindle.28.tuning.Fern.Joy");
    assert.equal(Object.keys(pref.values).length,latest?16:12);assert.deepEqual(Object.keys(pref).sort(),["count","values","weights"]);
    if(latest){
      await p.selectOption("#purpose29","7");assert.ok(await p.isDisabled("#applyPref"));
      await p.selectOption("#purpose29","0");assert.ok(await p.isEnabled("#applyPref"));
      if(wave30)await p.check("#history30");
      await p.selectOption("#session",wave30?"pair30":"neural");await p.click("#prepare");
      const blind=await heard(2);
      assert.equal(blind.blindScores[0].Naturalness,5);
      assert.ok(blind.results.every(s=>s.metrics.playbackGain>0&&s.metrics.playbackGain<=1));
      assert.deepEqual(blind.results.map(r=>r.name).sort(),["Natural Voice 2.9",wave30?"Neural 3.0":"Neural 2.8"]);
      if(wave30){
        assert.match(await p.innerText("#blindTotals30"),/1 round/);
        await p.click("#clearHistory30");
        assert.match(await p.innerText("#blindTotals30"),/No saved/);
        if(purity){
          await p.selectOption("#session","treatments31");await p.click("#prepare");
          assert.deepEqual((await heard(3)).results.map(r=>r.name).sort(),["Clean","Original","Studio Clean"]);
        }
        await p.selectOption("#session","trio30");await p.click("#prepare");await heard(3);
      }
    }
    await p.click("#applyPref");await p.click("#forget");assert.ok(await p.isDisabled("#applyPref"));
    await p.selectOption("#session","natural");await p.click("#prepare");await heard(2);
    if(url===endpoint){
      await $("#lab").screenshot({path:path.join(out,"lab.png")});
      await p.selectOption("#session","voices");await p.click("#prepare");await heard(latest?13:5);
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
async function saveAudio(x,number){
  assert.ok(await x.isDisabled("#save"));await x.check("#approve");await x.click("#save");
  await x.waitForFunction(()=>/Export complete/.test(document.querySelector("#status").textContent)||document.querySelector("#status.error"),null,{timeout:60000});
  assert.match(await x.innerText("#status"),/Export complete/);
  const files=await x.locator("#results p").allTextContents();assert.equal(files.length,number);
  for(const file of files){
    assert.ok(fs.statSync(file).size>500);
    assert.ok(fs.existsSync(file.replace(/\.(wav|mp3)$/,".credits.txt")));
  }
  return files;
}
async function docs(){
  const fixture=fs.readFileSync("tests/editor.html","utf8").replace("Last passage.",'Last passage.\\r\\nChapter Two\\r\\n“Hello.” Fern said.'),context=ctx;
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    // Only synthetic documents, with the real extension and its registered speech host.
    await context.route(/^https:\/\/docs[.]google[.]com/,route=>{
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
  await click("Pause");await waitFor("Paused");
  async function launch(){
    const opened=ctx.waitForEvent("page");await click("Export audio · MP3 or WAV");
    const x=await opened;x.setDefaultTimeout(25000);
    await x.bringToFront();await x.waitForFunction(()=>document.querySelector("#status")?.textContent.length>0);
    assert.ok(!await x.locator("#status.error").count(),await x.innerText("#status"));
    assert.match(await x.innerText("#destination"),/spindle28-/i);
    return x;
  }
  let x=await launch();
  assert.ok(!(await x.innerText("#extract")).includes("Skip me"));
  assert.match(await x.innerText("#summary"),/Strict/);
  assert.match(await x.locator("#narrator option").first().innerText(),resonance33?/Rowan.*3\.3/:actor32?/Rowan.*3\.2/:purity?/Elowen.*3\.1/:wave30?/Elowen.*3\.0/:latest?/Elowen.*2\.9/:/2\.8/);
  await x.click("#whole");await x.waitForFunction(()=>document.querySelector("#extract").textContent.includes("Skip me"));
  await x.selectOption("#range","custom");
  await x.fill("#chapterList","2");
  assert.match(await x.innerText("#extract"),/Chapter Two/);
  assert.ok(!(await x.innerText("#extract")).includes("Skip me"));
  await x.check("#approve");await x.fill("#chapterList","3-1");
  assert.ok(await x.isDisabled("#approve")&&await x.isDisabled("#save"));
  assert.equal(await x.innerText("#extract"),"");
  await x.selectOption("#range","chapter");await x.selectOption("#chapter","1");
  assert.match(await x.innerText("#extract"),/Chapter Two/);
  await x.selectOption("#format","wav");await saveAudio(x,1);
  await x.selectOption("#format","mp3-128");await x.selectOption("#range","split");await x.check("#cast");
  assert.ok(await x.isHidden("#chapter"));
  await x.locator("#roles select").first().selectOption("2.8/Wren");
  await x.screenshot({path:path.join(out,"export.png"),fullPage:true});
  const files=await saveAudio(x,2);
  assert.match(fs.readFileSync(files[1].replace(".mp3",".credits.txt"),"utf8"),/Wren/);
  await x.close();await page.bringToFront();
  await click("Standard");await waitFor("Local Kokoro speech");
  await page.evaluate(()=>setCursor(0,7));await open();await waitFor("SELECTION");
  x=await launch();assert.match(await x.innerText("#summary"),/Kokoro/);
  await x.selectOption("#format","mp3-192");
  const stock=(await saveAudio(x,1))[0];assert.match(fs.readFileSync(stock.replace(".mp3",".credits.txt"),"utf8"),/SIWIS/);
  await x.close();
  console.log("Passed Docs selection, whole-tab, chapter files, cast, strict and licensed MP3 and credits.");
  await page.close();console.log("Passed strict cursor, saved design, consent, playback and return to Standard.");
}
(async()=>{
  ctx=await chromium.launchPersistentContext("",{env,channel:"chromium",headless:true,viewport:{width:1260,height:890},
    args:["--disable-extensions-except="+ext,"--load-extension="+ext,"--disable-background-networking"]});
  ctx.on("page",p=>{p.on("pageerror",e=>{console.error(e.message);errors.push(e.message);});
    p.on("console",m=>{if(m.type()==="error")console.log(m.location().url,m.text().slice(0,210));});});
  const studioOnly=process.argv.includes("--studio-only");
  if(!studioOnly)await ctx.setOffline(true);
  if(process.argv.includes("--disk-only")){
    await test(pathToFileURL(ext).href+"/");assert.deepEqual(errors,[]);return;
  }
  if(process.argv.includes("--exports")){
    const p=await ctx.newPage();await p.goto(endpoint+enginePage+".html");
    if(latest)await p.selectOption("#voice",actor32?"Rowan":"Elowen");
    await p.click("#reader26");await p.waitForFunction(()=>document.querySelector("#profileNote").textContent.startsWith("Design saved"));
    await p.close();
  }else if(!studioOnly)await test(endpoint);

  await ctx.setOffline(false);
  server=spawn(py,["-B","-u","-m","studio.server","--port","0","--data",env.STORY_SPINDLE_DATA],
    {cwd:path.resolve("../Local Image and Video Generation"),env,windowsHide:true,stdio:["ignore","pipe","ignore"]});
  const [line]=await once(server.stdout,"data");
  const site=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]+"/";
  if(studioOnly){
    await test(site);await test(site,true);assert.deepEqual(errors,[]);return;
  }
  await docs();
  const local=await ctx.newPage();
  await local.goto(site+"export28.html");
  await local.waitForFunction(()=>document.querySelector("#status")?.textContent.length>0);
  assert.match(await local.innerText("#destination"),/spindle28-/i);
  await local.fill("#input28","Fern: Hello.\nReed: Can you hear the river?");
  await local.click("#use28");await local.check("#cast");
  await local.locator("#roles select").first().selectOption("2.8/Wren");
  await local.check("#approve");await local.click("#save");
  await local.waitForFunction(()=>/Export complete/.test(document.querySelector("#status").textContent)||document.querySelector("#status.error"));
  assert.match(await local.innerText("#status"),/Export complete/);
  assert.ok(fs.existsSync(await local.locator("#results p").innerText()));
  console.log("Studio HTTP cast MP3 passed.");
  const script=["Oak.","Pine.","Birch.","Ash.","Fir.","Elm."].map((word,i)=>["Chapter "+(i+1),word]);
  await local.fill("#input28",script.flat().join("\n"));
  await local.click("#use28");
  if(latest){
    await local.selectOption("#narrator",resonance33?"r33-2/Rowan":actor32?"studio32/Rowan":purity?"studio31/Rowan":wave30?"master30/Rowan":"2.9/Rowan");
    if(design){
      await local.setInputFiles("#import28",{name:"voice.json",mimeType:"application/json",buffer:design});
      await local.waitForFunction(()=>document.querySelector("#designNote").textContent.includes("choice"));
    }
  }
  await local.selectOption("#range","custom");
  assert.equal(await local.locator("#chapterNumbers li").count(),6);
  await local.fill("#chapterList","1-3, 7");
  assert.ok(await local.isDisabled("#approve")&&await local.isDisabled("#save"));
  await local.fill("#chapterList","1-3, 6");
  assert.match(await local.innerText("#length"),/8 passages .* 1 file/);
  assert.deepEqual(await local.locator("#chapterNumbers .included").allTextContents(),
    ["Chapter 1","Chapter 2","Chapter 3","Chapter 6"]);
  // Compare the native encoder input for both formats to the intended passages.
  const expected=await local.evaluate(async ([texts,latest,wave30,purity,actor32,resonance33])=>{
    const pcm=texts.map(text=>SpindleWave.pcm16((resonance33?SpindleResonance33:actor32?SpindleActor32:purity?SpindlePurity:wave30?SpindleWaveform:latest?SpindleVoice29:SpindleNeural).render(text,latest?"Rowan":"Reed",{},"",1,resonance33?{mode:"Neural",treatment:"Studio Resonance"}:actor32?{mode:"Neural",treatment:"Neural Studio"}:purity?{mode:"Neural",treatment:"Studio Clean"}:wave30?{mode:"Neural Master"}:{},4).pcm));
    const hash=await crypto.subtle.digest("SHA-256",await new Blob(pcm).arrayBuffer());
    return new Uint8Array(hash).toHex();
  },[[script[0],script[1],script[2],script[5]].flat(),latest,wave30,purity,actor32,resonance33]);
  for(const format of ["wav","mp3-192"]){
    await local.selectOption("#format",format);
    const [file]=await saveAudio(local,1);
    assert.ok(file.endsWith("."+format.split("-")[0]));
    assert.ok(fs.readFileSync(file.replace(/\.(wav|mp3)$/,".credits.txt"),"utf8").includes("Input PCM SHA-256 "+expected));
    if(format==="wav")assert.equal(crypto.createHash("sha256").update(fs.readFileSync(file).subarray(44)).digest("hex"),expected);
  }
  await local.fill("#input28","Next book.");await local.click("#use28");
  assert.equal(await local.inputValue("#chapterList"),"");
  assert.ok(await local.isDisabled("#save"));
  console.log("Chapters 1-3, 6 passed for one WAV and one MP3 with exact input checks.");await local.close();
  if(!process.argv.includes("--exports")){
    await test(pathToFileURL(ext).href+"/");await test(site);await test(site,true);
  }
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await ctx?.close();server?.kill();});
