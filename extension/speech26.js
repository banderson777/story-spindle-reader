// A deterministic, source-filter speech synthesizer, using only numerical controls.
(() => {
  "use strict";
  const english=globalThis.SpindleEnglish,rate=24000,pi=Math.PI;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,x)=>a+(b-a)*x;
  const controls={
    age:"Apparent age",pitch:"Pitch",weight:"Vocal weight",brightness:"Brightness",gruff:"Gruffness",edge:"Edge",
    gravel:"Gravel",breath:"Breathiness",nasality:"Nasality",throat:"Throatiness",crackle:"Crackle",tremor:"Tremor",
    pace:"Pace",intonation:"Intonation",diction:"Articulation",pauses:"Pauses",projection:"Projection",emphasis:"Emphasis",
    warmth:"Warmth",gentleness:"Gentleness",energy:"Energy",tension:"Tension",confidence:"Confidence",expression:"Expressiveness"
  };
  const presets={
    Reed:{age:38,pitch:33,weight:63,pace:46,warmth:62,diction:70,confidence:68},
    Fern:{age:30,pitch:72,weight:37,brightness:62,breath:13,expression:66,intonation:61,diction:65},
    Flint:{age:62,pitch:19,weight:78,throat:63,gruff:20,gravel:22,pace:35,confidence:85,edge:65},
    Wren:{age:22,pitch:83,weight:27,brightness:65,energy:70,expression:70,pace:59,emphasis:62}
  };
  const zeros=["gruff","gravel","crackle","tremor","breath","nasality"];
  function voice(name="Reed",settings={}){
    if(!Object.hasOwn(presets,name)||!settings||typeof settings!=="object"||Array.isArray(settings)||
       Object.keys(settings).some(k=>!Object.hasOwn(controls,k)))throw Error("Only internal voice presets and numerical controls are allowed.");
    const result={};
    for(const k of Object.keys(controls)){
      const value=(Object.hasOwn(settings,k)?settings[k]:presets[name][k]??(zeros.includes(k)?0:50));
      if(!Number.isInteger(value)||value<(k==="age"?1:0)||value>(k==="age"?120:100))throw Error("Check the "+controls[k]+" setting.");
      result[k]=value;
    }
    return result;
  }
  // Formant targets in Hz, duration in ms. The last three values give a moving vowel's destination.
  const form={
    AA:[735,1100,2550,138],AE:[690,1750,2530,131],AH:[640,1260,2550,112],AO:[550,855,2460,145],
    AX:[480,1480,2450,72],EH:[540,1830,2520,117],ER:[460,1340,1680,137],IH:[390,2010,2590,97],
    IY:[285,2280,2930,142],UH:[435,1040,2340,108],UW:[310,860,2180,150],
    EY:[505,1870,2620,157,310,2220,2890],AY:[745,1310,2540,174,340,2110,2720],
    OY:[510,870,2460,171,350,2050,2700],OW:[525,1030,2450,154,315,780,2240],AW:[760,1350,2520,179,370,935,2210],
    R:[395,1210,1510,85],L:[380,980,2640,82],Y:[255,2310,3050,65],W:[275,650,2170,82],
    M:[255,1050,2280,85],N:[270,1550,2640,78],NG:[280,1880,2550,96],
    B:[245,880,2230,73],P:[260,900,2300,95],D:[260,1680,2800,72],T:[250,1750,2870,94],
    G:[275,1900,2160,85],K:[255,1950,2200,112],CH:[330,1820,2600,140],JH:[330,1650,2460,113],
    S:[350,1650,2750,120],Z:[360,1580,2640,102],SH:[350,1550,2450,139],ZH:[350,1550,2480,114],
    F:[360,1070,2350,104],V:[370,1130,2370,80],TH:[345,1450,2550,98],DH:[350,1440,2500,78],
    HH:[510,1530,2540,89],_: [490,1450,2400,0]
  };
  const hiss={S:[5700,1600,.66],Z:[5100,1550,.41],SH:[2940,1250,.63],ZH:[2850,1370,.44],
    F:[4750,3300,.29],V:[3800,3400,.21],TH:[5900,4100,.27],DH:[4000,3000,.15],
    P:[1560,1570,.38],B:[1230,1500,.25],T:[4900,1860,.62],D:[4150,2110,.43],
    K:[2150,1040,.66],G:[1980,1100,.41],CH:[3200,1200,.68],JH:[2950,1340,.46]};
  const isV=p=>english.vowels.includes(p),stop=p=>["B","D","G","K","P","T","CH","JH"].includes(p);
  const unvoiced=p=>["P","T","K","S","SH","TH","F","CH","HH"].includes(p);
  const nasal=p=>["N","NG","M"].includes(p);
  function score(items,v,speed=1){
    if(!Number.isFinite(speed)||speed<.7||speed>1.5)throw Error("Choose a reading speed between 0.7 and 1.5.");
    const plan=[],pace=(.67+v.pace*.0066+(v.energy-50)*.0016)*speed;
    const scale=(v.intonation*.008+v.expression*.006+.05);
    const f0=82*2**((v.pitch+v.tension*.08+v.energy*.06-7)/66)*(1+Math.max(0,23-v.age)*.018+(38-v.age)*.0009);
    let start=0;
    for(let i=0;i<items.length;i++){
      const word=items[i],end=word.pause||i===items.length-1;
      const weak=/^(a|and|the|are|on|of|her|at|or|to|in|as|for|from|an|his|with|was|is)$/.test(word.word)&&!end;
      const rise=word.pause.includes("?"),excited=word.pause.includes("!");
      const group=i-start;
      const stressed=/^(about|along|across|again|hello|away|before|today|because|above|independent|tomorrow|aloud)$/.test(word.word)?(word.word==="independent"?2:1):0;
      let syllable=0;
      const phones=word.phones;
      for(const [j,p] of phones.entries()){
        const vowel=isV(p),main=vowel&&!weak&&syllable===stressed;
        if(vowel)syllable++;
        const next=phones[j+1],final=j===phones.length-1;
        const lastVowel=vowel&&!phones.slice(j+1).some(isV);
        const length=form[p][3]*(vowel?(main?1.03:.84):(.8+.0038*v.diction))*
          (weak?.85:1)*(lastVowel&&end?1.21:1)*(vowel&&unvoiced(next)?.85:1)/pace;
        const lift=main?1+v.emphasis*.025:weak?-.4:0;
        const slope=Math.max(-2.5,1.2-group*.48)+Math.sin(group*1.91)*.8;
        const accent=(excited?2.5:0)+lift;
        const finish=end&&(lastVowel||final)?(rise?5:word.pause.includes(",")?1:-4):0;
        const hz=x=>clamp(f0*2**(x*scale/12),65,390);
        plan.push({p,word:i,ms:length,hz:hz(slope+accent*.45),peak:hz(slope+accent),
          end:hz(slope+finish),amp:(weak?.86:1)*(main?1+v.emphasis*.002:1)});
      }
      if(end){
        const duration=/[.?!\n]/.test(word.pause)||i===items.length-1?330:/[;:—]/.test(word.pause)?240:158;
        plan.push({p:"_",word:i,ms:duration*(.46+.0108*v.pauses)*(1.12-.0024*v.confidence)/Math.sqrt(pace)});
        start=i+1;
      }else if(!isV(phones.at(-1))||!isV(items[i+1].phones[0])){
        plan.push({p:"_",word:i,ms:(8+.22*v.diction)/pace});
      }
    }
    let offset=0;
    for(const b of plan){b.start=offset;b.n=Math.round(rate*b.ms/1000);offset+=b.n;}
    if(offset>rate*360)throw Error("This rendition exceeds six minutes. Split the passage or raise the pace.");
    return plan;
  }
  // Parallel rotating resonators with variable centre frequencies and damping.
  function synth(plan,v){
    const pcm=new Float32Array(plan.at(-1).start+plan.at(-1).n);
    const tract=clamp(1.01+(50-v.weight)*.0026+Math.max(0,22-v.age)*.012-(v.throat-50)*.001,.83,1.42);
    const brightness=.64+.0072*v.brightness+(50-v.warmth)*.004;
    const rough=v.gruff*.001+v.gravel*.0016;
    let phase=0,period=0,seed=53629,prev=0,smooth=0;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1);
    const x=new Float64Array(6),y=new Float64Array(6),a=new Float64Array(6),b=new Float64Array(6),k=new Float64Array(6);
    function tune(i,f,bw){
      const damp=Math.exp(-pi*bw/rate),omega=2*pi*f/rate;
      a[i]=2*damp*Math.cos(omega);b[i]=-damp*damp;k[i]=(1-damp)*2*Math.sin(omega);
    }
    function band(i,s){
      const z=s*k[i]+a[i]*x[i]+b[i]*y[i];y[i]=x[i];x[i]=z;return z;
    }
    const step=48,air=v.breath*.0014,sharp=.23+v.edge*.004;
    let lastHz=0;
    for(const [i,event] of plan.entries()){
      const {p,n,start}=event,prior=plan[i-1]?.p||"_",after=plan[i+1]?.p||"_";
      if(p==="_"){x.fill(0);y.fill(0);prev=smooth=0;lastHz=0;continue;}
      const vowel=isV(p),sil=unvoiced(p),closure=stop(p),buzz=nasal(p),noise=hiss[p];
      const target=p==="HH"&&after!=="_"?form[after]:form[p],left=form[prior],right=form[after];
      const nasalAmt=buzz?.85:v.nasality*.004;
      const volume=vowel?.128:buzz?.066:noise?sil?.036:.055:p==="HH"?.042:.097;
      const attack=rate*(.003+v.gentleness*.0001);
      const burst=closure?(p==="CH"||p==="JH"?.30:sil?.55:.69):0;
      const hz0=lastHz||event.hz;
      const rmsTarget=volume*event.amp;
      let sum=0;
      for(let j=0;j<n;j++){
        const t=j/n,abs=start+j;
        if(j%step===0){
          const f=q=>{
            const middle=target.length>4?mix(target[q],target[4+q],clamp((t-.18)*1.65,0,1)):target[q];
            const lead=prior==="_"?0:Math.max(0,1-j/Math.min(.4*n,rate*.037));
            const tail=after==="_"?0:Math.max(0,1-(n-j)/Math.min(.36*n,rate*.034));
            const join=vowel?.52:.35;
            return tract*(middle+join*(lead*((left[4+q]||left[q])-middle)+tail*(right[q]-middle)));
          };
          tune(0,f(0),buzz?60:82);tune(1,f(1),104);tune(2,f(2),149);tune(3,3440*tract,230);
          tune(4,noise?.[0]||5100,noise?.[1]||2700);tune(5,267*tract,85);
        }
        const r=random(),delta=r-prev;prev=r;
        let hz=t<.4?mix(hz0,event.peak,t/.4):mix(event.peak,event.end,(t-.4)/.6);
        hz*=1+(.0004*v.tremor+.00024*Math.max(0,v.age-60))*Math.sin(2*pi*5.4*abs/rate)+rough*r*.09;
        phase+=hz/rate;if(phase>=1){phase--;period++;}
        const u=phase;
        // Smooth opening, sharp closure. The pressure derivative excites each formant.
        const source=u<sharp?Math.sin(pi*u/sharp):u<sharp+.14?-sharp/.14*Math.sin(pi*(u-sharp)/.14):0;
        const glottal=source*(1+rough*(period%2?1:-1)+r*v.crackle*.003);
        const stopped=closure&&t<burst;
        const aspiration=p==="HH"?.81:closure&&sil&&!stopped?.39:air;
        const excitation=(sil?0:glottal*(stopped?.26:1))+r*aspiration;
        const f1=band(0,excitation),f2=band(1,excitation),f3=band(2,excitation),f4=band(3,excitation),nose=band(5,excitation);
        const body=(1-nasalAmt*.69)*(f1+.78*brightness*f2+.45*brightness*f3+.17*brightness*f4)+nose*nasalAmt;
        const turbulent=band(4,.6*r+.4*delta);
        const envelope=noise?(closure?stopped?0:Math.exp(-(t-burst)*(p==="CH"||p==="JH"?1.4:7)):1):0;
        let value=body+(noise?envelope*noise[2]*turbulent*(.8+v.diction*.006):0);
        if(closure&&sil&&stopped)value=0;
        const ramp=clamp(Math.min(j/attack,(n-1-j)/150),0,1);
        value*=ramp;
        sum+=value*value;
        pcm[abs]=value;
      }
      const gain=Math.min(8,rmsTarget/Math.max(.0001,Math.sqrt(sum/n)));
      for(let j=0;j<n;j++){
        const level=pcm[start+j]*gain*(.46+v.projection*.0108);
        smooth=.78*level+.22*smooth;
        pcm[start+j]=.92*Math.tanh(smooth*1.22);
      }
      lastHz=event.end;
    }
    return pcm;
  }
  function analyze(pcm,plan,items){
    if(!(pcm instanceof Float32Array)||!pcm.length)throw Error("No samples to review.");
    let peak=0,sq=0,bad=0,frames=0,active=0,edges=0;
    const energy=[];
    for(let j=0;j<pcm.length;j+=480){
      let e=0;
      for(let i=j;i<Math.min(pcm.length,j+480);i++){
        const s=pcm[i];
        if(!Number.isFinite(s))throw Error("Non-finite sample. Render again.");
        peak=Math.max(peak,Math.abs(s));if(Math.abs(s)>=.999)bad++;
        if(i&&Math.abs(s-pcm[i-1])>.8)edges++;
        e+=s*s;
      }
      sq+=e;frames++;energy.push(Math.sqrt(e/480));if(e/480>.00012)active++;
    }
    if(!active||peak<.008)throw Error("Silent result. Adjust the phrase or voice.");
    const db=s=>Math.round(200*Math.log10(Math.max(.000001,s)))/10;
    const seconds=pcm.length/rate;
    const rateWpm=Math.round(items.length*60/seconds),warnings=[];
    if(rateWpm>225&&items.length>5)warnings.push("Reduce pace for clarity.");
    if(active/frames<.34)warnings.push("Check long pauses.");
    if(bad||edges)warnings.push("Check peaks or abrupt transitions.");
    if(db(Math.sqrt(sq/pcm.length))<-31)warnings.push("Raise projection.");
    return {seconds:+seconds.toFixed(2),peak:db(peak),average:db(Math.sqrt(sq/pcm.length)),clipped:bad,
      activity:Math.round(active/frames*100),wpm:rateWpm,jumps:edges,phones:plan.filter(e=>e.p!=="_").length,
      guessed:items.filter(w=>w.guess).length,warnings,energy};
  }
  function render(text,name="Reed",settings={},rules="",speed=1){
    const values=voice(name,settings),items=english.parse(text,rules);
    const plan=score(items,values,speed),pcm=synth(plan,values);
    return {items,plan,pcm,values,metrics:analyze(pcm,plan,items)};
  }
  for(const table of [form,hiss]){
    for(const row of Object.values(table))Object.freeze(row);
    Object.freeze(table);
  }
  globalThis.SpindleSpeech=Object.freeze({form,hiss,rate,render,analyze,voice,controls:Object.freeze(controls),names:Object.freeze(Object.keys(presets))});
})();
