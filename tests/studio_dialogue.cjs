// Isolated Studio project. No user films or voices are read or modified.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {spawn,execFileSync}=require("node:child_process");
const {once}=require("node:events");
const out=path.resolve(".test-output/dialogue");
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
async function cast(id){
  await page.click("#vd-browse");await page.waitForSelector("#vd-choice:visible");
  await page.selectOption("#vd-choice",id);
  await page.click("#vd-cast");
  await page.waitForFunction(()=>document.querySelector("[name=voice]")?.value==="regional");
  await page.waitForSelector("#page:not([inert])");
  const film=read().projects[0],actor=film.bible[0],asset=film.assets.find(a=>a.id===actor.voice);
  assert.ok(asset.regional);
  assert.ok(fs.readFileSync(path.join(movie,"media",asset.file)).equals(fs.readFileSync(path.join(home,"Voices",id+".wav"))));
  return asset.id;
}
async function speak(text,expected=true){
  await page.fill("#sample-form textarea[name=text]",text);
  const response=page.waitForResponse(r=>r.url().endsWith("/api/samples"));
  await page.click("#sample-form .primary");
  const reply=await (await response).json();assert.ok(reply.id,reply.error);
  for(let i=0;i<600;i++){
    const job=read().jobs.find(j=>j.id===reply.id);
    if(job?.status==="failed")throw Error(job.error);
    if(job?.status==="complete"){
      assert.equal(Boolean(job.sample.regional),expected);
      assert.equal(job.sample.text,text);
      assert.equal(job.payload,null);
      const film=read().projects[0];
      for(const id of job.outputs){
        const item=film.assets.find(a=>a.id===id);
        assert.ok(item.duration>0&&fs.statSync(path.join(movie,"media",item.file)).size>1024);
        assert.equal(Boolean(read().regional_voices[id]),expected);
      }
      console.log(job.sample.regional_engine||job.sample.voice,job.sample.speed,job.sample.changes);
      return job;
    }
    await new Promise(r=>setTimeout(r,200));
  }
  throw Error("Timed out waiting for queued speech.");
}
(async()=>{
  execFileSync(audio,["-B","tests/studio_dialogue.py"],{env,windowsHide:true,stdio:"inherit"});
  ids=JSON.parse(fs.readFileSync(path.join(home,"fixtures.json")));
  browser=await chromium.launch({channel:"chromium",headless:true});
  await start(home);
  await page.click('aside [data-page="bible"]');
  await page.click('[data-action="add-entry"]');
  await page.fill('[data-entry-field="name"]',"Theo");
  await page.click('[data-action="voice-sample"]');
  const geo=await cast(ids.bm_george);
  await page.click('spindle-performance [data-p=panel]>summary');
  await page.selectOption('spindle-performance [data-p=style]',"Dramatic");
  await page.check('[name=voice_monitor]');
  assert.equal(await page.inputValue('[name=regional_quality]'),"saved");
  await page.selectOption('[name=regional_quality]',"fidelity");
  await page.fill('[name=speed]',"0.95");
  await page.selectOption('[name=audio_format]',"mono");
  const first=await speak("At half past four, we parked the car beside the old stone bridge.");
  assert.equal(first.sample.reference,geo);assert.equal(first.sample.speed,.95);assert.equal(first.outputs.length,2);
  assert.ok(first.sample.changes.some(s=>s.startsWith("start ")));
  assert.equal(first.sample.regional_quality,"fidelity");
  assert.equal(first.sample.performance_style,"Dramatic");
  assert.match(first.sample.voice_report,/dBFS/);
  assert.ok(first.sample.changes.some(s=>s.includes("ɑːɹ")));
  fs.copyFileSync(path.join(movie,"media",first.outputs[1]+".wav"),path.join(out,"dialogue.wav"));
  await page.waitForSelector("#sample-history details");
  await page.locator("#sample-history details").first().evaluate(el=>el.open=true);
  await page.screenshot({path:path.join(out,"studio.png"),fullPage:true});
  await page.selectOption('[name=regional_quality]',"original");
  const clean=await speak("At half past four, we parked the car beside the old stone bridge.");
  assert.deepEqual(clean.sample.changes,[]);
  await page.selectOption('[name=regional_quality]',"character");
  const fullMap=await speak("At half past four, we parked the car beside the old stone bridge.");
  assert.ok(fullMap.sample.changes.some(s=>s.includes("aɹ")));
  await page.selectOption("[name=voice]","bm_lewis");
  await page.click("#vd-accents");
  await page.selectOption("[name=regional_accent]",ids.accent);
  await page.selectOption("[name=regional_timing]","only");
  await page.fill("[name=regional_amount]","0");
  const neutral=await speak("The car stood by the road.");
  assert.equal(neutral.sample.changes.length,0);
  await page.fill("[name=regional_amount]","100");
  const preset=await speak("The car stood by the road.");
  assert.ok(preset.sample.changes.length);
  await page.selectOption("[name=regional_accent]","");
  await page.locator('spindle-performance [data-p=panel]').evaluate(el=>el.open=true);
  await page.selectOption('spindle-performance [data-p=style]',"Cinematic");
  const directed=await speak("A normal voice.",false);
  assert.equal(directed.sample.performance_style,"Cinematic");
  assert.match(directed.sample.voice_report,/dBFS/);
  await page.uncheck('spindle-performance [data-p=on]');
  await page.uncheck('[name=voice_monitor]');
  await speak("A normal voice.",false);
  await page.selectOption("[name=voice]","clone");
  await page.selectOption("[name=regional_accent]",ids.accent);
  assert.match((await speak("The old farm.")).sample.regional_engine,/OpenVoice/);
  page.on("dialog",dialog=>dialog.accept());
  const maeve=await cast(ids.maeve);
  const full=read(),publicState=await (await page.request.get(site+"/api/state")).json();
  assert.ok(!publicState.regional_voices&&!JSON.stringify(publicState).includes('"tone":['));
  assert.equal(full.regional_voices[maeve].target.tone.length,256);
  assert.ok(!JSON.stringify(full).includes("Private notes"));
  await stop();
  await start(path.join(home,"missing-library"));
  await page.click('aside [data-page="audio"]');
  await page.selectOption('[name=character]',full.projects[0].bible[0].id);
  assert.equal(await page.inputValue('[name=voice]'),"regional");
  const later=await speak("The farmer drove home on a lonely road.");
  assert.equal(later.sample.reference,maeve);
  assert.match(later.sample.regional_engine,/OpenVoice/);
  await page.selectOption("[name=regional_voice]",geo);
  const other=await speak("The farmer drove home on a lonely road.");
  assert.match(other.sample.regional_engine,/bm_george/);
  await page.setViewportSize({width:390,height:810});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  console.log("Passed local dialogue, speed, mono and FLAC, preset, recording, recast, fresh text and library-independent restart.");
})().catch(async err=>{
  console.error(err,await page?.locator("#toast").textContent({timeout:1500}).catch(()=>""));
  process.exitCode=1;
}).finally(async()=>{await stop();await browser?.close();});
