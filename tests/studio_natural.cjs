// Isolated Studio project. No user films or voices are read or modified.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn,execFileSync}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(".test-output/natural");
fs.mkdirSync(out,{recursive:true});
const home=fs.mkdtempSync(path.join(out,"film-"));
const movie=path.join(home,"movie");
const env={...process.env,STORY_READER_HOME:home,STORY_SPINDLE_DATA:movie,PYTHONUTF8:"1"};
const py=path.join(process.env.USERPROFILE,".cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe");
const audio=path.join(env.FRAMEFORGE_AUDIO_ROOT||"H:/Frameforge/audio","venv/Scripts/python.exe");
let browser,server,page,site,ids;
const errors=[];
const read=()=>JSON.parse(fs.readFileSync(path.join(movie,"studio.json"),"utf8"));
async function start(library){
  server=spawn(py,["-B","-u","-m","studio.server","--port","0","--data",movie],
    {cwd:path.resolve("../Local Image and Video Generation"),env:{...env,STORY_READER_HOME:library},
     windowsHide:true,stdio:["ignore","pipe","pipe"]});
  server.stderr.on("data",s=>{if(!s.toString().includes("HTTP/"))console.error(s.toString());});
  const [line]=await once(server.stdout,"data");
  site=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  page=await browser.newPage({viewport:{width:1400,height:1024}});
  page.on("pageerror",err=>errors.push(err.message));
  page.on("response",r=>{if(r.status()>=400&&r.url().includes("/api/"))console.log("HTTP",r.url(),r.status());});
  page.setDefaultTimeout(20000);
  await page.goto(site);
}
async function stop(){
  if(page)await page.close();
  if(server&&server.exitCode==null){const end=once(server,"exit");server.kill();await end;}
}
(async()=>{
  browser=await chromium.launch({channel:"chromium",headless:true});
  await start(home);
  await page.click('aside [data-page="bible"]');
  await page.click('[data-action="add-entry"]');
  await page.fill('[data-entry-field="name"]',"Theo");
  await page.click('[data-action="voice-sample"]');
  await page.selectOption('#sample-form [name=voice]',"bm_george");
  await page.fill('#sample-form textarea[name=text]',"We sat beside the river and watched the boats go by.");
  await page.click('spindle-performance [data-p=panel]>summary');
  await page.click('spindle-performance [data-p=naturalPanel]>summary');
  await page.check('spindle-performance [data-p=lock]');
  await page.locator('spindle-performance [data-p=threshold]').press("End");
  await page.selectOption('spindle-performance [data-p=retries]',"1");
  const response=page.waitForResponse(r=>r.url().endsWith("/api/samples"));
  await page.click("#sample-form .primary");
  const reply=await (await response).json();assert.ok(reply.id,reply.error);
  for(let i=0;i<600;i++){
    const job=read().jobs.find(j=>j.id===reply.id);
    if(job?.status==="failed")throw Error(job.error);
    if(job?.status==="complete"){
      assert.match(job.sample.voice_report,/Selected from 2 attempts/);
      assert.ok(job.outputs.length&&job.payload===null);
      console.log("Studio dialogue",job.sample.voice_report);
      assert.deepEqual(errors,[]);return;
    }
    await new Promise(r=>setTimeout(r,200));
  }
  throw Error("Dialogue timed out.");
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await stop();await browser?.close();});
