const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const endpoint="chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/";
const full=process.argv.includes("--render");
const out=path.resolve(".test-output/designer");
const ext=path.resolve("extension");
const studio=path.resolve("../Local Image and Video Generation");
const py=process.env.STUDIO_TEST_PYTHON||path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
fs.mkdirSync(out,{recursive:true});
const movie=fs.mkdtempSync(path.join(out,"studio-"));
const env={...process.env,STORY_READER_HOME:out,STORY_SPINDLE_DATA:movie};
async function ready(page) {
  await page.waitForFunction(()=>document.querySelector("#status")?.textContent!=="Connecting to your voice library…" && document.querySelector("#settings:enabled"),null,{timeout:18000});
  assert.equal(await page.locator("#status.error").count(),0,await page.locator("#status").innerText());
}
async function generate(page,name,n) {
  await page.selectOption("#count",String(n));
  await page.click("#generate");
  await page.waitForFunction(()=>document.querySelector("#status.error")||document.querySelector(".take"),null,{timeout:550000});
  assert.equal(await page.locator(".take").count(),n,await page.locator("#status").innerText());
  await page.click(".take button");
  await page.waitForFunction(()=>!document.querySelector("#player").paused);
  await page.fill("#name",name);
  await page.click("#save");
  await page.waitForFunction(()=>document.querySelector("#status").textContent.startsWith("Saved")||document.querySelector("#status.error"));
  assert.equal(await page.locator("#status.error").count(),0,await page.locator("#status").innerText());
  console.log("Saved",name);
}
(async()=>{
 const server=spawn(py,["-B","-u","-m","studio.server","--port","0","--data",movie],
     {cwd:studio,env,windowsHide:true,stdio:["ignore","pipe","inherit"]});
 let ctx;
 try{
   const [line]=await Promise.race([once(server.stdout,"data"),once(server,"exit").then(()=>{throw Error("Studio did not start")})]);
   const site=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
   ctx=await chromium.launchPersistentContext("",{env,channel:"chromium",headless:true,viewport:{width:1320,height:1000},
     args:["--disable-extensions-except="+ext,"--load-extension="+ext]});
   const errors=[];
   ctx.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
   const reader=await ctx.newPage();
   await reader.goto(endpoint+"studio.html");
   await reader.waitForSelector("#launchDesigner:enabled");
   const open=ctx.waitForEvent("page");
   await reader.click("#launchDesigner");
   const d=await open;
   await ready(d);
   const seen=new Set();
   for(const group of ["Voice","Texture","Delivery","Emotion"]){
     await d.getByRole("button",{name:group,exact:true}).click();
     for(const slider of await d.locator("#traits input").all()){
       seen.add(await slider.getAttribute("id"));
       await slider.press("End");
       assert.equal(await slider.inputValue(),await slider.getAttribute("max"));
     }
   }
   assert.equal(seen.size,24);
   await d.click("#reset");
   await d.click("#mixer");
   await d.click("#mix");
   await d.click("#mixer");
   await d.selectOption("#preset","Gentle storyteller");
   await d.getByRole("button",{name:"Voice",exact:true}).click();
   await d.fill("#line","The first snow of winter fell softly over the orchard.");
   console.log("All 24 controls, presets and blending checked.");
   const readerVoice="Clara · Winter storyteller";
   if(full)await generate(d,readerVoice,3);
   else await d.selectOption("#list",{index:0});
   await d.click("#recall");
   await d.waitForFunction(()=>document.querySelector("#status").textContent.includes("Settings loaded"));
   await d.click("#use");
   assert.ok(await d.locator("#lock").isChecked());
   await d.uncheck("#lock");
   const uid=await d.locator("#list").inputValue();
   if(full) {
     await d.locator("#takes .take").nth(1).locator("button").click();
     await d.fill("#name","Clara · Alternate reading");
     await d.waitForFunction(()=>document.querySelector("#player").currentTime>0.8);
     await d.screenshot({path:path.join(out,"voice-designer.png"),fullPage:true});
   }
   await d.setViewportSize({width:375,height:812});
   assert.equal(await d.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await d.setViewportSize({width:1320,height:1000});
   const s=await ctx.newPage();
   await s.goto(site);
   await s.click('aside [data-page="bible"]');
   await s.click('[data-action="add-entry"]');
   await s.fill('[data-entry-field="name"]',"River");
   await s.click('[data-action="voice-sample"]');
   await s.click("#vd-browse");
   await s.waitForSelector("#vd-choice:visible");
   await s.selectOption("#vd-choice",uid);
   await s.click("#vd-preview");
   await s.waitForFunction(()=>document.querySelector("#vd-audio")?.currentTime>0);
   await s.click("#vd-cast");
   await s.waitForFunction(()=>document.querySelector('select[name="voice"]')?.value==="clone");
   const project=JSON.parse(fs.readFileSync(path.join(movie,"studio.json"),"utf8")).projects[0];
   const actor=project.bible.find(a=>a.name==="River");
   const copied=project.assets.find(a=>a.id===actor.voice);
   assert.ok(copied);
   assert.ok(fs.readFileSync(path.join(movie,"media",copied.file)).equals(fs.readFileSync(path.join(out,"Voices",uid+".wav"))));
   console.log("Studio preview and exact cast reference saved in isolated film.");
   const popup=ctx.waitForEvent("page");
   await s.getByRole("link",{name:/Voice Designer/}).click();
   const sd=await popup;
   await ready(sd);
   await sd.selectOption("#list",uid);
   await sd.click("#preview");
   await sd.waitForFunction(()=>document.querySelector("#player").currentTime>0);
   await sd.click("#recall");
   await sd.waitForFunction(()=>document.querySelector("#status").textContent.includes("Settings loaded"));
   await sd.click("#use");
   await sd.locator("#vd-age").press("ArrowRight");
   if(full)await generate(sd,"Winter variant "+Date.now(),1);
   const other=await sd.locator("#list").inputValue();
   await reader.bringToFront();
   await reader.click("#refresh");
   await reader.waitForFunction(id=>[...document.querySelector("#narrator").options].some(o=>o.value==="custom-"+id),other);
   await reader.selectOption("#narrator","custom-"+other);
   assert.deepEqual(errors,[]);
   console.log("Studio designer preview, reference lock and Reader selection passed.");
 }finally{await ctx?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
