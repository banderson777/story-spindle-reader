// Story Spindle 2.7. Original deterministic speech control and source/filter model.
(()=>{
  "use strict";
  const base=globalThis.SpindleSpeech,en=globalThis.SpindleEnglish;
  const {rate,form,hiss,names,analyze}=base,pi=Math.PI;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n)),mix=(a,b,k)=>a+(b-a)*k;
  const vowel=p=>en.vowels.includes(p),nasal=p=>["M","N","NG"].includes(p);
  const stop=p=>["P","B","K","G","D","T","CH","JH"].includes(p);
  const silent=p=>["P","T","K","F","S","SH","TH","HH","CH"].includes(p);
  const extra={
    variation:["Natural variation",48,"Consistent","Varied"],
    flow:["Vocal fluidity",76,"Separated","Connected"],
    richness:["Harmonic richness",61,"Thin","Rich"],
    movement:["Pitch movement",52,"Level","Melodic"],
    micro:["Micro-expression",46,"Subtle","Animated"],
    air:["Breath presence",34,"Silent","Prominent"],
    stability:["Vocal stability",82,"Tremulous","Steady"],
    casual:["Conversational style",42,"Formal","Casual"],
    depth:["Emotional depth",64,"Neutral","Intense"],
    drama:["Dramatic timing",38,"Direct","Theatrical"],
    precision:["Articulation precision",65,"Relaxed","Precise"],
    intimate:["Vocal intimacy",40,"Projected","Close"],
    hesitate:["Hesitation",10,"Assured","Uncertain"],
    fatigue:["Vocal fatigue",4,"Fresh","Exhausted"],
    restraint:["Emotional restraint",22,"Open","Suppressed"],
    rhythm:["Rhythmic variation",55,"Regular","Spontaneous"]
  };
  const controls={...base.controls,...Object.fromEntries(Object.entries(extra).map(([k,[name]])=>[k,name]))};
  const labels=Object.keys(extra);
  const gestures={inhale:"Inhale",exhale:"Exhale",sigh:"Sigh",catch:"Catch of breath",laugh:"Suppressed laugh",break:"Voice break",whisper:"Whisper",tremble:"Tremor",wait:"Hesitant pause",tire:"Fatigue"};
  // Pitch in semitones, tempo, pressure, aspiration, expressive range, final contour.
  const moods={
    Neutral:[0,0,0,0,0,0],Relief:[1,-.08,-.12,.25,.15,-2],
    Anger:[3,.11,.55,-.07,.35,-2],Surprise:[5,.05,.21,.13,.64,5],
    Sadness:[-2.7,-.2,-.27,.23,-.35,-2],Suspicion:[-1.6,-.14,-.12,.08,-.25,2.5],
    Affection:[1,-.11,-.16,.18,.22,.5],Fear:[3.8,.17,-.12,.45,.56,2],
    Sarcasm:[-.7,-.16,.03,.06,.94,3],Joy:[3.4,.13,.23,.1,.53,1.3],
    Whisper:[-1,-.14,-.32,.72,-.32,-1]
  };
  function numeric(x,lo=0,hi=100){
    if(!Number.isInteger(x)||x<lo||x>hi)throw Error("Invalid numerical voice control.");
    return x;
  }
  function record(x,keys){
    if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).some(k=>!keys.includes(k)))throw Error("Use only approved controls.");
  }
  function voice(name=names[0],settings={}){
    record(settings,Object.keys(controls));
    const v=base.voice(name);
    for(const k of Object.keys(controls))v[k]=numeric(Object.hasOwn(settings,k)?settings[k]:v[k]??extra[k][1],k==="age"?1:0,k==="age"?120:100);
    return v;
  }
  function direction(input={}){
    record(input,["lead","shade","blend","region","effects"]);
    const {lead="Auto",shade="Neutral",blend=0,region="General",effects={}}=input;
    if(!["Auto",...Object.keys(moods)].includes(lead)||!Object.hasOwn(moods,shade)||typeof shade!=="string"||
      !["General","Southern British","American"].includes(region))throw Error("Unknown delivery.");
    record(effects,Object.keys(gestures));
    const out={lead,shade,region,blend:numeric(blend),effects:{}};
    for(const k of Object.keys(gestures)){
      const pair=effects[k]??(k==="whisper"?[81,100]:k==="laugh"?[35,32]:[65,65]);
      if(!Array.isArray(pair)||pair.length!==2)throw Error("Expected strength and frequency.");
      out.effects[k]=[numeric(pair[0]),numeric(pair[1])];
    }
    return out;
  }
  function design(d){
    const legacy=d?.format==="Spindle numerical design 2.6";
    record(d,legacy?["format","voice","values"]:["format","voice","values","direction"]);
    if(!names.includes(d.voice)||!d.values||Object.keys(d.values).length!==(legacy?24:40)||
        (!legacy&&(d.format!=="Spindle numerical design 2.7"||!d.direction)))throw Error("Use a saved numerical design.");
    return {format:"Spindle numerical design 2.7",voice:d.voice,values:voice(d.voice,legacy?base.voice(d.voice,d.values):d.values),direction:direction(d.direction)};
  }
  const cues=[
    ["Whisper",/\b(whisper\w*|hush|quietly)\b/],["Fear",/\b(afraid|terrified|scared|fear|help|trembled|panic|danger)\b/],
    ["Anger",/\b(angry|furious|hate|shouted|yelled|rage|snapped)\b/],["Sadness",/\b(sad|lost|goodbye|tears|cried|grief|wept|sobbed)\b/],
    ["Relief",/\b(relief|safe|finally|at last|sighed|thank goodness)\b/],["Joy",/\b(joy|happy|delighted|laugh\w*|giggl\w*|wonderful)\b/],
    ["Affection",/\b(love|darling|dear|tenderly)\b/],["Sarcasm",/\b(sarcastic\w*|mocked|yeah right)\b/],
    ["Suspicion",/\b(suspicious\w*|suspect|really|certain|sure)\b/],["Surprise",/\b(surprise\w*|gasped|wow|amazed)\b/]
  ];
  const dictionary={
    "didn't":"D IH D AX N T",did:"D IH D",gone:"G AO N",afraid:"AX F R EY D",finally:"F AY N AX L IY",safe:"S EY F",
    whispered:"W IH S P ER D",sighed:"S AY D",laughed:"L AE F T",laugh:"L AE F",love:"L AH V",tea:"T IY",
    "we're":"W IH R","they're":"DH EH R","isn't":"IH Z AX N T","wasn't":"W AH Z AX N T","there's":"DH EH R Z",
    "haven't":"HH AE V AX N T","doesn't":"D AH Z AX N T","wouldn't":"W UH D AX N T","you'd":"Y UW D","couldn't":"K UH D AX N T",
    answer:"AE N S ER",enough:"IH N AH F",closed:"K L OW Z D",caught:"K AO T",asked:"AE S K T",softly:"S AO F T L IY",
    slowly:"S L OW L IY",tear:"T IH R",tears:"T IH R Z",quietly:"K W AY AX T L IY",suddenly:"S AH D AX N L IY",
    back:"B AE K",held:"HH EH L D",breath:"B R EH TH",breathe:"B R IY DH",sure:"SH UH R",fire:"F AY ER",
    "you'll":"Y UW L",tonight:"T AX N AY T",outside:"AW T S AY D",heart:"HH AA R T",really:"R IH L IY"
  };
  function parse(text,rules=""){
    const items=en.parse(text,rules,true);
    for(const w of items){
      if(!w.rule&&Object.hasOwn(dictionary,w.word)){w.guess=false;w.phones=dictionary[w.word].split(" ");}
      else w.phones=w.phones.slice();
    }
    return items;
  }
  function connect(items,v,d,clarity){
    const casual=v.casual-v.precision*.3+v.flow*.17;
    for(const [i,w] of items.entries()){
      const next=items[i+1],previous=items[i-1],p=w.phones;
      if(w.rule)continue;
      const link=next&&!w.pause&&!next.rule;
      if(!w.accent&&!w.full34&&link&&casual>26){
        const weak={to:"T AX",of:"AX V",and:"AX N",for:"F ER",the:vowel(next.phones[0])?"DH IY":"DH AX",a:"AX",can:"K AX N",was:"W AX Z"};
        if(Object.hasOwn(weak,w.word))w.phones=weak[w.word].split(" ");
      }
      if(link&&!next.full34&&casual>55&&!next.accent&&next.word==="you"&&["D","T"].includes(p.at(-1))){
        p[p.length-1]=p.at(-1)==="D"?"JH":"CH";
        next.phones=["AX"];
      }
      if(link&&casual>62&&["K","G"].includes(next.phones[0])&&p.at(-1)==="N")p[p.length-1]="NG";
      if(d.region==="Southern British"){
        if(/^(last|bath|path|after|ask|asked|past|half)$/.test(w.word))w.phones=w.phones.map(a=>a==="AE"?"AA":a);
        if(clarity&&w.phones.includes("ER")&&w.phones.filter(vowel)[w.stress29??0]==="ER")
          w.long35=w.stress29??0;
        w.phones=w.phones.map(a=>a==="ER"?"AX":a).filter((a,j,arr)=>a!=="R"||j===0||!vowel(arr[j-1])||vowel(arr[j+1]||(link&&next.phones[0])));
      }
      if(d.region==="American")w.phones.forEach((a,j,arr)=>{
        if(a==="T"&&vowel(arr[j-1]||(!previous?.pause&&previous?.phones.at(-1)))&&["AX","ER","IY"].includes(arr[j+1]))arr[j]="D";
      });
    }
  }
  // Stable, aperiodic variation. The same design and words reproduce the same take.
  function noiseAt(i){
    let x=Math.imul(i+17,0x6d2b79f5);
    x=Math.imul(x^(x>>>15),0x45d9f3b);
    return ((x^(x>>>16))>>>0)/4294967296;
  }
  function score(items,v,d,speed,performance){
    if(!Number.isFinite(speed)||speed<.7||speed>1.5)throw Error("Choose a reading speed between 0.7 and 1.5.");
    performance?.connect(items);
    connect(items,v,d,performance?.clarity);
    const plan=[],phrases=[];
    let frames=0,lung=1;
    function add(event){
      event.start=frames;event.n=Math.max(1,Math.round(rate*event.ms/1000));
      if((frames+=event.n)>rate*360)throw Error("Split passages longer than six minutes.");
      plan.push(event);
    }
    const f0=83*2**((v.pitch+.06*v.tension+.04*v.energy-5)/68)*(1+Math.max(0,23-v.age)*.019+(38-v.age)*.001);
    const rhythm=v.rhythm*.01,fluid=v.flow*.01,change=v.variation*.01;
    const intensity=v.depth*.014*(1-v.restraint*.008);
    const hit=(k,i)=>{
      const [amount,chance]=d.effects[k];
      return chance&&noiseAt(i*173+Object.keys(gestures).indexOf(k)*31)<chance/100?amount*.01:0;
    };
    for(let start=0;start<items.length;){
      let end=start;
      while(end+1<items.length&&!items[end].pause&&!items[end].break34&&end-start<15){
        if(end-start>=8&&/^(but|because|when|and|or|while|then)$/.test(items[end+1].word))break;
        end++;
      }
      const group=items.slice(start,end+1),text=group.map(w=>w.word).join(" "),mark=items[end].pause;
      const question=mark.includes("?"),surprise=mark.includes("!"),ellipsis=/\.{2}|—/.test(mark);
      const tag=items.slice(end+1,end+4).map(w=>w.word).join(" ");
      const context=text+(/^(she|he|they|i) (whispered|cried|shouted|sighed|laughed|gasped|snapped)\b/.test(tag)?" "+tag:"");
      const inferred=d.lead==="Auto"?(cues.find(([,test])=>test.test(context))?.[0]||(surprise?"Surprise":"Neutral")):d.lead;
      const cue=performance?.phrase(group,text,mark,inferred,start);
      const mood=cue?.mood??inferred;
      const mixMood=m=>intensity*((mood===m?1-d.blend/100:0)+(d.shade===m?d.blend/100:0));
      const [lift,rush,push,air,span,tail]=moods[mood].map((x,j)=>mix(x,moods[d.shade][j],d.blend*.01)*intensity);
      const fear=mixMood("Fear"),sad=mixMood("Sadness"),joy=mixMood("Joy");
      const weak=w=>!w.accent&&/^(a|the|an|at|on|in|of|for|is|are|was|were|to|as|and|or|by|from|can|would|did|it|her|his|you|she|he|they|we|i)$/.test(w.word);
      let focus=group.findLastIndex(w=>w.accent);
      if(focus<0&&cue)focus=cue.focus;
      if(focus<0)focus=group.findLastIndex(w=>w.focus29);
      if(focus<0)focus=group.findLastIndex(w=>!weak(w));
      if(focus<0)focus=group.length-1;
      const begin=frames;
      const effect=(kind,level,ms)=>{if(level>0)add({p:"_",kind,level,word:start,ms:ms/Math.sqrt(speed)});};
      const breath=v.air*.008;
      const gasp=fear*hit("catch",start);
      if(gasp)effect("catch",breath*gasp,140);
      else if(!start||lung<.44||group.length>6)effect("inhale",breath*hit("inhale",start)*(start?1:.32),start?178:99);
      if(start)lung=clamp(lung+.52);
      const tremble=hit("tremble",start),tire=hit("tire",start);
      const whisper=clamp(mixMood("Whisper")*1.85*hit("whisper",start));
      for(const [j,w] of group.entries()){
        const i=start+j,last=i===end,light=weak(w)&&!last&&j!==focus;
        const rel=j/Math.max(1,end-start),rand=noiseAt(i*11+w.word.length*173)-.5;
        const tired=v.fatigue*.01*tire*(.45+.55*Math.min(1,frames/(rate*22)+rel*.5));
        const pace=clamp((.67+v.pace*.0066+(v.energy-50)*.0015)*(1+rush-.23*tired+.12*v.casual*.01),.42,1.95)*speed;
        const accent=(w.accent?5.6:j===focus?3.8:light?-.5:1.65)*(.45+v.emphasis*.012);
        const curve=1.7-3.1*rel+change*(rand*1.65+Math.sin(j*1.7)*.48)+lift-2*tired;
        const range=(.26+.006*v.intonation+.004*v.expression)*(.36+.013*v.movement)*clamp(1+span,.35,2.1);
        const finish=question?(/^(who|what|why|how|when|where)\b/.test(text)?-1:5.2):ellipsis?1.7:mark.includes(",")?1.3:surprise?-1.8:-3.9;
        const hz=semitones=>clamp(f0*2**((curve+semitones*range)/12),62,410);
        const wait=hit("wait",i)*v.hesitate*.01;
        if(j&&((j===focus&&wait>.14)||wait>.4&&rand<-.25))effect("wait",wait,70+wait*370);
        let syllable=0,lastVowel=w.phones.findLastIndex(vowel);
        const stress=w.stress29??(/^(about|along|across|again|hello|away|before|today|because|above|tomorrow|aloud|afraid|tonight|outside|enough)$/.test(w.word)?1:w.word==="independent"?2:0);
        const voiceBreak=(fear+sad)*hit("break",i);
        for(const [k,p] of w.phones.entries()){
          const isV=vowel(p),strong=isV&&syllable===stress&&!light,final=k===w.phones.length-1;
          if(isV)syllable++;
          const lastV=k===lastVowel;
          const next=w.phones[k+1]||(!last?group[j+1].phones[0]:"_");
          const units=form[p][3]*(isV?strong?1.06:.81:.66+.0025*v.diction+.002*v.precision);
          const emphasis=w.accent?1.25:j===focus?1.09:1;
          const ms=units/pace*(light?.8:1)*(isV?emphasis:1)*(lastV&&last?1.08+.003*v.drama:1)*
            (isV&&silent(next)?.84:1)*(1+rhythm*(rand*.29+(strong?.075:-.06)))*(final&&p===next?.52:1);
          add({p,word:i,...(isV&&syllable-1===w.long35?{long35:true}:{}),...(v.closure!==undefined?{strong,light}:{}),ms,hz:hz(0),peak:hz(strong?accent:light?-.8:.34*accent),
            end:hz(last&&(lastV||final)?finish+tail:strong?accent*.32:0),
            amp:(light?.76:1)*(strong?1+.002*v.emphasis:1)*(w.accent?1.22:1)*(.86+.14*lung),
            push,air,whisper,tired,shake:tremble*(fear+.6*sad),crack:strong&&j===focus?voiceBreak:0});
          lung=clamp(lung-ms/5200);
        }
        if(!last&&fluid<.63)add({p:"_",ms:(.63-fluid)*(22+rhythm*rand*21),word:i});
      }
      if(joy)effect("laugh",joy*hit("laugh",end),224);
      if(mixMood("Relief")+sad)effect("sigh",breath*(mixMood("Relief")+sad)*hit("sigh",end),286);
      else if(lung<.55||end===items.length-1)effect("exhale",breath*hit("exhale",end),107);
      const pause=ellipsis?505:!mark&&end<items.length-1?114:/[?!.\n]/.test(mark)||end===items.length-1?306:/[:;]/.test(mark)?227:154;
      add({p:"_",word:end,ms:pause*(.58+.008*v.pauses)*(.8+.005*v.drama)*(1.1-.002*v.confidence)*
        (1+rhythm*(noiseAt(end)-.5)*.44)/Math.sqrt(speed)});
      phrases.push({start:begin,end:frames,mood,focus:start+focus,...(cue?{cue}: {})});
      start=end+1;
    }
    return {plan,phrases,frames,f0};
  }

  // Continuous resonances driven by jaw opening, tongue position, lip rounding
  // and velum. The coordinates are dimensionless, not anatomical measurements.
  function synth({frames,plan,f0},v,restoration=0,oversample=1){
    const rate=base.rate*oversample;
    // Level 0 is the untouched legacy synthesizer. Level 2 creates a
    // phase-aligned alternative for problem consonants in Studio Clean.
    const clean=restoration>0,alternate=restoration===2;
    const smooth=t=>{const u=clamp(t);return u*u*(3-2*u);};
    let glottal=0,flowNoise=0,wind=0,lastNoise=0;
    const raw=new Float32Array(frames),pcm=new Float32Array(frames);
    const physical=v.closure!==undefined;
    const length=physical?2**((50-v.tractLength)*.0033):1;
    let chest=0,throat=0,pressure=1,wall=0,fold=0,velocity=0;
    const tract=length*clamp(1.01+(50-v.weight)*.00225+Math.max(0,22-v.age)*.011-(v.throat-50)*.001,.81,1.39);
    const rich=v.richness*.01,flow=v.flow*.01,stability=v.stability*.01,variation=v.variation*.01;
    const brightness=.66+.006*v.brightness+(50-v.warmth)*.005;
    const rough=v.gruff*.001+v.gravel*.00145;
    let seed=47281,phase=0,cycle=1,jitter=0,shimmer=1,hz=f0,low=0,last=0,nasalLow=0,lung=0;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
    const x=new Float64Array(8),y=new Float64Array(8),a=new Float64Array(8),b=new Float64Array(8),gain=new Float64Array(8);
    function tune(i,f,bw){
      const r=Math.exp(-pi*bw/rate),w=2*pi*f/rate;
      a[i]=2*r*Math.cos(w);b[i]=-r*r;gain[i]=(1-r)*2*Math.sin(w);
    }
    function pole(i,s){
      const z=s*gain[i]+a[i]*x[i]+b[i]*y[i];y[i]=x[i];x[i]=z;return z;
    }
    const shapes=plan.map(({p},i)=>{
      const phone=p==="HH"&&plan[i+1]?.p!=="_"?plan[i+1]?.p||p:p;
      const f=plan[i].acoustic35?.form??(p==="HH"?plan[i+1]?.acoustic35?.form:null)??form[phone];
      const round=["UW","UH","OW","AO","W","OY","R","SH","CH","JH"].includes(phone)?.86:.07;
      const seal=["P","M","B"].includes(phone)?1:0;
      return {f,round,seal,nose:nasal(p)?.91:v.nasality*.004};
    });
    const target=new Float32Array(plan.length);
    let jaw=.43,tongue=.5,lip=.15,velum=.1;
    for(const [i,event] of plan.entries()){
      const {p,n,start}=event;
      const before=plan[i-1]?.p||"_",after=plan[i+1]?.p||"_";
      if(p==="_"){
        x.fill(0);y.fill(0);last=low=nasalLow=lung=chest=throat=wall=fold=velocity=glottal=flowNoise=wind=lastNoise=0;
        if(!event.kind||event.kind==="wait")continue;
        const gasp=event.kind==="catch",laugh=event.kind==="laugh",sigh=event.kind==="sigh";
        tune(0,gasp?1030:640,350);tune(1,gasp?2820:1510,460);tune(2,4100,980);
        for(let j=0;j<n;j++){
          const t=j/n,h=rnd(),h2=.85*h-.15*last;last=h;
          const breath=pole(0,h)+pole(1,h2)*.83+pole(2,h2)*.35;
          const contour=Math.sin(pi*t)**2*(gasp?1.5-t:sigh?1.6-t:1);
          phase=(phase+f0/rate*(laugh?1.32+.13*Math.sin(t*4*pi):1.07-.4*t))%1;
          const hum=Math.sin(phase*pi*2)+.36*Math.sin(phase*pi*4);
          const pulse=laugh?Math.sin(2*pi*t)**4:contour;
          if(clean)wind+=.38*(breath-wind);
          raw[start+j]=event.level*pulse*((clean?wind*.68:breath)*(laugh?.075:.11)+(laugh?.079:sigh?.034:0)*hum);
        }
        target[i]=-1;continue;
      }
      const isV=vowel(p),closed=stop(p),unvoiced=silent(p),fric=hiss[p],buzz=nasal(p);
      const shape=shapes[i],f=shape.f,left=before==="_"?shape:shapes[i-1],right=after==="_"?shape:shapes[i+1];
      const attackFrames=Math.min(n*.28,oversample*(event.acoustic35&&closed?22:closed?(alternate?80:48):(alternate?240:162)));
      const releaseFrames=Math.min(n*.22,oversample*(alternate?210:145));
      const c=event.acoustic35;
      const width=c?.seal??((p==="JH"||p==="CH")?.29:unvoiced?.55:.64);
      const boundary=(other)=>other==="_"?0:(.64+.36*flow);
      const joint=(physical?(.45+v.blending*.007+event.joint):1)*(c?.transition??1);
      const startMix=boundary(before)*joint,endMix=boundary(after)*joint;
      const first=before==="_",final=after==="_";
      if(first){hz=event.hz;jaw=(f[0]-230)/560;tongue=(f[1]-750)/1580;lip=shape.round;velum=shape.nose;}
      let sum=0;
      const actor=event.actor32;
      const tensity=clamp(v.tension*.005+v.edge*.004+event.push*.42+.14-.002*v.gentleness);
      const effort=physical?(v.effort-40)*.007+event.drive:0;
      const closure=physical?(v.closure-50)*.003+effort*.12:0;
      const open=clamp(.54-closure+rich*.065-tensity*.17+.09*event.tired+.04*v.intimate*.01,.33,.74);
      const closing=physical?clamp(.18-.075*tensity-.35*closure+.00058*(v.elasticity-50),.073,.25):
        .18-.086*tensity+.03*event.tired;
      const air=clamp(v.breath*.0018+.008+event.air*.14+v.intimate*.00042+event.tired*.08,.002,.35);
      const shake=.00024*v.tremor+.00029*Math.max(0,v.age-60)+event.shake*.043+.018*event.tired;
      const noise=(fric?.[2]||0)*(actor?.noise??1);
      const onset=rate*(.002+v.gentleness*.00012)*(physical?(.28+3.8*(1-v.onset/100)**2):1);
      const elasticity=physical?v.elasticity*.01:0;
      const drive=physical?clamp(.52+.009*v.pressure+.3*effort+.3*event.push,.28,1.9):1;
      const easing=physical?1-event.damping:1;
      const precision=(v.precision+v.diction)*.005;
      const focus=v.micro*.01;
      for(let j=0;j<n;j++){
        const t=j/n,pos=start+j;
        if(j%(32*oversample)===0){
          const carry=startMix*clamp(1-j/Math.min(.47*n,rate*(.017+flow*.036)));
          const advance=endMix*clamp(1-(n-j)/Math.min(.49*n,rate*(.018+flow*.042)));
          const blend=(m,l,r)=>m+(carry*(l-m)+advance*(r-m))*(isV?.43:.33);
          const coord=q=>{
            const own=blend(mix(f[q],f[q+4]??f[q],clamp((t-.14)*1.65)),left.f[q+4]??left.f[q],right.f[q]);
            if(c?.origin)return mix(c.origin[q],own,smooth(j/(rate*.032)));
            return c?.aspiration&&vowel(after)?mix(own,right.f[q],.89*smooth((t-width)*2.6)):own;
          };
          const response=(.19+.14*precision)*(actor?.motion??1);
          jaw+=((coord(0)-230)/560-jaw)*response*(physical?.35+.012*v.jaw:1);
          tongue+=((coord(1)-750)/1580-tongue)*response*(physical?.28+.012*v.tongue:1);
          const rounding=physical?clamp(blend(shape.round,left.round,right.round)+.005*(v.rounding-50)):blend(shape.round,left.round,right.round);
          lip+=(rounding-lip)*.19;
          velum+=(blend(shape.nose,left.nose,right.nose)-velum)*.23;
          let tube=tract*(1.016-.043*lip)*(physical?1-.055*lip-.018*jaw+.028:1);
          if(event.wave30){
            // Coupled tract wall compliance and lip motion at the filter update rate.
            wall+=.16*(.014*(jaw-.45)-.01*(lip-.4)+.009*(pressure-1)-wall);
            tube*=1+wall*event.wave30.mobility;
          }
          if(actor){
            // Couple the lip opening to the jaw and vary the oral cavity and
            // nasal side branch continuously across a coarticulated transition.
            lip+=.045*actor.flex*(clamp(rounding+.09*(.5-jaw))-lip);
            tube*=actor.length*(1-.016*actor.flex*(tongue-.5));
            velum=clamp(velum+actor.nasal*(1-shape.seal));
          }
          const aperture=(.5+.5*jaw)*(1-.68*shape.seal);
          const opening=physical?(v.openness-50)*.01:0;
          tune(0,tube*(230+560*jaw+60*opening)*(c?.f1??1),68+35*aperture+velum*19-20*opening);
          tune(1,tube*(750+1580*tongue)*(c?.f2??1),93+25*aperture);
          tune(2,tube*coord(2)*(1-.065*opening),142+24*lip);
          tune(3,tube*(3440+160*aperture),225);
          tune(4,tube*(4520-210*lip),330);
          tune(5,(c?.nasalPole??267)*tract,95);tune(6,tract*((c?.nasalZero??650)+220*jaw),170);
          tune(7,c?.noiseHz||fric?.[0]||4800,c?.bandwidth||fric?.[1]||2700);
        }
        const sec=pos/rate;
        const modulation=Math.sin(2*pi*5.13*sec)+.32*Math.sin(2*pi*6.87*sec);
        const micro=focus*(silent(before)?.032:stop(before)?-.022:0)*Math.exp(-j/(690*oversample));
        const desired=t<.44?mix(event.hz,event.peak,t/.44):mix(event.peak,event.end,(t-.44)/.56);
        hz+=(desired-hz)*(.0018+.0015*(1-flow))/oversample;
        const flutter=1+micro+shake*modulation+variation*(.008*Math.sin(17*sec)+.004*Math.sin(47*sec));
        phase+=hz/rate*flutter*(1+jitter);
        if(phase>=1){
          phase--;cycle++;
          jitter=rnd()*(.002+.032*(1-stability)+rough*.1+.01*event.tired);
          shimmer=1+rnd()*(.012+.12*(1-stability)+.045*variation);
          if(clean){jitter*=.72;shimmer=1+.74*(shimmer-1);}
        }
        // Glottal flow derivative with gradual opening and pressure-dependent closure.
        let pulse=phase<open?Math.sin(pi*phase/open):phase<open+closing?
          -open/closing*Math.sin(pi*(phase-open)/closing):0;
        if(physical){
          // Differentiate two smooth flow lobes with equal areas. Softer
          // closure tapers high harmonics without adding sampled breath.
          const rise=phase<open,u=rise?phase/open:(phase-open)/closing;
          const lobe=u<1?Math.sin(pi*u):0;
          const soft=(rise?1:-open/closing)*lobe*lobe*4/pi;
          pulse=mix(pulse,soft,clamp(.48+.46*elasticity-.42*closure));
          pressure+=(drive-pressure)*(.0006+.0016*elasticity);
          pulse=Math.tanh(pulse*(.58+.41*pressure))*(.76+.36*pressure);
        }
        if(actor){
          const closePhase=phase>=open;
          const u=closePhase?(phase-open)/closing:phase/open;
          const index=clamp(u)*128,k=Math.min(127,Math.floor(index)),table=actor.pulse[+closePhase];
          const learned=mix(table[k],table[k+1],index-k)*(closePhase?-open/closing:1)*actor.pressure;
          pulse=mix(pulse,learned,actor.amount);
        }
        if(event.wave30){
          // Damped secondary fold follows airflow, carrying state between phones.
          const w=event.wave30;
          velocity+=w.spring*(pulse-fold)-.49*velocity;
          fold+=velocity;
          pulse=mix(pulse,fold,w.coupling)*w.force;
        }
        if(clean){
          // Dampen the closure impulse progressively at higher fundamental
          // frequencies. Keep low harmonics and the selected pitch intact.
          glottal+=(.58-.16*clamp((hz-90)/230))*(pulse-glottal);
          pulse=mix(pulse,glottal,.72);
        }
        // A time-domain closing impulse preserves upper harmonics across pitches.
        if(c?.wave){
          const index=96+(phase-open-.59*closing)*60000/hz;
          if(index>=0&&index<192){
            const k=index|0;
            pulse+=c.force*mix(c.wave[k],c.wave[k+1],index-k);
          }
        }
        const fracture=event.crack*clamp(1-Math.abs(t-.67)*7);
        const random=rnd(),diff=random-last;last=random;
        const voice=pulse*shimmer*(1+rough*(cycle%2?1:-1)+random*v.crackle*.003)*(1-clamp(fracture*1.4));
        const held=closed&&t<width;
        const releaseNoise=clean&&closed?smooth((j-width*n)/attackFrames):held?0:1;
        const vel=unvoiced?releaseNoise:.18+.82*releaseNoise;
        const asp=p==="HH"?.85:closed&&unvoiced&&!held?(c?.aspiration??.43):physical?air*(1-.8*closure)/pressure:air;
        if(clean)flowNoise+=.42*(random-flowNoise);
        const airSource=clean?(unvoiced?mix(random,flowNoise,.45):flowNoise*.69):random;
        const excitation=vel*((unvoiced?0:voice)*(1-event.whisper)+airSource*(asp+.98*event.whisper)*(1+.24*Math.sin(2*pi*phase)));
        lung+=.32*(excitation-lung);
        let signal=mix(excitation,lung,.46*rich);
        // Radiated energy from a glottal pulse has a steeper onset than
        // the volume flow. Retain the high harmonics of voiced sounds.
        if(c?.wave)signal+=c.radiation*(excitation-lung);
        const body=pole(0,signal)*(.86+.31*rich)+brightness*((c?.second??.76)*pole(1,signal)+(c?.third??.42)*pole(2,signal)+.14*pole(3,signal)+.062*pole(4,signal));
        const nose=pole(5,signal)-(c?.notch??.32)*pole(6,signal);
        nasalLow+=.1*(nose-nasalLow);
        let turbulence=pole(7,.55*random+.45*diff);
        if(clean){
          // Taper turbulence separately from voicing. No hard noise gate.
          const envelope=(closed?releaseNoise:smooth(j/attackFrames))*smooth((n-1-j)/releaseFrames);
          lastNoise+=(alternate?.43:.64)*(turbulence-lastNoise);
          turbulence=mix(turbulence,lastNoise,alternate?.78:.46)*envelope;
        }
        const env=closed?held?0:Math.exp(-(t-width)*(p==="CH"||p==="JH"?1.55:c?.burst??(clean?5:8))):1;
        let z=body*(1-.68*velum)+velum*(nose*.82+nasalLow*.18)+noise*env*turbulence*(.72+.55*precision);
        if(physical){
          chest+=.064*(body-chest);
          throat+=.34*(z-throat);
          z+=chest*(c?.chest??.0045)*v.chest*(1-velum)+(throat-z)*(1-easing);
        }
        low+=.58*(z-low);
        const attack=first?clamp(j/onset):1,release=final?clamp((n-1-j)/(180*oversample)):1;
        const envelope=physical?attack*attack*(3-2*attack)*release*release*(3-2*release):attack*release;
        // Let the old resonance die during oral closure, before measuring the
        // new release. Otherwise the preceding vowel sets the burst gain.
        const seal=c&&unvoiced&&closed?1-smooth(j/(rate*.0035))*(1-releaseNoise):1;
        const value=(.71*z+.29*low)*envelope*seal;
        sum+=value*value;raw[pos]=value;
      }
      const volume=c?.level??(isV?.125:buzz?.073:p==="TH"?.025:fric?unvoiced?.033:.059:p==="HH"?.036:.092);
      const balance=clean&&fric?(unvoiced?(alternate?.74:.85):.93):1;
      target[i]=Math.min(6,balance*volume*event.amp*(1+event.push*.38-.15*event.tired-.38*event.whisper)/Math.max(.001,Math.sqrt(sum/n)));
    }
    // Smooth gain across voiced joins, preserving plosive releases and silence.
    let amp=0;
    for(const [i,event] of plan.entries()){
      const {p,n,start}=event;
      if(target[i]<=0||!i||target[i-1]<=0)amp=Math.abs(target[i]);
      const response=stop(p)||silent(p)?.021:.006;
      // Move to the lower of the two levels at a boundary. Attenuation
      // begins in the preceding phone, so hiss never inherits vowel gain.
      const previous=target[i-1],next=target[i+1],gain=Math.abs(target[i]);
      const fade=Math.min(Math.floor(n/3),144*oversample);
      for(let j=0;j<n;j++){
        if(clean&&target[i]>0){
          amp=gain;
          if(j<fade&&previous>0&&previous<gain)amp=mix(previous,gain,smooth(j/fade));
          if(n-1-j<fade&&next>0&&next<gain)amp=mix(next,gain,smooth((n-1-j)/fade));
        }else amp+=(gain-amp)*response;
        const level=raw[start+j]*amp*(.46+v.projection*.0108)*(1.08-v.intimate*.0016);
        pcm[start+j]=.93*Math.tanh(level*1.19);
      }
    }
    return pcm;
  }
  function render(text,name="Reed",settings={},rules="",speed=1,options={}){
    const values=voice(name,settings),items=parse(text,rules),d=direction(options);
    const scoreData=score(items,values,d,speed),{plan,phrases}=scoreData;
    const pcm=synth(scoreData,values),metrics=analyze(pcm,plan,items);
    const pitch=plan.filter(e=>e.p!=="_"&&!silent(e.p)).flatMap(e=>[e.hz,e.peak,e.end]);
    metrics.plannedHz=pitch.length?[Math.round(Math.min(...pitch)),Math.round(Math.max(...pitch))]:[];
    metrics.breaths=plan.filter(e=>["inhale","exhale","catch","sigh"].includes(e.kind)).length;
    metrics.phrases=phrases.length;
    metrics.focusedWords=items.filter(w=>w.accent).length;
    return {items,plan,phrases,pcm,values,metrics,direction:d};
  }
  globalThis.SpindleNatural=Object.freeze({score,synth,rate,controls,extra,gestures,moods,names,labels,render,parse,direction,design,voice,analyze});
})();
