// Identical acoustic features for closed-corpus training and local inference.
(()=>{
  "use strict";
  const vowel=p=>Number(SpindleEnglish.vowels.includes(p));
  function features(plan,i,v,context){
    const e=plan[i],prev=plan[i-1],next=plan[i+1];
    const phone=p=>{
      const f=SpindleSpeech.form[p];
      return f?[f[0]/800,f[1]/2400,f[2]/3400,vowel(p),SpindleSpeech.hiss[p]?.[2]||0]:[0,0,0,0,0];
    };
    return [...phone(prev?.p),...phone(e.p),...phone(next?.p),
      e.hz/300,e.amp,e.ms/180,e.air,e.drive,e.push,+!!e.strong,+!!e.light,
      context.progress,context.focus,context.final,context.question,+!!prev?.strong,+!!next?.strong,
      context.feeling,v.closure/100,v.pressure/100];
  }
  // Read one score in order. A phrase can continue an earlier emotional arc.
  function walk(score,items,v,visit,initial=0){
    let feeling=initial;
    const {plan,phrases}=score;
    const starts=new Map(phrases.map(q=>[q.start,q]));
    let q,word=-1,question=0;
    for(const [i,e] of plan.entries()){
      if(starts.has(e.start)){
        q=starts.get(e.start);
        let last=i;
        while(last+1<plan.length&&plan[last+1].start<q.end)last++;
        question=Number(items.slice(e.word,plan[last].word+1).some(w=>w.pause?.includes("?")));
      }
      if(e.p==="_"){feeling*=Math.exp(-e.ms/1200);continue;}
      if(e.word!==word){
        word=e.word;
        const w=items[word].word;
        const emotion=/^(safe|finally|relief|home|love|good|yes|hope|happy|welcome)$/.test(w)?.78:
          /^(lost|never|fear|afraid|alone|sorry|sad|gone|no|danger|hurt|storm)$/.test(w)?-.84:0;
        feeling=feeling*(emotion?.53:.95)+emotion*.47;
      }
      const progress=(e.start-q.start)/Math.max(1,q.end-q.start);
      const context={progress,question,feeling,focus:Number(q.focus===word),
        final:Number(!plan[i+1]||plan[i+1].start>=q.end||plan[i+1].ms>95&&plan[i+1].p==="_")};
      visit(e,features(plan,i,v,context),context);
    }
    return feeling;
  }
  globalThis.SpindleContext32=Object.freeze({walk});
})();
