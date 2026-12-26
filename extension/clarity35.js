// Strict local reconstruction. The only learned addition is a numerical closing pulse.
(()=>{
  "use strict";
  const {report,params:[a,b,c,d,e,f]}=SpindleWeights35;
  if(report.id!=="independent-35.1"||report.humanRecordings!==0||report.externalWeights!==0||
     report.benchmarkTraining!==false||report.manuscriptTraining!==false)throw Error("Unverified source model.");
  const cap=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
  const vowel=p=>SpindleEnglish.vowels.includes(p);
  const treatments=Object.freeze(["Legacy","Crystal Clear","Natural Speech","Audiobook Master"]);
  // Strength of the pressure impulse, resonator detail, release, damping, pace.
  const profiles={
    "Crystal Clear":[3.7,1,.98,.035,1.08],
    "Natural Speech":[2.65,.8,.74,.065,1.015],
    "Audiobook Master":[2.95,.88,.65,.09,1.05]
  };
  const balance={Rowan:1,Reed:.85,Fern:.65,Flint:.9,Wren:.55,Elowen:.69,Sterling:.96,
    Marlowe:.81,Finn:.75,Mae:.55,Hudson:.88,Adelaide:.62};
  // Rules authored for this engine. Explicit corrections always win.
  const words={
    borrow:"B AA R OW",turn:"T ER N",learn:"L ER N",bird:"B ER D",first:"F ER S T",work:"W ER K",
    earth:"ER TH",nurse:"N ER S",shirt:"SH ER T",hurt:"HH ER T",early:"ER L IY",thirty:"TH ER T IY",
    open:"OW P AX N",move:"M UW V",blue:"B L UW",soft:"S AO F T",white:"W AY T",page:"P EY JH",
    key:"K IY",shoe:"SH UW",shook:"SH UH K",kitchen:"K IH CH AX N",keyhole:"K IY HH OW L",
    spare:"S P EH R",chair:"CH EH R",bear:"B EH R",heard:"HH ER D",head:"HH EH D",bread:"B R EH D",
    meant:"M EH N T",heart:"HH AA R T",wear:"W EH R",wore:"W AO R",worn:"W AO R N",
    knew:"N Y UW",knock:"N AA K",knife:"N AY F",knight:"N AY T",knelt:"N EH L T",
    written:"R IH T AX N",wrong:"R AO NG",wrist:"R IH S T",world:"W ER L D",word:"W ER D",
    floor:"F L AO R",room:"R UW M",roof:"R UW F",foot:"F UH T",look:"L UH K",wood:"W UH D",
    push:"P UH SH",pull:"P UH L",full:"F UH L",wool:"W UH L",wolf:"W UH L F",wolves:"W UH L V Z",
    touch:"T AH CH",young:"Y AH NG",country:"K AH N T R IY",rough:"R AH F",tough:"T AH F",
    walk:"W AO K",talk:"T AO K",watch:"W AA CH",listen:"L IH S AX N",often:"AO F AX N",
    guard:"G AA R D",guest:"G EH S T",guide:"G AY D",shoulder:"SH OW L D ER",island:"AY L AX N D",
    smile:"S M AY L",whisper:"W IH S P ER",whistle:"W IH S AX L",shadow:"SH AE D OW",
    people:"P IY P AX L",friend:"F R EH N D",women:"W IH M IH N",child:"CH AY L D",children:"CH IH L D R AX N",
    father:"F AA DH ER",mother:"M AH DH ER",brother:"B R AH DH ER",daughter:"D AO T ER",
    question:"K W EH S CH AX N",beautiful:"B Y UW T AX F AX L",quiet:"K W AY AX T",
    trouble:"T R AH B AX L",village:"V IH L IH JH",letter:"L EH T ER",window:"W IH N D OW",
    speech:"S P IY CH",clear:"K L IH R",voice:"V OY S",story:"S T AO R IY",stories:"S T AO R IY Z",
    softly:"S AO F T L IY",against:"AX G EH N S T",across:"AX K R AO S",behind:"B IH HH AY N D",
    above:"AX B AH V",below:"B IH L OW",before:"B IH F AO R",awake:"AX W EY K",surprise:"S ER P R AY Z",
    sign:"S AY N",light:"L AY T",bright:"B R AY T",lamp:"L AE M P",stone:"S T OW N",gate:"G EY T",
    goat:"G OW T",sip:"S IH P",ship:"SH IH P",shell:"SH EH L",pack:"P AE K",case:"K EY S",
    shop:"SH AA P",stood:"S T UH D",fish:"F IH SH",swim:"S W IH M",swam:"S W AE M",bell:"B EH L",
    leaf:"L IY F",leaves:"L IY V Z",coat:"K OW T",gold:"G OW L D",silver:"S IH L V ER",
    cold:"K OW L D",warm:"W AO R M",morning:"M AO R N IH NG",evening:"IY V N IH NG"
  };
  function lookup(k){
    if(Object.hasOwn(words,k))return words[k];
    for(const suffix of ["'s","es","s","ed","ing"]){
      if(!k.endsWith(suffix))continue;
      const root=k.slice(0,-suffix.length);
      const base=[root,root+"e",root.endsWith(root.at(-1)?.repeat(2))?root.slice(0,-1):""].find(t=>Object.hasOwn(words,t));
      if(!base)continue;
      const p=words[base],end=p.split(" ").at(-1);
      if(suffix==="ing")return p+" IH NG";
      if(suffix==="ed")return p+(/^(T|D)$/.test(end)?" IH D":/^(P|K|F|S|TH|SH|CH)$/.test(end)?" T":" D");
      return p+(/^(S|Z|SH|ZH|CH|JH)$/.test(end)?" IH Z":/^(P|K|F|T|TH)$/.test(end)?" S":" Z");
    }
  }
  function correct(items){
    let total=0;
    for(const t of items){
      const value=!t.rule&&lookup(t.word);
      if(value){
        t.phones=value.split(" ");t.guess=false;t.lexical35=true;
        t.stress29=/^(against|across|behind|above|below|before|awake|surprise)/.test(t.word)?1:0;
      }
      total+=t.phones.length;
    }
    if(total>6500)throw Error("Split the passage into smaller sections.");
    return items;
  }

  // Evaluate once per effort band. Taper and cancel the area of the residual
  // to avoid a DC offset. Table indices correspond to 1/60 millisecond.
  function pulse(soft,drive){
    const table=new Float32Array(193),h=new Float64Array(24);
    let area=0;
    for(let j=0;j<=192;j++){
      const t=Math.asinh((j-96)/4.8)/3;
      for(let k=0;k<24;k++)h[k]=Math.tanh(a[0][k]*t+a[1][k]*soft+a[2][k]*drive+b[k]);
      let y=f[0];
      for(let k=0;k<16;k++){
        let z=d[k];
        for(let i=0;i<24;i++)z+=h[i]*c[i][k];
        y+=Math.tanh(z)*e[k][0];
      }
      table[j]=y*cap(Math.min(j,192-j)/20);
      area+=table[j];
    }
    for(let i=0;i<=192;i++)table[i]-=area*Math.sin(Math.PI*i/192)**2/96;
    return table;
  }
  const stops=new Set(["P","B","T","D","K","G"]);
  const unvoiced=new Set(["P","T","K","S","SH","F","TH","HH","CH"]);
  const nasal={M:[248,690,.44],N:[279,1140,.48],NG:[291,1660,.54]};
  function build(name,v,direction){
    const [amount,detail,edge,damping,pace]=profiles[direction.reconstruction];
    const scale=balance[name],tables=new Map();
    const soft=cap((v.softness33+v.foldSoft-128)/88+.25-scale*.51,-1,1);
    return {
      attach(performance){
        const prior=performance??{parse:SpindleVoice29.parse,connect(){},phrase(){},shape(){}};
        return {...prior,clarity:this,parse:(...args)=>correct(prior.parse(...args)),
          shape(score,items){
            prior.shape(score,items);
            for(const ev of score.plan){
              if(ev.p==="_")continue;
              const release=stops.has(ev.p);
              ev.ms*=vowel(ev.p)?pace*(ev.strong?.91:1.02):release?.89+.055*edge:.96+.06*edge;
              if(ev.light){
                ev.ms*=1+.12*edge;
                ev.amp*=1+.11*edge;
              }
              // Hold a reduced central vowel long enough for several distinct cycles.
              if(ev.p==="AX"&&ev.ms<62)ev.ms+=.58*(62-ev.ms);
              if(ev.long35)ev.ms*=1.48;
              if(ev.p==="UW")ev.ms*=.95;
              if(release)ev.ms=Math.max(ev.ms,ev.p==="K"?66:48);
            }
          }};
      },
      prepare(plan){
        for(const [i,ev] of plan.entries()){
          const p=ev.p;
          if(p==="_")continue;
          const next=plan[i+1]?.p,prev=plan[i-1]?.p;
          const vwl=vowel(p),stop=stops.has(p),hiss=SpindleSpeech.hiss[p];
          const tone=cap((ev.peak-105)/185);
          const strength=scale*(1-.39*tone)*(.83+v.brightness*.0034);
          const q=ev.acoustic35={transition:stop?.49:vwl?.84:.72,chest:.0045*(1-.56*detail),
            second:.76+strength*detail*.68,third:.42+strength*detail*.55};
          if(!unvoiced.has(p)){
            const index=Math.round(cap(ev.drive*.52+ev.push*.37+(ev.strong?.23:0),-1,1)*6);
            if(!tables.has(index))tables.set(index,pulse(soft,index/6));
            q.wave=tables.get(index);
            q.radiation=.79+detail*.89;
            q.force=amount*strength*(vwl?1:nasal[p]?.34:.58)*(.87+.0026*v.overtone33);
          }
          if(vwl){
            const form=SpindleSpeech.form[p];
            q.f2=1+detail*cap((form[1]-1430)/9500,-.044,.084);
            q.f1=1+detail*cap((form[0]-445)/5300,-.025,.05);
            if(stops.has(prev))q.transition=.52;
            if(p==="UW")q.form=[335,1180,2300,150,300,970,2180];
            if(p==="OW")q.form=[520,1230,2460,154,320,850,2210];
            if(ev.long35)q.form=[495,1470,2450,137];
            if(prev==="K"||prev==="G"){
              // Begin the vowel with a velar pinch, then separate F2 and F3.
              const locus=cap(form[1]*.86+410,1420,2220);
              q.origin=[255,locus,locus+330];
            }else if(prev==="P"||prev==="B")q.origin=[245,890,2090];
            else if(prev==="T"||prev==="D")q.origin=[260,1790,2710];
          }
          if(nasal[p])[q.nasalPole,q.nasalZero,q.notch]=nasal[p];
          if(p==="HH")q.level=.051;
          if(!hiss)continue;
          const front=/^(IH|IY|EY|EH|AE)$/.test(next);
          const voiced=!unvoiced.has(p);
          if(stop){
            q.seal=voiced?.53:prev==="S"?.62:p==="K"?.39:.49;
            ev.release35=q.seal;
            q.burst=/[KG]/.test(p)?15:/[PB]/.test(p)?19:13;
            q.aspiration=(prev==="S"?.085:.46)*(vowel(next)?1:.6);
            q.noiseHz=/[KG]/.test(p)?(front?2290:1440):/[TD]/.test(p)?5350:1200;
            q.bandwidth=/[PB]/.test(p)?1800:1170;
            q.level=voiced?.055:.031+.014*edge;
          }else{
            const weak=/^(TH|DH|F|V)$/.test(p);
            q.level=voiced?.056+.007*edge:(weak?.029:.033)+edge*(weak?.015:.009);
            q.noiseHz=hiss[0]*(front?1.045:1);
            q.bandwidth=hiss[1]*(weak?1.04:.91);
          }
        }
      },
      // Model pressure release downstream of the broadband repair network,
      // which otherwise treats brief, intentional bursts like interference.
      release({plan,pcm}){
        let seed=35017;
        const noise=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2147483648-1);
        for(const [i,ev] of plan.entries()){
          const {p,start,n}=ev,next=plan[i+1]?.p;
          const stop=stops.has(p),voiced=!unvoiced.has(p);
          if(!stop&&!SpindleSpeech.hiss[p])continue;
          const velar=p==="K"||p==="G",lip=p==="B"||p==="P";
          const front=/^(IY|IH|EY|EH|AE)$/.test(next);
          const centre=stop?(velar?(front?2210:1460):lip?1040:4520):SpindleSpeech.hiss[p][0];
          const width=stop?(velar?460:lip?1320:1950):SpindleSpeech.hiss[p][1];
          const radius=Math.exp(-Math.PI*width/24000);
          const a=2*radius*Math.cos(Math.PI*centre/12000);
          const amp=Math.sqrt(1-radius*radius)*Math.sin(Math.PI*centre/12000);
          let z=0,last=0,prev=0,added=0;
          const offset=stop?Math.round(n*ev.release35):0;
          const level=(.67+.54*edge)*cap(ev.amp,.63,1.28)*(1-.25*ev.whisper);
          for(let j=offset;j<n;j++){
            const t=(j-offset)/24,u=(j-offset)/(n-offset);
            const rnd=noise(),high=rnd-prev;prev=rnd;
            const y=amp*rnd+a*z-radius*radius*last;last=z;z=y;
            const envelope=cap((n-j-1)/100)*cap(t/(stop?.65:7));
            let burst;
            if(stop){
              const decay=velar?9.4:lip?4:5.8;
              const peak=velar?.146:lip?.082:.076;
              const tail=velar?.007:lip?.012:.016;
              burst=(voiced?.56:1)*(peak*Math.exp(-t/decay)*(y+(velar?.02:.085)*high)+tail*(1-u)*high);
            }else{
              const weight=/^(S|Z)$/.test(p)?.041:/^(SH|ZH|CH|JH)$/.test(p)?.04:.026;
              burst=(voiced?.5:1)*weight*(.62+.38*Math.sin(u*Math.PI))*(y+.2*high);
            }
            const index=start+j;
            const limit=.077+.018*edge;
            added+=limit*Math.tanh((level*burst*envelope-added)/limit);
            let value=pcm[index]+added*cap((n-1-j)/24);
            // Ease sharp attacks when the original and added release coincide.
            if(stop&&j>offset&&j<n-24){
              const previous=pcm[index-1],step=value-previous;
              if(Math.abs(step)>.082)
                value=previous+Math.sign(step)*(.082+.055*Math.tanh((Math.abs(step)-.082)/.055));
            }
            pcm[index]=Math.abs(value)<.75?value:Math.sign(value)*(.75+.215*Math.tanh((Math.abs(value)-.75)/.215));
          }
        }
      },
      // Only reduce excess high-band energy. A quiet or dark vowel should
      // never be smoothed further merely for having strong low harmonics.
      finish(raw,plan){
        for(const ev of plan){
          if(!vowel(ev.p)||ev.n<20)continue;
          const {start,n}=ev;
          let power=0,edgePower=0;
          for(let j=start+1;j<start+n;j++){
            power+=raw[j]**2;edgePower+=(raw[j]-raw[j-1])**2;
          }
          const ratio=Math.sqrt(edgePower/(power+1e-10));
          const excess=cap((ratio-.036)*9);
          const mix=cap(damping*(.21+1.8*excess)*(v.smooth33+v.polish+v.warmth33+100-v.decay33)/230,0,.32);
          const pole=.19+.0012*v.balance33;
          let z=raw[start],bass=z,body=z;
          const presence=detail*scale*(.65+.003*v.transparency);
          const envelope=Math.min(300,n/4);
          const adapt=cap(1.3-7*ratio,.28,1);
          let after=0;
          for(let j=start;j<start+n;j++){
            const input=raw[j];
            bass+=.068*(input-bass);body+=.235*(input-body);
            const taper=cap(Math.min(j-start,start+n-1-j)/envelope);
            raw[j]+=taper*presence*adapt*(.86*(input-bass)+.58*(input-body));
            after+=raw[j]**2;
          }
          const gain=cap(Math.sqrt(power/Math.max(1e-10,after)),.57,1.03);
          for(let j=start;j<start+n;j++){
            const taper=cap(Math.min(j-start,start+n-1-j)/envelope);
            raw[j]*=1+(gain-1)*taper;
            z+=pole*(raw[j]-z);
            raw[j]+=(z-raw[j])*mix*cap(Math.min(j-start,start+n-1-j)/240);
          }
        }
      }
    };
  }
  function install(base,render){
    const format="Spindle numerical design 3.5";
    function direction(input={}){
      if(!input||typeof input!=="object"||Array.isArray(input))throw Error("Invalid direction.");
      const {reconstruction="Natural Speech",...old}=input;
      if(!treatments.includes(reconstruction))throw Error("Unknown reconstruction.");
      const d=base.direction(old);
      return {...d,reconstruction:base.resonant(d.treatment)?reconstruction:"Legacy"};
    }
    function design(input){
      if(input?.format!==format){
        const prior=base.design(input);
        return {...prior,format,direction:{...prior.direction,reconstruction:"Legacy"}};
      }
      const {reconstruction,...d}=input.direction||{};
      if(!treatments.includes(reconstruction))throw Error("Missing reconstruction.");
      const prior=base.design({...input,format:base.format,direction:d});
      return {...prior,format,direction:direction({...prior.direction,reconstruction})};
    }
    function run(gpu,text,name="Rowan",v={},rules="",speed=1,options={},epochs=base.epochs(),state={}){
      const values=base.voice(name,v),dir=direction(options),{reconstruction,...old}=dir;
      const stage=reconstruction==="Legacy"?null:build(name,values,dir);
      const r=render(gpu,text,name,values,rules,speed,old,epochs,state,stage);
      function done(take){
        take.direction=dir;
        if(stage)take.metrics.model35=report.id;
        take.metrics.clarity35=SpindleMonitor35.inspect(take);
        return take;
      }
      return gpu?r.then(done):done(r);
    }
    return Object.freeze({...base,format,design,direction,reconstructions:treatments,
      parse:(text,rules,directed=true)=>correct((directed?base:SpindleVoice29).parse(text,rules)),
      previous:({direction:{reconstruction,...d},...s})=>base.previous({...s,direction:d}),
      render:(...args)=>run(false,...args),renderGPU:(...args)=>run(true,...args),
      provenance:async n=>({...await base.provenance(n),clarity35:report})});
  }
  globalThis.SpindleReconstruction=Object.freeze({install});
})();
