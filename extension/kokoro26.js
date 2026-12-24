// This bridge is absent from independent.html. There is no general-purpose native operation here.
(() => {
  "use strict";
  const chromeApp=location.protocol==="chrome-extension:";
  const site=["127.0.0.1","localhost","[::1]"].includes(location.hostname)&&location.protocol==="http:";
  let link,job;
  function close(){
    if(link){const prior=link;link=null;prior.disconnect();}
    if(job){job.reject(Error("Stopped."));job=null;}
  }
  function request(data){
    const body={op:"vd.performance",action:"licensed26",approved:true,...data};
    if(site)return fetch("/api/voice-designer",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json","X-Frameforge":"1"},
        body:JSON.stringify(body)}).then(async response=>{
      const value=await response.json();
      if(!response.ok||value.error)throw Error(value.error||"Check your Studio helper.");
      return value.audio?Uint8Array.fromBase64(value.audio).buffer:value;
    });
    if(!chromeApp)throw Error("Open Licensed Kokoro from the extension or local Studio. Independent speech also runs from disk.");
    if(job)throw Error("Finish the previous request first.");
    if(!link){
      const port=link=chrome.runtime.connectNative("com.storyspindle.reader");
      port.onDisconnect.addListener(()=>{
        const message=chrome.runtime.lastError?.message;
        if(port!==link)return;
        link=null;job?.reject(Error(message||"Local helper disconnected."));job=null;
      });
      port.onMessage.addListener(reply=>{
        if(!job||port!==link)return;
        if(reply.error)job.reject(Error(reply.error));
        else if(reply.pcm){
          job.parts.push(Uint8Array.fromBase64(reply.pcm));
          if(!reply.end)return;
          job.resolve(new Blob(job.parts).arrayBuffer());
        }else job.resolve(reply);
        job=null;
      });
    }
    return new Promise((resolve,reject)=>{job={resolve,reject,parts:[]};link.postMessage(body);});
  }
  async function verify(voice){
    const r=await request({operation:"verify",voice}),reg=globalThis.SpindleRegister;
    if(!r?.verified||r.pin!==await SpindleWave.checkRegister(reg)||r.version!==reg.version||!reg.voices.includes(voice)||
        Object.entries(reg.checksums).some(([k,d])=>r.files?.[k]!==d))throw Error("No matching Kokoro verification. Update the local helper.");
    return r;
  }
  async function speak(text,voice,speed){
    return SpindleWave.read(await request({operation:"speak",voice,text,speed}));
  }
  window.addEventListener("pagehide",close);
  globalThis.SpindleKokoro=Object.freeze({verify,speak,close});
})();
