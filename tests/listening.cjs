const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({headless:true,channel:"chromium"});
  try{
    const page=await browser.newPage({viewport:{width:380,height:810}});
    for(const [file,count] of [["performance-v1.7",12],["clone-v1.8",8],["natural-v1.9",5]]){
    await page.goto(pathToFileURL(resolve("docs/"+file+".html")).href);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const buttons=page.locator("article button");
    assert.equal(await buttons.count(),count);
    for(let i=0;i<count;i++){
      await buttons.nth(i).click({timeout:4000});
      await page.waitForFunction(()=>{
        const audio=document.querySelector("audio");
        return !audio.paused&&audio.currentTime>.06&&audio.duration>.45;
      },null,{timeout:5000});
    }
    console.log(file,count,"audio samples play and layout fits 380px.");
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1;});
