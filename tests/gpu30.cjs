const {chromium}=require("playwright"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
(async()=>{
  const clarity35=process.argv.includes("--clarity35");
const phrasing34=clarity35||process.argv.includes("--phrasing34");
const resonance33=phrasing34||process.argv.includes("--resonance33");
  const actor32=resonance33||process.argv.includes("--actor32"),purity=actor32||process.argv.includes("--purity");
  const browser=await chromium.launch({channel:"chromium",headless:true});
  try{
    const page=await browser.newPage();
    await page.context().setOffline(true);
    page.on("console",msg=>console.log(msg.text().slice(0,400)));
    page.on("pageerror",e=>console.error(e.message));
    await page.goto(pathToFileURL(clarity35?"extension/voice35.html":phrasing34?"extension/voice34.html":resonance33?"extension/voice33.html":actor32?"extension/voice32.html":purity?"extension/voice31.html":"extension/voice30.html").href);
    const stats=await page.evaluate(async ()=>{
      const n=globalThis.SpindleClarity35||globalThis.SpindlePhrasing34||globalThis.SpindleResonance33||globalThis.SpindleActor32||globalThis.SpindlePurity||SpindleWaveform,adapter=await navigator.gpu?.requestAdapter();
      const args=["A bird flew by. The road led home.","Rowan",{},"",1,{mode:"Neural Master",...(globalThis.SpindleResonance33?{treatment:"Studio Resonance"}:globalThis.SpindleActor32?{treatment:"Neural Studio"}:{})}];
      const cpu=n.render(...args),gpu=await n.renderGPU(...args);
      let max=0;
      for(let i=0;i<cpu.pcm.length;i++)max=Math.max(max,Math.abs(cpu.pcm[i]-gpu.pcm[i]));
      return {adapter:!!adapter,backend:gpu.metrics.backend,max};
    });
    console.log(stats);
    assert.equal(stats.backend,stats.adapter?"WebGPU":"CPU fallback");
    assert.ok(stats.max<.001);
    if(purity){
      await page.selectOption("#treatment","Studio Clean");
      await page.selectOption("#voice","Rowan");
    }
    for(const name of ["Classic","Natural","Neural","Neural Master"]){
      await page.selectOption("#synthesis",name);
      if(actor32&&name.startsWith("Neural")){
        await page.selectOption("#treatment",resonance33?"Studio Resonance":"Neural Studio");
        await page.selectOption("#relationship32","Close");
        await page.selectOption("#intent32","Reassure");
        await page.selectOption("#delivery32","Inner thought");
        if(resonance33&&!await page.isVisible("#v-foldSoft"))
          await page.locator("#controls summary",{hasText:"Advanced Naturalness"}).click();
        await page.fill("#v-foldSoft","71");
        if(phrasing34){
          await page.fill("#v-focus34","71");
          if(!await page.isVisible("#v-warmth33"))await page.locator("#controls summary",{hasText:"Harmonics & Resonance"}).click();
        }
        if(resonance33)await page.fill("#v-warmth33","61");
      }
      await page.fill("#words","The sea is still.");await page.check("#consent");await page.click("#render");
      await page.waitForFunction(()=>document.querySelector("#play:enabled,#status.error"));
      assert.ok(await page.isEnabled("#play"),await page.innerText("#status"));
      assert.ok((await page.innerText("#metrics")).includes(name));
      if(name==="Neural Master")await page.locator("#inspector30").screenshot({path:clarity35?".test-output/performance35/inspection.png":phrasing34?".test-output/performance34/inspection.png":resonance33?".test-output/performance33/inspection.png":actor32?".test-output/performance32/inspection.png":purity?".test-output/performance31/inspection.png":".test-output/performance30/inspection.png"});
    }
    if(purity){
      if(actor32){
        assert.match(await page.innerText("#metrics"),/48 kHz/);
        assert.ok(await page.isDisabled("#wav48"));
        await page.check("#release");
        assert.ok(await page.isEnabled("#wav48"));
        await page.selectOption("#delivery32","Dialogue");
        assert.ok(await page.isHidden("#wav48"));
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({path:clarity35?".test-output/performance35/advanced.png":phrasing34?".test-output/performance34/advanced.png":resonance33?".test-output/performance33/advanced.png":".test-output/performance32/advanced.png"});
      }
      await page.selectOption("#treatment","Original");
      assert.ok(await page.isDisabled("#play"));
      await page.fill("#words","The storm is over. We are safe.");
      await page.check("#consent");await page.click("#render");
      await page.waitForSelector("#issues31 button");
      await page.locator("#issues31 button").first().click();
      assert.equal(await page.innerText("#play"),"Stop playback");
      await page.waitForFunction(()=>document.querySelector("#play").textContent==="Play");
      await page.click("#play");assert.equal(await page.innerText("#play"),"Stop playback");
      await page.click("#stop");
      assert.match(await page.innerText("#summary31"),/Original/);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
