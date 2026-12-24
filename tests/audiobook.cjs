const {chromium}=require("playwright");
const path=require("node:path"), fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const folder=path.resolve("extension"), output=path.resolve(".test-output/real");
 fs.mkdirSync(output,{recursive:true});
 const ctx=await chromium.launchPersistentContext("",{
   env:{...process.env,STORY_READER_HOME:path.join(output,"library"),STORY_READER_EXPORTS:output},
   headless:true,channel:"chromium",viewport:{width:1340,height:1040},
   args:["--disable-extensions-except="+folder,"--load-extension="+folder]
 });
 try {
   const p=await ctx.newPage();
   p.on("pageerror",err=>console.error(err));
   await p.goto("chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/studio.html?mode=cast");
   await p.waitForSelector("#load:enabled");
   const wait=async text=>{
     await p.waitForFunction(text=>document.querySelector("#status").textContent.startsWith(text)||document.querySelector("#bar.error"),text,{timeout:480000});
     const status=await p.locator("#status").innerText();
     console.log(status);
     assert.ok(status.startsWith(text),status);
   };
   await p.locator("#file").setInputFiles({name:"The Lantern.txt",mimeType:"text/plain",
     buffer:Buffer.from("The lantern flickered.\n“Who is there?” James whispered.\n“Only me,” Elizabeth replied.")});
   await wait("Loaded locally");
   await p.click("#analyse");
   await wait("Analysis complete");
   console.log(await p.locator("#people summary").allTextContents());
   assert.equal(await p.locator('[aria-label="Speaker 2"]').inputValue(),"James");
   assert.equal(await p.locator('[aria-label="Speaker 4"]').inputValue(),"Elizabeth");
   await p.selectOption('[aria-label="Voice for James"]',"bm_george");
   await p.selectOption('[aria-label="Voice for Elizabeth"]',"bf_isabella");
   await p.selectOption("#style","Mystery and suspense");
   await p.screenshot({path:path.join(output,"studio.png")});
   await p.click("#play");
   await wait("Reading complete");
   await p.click("#export");
   await wait("Saved to");
   const dest=(await p.locator("#status").innerText()).slice(9);
   assert.ok(dest.startsWith(output)&&fs.statSync(dest).size>10000);
   fs.copyFileSync(dest,path.join(output,"cast.mp3"));
   await p.click("#story");await p.selectOption("#format","WAV");
   await p.click("#export");
   await wait("Saved to");
   assert.ok((await p.locator("#status").innerText()).endsWith(".wav"));
 }finally{await ctx.close();}
})().catch(err=>{console.error(err);process.exitCode=1});
