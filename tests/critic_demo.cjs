const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
const {pathToFileURL}=require("node:url");
(async()=>{
 const browser=await chromium.launch({channel:"chromium",headless:true});
 try{
  const page=await browser.newPage({viewport:{width:900,height:920},offline:true});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve("docs/critic-v2.2.html")).href);
  assert.equal(await page.locator("#takes button").count(),3);
  assert.ok(await page.isHidden("#results"));
  const seen=new Set();
  await page.click("#reveal");
  for(let i=0;i<3;i++){
    await page.locator("#takes button").nth(i).click();
    await page.waitForFunction(()=>document.querySelector("audio").currentTime>.05);
    seen.add(await page.textContent("#details"));
  }
  assert.equal(seen.size,3);
  assert.equal(await page.locator("#scores b").count(),7);
  await page.screenshot({path:".test-output/critic/demo.png",fullPage:true});
  await page.setViewportSize({width:375,height:810});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log("All three offline clips, scores, blind reveal and mobile layout passed.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
