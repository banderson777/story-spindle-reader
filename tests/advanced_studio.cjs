const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
module.exports=async function studioLine(ctx,site,home,saved){
  const page=await ctx.newPage();
  const read=()=>JSON.parse(fs.readFileSync(path.join(home,"movie","studio.json"),"utf8"));
  await page.goto(site);
  await page.click('aside [data-page="bible"]');
  await page.click('[data-action="add-entry"]');
  await page.fill('[data-entry-field="name"]',"Theo");
  await page.click('[data-action="voice-sample"]');
  await page.click("#vd-browse");await page.waitForSelector("#vd-choice:visible");
  await page.selectOption("#vd-choice",saved);
  await page.click("#vd-cast");await page.waitForSelector('[name=clone_source]');
  assert.equal(await page.inputValue('[name=clone_source]'),"advanced");
  await page.check("[name=voice_monitor]");
  await page.fill("#sample-form textarea[name=text]","We walked beside the river until the sun went down.");
  const response=page.waitForResponse(r=>r.url().endsWith("/api/samples"));
  await page.click("#sample-form .primary");
  const reply=await (await response).json();assert.ok(reply.id,reply.error);
  for(let i=0;i<2100;i++){
    const job=read().jobs.find(j=>j.id===reply.id);
    if(job?.status==="failed")throw Error(job.error);
    if(job?.status==="complete"){
      assert.ok(job.sample.advanced&&job.outputs.length);
      assert.match(job.sample.voice_report,/dBFS/);
      assert.ok(!JSON.stringify(read()).includes("The rain had stopped"));
      console.log("New line rendered with original guidance in Studio.",job.sample.voice_report);
      return;
    }
    await new Promise(r=>setTimeout(r,200));
  }
  throw Error("Timed out waiting for Studio dialogue.");
};
