// Independent contextual phrasing. All passage state belongs to a single reading.
(()=>{
  "use strict";
  const extra={
    connected34:["Connected speech",68,"Separated","Flowing"],
    reduce34:["Vowel reduction",48,"Fully articulated","Conversational"],
    link34:["Consonant linking",57,"Distinct","Seamless"],
    elastic34:["Syllable elasticity",54,"Uniform","Flexible"],
    rhythm34:["Rhythmic variation · phrase",46,"Regular","Varied"],
    pause34:["Thoughtful pauses",48,"Immediate","Reflective"],
    hesitate34:["Hesitation · thought",16,"Confident","Uncertain"],
    breath34:["Breath phrasing",54,"Continuous","Breath-led"],
    focus34:["Semantic emphasis",62,"Subtle","Pronounced"],
    continuity34:["Emotional continuity",66,"Independent sentences","Sustained emotion"],
    restraint34:["Emotional restraint · scene",36,"Open","Suppressed"],
    subtext34:["Subtext intensity",59,"Literal","Interpretive"],
    fragile34:["Vocal vulnerability",28,"Composed","Fragile"],
    suspense34:["Dramatic anticipation",41,"Direct","Suspenseful"],
    close34:["Conversational intimacy",47,"Projected","Personal"],
    improv34:["Performance spontaneity",38,"Rehearsed","Spontaneous"]
  };
  const labels=Object.keys(extra),cap=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
  const vowel=p=>SpindleEnglish.vowels.includes(p);
  const {params:[w,bias,out,offset],report}=SpindleWeights34;
  if(report.id!=="independent-34.1"||report.humanRecordings!==0||report.externalWeights!==0||
     report.manuscriptTraining!==false||report.benchmarkTraining!==false)throw Error("Unverified performance controller.");
  function predict(x){
    const h=bias.slice(),y=offset.slice();
    for(let i=0;i<x.length;i++)for(let j=0;j<h.length;j++)h[j]+=x[i]*w[i][j];
    for(let j=0;j<h.length;j++){
      const value=Math.tanh(h[j]);
      for(let k=0;k<y.length;k++)y[k]+=value*out[j][k];
    }
    return y.map(a=>cap(a,-1,1));
  }
  const dictionary={
    yesterday:"Y EH S T ER D EY",tomorrow:"T AX M AA R OW",borrowed:"B AA R OW D",
    coat:"K OW T",nell:"N EH L",blue:"B L UW",letter:"L EH T ER",clock:"K L AA K",
    came:"K EY M",accused:"AX K Y UW Z D",betrayed:"B IH T R EY D",return:"R IH T ER N",
    colour:"K AH L ER",color:"K AH L ER",stole:"S T OW L",money:"M AH N IY",missing:"M IH S IH NG",
    villain:"V IH L AX N",storm:"S T AO R M",ribbon:"R IH B AX N",lantern:"L AE N T ER N"
  };
  // Prefer conservative defaults when the written context is ambiguous.
  function resolve(key,left,right){
    const verb=/\b(to|will|would|might|could|must|please|can|should|did|don't|shall|won't)$/.test(left);
    const object=/^(the|a|an|my|your|her|his|our|that|this|it|them|up)\b/.test(right);
    const noun=/\b(a|an|the|his|her|this|my|your|our|that|their)$/.test(left);
    switch(key){
      case "read":{
        const past=/\b(have|has|had|already|just|recently|yesterday|once|previously|last (week|night|year))\b/.test(left)||
          /\b(yesterday|ago|earlier|last (night|week|year|month)|then)\b/.test(right);
        return !verb&&past?"R EH D":"R IY D";
      }
      case "wind":return verb||!noun&&(object||/^(down|around|through)\b/.test(right))?"W AY N D":"W IH N D";
      case "close":return verb||object&&!/\b(held|was|is|are|kept|stood|very|so)$/.test(left)?"K L OW Z":"K L OW S";
      case "tear":return verb||!noun&&object?"T EH R":"T IH R";
      case "lead":return /\b(molten|heavy|made of|pencil)$/.test(left)||/^(pipe|paint|metal|weight|pencil)\b/.test(right)?"L EH D":"L IY D";
      case "bow":return verb||/^(down|to|before|of the ship)\b/.test(right)?"B AW":"B OW";
      case "live":return /^(show|music|concert|wire|broadcast|audience|animal)\b/.test(right)||/\b(on air|went|go)$/.test(left)?"L AY V":"L IH V";
      case "record":return verb||!noun&&object?"R IH K AO R D":"R EH K ER D";
      case "present":return verb||!noun&&object?"P R IH Z EH N T":"P R EH Z AX N T";
      case "refuse":return noun?"R EH F Y UW S":"R IH F Y UW Z";
      case "minute":return /^(detail|amount|changes|particles)\b/.test(right)?"M AY N UW T":"M IH N IH T";
      default:return Object.hasOwn(dictionary,key)?dictionary[key]:null;
    }
  }
  function parse(text,rules=""){
    if(typeof rules!=="string"||rules.length>4000)throw Error("Use up to 4,000 characters of pronunciation rules.");
    const local=new Map(),global=[];
    for(const line of rules.split(/\r?\n/)){
      const m=/^\s*([a-z]+(?:'[a-z]+)?)#([1-9]\d*)\s*=(.*)$/i.exec(line);
      if(!m){global.push(line);continue;}
      const key=m[1].toLowerCase()+"#"+m[2];
      if(local.has(key))throw Error("Duplicate pronunciation for "+key+".");
      local.set(key,SpindleEnglish.parse(m[1],m[1]+" = "+m[3])[0].phones);
    }
    const items=SpindleVoice29.parse(text,global.join("\n")),counts=new Map();
    let start=0,total=0;
    for(const [i,t] of items.entries()){
      const k=t.word,n=(counts.get(k)||0)+1;counts.set(k,n);
      t.occurrence=n;
      const key=k+"#"+n;
      if(local.has(key)){
        t.phones=local.get(key);t.guess=false;t.rule=true;local.delete(key);
      }else if(!t.rule){
        let end=i;
        while(end+1<items.length&&!items[end].pause&&end-i<10)end++;
        const before=items.slice(Math.max(start,i-9),i).map(a=>a.word).join(" ");
        const after=items.slice(i+1,end+1).map(a=>a.word).join(" ");
        const phones=resolve(k,before,after);
        if(phones){
          t.phones=phones.split(" ");t.guess=false;
          t.stress29=/^(tomorrow|accused|betrayed|return)$/.test(k)||/^(R IH K|P R IH|R IH F|M AY N UW)/.test(phones)?1:0;
        }
      }
      if(t.pause)start=i+1;
      total+=t.phones.length;
    }
    if(local.size)throw Error("No matching word for "+local.keys().next().value+".");
    if(total>6500)throw Error("Split the passage into smaller sections.");
    return items;
  }
  const emotions={Neutral:[0,0],Relief:[.85,-.36],Fear:[-.83,.81],Anger:[-.75,.86],Sadness:[-.86,-.68],
    Suspicion:[-.56,.28],Surprise:[.38,.76],Joy:[.9,.75],Affection:[.73,-.24],Whisper:[0,-.68],Sarcasm:[-.32,.15]};
  const hints=[
    ["Fear",/\b(villain|threat|not safe|no longer safe|dread|intruder|terrified)\b/],
    ["Suspicion",/\b(betray\w*|lied|deceived|broken promise|accused)\b/],
    ["Relief",/\b(out of danger|found alive|safe at last|missing child returned|storm is over)\b/],
    ["Joy",/\b(reunited|delighted|unexpected gift|grinned)\b/],
    ["Affection",/\b(old friend|warm smile|beloved|hugged)\b/],
    ["Sadness",/\b(funeral|grieving|heartbroken|abandoned)\b/]
  ];
  function answer(group,question){
    if(!question)return -1;
    const words=group.map(t=>t.word);
    const fresh=k=>!question.includes(k)&&!/^(the|a|an|and|it|was|is|were|are|did|do|does|that|to|of|in|yes|no)$/.test(k);
    if(question[0]==="who"&&!/^(did|does|do|will|can)$/.test(question[1]))return words.findIndex(fresh);
    if(/^(colour|color)$/.test(question[1])){
      const color=words.findIndex(k=>/^(black|white|grey|gray|silver|brown|red|green|blue|yellow|orange|purple|gold|pink|violet|teal|indigo|crimson|navy|turquoise)$/.test(k));
      if(color>=0)return color;
    }
    if(question[0]==="which"||/^(colour|color)$/.test(question[1])){
      const noun=words.findLastIndex(k=>question.includes(k));
      if(noun>0&&fresh(words[noun-1]))return noun-1;
      return words.findLastIndex(fresh);
    }
    if(question[0]==="how")return words.findIndex(fresh);
    if(/^(where|what|when|why|who)$/.test(question[0]))return words.findLastIndex(fresh);
    if(/^(yes|no)$/.test(words[0]))return 0;
    return words.findIndex(fresh);
  }
  function director(values,d,state){
    const x=Object.fromEntries(labels.map(k=>[k,values[k]/100]));
    const auto=d.director==="Auto",scene=state.scene34??={};
    const voices=state.voices34??=new Map();
    let speaker=state.role34||state.speaker34||"",previousMark="",lastMood=scene.mood||"Neutral";
    const relationships=scene.relationships??=new Map();
    return {
      parse(text,rules){
        const items=parse(text,rules);
        if(x.reduce34<.29)for(const t of items)t.full34=true;
        return items;
      },
      connect(items){
        let count=0;
        for(const [i,t] of items.entries()){
          const next=items[i+1];
          if(!t.rule&&!t.accent&&!t.pause&&next&&/^(to|of|for|and|can|was|from|have|would|could|should|than|some)$/.test(t.word)){
            t.weak34=true;
            if(x.reduce34>.68){
              const idx=t.phones.findIndex(vowel);
              if(idx>=0)t.phones[idx]="AX";
            }
          }
          count+=t.phones.filter(vowel).length;
          if(!t.pause&&next&&count>19-10*x.breath34&&/^(until|although|before|after|because|while|unless|but|when|then|so|though|if)$/.test(next.word))t.break34=true;
          if(t.pause||t.break34)count=0;
        }
      },
      phrase(group,text,mark,inferred,start){
        const reset=/\n{2}/.test(previousMark);
        if(reset){
          voices.clear();relationships.clear();speaker=state.speaker34="";scene.question=null;
          scene.mood=null;scene.speaker=null;lastMood="Neutral";
        }
        const label=mark.includes(":")&&group.length<=2&&(!start||previousMark.includes("\n"));
        if(label)speaker=state.speaker34=text;
        // Keep a pending question across a short attribution such as "Lee asked".
        const tag=group.length<=4&&/\b(asked|said|replied|whispered|murmured|shouted|answered)\b/.test(text);
        const memory=voices.get(speaker),turn=!!scene.question&&!label&&!tag;
        const other=speaker===scene.speaker?scene.listener:scene.speaker;
        const pair=speaker&&other&&other!==speaker?JSON.stringify([speaker,other].sort()):null;
        const direction=state.stage34||"";
        const signals=direction+" "+text;
        const relation=/\b(betrayed me|you lied|liar|enemy|hate you)\b/.test(signals)?"Hostile":
          /\b(darling|my friend|love you|forgive you|beloved)\b/.test(signals)?"Close":null;
        if(!label&&!tag&&pair&&relation)relationships.set(pair,relation);
        const relationship=d.relationship!=="Unspecified"?d.relationship:relation||relationships.get(pair);
        let focus=auto&&turn&&x.focus34>0?answer(group,scene.question):-1;
        if(auto&&focus<0&&x.focus34>0){
          const contrast=group.findLastIndex(t=>/^(instead|only|not|actually|never|but)$/.test(t.word));
          if(contrast>=0)focus=group.findIndex((t,i)=>i>contrast&&!/^(the|an|a|to)$/.test(t.word));
          if(focus<0&&/\b(i|we) didn't (say|tell)\b/.test(text))focus=group.findIndex(t=>t.word==="didn't");
        }
        let mood=inferred,source="Text";
        const prior=memory?.mood||scene.mood||"Neutral";
        if(d.lead!=="Auto")source="Manual";
        else if(auto&&!label&&x.subtext34>0){
          const staged=[["Whisper",/whisper|hushed/],["Fear",/fear|afraid|terrified/],["Joy",/joy|delighted|laughed/],
            ["Relief",/relief|relieved/],["Anger",/angry|furious|shouted|snapped/],["Sadness",/sad|wept|crying/]]
            .find(([,re])=>re.test(direction))?.[0];
          const hint=staged||hints.find(([,re])=>re.test(text))?.[0];
          if(hint&&inferred!=="Whisper"){mood=hint;source="Context";}
          else if(inferred==="Neutral"){
            const intent={Challenge:"Suspicion",Reassure:"Affection",Confess:"Sadness",Conceal:"Suspicion"}[d.intent];
            const partner=relationship==="Hostile"?"Suspicion":relationship==="Close"?"Affection":null;
            const carry=memory||scene;
            if(intent||partner){mood=intent||partner;source="Direction";}
            else if(carry.mood&&carry.mood!=="Neutral"&&carry.age<Math.ceil(3*x.continuity34)){
              mood=carry.mood;source="Earlier line";
            }
          }
        }
        if(!label&&!tag){
          if(speaker&&scene.speaker!==speaker){scene.listener=scene.speaker;scene.speaker=speaker;}
          scene.question=mark.includes("?")?text.split(" "):null;
          const age=source==="Earlier line"?((memory||scene).age||0)+1:0;
          const next={mood,age};
          voices.set(speaker,next);Object.assign(scene,next);
        }
        const cue={relationship,start,end:start+group.length-1,mood,focus,source,turn,prior,mark,label,
          reset,changed:lastMood!==mood,age:voices.get(speaker)?.age||0};
        previousMark=mark;lastMood=mood;
        return cue;
      },
      shape({phrases,plan},items){
        const starts=new Map(phrases.map(q=>[q.start,q]));
        let q,prev,word=-1,y,beat,focus,lead,drive,trust;
        for(const [i,e] of plan.entries()){
          if(starts.has(e.start))q=starts.get(e.start);
          const c=q.cue,t=items[e.word],next=plan[i+1],last=e.word===c.end;
          if(e.p==="_"){
            if(e.kind==="inhale"||e.kind==="exhale"){
              e.ms*=.72+.49*x.breath34;e.level*=.54+.73*x.breath34;
            }else if(!e.kind){
              if(last){
                const hanging=/\.{2}|[—–]/.test(c.mark),comma=/[,;:]/.test(c.mark);
                e.ms*=.71+.58*x.pause34+.16*x.breath34+(hanging?.69:comma?.23:.04)*x.suspense34;
                if(c.turn||c.label)e.ms*=.82;
                if(hanging||comma||c.changed)e.ms+=x.hesitate34*(hanging?200:87);
              }else e.ms*=1.24-x.connected34;
            }
            prev=null;continue;
          }
          if(e.word!==word){
            word=e.word;
            const pos=(word-c.start)/Math.max(1,c.end-c.start);
            focus=word===q.focus;lead=word===q.focus-1;
            const [val,arousal]=emotions[q.mood];
            trust=(1-.71*x.restraint34)*(c.source==="Earlier line"?x.continuity34**c.age:1);
            drive=arousal*trust;
            const prior=d.lead==="Auto"&&auto?emotions[c.prior][0]*x.continuity34:0;
            y=predict([pos,+last,+!e.light,+!!e.light,+focus,cap((q.focus-word)/3,-1,1),+c.mark.includes("?"),
              +c.mark.includes(","),val*trust,drive,prior,+c.turn,Math.min(3,t.phones.filter(vowel).length)/3,
              +(d.delivery==="Dialogue"||c.turn)]);
            beat=Math.sin((word+1)*2.31+t.word.length*.71);
          }
          const [rise,time,force,air,tail]=y;
          const amount=auto?.85:.36;
          const soft=x.close34*(c.relationship==="Close"?1.18:c.turn||d.delivery!=="Narration"?1:.64);
          const accent=(focus?x.focus34-.26:lead?-.25*x.suspense34:0);
          const emotion=trust*x.subtext34*(c.changed?.94:.58);
          const motion=beat*x.improv34;
          const lift=rise*amount+accent*(e.strong?1.38:.36)+.37*motion+.48*drive*emotion-.42*soft;
          const scale=2**(lift/12);
          e.hz=cap(e.hz*scale,56,450);e.peak=cap(e.peak*scale*2**((e.strong?.44:-.28)*x.elastic34/12),56,450);
          e.end=cap(e.end*scale*2**((tail*amount+.23*motion)/12),56,450);
          e.ms*=cap(1+.13*time*amount+.135*beat*x.rhythm34+(e.strong?.085:-.049)*x.elastic34+
            (e.light||t.weak34?(.05-.22*x.reduce34):0)+(lead?.12*x.suspense34:0)+
            (focus?.13*x.hesitate34+.075*accent:0)+.031*motion-.05*drive*emotion,.65,1.52);
          e.amp*=cap(1+.14*force*amount+.12*accent-.092*soft+.075*drive*emotion,.76,1.25);
          e.air=cap(e.air+.046*air*amount+.064*soft+.044*x.fragile34*(1-drive),-.06,.77);
          e.shake+=x.fragile34*(.042+.12*Math.abs(drive));
          e.push+=.16*force*trust-.083*soft;e.drive+=.096*drive*emotion;
          if(prev&&prev.word!==word){
            const joint=x.connected34,link=vowel(prev.p)&&vowel(e.p)?0:x.link34;
            const hz=(prev.end+e.hz)/2;
            prev.end+=(hz-prev.end)*joint*.72;e.hz+=(hz-e.hz)*joint*.72;
            for(const p of [prev,e])p.joint=cap(p.joint+.13*joint+.14*link,0,.66);
            if(!vowel(prev.p))prev.ms*=1-.13*link;
            if(!vowel(e.p))e.ms*=1-.086*link;
          }
          if(!last&&next?.word!==word)e.ms*=1.05-.1*x.connected34;
          prev=e;
        }
      }
    };
  }
  function install(base,render){
    const format="Spindle numerical design 3.4";
    const controls={...base.controls,...Object.fromEntries(labels.map(k=>[k,extra[k][0]]))};
    const previous=v=>Object.fromEntries(Object.entries(v).filter(([k])=>!labels.includes(k)));
    function voice(name="Rowan",v={}){
      if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Expected numerical controls.");
      const values=base.voice(name,previous(v));
      for(const k of labels){
        const n=Object.hasOwn(v,k)?v[k]:extra[k][1];
        if(!Number.isInteger(n)||n<0||n>100)throw Error("Invalid "+extra[k][0]+".");
        values[k]=n;
      }
      return values;
    }
    function direction(input={}){
      if(!input||typeof input!=="object"||Array.isArray(input))throw Error("Invalid direction.");
      const {director="Auto",...old}=input;
      if(!["Auto","Manual","Off"].includes(director))throw Error("Unknown director.");
      return {...base.direction(old),director};
    }
    function design(input){
      if(input?.format!==format){
        const old=base.design(input);
        return {...old,format,values:voice(old.voice,old.values),direction:{...old.direction,director:"Off"}};
      }
      if(Object.keys(input).sort().join()!=="direction,epochs,format,values,voice"||
        !base.names.includes(input.voice)||!input.values||!Object.keys(controls).every(k=>Object.hasOwn(input.values,k))||
        !input.direction?.director||!input.direction.mode||!input.direction.treatment||
        !Number.isInteger(input.epochs)||input.epochs<4||input.epochs>32)throw Error("Expected a numerical 3.4 design.");
      return {format,voice:input.voice,values:voice(input.voice,input.values),direction:direction(input.direction),epochs:input.epochs};
    }
    function run(gpu,text,name="Rowan",v={},rules="",speed=1,options={},epochs=base.epochs(),state={},reconstruction){
      const values=voice(name,v),d=direction(options),{director:mode,...old}=d;
      const enabled=mode!=="Off"&&base.resonant(d.treatment);
      const performance=enabled?director(values,d,state):undefined;
      const stage=reconstruction?reconstruction.attach(performance):performance;
      const result=render(gpu,text,name,previous(values),rules,speed,old,epochs,state,stage);
      function finish(r){
        if(enabled)r.metrics.model34=report.id;
        r.values=values;r.direction=d;
        return r;
      }
      return gpu?result.then(finish):finish(result);
    }
    const api=Object.freeze({...base,format,labels,extra:{...base.extra,...extra},controls,voice,direction,design,parse,
      previous:({direction:{director,...old},values,...s})=>base.previous({...s,direction:old,values:previous(values)}),
      render:(...args)=>run(false,...args),renderGPU:(...args)=>run(true,...args),
      provenance:async n=>({...await base.provenance(n),performance34:report})});
    if(globalThis.SpindleReconstruction)globalThis.SpindleClarity35=SpindleReconstruction.install(api,run);
    return api;
  }
  // Reuse the scene director without generating a numerical voice waveform.
  function cue40(text,mode,state={}){
    if(mode!=="Auto")return mode;
    const values=Object.fromEntries(labels.map(key=>[key,extra[key][1]]));
    const d={director:"Auto",lead:"Auto",intent:"Auto",relationship:"Unspecified"};
    const words=text.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g)||[];
    const mark=text.match(/[?!.,:;\n]+["’”']?\s*$/)?.[0]||"";
    const c=director(values,d,state).phrase(words.map(word=>({word})),words.join(" "),mark,"Neutral",0);
    return ["Joy","Fear","Anger","Sadness","Whisper","Relief","Affection","Suspicion"].includes(c.mood)
      ?c.mood:mark.includes("?")?"Question":"Neutral";
  }
  globalThis.SpindleDirector34=Object.freeze({install,cue40});
})();
