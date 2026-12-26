// Acoustic diagnostics use 24 kHz independent output. No identities or reference audio.
(()=>{
  "use strict";
  const size=1024,bin=24000/size;
  const cos=Float64Array.from({length:size},(_,j)=>Math.cos(2*Math.PI*j/size));
  function spectrum(x,y){
    y.fill(0);
    for(let i=1,j=0;i<size;i++){
      let bit=size>>1;
      while(j&bit){j^=bit;bit>>=1;}
      j^=bit;
      if(i<j)[x[i],x[j]]=[x[j],x[i]];
    }
    for(let m=1;m<size;m*=2)for(let i=0;i<size;i+=2*m)for(let j=0;j<m;j++){
      const k=j*size/(2*m),a=cos[k],b=cos[k+size/4],u=i+j,v=u+m;
      const re=a*x[v]-b*y[v],im=b*x[v]+a*y[v];
      x[v]=x[u]-re;y[v]=y[u]-im;x[u]+=re;y[u]+=im;
    }
  }
  const db=(a,b)=>a>0&&b>0?+(10*Math.log10(a/b)).toFixed(1):null;
  function inspect({plan,pcm,items}){
    let low=0,mid=0,high=0,count=0,weak=0,voiced=0,cons=0,nc=0,missing=0,energy=0,bass=0;
    const x=new Float64Array(size),y=new Float64Array(size),cues=[],groups=new Map();
    function cue(ev,kind){
      if(cues.length<16)cues.push({word:ev.word+1,phone:ev.p,kind,time:+(ev.start/24000).toFixed(3)});
    }
    for(const ev of plan){
      const {start,n,p}=ev;
      if(p==="_")continue;
      let power=0,steps=0;
      for(let i=start;i<start+n;i++){
        power+=pcm[i]**2;
        if(i>start)steps+=(pcm[i]-pcm[i-1])**2;
      }
      if(SpindleSpeech.hiss[p]){
        cons+=power/n;nc++;
        if(power/n<.000085){weak++;cue(ev,"Weak consonant");}
        if(steps/n>.0027)cue(ev,"Check harshness");
      }
      if(!SpindleEnglish.vowels.includes(p)||n<216)continue;
      const len=Math.min(960,2*Math.floor(n/3)),first=start+Math.floor((n-len)/2);
      x.fill(0);
      for(let i=0;i<len;i++)x[i]=pcm[first+i]*(.5-.5*Math.cos(2*Math.PI*i/(len-1)));
      spectrum(x,y);
      let a=0,b=0,h=0,near=0;
      for(let k=1;k*bin<8000;k++){
        const hz=k*bin,s=(x[k]**2+y[k]**2)/len;
        if(hz<300)bass+=s;
        energy+=s;
        if(hz<100)continue;
        if(hz<1000)a+=s;
        else if(hz<3000)b+=s;
        else h+=s;
        if(hz>=1200&&hz<4500&&Math.abs(hz-ev.peak*Math.round(hz/ev.peak))<bin*1.5)near+=s;
      }
      if(a<1e-10)continue;
      if(near/a<.00012){missing++;cue(ev,"Sparse upper harmonics");}
      if(b/a<.0004)cue(ev,"Dark vowel");
      const g=groups.get(p)||[0,0];g[0]+=a;g[1]+=b;groups.set(p,g);
      low+=a;mid+=b;high+=h;voiced+=power/n;count++;
    }
    const presence=db(mid,low),detail=db(high,low),bassShare=energy?Math.round(100*bass/energy):null;
    const byVowel=Array.from(groups,([phone,[a,b]])=>({phone,db:db(b,a)}));
    const bands=byVowel.map(g=>g.db).filter(Number.isFinite);
    const contrast=bands.length>1?+(Math.max(...bands)-Math.min(...bands)).toFixed(1):null;
    const alerts=[];
    if(count>=3){
      if(presence!=null&&presence< -27)alerts.push("Possible muffling");
      if(bassShare>64)alerts.push("Strong bass");
      if(detail!=null&&detail< -58)alerts.push("Possible over-smoothing");
      if(contrast!=null&&bands.length>=3&&contrast<5)alerts.push("Low vowel contrast");
    }
    if(weak)alerts.push("Check quiet consonants");
    if(cues.some(c=>c.kind==="Check harshness"))alerts.push("Check sharpness");
    return {count,presence,detail,bassShare,contrast,byVowel,missing,weak,consonants:nc,
      consonantDb:nc&&count?db(cons/nc,voiced/count):null,guesses:items.filter(w=>w.guess).length,cues,alerts};
  }

  // Token-level edit distance. Retain counts only in scorecards.
  function errors(reference,answer){
    const tokens=s=>s.toLowerCase().replaceAll("’","'").match(/[a-z]+(?:'[a-z]+)*/g)||[];
    const a=tokens(reference),b=tokens(answer);
    if(!a.length||a.length>250||b.length>250)throw Error("Use a short English transcription.");
    let last=Array.from({length:b.length+1},(_,i)=>i);
    for(const [i,t] of a.entries()){
      const row=[i+1];
      for(const [j,v] of b.entries())row.push(Math.min(last[j]+Number(v!==t),row[j]+1,last[j+1]+1));
      last=row;
    }
    return {words:a.length,errors:last.at(-1),wer:Math.round(100*last.at(-1)/a.length)};
  }
  globalThis.SpindleMonitor35=Object.freeze({inspect,errors});
})();
