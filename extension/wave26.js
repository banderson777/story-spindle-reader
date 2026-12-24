(() => {
  "use strict";
  const rate=24000,encoder=new TextEncoder();
  function join(parts){
    let offset=0;
    const result=new Float32Array(parts.reduce((n,p)=>n+p.length,0));
    for(const p of parts){result.set(p,offset);offset+=p.length;}
    return result;
  }
  function pcm16(pcm){
    const result=new Int16Array(pcm.length);
    for(let i=0;i<pcm.length;i++){
      if(!Number.isFinite(pcm[i]))throw Error("Invalid audio sample.");
      result[i]=Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767);
    }
    return result;
  }
  // RIFF INFO tags stay with the audio, including when the JSON receipt is kept separately.
  function wav(samples,notice,rate=24000){
    if(![24000,48000].includes(rate))throw Error("Invalid WAV rate.");
    const credit=encoder.encode(notice+"\0"),length=credit.length+(credit.length%2);
    const bytes=samples instanceof Blob?samples.size:samples.byteLength;
    if(bytes+36+20+length>0xffffffff)throw Error("Export a chapter at a time.");
    const header=new ArrayBuffer(44),info=new ArrayBuffer(20+length);
    const write=(array,start,s)=>new Uint8Array(array).set(encoder.encode(s),start);
    const d=new DataView(header),c=new DataView(info);
    write(header,0,"RIFF");d.setUint32(4,36+bytes+info.byteLength,true);
    write(header,8,"WAVEfmt ");d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);
    d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);
    write(header,36,"data");d.setUint32(40,bytes,true);
    write(info,0,"LIST");c.setUint32(4,12+length,true);write(info,8,"INFOICMT");c.setUint32(16,credit.length,true);
    new Uint8Array(info).set(credit,20);
    return new Blob([header,samples,info],{type:"audio/wav"});
  }
  async function digest(data){
    const result=await crypto.subtle.digest("SHA-256",typeof data==="string"?encoder.encode(data):data);
    return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,"0")).join("");
  }
  async function checkRegister(reg){
    const pin="ae535d0555cc9338a1d13fe152f4fe8c037c13b826be925da2e804b6327023d5";
    const canonical="globalThis.SpindleRegister = "+JSON.stringify(reg,null,2)+";\n";
    if(await digest(canonical)!==pin)throw Error("The source register changed. Restore the reviewed v2.6 release.");
    return pin;
  }
  function download(blob,name){
    const link=document.createElement("a");
    link.href=URL.createObjectURL(blob);link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function read(buffer){
    const view=new DataView(buffer),tag=i=>String.fromCharCode(...new Uint8Array(buffer,i,4));
    if(tag(0)!=="RIFF"||tag(8)!=="WAVE")throw Error("Unexpected speech format.");
    let valid=false;
    for(let i=12;i+8<=buffer.byteLength;){
      const type=tag(i),len=view.getUint32(i+4,true);i+=8;
      if(i+len>buffer.byteLength)break;
      if(type==="fmt ")valid=len>=16&&view.getUint16(i,true)===1&&view.getUint16(i+2,true)===1&&
        view.getUint32(i+4,true)===rate&&view.getUint16(i+14,true)===16;
      if(type==="data"&&valid&&len%2===0&&len)return Float32Array.from(new Int16Array(buffer,i,len/2),n=>n/32768);
      i+=len+(len%2);
    }
    throw Error("Expected mono 24 kHz PCM from the local reader.");
  }
  globalThis.SpindleWave=Object.freeze({join,pcm16,wav,digest,download,read,checkRegister});
})();
