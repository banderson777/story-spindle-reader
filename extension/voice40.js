(()=>{
  "use strict";
  const $=id=>document.getElementById(id);
  const extension=location.protocol==="chrome-extension:";
  const studio=location.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  const selected=()=>$("british").value||document.querySelector('[name="voice"]:checked').value;
  const player=$("player"), names={joe:"Joe",mike:"Mike"};
  let info,link,token=0,busy=false,revealed=false,takes=[],active=null,requestController;
  const message=(s,error=false)=>{$("status").textContent=s;$("status").className=error?"error":"";};
  const allowed=()=>$("approve").checked&&$("passage").value.trim().length>0;
  function review(){
    const row=info?.voices[$("review41").value];if(!row)return;
    $("grants41").replaceChildren();
    for(const key of ["private","direction","commercial","publication","training"]){
      const span=document.createElement("span"),ok=row.rights.includes(key);
      span.textContent=key+" · "+(ok?"allowed":"locked");
      span.className=ok?"ok":"locked";$("grants41").append(span);
    }
    $("reviewStatus").textContent=[row.status,row.expires&&"Through "+row.expires,row.reference,row.conditions,row.credit].filter(Boolean).join(" · ");
  }
  $("review41").onchange=review;
  function update(){
    const id=selected(),original=$("mode").value==="Original";
    const row=info?.voices[id],valid=allowed()&&row?.ready&&(original||row.rights.includes("direction"));
    $("voices").hidden=!!$("british").value;
    $("state41").textContent=$("british").value?row?.status||"Checking…":"";
    $("state41").hidden=!$("british").value;
    $("rate").disabled=original;
    if(original)$("rate").value="1";
    $("effect").textContent=original?"Engine defaults at native speed. No Story Spindle processing.":
      $("mode").value==="Auto"?"The scene director adjusts speed, pauses and level for this passage.":$("mode").value==="Paced"?"Change speed and add a short pause between sentences.":"Apply a preset for timing and level. Licensed engines can also adjust pitch.";
    $("audition").textContent="Listen to "+names[id];
    $("audition").disabled=busy||!valid;
    $("save").disabled=busy||!row?.ready||(!original&&!row.rights.includes("direction"));
    $("compare").disabled=busy||!allowed()||!row?.ready||!info?.voices[$("opponent").value]?.ready||$("opponent").value===id;
    $("check").disabled=busy;
    $("stop").disabled=!busy&&!active&&!player.src;
    $("clear").hidden=!takes.length;
    $("reveal").hidden=revealed||!takes.length;
    $("reveal").disabled=!takes.length||!takes.every(t=>t.heard&&t.ratings.every(r=>r.value));
    $("export").href="export28.html?library=40&voice="+id+"&mode="+$("mode").value+"&speed="+$("rate").value;
  }
  function silence(){
    player.pause();player.onended=null;
    if(player.src.startsWith("blob:"))URL.revokeObjectURL(player.src);
    player.removeAttribute("src");player.hidden=true;active=null;
  }
  function stop(){
    token++;busy=false;link?.disconnect();link=null;requestController?.abort();silence();update();
  }
  function clear(){
    stop();revealed=false;takes=[];$("takes").replaceChildren();$("result").textContent="";update();
  }
  function call(body){
    if(studio){
      requestController=new AbortController();
      return fetch("/api/independent-output",{method:"POST",redirect:"error",signal:requestController.signal,
        headers:{"Content-Type":"application/json","X-Frameforge":"1"},body:JSON.stringify(body)})
        .then(async r=>{const j=await r.json();if(!r.ok||j.error)throw Error(j.error||"Studio could not render this take.");return j;});
    }
    if(!extension)throw Error("Open Neural Library from Reader or the local Studio server.");
    return new Promise((resolve,reject)=>{
      const port=link=chrome.runtime.connectNative("com.storyspindle.reader"),blocks=[];
      port.onDisconnect.addListener(()=>reject(Error(chrome.runtime.lastError?.message||"Local helper disconnected.")));
      port.onMessage.addListener(reply=>{
        if(reply.pcm){blocks.push(reply.pcm);if(!reply.end)return;}
        port.disconnect();if(link===port)link=null;
        if(reply.error)reject(Error(reply.error));else resolve(blocks.length?{wav:blocks.join("")}:reply);
      });
      port.postMessage(body);
    });
  }
  async function run(label,fn){
    clear();const id=token;
    busy=true;update();message(label);
    try{await fn(()=>token===id);}
    catch(e){if(id===token){clear();message(e.message,true);}}
    finally{if(id===token){busy=false;update();}}
  }
  function check(){
    info=null;$("proof").textContent=$("sources").textContent="";
    for(const v of ["joe","mike"])$(v).textContent="Checking files…";
    run("Verifying model, configuration and source card…",async current=>{
      const reg=await call({op:"library40"});if(!current())return;
      for(const [v,row] of Object.entries(reg.voices)){
        $(v).textContent=row.ready?"Files verified":row.error;
        row.rights=row.ready?["private","direction"]:[];
        row.status="Stock voice · private only";
      }
      const uk=await call({op:"catalogue41"});if(!current())return;
      const previous=selected(),prior=$("opponent").value;
      info={voices:{...reg.voices,...uk.voices}};
      $("british").length=1;$("opponent").replaceChildren();$("review41").replaceChildren();
      for(const [key,row] of Object.entries(info.voices)){
        names[key]=row.name;
        const label=(row.kind==="licensed"?"ReadSpeaker · ":"")+row.name;
        $("review41").add(new Option(label,key));
        if(row.ready)$("opponent").add(new Option(label,key));
        if(!row.kind)continue;
        const item=new Option(label+(row.ready?"":" · locked"),key);
        item.disabled=!row.ready;$("british").add(item);
      }
      if(uk.voices[previous])$("british").value=previous;
      $("review41").value=previous;review();
      $("opponent").value=info.voices[prior]?.ready?prior:(previous==="joe"?"mike":"joe");
      $("projects41").textContent=["studio-male","studio-female"].map(key=>{
        const item=uk.voices[key];return item.name+" · "+(item.rights.includes("training")?"Training authorised":"Training locked");
      }).join(" / ");
      $("sources").textContent="US · "+reg.review+" "+reg.scope+" UK · "+uk.register.recordings+" Individual commercial performer releases remain unverified for the stock profiles.";
      $("proof").textContent=JSON.stringify({us:reg,uk:uk.register},null,2);
      const n=Object.values(reg.voices).filter(v=>v.ready).length;
      const available=Object.values(uk.voices).filter(r=>r.ready).length;
      message((n===2?"Both voices verified. ":"Check US files. ")+available+" British voices available. Confirm text rights to listen.",n!==2);
    });
  }
  async function render(voice,blind=false){
    const text=$("passage").value.trim();
    const cue=blind?"Original":SpindleDirector34.cue40(text,$("mode").value);
    const result=await call({op:"speak40",text,voice,cue,approved:$("approve").checked,
      privateOnly:$("approve").checked,speed:cue==="Original"?1:+$("rate").value});
    return {wav:result.wav,cue,voice};
  }
  async function play(t){
    silence();active=t;player.src=studio?"data:audio/wav;base64,"+t.wav:
      URL.createObjectURL(new Blob([Uint8Array.fromBase64(t.wav)],{type:"audio/wav"}));player.hidden=!!t.button;
    player.onended=()=>{
      if(active!==t)return;
      active=null;
      if(t.button){
        t.heard=true;t.button.textContent=t.label+" · heard";
        for(const r of t.ratings)r.disabled=false;
        message("Rate the take from 1 (poor) to 5 (excellent).");
      }
      update();
    };
    update();
    try{await player.play();}
    catch(e){if(active===t){message("Playback blocked. Allow sound and try again.",true);silence();update();}}
  }
  function row(t,i){
    const box=document.createElement("div");box.className="take";
    t.button=document.createElement("button");t.label="Take "+(i?"B":"A");
    t.button.textContent="Play "+t.label;t.button.onclick=()=>play(t);box.append(t.button);
    t.ratings=["Intelligibility","Naturalness","Listening comfort"].map(title=>{
      const label=document.createElement("label"),s=document.createElement("select");
      label.textContent=title;s.add(new Option("Rate",""));
      for(let n=1;n<=5;n++)s.add(new Option(String(n)));
      s.disabled=true;s.onchange=update;label.append(s);box.append(label);return s;
    });
    $("takes").append(box);
  }
  $("audition").onclick=()=>run("Rendering locally…",async current=>{
    const t=await render(selected());if(!current())return;
    message(names[t.voice]+" · "+t.cue+" · 22,050 Hz");await play(t);
  });
  $("compare").onclick=()=>run("Preparing two original takes…",async current=>{
    const a=await render(selected(),true);if(!current())return;
    const b=await render($("opponent").value,true);if(!current())return;
    takes=crypto.getRandomValues(new Uint8Array(1))[0]%2?[a,b]:[b,a];
    takes.forEach(row);message("Play both takes to the end and rate all three qualities.");
  });
  $("reveal").onclick=()=>{
    if($("reveal").disabled)return;
    silence();revealed=true;$("result").textContent=takes.map(t=>{
      for(const r of t.ratings)r.disabled=true;
      t.button.textContent=t.label+" · "+names[t.voice];
      return t.label+" · "+names[t.voice]+" · "+t.ratings.map(r=>r.value).join(" / ");
    }).join("    •    ");
    $("reveal").hidden=true;
  };
  $("stop").onclick=()=>{stop();message("Stopped.");};
  $("clear").onclick=()=>{clear();message("Takes and scores discarded.");};
  $("check").onclick=check;
  const examples=["The silver train pulled into the station. Did we bring both tickets?",
    "A quiet knock came from the kitchen. Someone had found the missing key.",
    "At the end of the lane, a small blue door opened. Who left the light on?"];
  let example=0;
  $("sample").onclick=()=>{$("passage").value=examples[example++%examples.length];$("passage").oninput();};
  $("passage").oninput=()=>{$("approve").checked=false;clear();message("Confirm the new passage to listen.");};
  for(const control of document.querySelectorAll('#voices input, #mode, #rate, #approve'))
    control.onchange=()=>{clear();message(allowed()?"Ready to listen.":"Confirm text rights and private use.");};
  for(let i=7;i<=15;i++)$("rate").add(new Option((i/10).toFixed(1)+"×",String(i/10)));
  $("british").onchange=()=>{$("approve").checked=false;clear();$("review41").value=selected();review();message("Confirm private use of the selected voice.");};
  for(const el of document.querySelectorAll("#voices input"))el.onchange=$("british").onchange;
  $("opponent").onchange=clear;
  $("rate").value="1";
  $("save").hidden=!extension;
  $("save").onclick=async()=>{
    try{
      await chrome.storage.local.set({reading26:false,library40:true,mode40:$("mode").value,
        voice40:selected(),speed:+$("rate").value});
      message("Saved. Refresh Google Docs and open Reader to confirm the passage.");
    }catch{message("Could not save the Reader selection.",true);}
  };
  window.addEventListener("pagehide",clear);
  check();
})();
