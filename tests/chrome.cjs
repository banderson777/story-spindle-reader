const {chromium} = require("playwright");
const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const fixture = fs.readFileSync("tests/editor.html", "utf8");

(async()=>{
  const folder = path.resolve("extension");
  const context = await chromium.launchPersistentContext("", {
    env:{...process.env,STORY_READER_HOME:path.resolve(".test-output/browser-home"),STORY_READER_EXPORTS:path.resolve(".test-output")},
    headless:true, channel:"chromium", viewport:{width:1000,height:760},
    args:["--disable-extensions-except="+folder,"--load-extension="+folder]
  });
  fs.mkdirSync(".test-output",{recursive:true});
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    // Only synthetic documents, with the real extension and its registered speech host.
    await context.route(/^https?:/,route=>{
      const url = new URL(route.request().url());
      if(url.hostname === "docs.google.com") return route.fulfill({contentType:"text/html",
        body:fixture});
      return route.abort();
    });
    const help = await context.newPage();
    await help.goto("chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/help.html");
    await help.getByText("Open the reader").waitFor();
    await help.locator("#shortcut kbd").waitFor({timeout:5000});
    assert.match(await help.locator("#shortcut").innerText(),/Alt\+R/);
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
      const n=nodes.find(n=>n.name?.value===name && ["button","combobox"].includes(n.role.value));
      assert.ok(n,"Missing "+name+" in "+await tree());
      const {model:{content:b}}=await cdp.send("DOM.getBoxModel",{backendNodeId:n.backendDOMNodeId});
      await page.mouse.click((b[0]+b[4])/2,(b[1]+b[5])/2);
    }
    await page.evaluate(()=>setCursor(0,7));
    await open();
    await waitFor("SELECTION");
    await waitFor("Skip me");
    assert.equal((await tree()).includes("A quiet train"),false);
    assert.deepEqual(await page.evaluate(()=>positions()),[0,7]);
    await page.evaluate(()=>setCursor(9));
    await click("Read from here");
    await waitFor("A quiet train");
    assert.deepEqual(await page.evaluate(()=>positions()),[9,9]);
    await page.evaluate(()=>setCursor(text.length));
    await open();
    await waitFor("No text returned");
    assert.equal(await page.evaluate(()=>positions()[0]===text.length),true);
    assert.equal((await tree()).includes("A quiet train"),false);
    await page.evaluate(()=>{setCursor(9);window.blocked=true});
    await open();
    await waitFor("did not allow copying");
    assert.deepEqual(await page.evaluate(()=>positions()),[9,9]);
    await page.evaluate(()=>{window.blocked=false;setCursor(9)});
    await open();
    await waitFor("FROM CURSOR");
    await waitFor("A quiet train");
    assert.deepEqual(await page.evaluate(()=>positions()),[9,9]);
    assert.ok(!(await tree()).includes("Skip me"));
    await page.screenshot({path:".test-output/reader.png",clip:{x:600,y:80,width:400,height:565}});
    console.log("Extension loaded, setup page and cursor handoff passed.");
    await click("Play");
    await waitFor("Reading locally with Emma");
    await click("Pause");
    await waitFor("Paused");
    await click("Speed");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await waitFor("Paused");
    await click("Resume");
    await waitFor("Reading locally with Emma");
    const settings = await context.serviceWorkers()[0].evaluate(()=>chrome.storage.local.get("speed"));
    assert.equal(settings.speed,1.1);
    for (const name of ["Isabella","George","Lewis","Alice","Lily","Daniel","Fable","Heart"]) {
      await click("English voice");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await waitFor("Reading locally with "+name);
      console.log("Decoded audio for "+name);
    }
    await click("Next passage");
    await waitFor("It stopped at");
    await click("Previous passage");
    await waitFor("A quiet train");
    await waitFor("Reading complete");
    await click("Stop and rewind");
    await waitFor("A quiet train");
    const opened=context.waitForEvent("page",{timeout:5000});
    await click("Full Cast");
    const studio=await opened;
    studio.on("pageerror",e=>console.error(e.message));
    await studio.waitForFunction(()=>document.querySelector("#status")?.textContent!=="Ready" && document.querySelector("#whole:enabled"),null,{timeout:12000});
    console.log(await studio.locator("#status").innerText());
    assert.match(await studio.locator("#quote").innerText(),/A quiet train/);
    await studio.click("#whole");
    await studio.waitForFunction(()=>document.querySelector("#quote").textContent==="Skip me.",null,{timeout:5000});
    await studio.locator("#file").setInputFiles({name:"The House at Low Tide.txt",mimeType:"text/plain",
      buffer:Buffer.from("Chapter One\nElizabeth opened the gate.\n“Are you there?” she whispered.\n“I am,” James replied.\nChapter Two\nThe tide came in.")});
    await studio.waitForFunction(()=>document.querySelector("#quote").textContent==="Chapter One");
    assert.equal(await studio.locator("#chapter option").count(),2);
    studio.once("dialog",d=>d.accept("Elizabeth"));
    await studio.click("#add");
    await studio.selectOption('[aria-label="Speaker 3"]',"Elizabeth");
    await studio.selectOption('[aria-label="Voice for Elizabeth"]',"bf_isabella");
    await studio.selectOption("#engine","kokoro");
    await studio.click("#story");
    await studio.click("#cast");
    await studio.getByRole("button",{name:"Preview",exact:true}).click();
    await studio.waitForFunction(()=>document.getElementById("status").textContent==="Audition complete.",null,{timeout:20000});
    await studio.setViewportSize({width:1320,height:950});
    await studio.evaluate(()=>window.scrollTo(0,0));
    await studio.screenshot({path:".test-output/studio.png"});
    await studio.click("#export");
    await studio.waitForFunction(()=>document.getElementById("status").textContent.startsWith("Saved to"),null,{timeout:45000});
    const output=(await studio.locator("#status").innerText()).slice(9);
    assert.ok(fs.statSync(output).size>2000 && output.endsWith(".mp3"));
    assert.match(fs.readFileSync(output.slice(0,-4)+".credits.txt","utf8"),/SIWIS/);
    await studio.selectOption("#range","split");await studio.selectOption("#format","mp3-320");
    await studio.click("#export");
    await studio.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Saved 2 files."),null,{timeout:45000});
    assert.ok(fs.statSync((await studio.innerText("#status")).split(" · ").at(-1)).size>2000);
    await studio.selectOption("#range","custom");
    await studio.fill("#chapterList","1-3");
    assert.ok(await studio.isDisabled("#export"));
    await studio.fill("#chapterList","2, 1-2");
    assert.ok(await studio.isEnabled("#export"));
    await studio.click("#export");
    await studio.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Saved to"),null,{timeout:45000});
    const combined=(await studio.innerText("#status")).slice(9);
    assert.ok(fs.statSync(combined).size>2000 && combined.endsWith(".mp3"));
    console.log("Chrome audiobook separate and combined chapter files passed.");
    await studio.locator("#file").setInputFiles({name:"The House at Low Tide.txt",mimeType:"text/plain",
      buffer:Buffer.from("Chapter One\nElizabeth opened the gate.\n“Are you there?” she whispered.\n“I am,” James replied.\nChapter Two\nThe tide came in.")});
    await studio.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Loaded locally"));
    assert.equal(await studio.locator('[aria-label="Speaker 3"]').inputValue(),"Elizabeth");
    assert.equal(await studio.locator('[aria-label="Voice for Elizabeth"]').inputValue(),"bf_isabella");
    assert.equal(await studio.inputValue("#chapterList"),"");
    assert.ok(await studio.isDisabled("#export"));
    await studio.close();

    // Check that a skipped chapter also disappears from the actor timeline.
    const actor=await context.newPage();
    await actor.goto("chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/studio.html?actor=1");
    await actor.waitForSelector("#load:enabled");
    await actor.locator("#pasteBox").evaluate(el=>el.open=true);
    await actor.fill("#sceneText","Chapter One\nOak.\nChapter Two\nAsh.\nChapter Three\nElm.");
    await actor.click("#pasteLoad");
    await actor.waitForSelector("#export:enabled");
    await actor.selectOption("#engine","kokoro");await actor.uncheck("#auto");
    await actor.selectOption("#format","WAV");await actor.selectOption("#range","custom");
    await actor.fill("#chapterList","1, 3");
    await actor.click("#export");
    await actor.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Saved to")||document.querySelector("#bar.error"),null,{timeout:60000});
    assert.match(await actor.innerText("#status"),/^Saved to/);
    assert.equal(await actor.inputValue("#trackRange"),"custom");
    await actor.fill("#chapterList","2");
    assert.deepEqual(await actor.locator("#turns button span").allTextContents(),["Chapter One","Oak.","Chapter Three","Elm."]);
    assert.ok(await actor.isEnabled("#sheet"));
    await actor.close();
    console.log("Last exported chapter selection retained for actor timing.");
    await page.bringToFront();
    console.log("Studio snapshot, full tab, import, casting, preview, MP3 export and saved corrections passed.");
    await click("Close and clear");
    assert.ok(!(await tree()).includes("A quiet train"));
    await page.goto("https://docs.google.com/document/u/1/d/second/edit");
    await page.evaluate(()=>setCursor(17));
    await open();
    await waitFor("train left London");
    await page.evaluate(()=>document.querySelector("iframe").remove());
    await open();
    await waitFor("finishes loading");
    await click("Try a voice");
    await waitFor("VOICE PREVIEW");
    console.log("Real speech, pause, resume, voice switch, seek, end and clear passed.");
  } finally { await context.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
