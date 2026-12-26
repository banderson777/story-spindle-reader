const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
module.exports=async(ctx,extension,studio,out,saveAudio)=>{
  for(const url of [extension,studio]){
    const p=await ctx.newPage();
    p.setDefaultTimeout(15000);
    const traffic=[];
    p.on("request",r=>traffic.push(r.url()));
    await p.goto(url+"voice40.html");
    const status=()=>p.innerText("#status");
    await p.waitForFunction(()=>!document.querySelector("#check").disabled);
    assert.match(await status(),/Both voices verified/);
    assert.ok(await p.isDisabled("#audition"));
    await p.check("#approve");
    await p.click("#audition");
    await p.waitForFunction(()=>document.querySelector("#player").src||document.querySelector(".error"));
    assert.match(await status(),/Joe · Original/);
    await p.click("#stop");
    if(url===extension){
      await p.click("#compare");
      await p.waitForFunction(()=>document.querySelector(".take")||document.querySelector(".error"));
      assert.equal(await p.locator(".take").count(),2,await status());
      await p.screenshot({path:path.join(out,"library40.png"),fullPage:true});
      for(const take of await p.locator(".take").all()){
        assert.ok(await p.isDisabled("#reveal"));
        assert.doesNotMatch(await take.innerText(),/Joe|Mike/);
        await take.locator("button").click();
        await take.locator("button",{hasText:"heard"}).waitFor();
        for(const s of await take.locator("select").all())await s.selectOption("4");
      }
      await p.click("#reveal");assert.match(await p.innerText("#result"),/Joe/);assert.match(await p.innerText("#result"),/Mike/);
      await p.fill("#passage","We are safe at last.");
      assert.ok(await p.isDisabled("#audition"));assert.equal(await p.locator(".take").count(),0);
      await p.check("#approve");await p.check('[value="mike"]');await p.check("#approve");await p.selectOption("#mode","Auto");
      await p.click("#audition");
      await p.waitForFunction(()=>document.querySelector("#player").src||document.querySelector(".error"));
      assert.match(await status(),/Mike · Relief/);
      await p.click("#save");
      assert.deepEqual(await p.evaluate(()=>chrome.storage.local.get(["library40","mode40","voice40"])),
        {library40:true,mode40:"Auto",voice40:"mike"});
      if(process.argv.includes("--british41")){
        await p.click("#check");await p.waitForFunction(()=>!document.querySelector("#check").disabled);
        assert.match(await status(),/29 British/);
        await p.selectOption("#review41","rs-alfie");
        assert.equal(await p.locator("#grants41 .locked").count(),5);
        await p.selectOption("#british","south28");
        assert.ok(await p.isDisabled("#audition"));
        await p.selectOption("#mode","Original");await p.check("#approve");await p.click("#audition");
        await p.waitForFunction(()=>document.querySelector("#player").src||document.querySelector(".error"));
        assert.match(await status(),/Female 28 · Original/);
        await p.click("#save");
        assert.equal((await p.evaluate(()=>chrome.storage.local.get("voice40"))).voice40,"south28");
        await p.screenshot({path:path.join(out,"library41.png"),fullPage:true});
      }
      await p.setViewportSize({width:375,height:812});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }else{
      await p.click("#export");await p.waitForSelector("#use28");
      await p.waitForFunction(()=>document.querySelector("#destination").textContent.includes("spindle28-"));
      assert.equal(await p.inputValue("#bank40"),"piper40");
      await p.fill("#input28","Chapter 1\nFern: Are you coming?\nReed: I am here.\nChapter 2\nWait.\nChapter 3\nI am delighted.");
      await p.click("#use28");await p.check("#cast");
      await p.locator("#roles select").first().selectOption("mike");
      await p.selectOption("#cue40","Auto");await p.selectOption("#range","custom");await p.fill("#chapterList","1, 3");
      assert.ok(await p.evaluate(()=>!document.querySelector("#extract").textContent.includes("Wait.")));
      await p.check("#private40");
      const [file]=await saveAudio(p,1);
      const credits=fs.readFileSync(file.replace(".mp3",".credits.txt"),"utf8");
      for(const term of ["Joe · en_US","Mike · en_US","private stock","CC0","Joy"])assert.ok(credits.includes(term),credits);
      assert.ok(!credits.includes("delighted"));
      if(process.argv.includes("--british41")){
        await p.selectOption("#narrator","northern");
        for(const s of await p.locator("#roles select").all())await s.selectOption("south01");
        await p.selectOption("#scope41","publication");
        assert.match(await p.innerText("#permission41"),/Northern.*Southern/);
        await p.check("#private40");await p.check("#approve");assert.ok(await p.isDisabled("#save"));
        await p.selectOption("#scope41","private");await p.check("#private40");
        const [uk]=await saveAudio(p,1);
        const report=fs.readFileSync(uk.replace(".mp3",".credits.txt"),"utf8");
        for(const term of ["Northern","Southern","CC BY-SA","private","speaker index 0"])assert.ok(report.includes(term),report);
      }
    }
    assert.ok(traffic.every(u=>u.startsWith(url)||u.startsWith("blob:")||u.startsWith("data:audio/wav;")),traffic.join(" "));
    console.log("Passed library",url.split(":")[0]);
    await p.close();
  }
};
