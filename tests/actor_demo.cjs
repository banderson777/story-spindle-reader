const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
(async()=>{
  const browser=await chromium.launch({channel:"chromium",headless:true});
  try{
    const page=await browser.newPage({viewport:{width:900,height:880},offline:true});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const acting=process.argv.includes("--acting");
    await page.goto(pathToFileURL(path.resolve(acting?"docs/acting-v2.1.html":process.argv.includes("--vox")?"docs/actor-vox-v2.0.html":"docs/actor-v2.0.html")).href);
    assert.equal(await page.locator("#rows button").count(),4);
    await page.locator("#rows button").nth(1).click();
    await page.waitForFunction(()=>!document.querySelector("audio").paused&&document.querySelector("#speaker").textContent==="Mara");
    await page.screenshot({path:".test-output/actor/demo.png",fullPage:true});
    if(acting){
      for(let i=0;i<4;i++){
        await page.locator("#takes button").nth(i).click();
        await page.waitForFunction(()=>document.querySelector("audio").currentTime>0.02);
        assert.ok(await page.locator("#takes button").nth(i).getAttribute("aria-pressed")==="true");
      }
    }
    await page.locator(acting?"#rows button":"#bar button").nth(2).click();
    await page.waitForFunction(()=>document.querySelector("#speaker").textContent==="Ellis");
    assert.equal(await page.locator("#rows button[aria-current=true] "+(acting?"b":"strong")).evaluate(el=>el.firstChild.textContent),"Ellis");
    await page.setViewportSize({width:375,height:800});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log("Offline demo passed playback, active speaker, seeking and narrow layout.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
