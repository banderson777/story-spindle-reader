// Original English letter-to-sound rules. No dictionary files or learned parameters.
(() => {
  "use strict";
  const vowels="AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX".split(" ");
  const sounds=[...vowels,..."B CH D DH F G HH JH K L M N NG P R S SH T TH V W Y Z ZH".split(" ")];
  const split=s=>s.toUpperCase().split("-");
  const dict=Object.create(null);
  // Compact common-word pronunciations, written for this synthesizer.
  const words=[
    "a ax an ae-n the dh-ax and ae-n-d or ao-r of ah-v for f-ao-r to t-uw by b-ay in ih-n from f-r-ah-m at ae-t on aa-n as ae-z is ih-z it ih-t",
    "i ay you y-uw he hh-iy she sh-iy we w-iy me m-iy they dh-ey them dh-eh-m their dh-eh-r there dh-eh-r her hh-er his hh-ih-z our aw-r us ah-s my m-ay yours y-ao-r-z your y-ao-r who hh-uw whom hh-uw-m",
    "this dh-ih-s that dh-ae-t those dh-ow-z these dh-iy-z then dh-eh-n than dh-ae-n though dh-ow through th-r-uw thus dh-ah-s here hh-ih-r where w-eh-r were w-er why w-ay when w-eh-n what w-ah-t whose hh-uw-z",
    "one w-ah-n two t-uw three th-r-iy four f-ao-r five f-ay-v six s-ih-k-s seven s-eh-v-ax-n eight ey-t nine n-ay-n ten t-eh-n zero z-ih-r-ow",
    "eleven ih-l-eh-v-ax-n twelve t-w-eh-l-v thirteen th-er-t-iy-n fourteen f-ao-r-t-iy-n fifteen f-ih-f-t-iy-n eighteen ey-t-iy-n twenty t-w-eh-n-t-iy thirty th-er-t-iy forty f-ao-r-t-iy fifty f-ih-f-t-iy eighty ey-t-iy",
    "hundred hh-ah-n-d-r-ax-d thousand th-aw-z-ax-n-d million m-ih-l-y-ax-n point p-oy-n-t once w-ah-n-s first f-er-s-t second s-eh-k-ax-n-d third th-er-d",
    "be b-iy are aa-r was w-ah-z have hh-ae-v has hh-ae-z had hh-ae-d does d-ah-z do d-uw done d-ah-n go g-ow goes g-ow-z give g-ih-v gave g-ey-v come k-ah-m came k-ey-m some s-ah-m become b-ih-k-ah-m",
    "could k-uh-d would w-uh-d should sh-uh-d can k-ae-n cannot k-ae-n-aa-t shall sh-ae-l will w-ih-l no n-ow so s-ow now n-aw how hh-aw out aw-t off ao-f over ow-v-er other ah-dh-er another ax-n-ah-dh-er",
    "said s-eh-d says s-eh-z say s-ey ask ae-s-k asked ae-s-k-t please p-l-iy-z yes y-eh-s listen l-ih-s-ax-n hear hh-ih-r read r-iy-d reads r-iy-d-z reading r-iy-d-ih-ng aloud ax-l-aw-d speak s-p-iy-k speech s-p-iy-ch",
    "again ax-g-eh-n against ax-g-eh-n-s-t before b-ih-f-ao-r after ae-f-t-er away ax-w-ey along ax-l-ao-ng about ax-b-aw-t above ax-b-ah-v across ax-k-r-ao-s under ah-n-d-er until ah-n-t-ih-l into ih-n-t-uw more m-ao-r",
    "good g-uh-d great g-r-ey-t well w-eh-l love l-ah-v live l-ih-v little l-ih-t-ax-l all ao-l walk w-ao-k talk t-ao-k half hh-ae-f calm k-aa-m water w-ao-t-er work w-er-k word w-er-d words w-er-d-z world w-er-l-d",
    "hello hh-eh-l-ow welcome w-eh-l-k-ax-m story s-t-ao-r-iy stories s-t-ao-r-iy-z spindle s-p-ih-n-d-ax-l voice v-oy-s voices v-oy-s-ih-z independent ih-n-d-ih-p-eh-n-d-ax-n-t engine eh-n-jh-ih-n",
    "new n-uw old ow-l-d right r-ay-t write r-ay-t light l-ay-t night n-ay-t bright b-r-ay-t high hh-ay sky s-k-ay fly f-l-ay eye ay eyes ay-z blue b-l-uw brown b-r-aw-n down d-aw-n own ow-n",
    "minute m-ih-n-ax-t hour aw-r every eh-v-r-iy even iy-v-ax-n evening iy-v-n-ih-ng morning m-ao-r-n-ih-ng today t-ax-d-ey tomorrow t-ax-m-aa-r-ow yesterday y-eh-s-t-er-d-ey early er-l-iy late l-ey-t",
    "woman w-uh-m-ax-n women w-ih-m-ih-n person p-er-s-ax-n people p-iy-p-ax-l children ch-ih-l-d-r-ax-n child ch-ay-l-d friend f-r-eh-n-d family f-ae-m-ax-l-iy father f-aa-dh-er mother m-ah-dh-er brother b-r-ah-dh-er",
    "door d-ao-r floor f-l-ao-r room r-uw-m book b-uh-k look l-uh-k took t-uh-k stood s-t-uh-d house hh-aw-s sound s-aw-n-d wind w-ih-n-d open ow-p-ax-n close k-l-ow-z end eh-n-d",
    "any eh-n-iy many m-eh-n-iy only ow-n-l-iy always ao-l-w-ey-z because b-ih-k-ah-z very v-eh-r-iy much m-ah-ch enough ih-n-ah-f through th-r-uw thought th-ao-t bought b-ao-t brought b-r-ao-t",
    "find f-ay-n-d mind m-ay-n-d kind k-ay-n-d again ax-g-eh-n also ao-l-s-ow most m-ow-s-t move m-uw-v something s-ah-m-th-ih-ng nothing n-ah-th-ih-ng beautiful b-y-uw-t-ax-f-ax-l soft s-ao-f-t",
    "boat b-ow-t bridge b-r-ih-jh train t-r-ey-n london l-ah-n-d-ax-n rain r-ey-n map m-ae-p coat k-ow-t station s-t-ey-sh-ax-n pocket p-aa-k-ax-t",
    "last l-ae-s-t fades f-ey-d-z sings s-ih-ng-z turn t-er-n paper p-ey-p-er page p-ey-jh chapter ch-ae-p-t-er next n-eh-k-s-t",
    "percent p-er-s-eh-n-t sixteen s-ih-k-s-t-iy-n seventeen s-eh-v-ax-n-t-iy-n nineteen n-ay-n-t-iy-n sixty s-ih-k-s-t-iy seventy s-eh-v-ax-n-t-iy ninety n-ay-n-t-iy",
    "quick k-w-ih-k quiet k-w-ay-ax-t fox f-aa-k-s jumps jh-ah-m-p-s lazy l-ey-z-iy dog d-ao-g river r-ih-v-er small s-m-ao-l sea s-iy bird b-er-d tree t-r-iy path p-ae-th",
    "mr m-ih-s-t-er mrs m-ih-s-ih-z dr d-aa-k-t-er ms m-ih-z test t-eh-s-t english ih-ng-g-l-ih-sh character k-ae-r-ax-k-t-er natural n-ae-ch-er-ax-l model m-aa-d-ax-l local l-ow-k-ax-l",
    "i'm ay-m don't d-ow-n-t can't k-ae-n-t won't w-ow-n-t couldn't k-uh-d-ax-n-t you're y-uh-r it's ih-t-s i'll ay-l i've ay-v he's hh-iy-z she's sh-iy-z let's l-eh-t-s"
  ].join(" ").split(" ");
  for(let i=0;i<words.length;i+=2)dict[words[i]]=split(words[i+1]);
  const small="zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  const tens="x x twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  function integer(n){
    if(n<20)return small[n];
    if(n<100)return tens[Math.floor(n/10)]+(n%10?" "+small[n%10]:"");
    for(const [base,name] of [[1e6,"million"],[1e3,"thousand"],[100,"hundred"]])
      if(n>=base)return integer(Math.floor(n/base))+" "+name+(n%base?" "+integer(n%base):"");
  }
  const spell="ey b-iy s-iy d-iy iy eh-f jh-iy ey-ch ay jh-ey k-ey eh-l eh-m eh-n ow p-iy k-y-uw aa-r eh-s t-iy y-uw v-iy d-ah-b-ax-l-y-uw eh-k-s w-ay z-iy".split(" ");
  function normalize(text){
    return text.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'")
      .replace(/\b(Mr|Mrs|Ms|Dr)\./gi,"$1").replace(/(\d),(?=\d{3}\b)/g,"$1")
      .replace(/(\d+)(?:\.(\d+))?/g,(_,n,f)=>{
        const digits=v=>[...v].map(c=>small[c]).join(" ");
        return " "+(n.length>9||n.startsWith("0")?digits(n):integer(+n))+(f?" point "+digits(f):"")+" ";
      }).replace(/&/g," and ").replace(/%/g," percent ").replace(/\+/g," plus ").replace(/…/g,".");
  }
  const rules=Object.entries({
    tion:"sh-ax-n",sion:"zh-ax-n",ture:"ch-er",tch:"ch",dge:"jh",igh:"ay",eigh:"ey",ough:"ow",
    air:"eh-r",ear:"ih-r",eer:"ih-r",oor:"ao-r",ire:"ay-r",are:"eh-r",ore:"ao-r",
    th:"th",sh:"sh",ch:"ch",ph:"f",wh:"w",ck:"k",ng:"ng",qu:"k-w",wr:"r",kn:"n",
    ai:"ey",ay:"ey",ee:"iy",ea:"iy",oa:"ow",oi:"oy",oy:"oy",ou:"aw",au:"ao",aw:"ao",
    oo:"uw",ue:"uw",ew:"uw",ie:"iy",ei:"ey",ar:"aa-r",or:"ao-r",er:"er",ir:"er",ur:"er"
  }).sort(([a],[b])=>b.length-a.length);
  const plain={a:"ae",b:"b",c:"k",d:"d",e:"eh",f:"f",g:"g",h:"hh",i:"ih",j:"jh",k:"k",l:"l",m:"m",
    n:"n",o:"aa",p:"p",q:"k",r:"r",s:"s",t:"t",u:"ah",v:"v",w:"w",x:"k-s",y:"iy",z:"z"};
  function pronounce(word,overrides,depth=0){
    if(Object.hasOwn(overrides,word))return overrides[word];
    if(dict[word])return dict[word];
    if(word.length===1)return split(spell[word.charCodeAt(0)-97]||"ax");
    const w=word.replaceAll("'","");
    if(depth<2&&w.length>3){
      for(const suffix of ["ing","ed","es","s","ly"]){
        if(!w.endsWith(suffix)||/ss$|ous$|ies$/.test(w))continue;
        let root=w.slice(0,-suffix.length);
        if(root.length<2)continue;
        if(suffix==="es"&&!/(s|x|ch|sh|z)$/.test(root))continue;
        if(/^(ed|ing)$/.test(suffix)){
          if(/([bdgmnprt])\1$/.test(root))root=root.slice(0,-1);
          else if(dict[root+"e"]||(!dict[root]&&/[aeiou][vzskt]$/.test(root)&&!/(sh|ck|ss|st|ft)$/.test(root)))root+="e";
        }
        const base=pronounce(root,overrides,depth+1),end=base.at(-1);
        const unvoiced=["K","F","TH","T","P","S","SH","CH"].includes(end);
        const tail=suffix==="ly"?"l-iy":suffix==="ing"?"ih-ng":suffix==="ed"?
          (["D","T"].includes(end)?"ih-d":unvoiced?"t":"d"):
          (["S","Z","SH","CH","JH"].includes(end)?"ih-z":unvoiced?"s":"z");
        return [...base,...split(tail)];
      }
    }
    const out=[];
    for(let i=0;i<w.length;){
      const tail=w.slice(i),c=w[i],next=w[i+1]||"";
      const match=rules.find(([seq])=>tail.startsWith(seq));
      let count=1,sound;
      if(tail==="e"&&i>1&&out.some(x=>vowels.includes(x)))break;
      if(tail==="le"&&i>0&&!/[aeiou]/.test(w[i-1])){sound="ax-l";count=2;}
      else if(tail==="ies"){sound="iy-z";count=3;}
      else if(tail.startsWith("ow")){sound=/^(ow|own|owl)$/.test(tail)&&!/(ow|show|slow|flow|snow|grow|low|blow)$/.test(w)?"aw":"ow";count=2;}
      else if(match){sound=match[1];count=match[0].length;}
      else if(c==="c"&&/[eiy]/.test(next))sound="s";
      else if(c==="g"&&/[eiy]/.test(next))sound="jh";
      else if(c==="y")sound=i===0?"y":i<3&&!next?"ay":next?"ih":"iy";
      else if(/^[aeiou][^aeiouwxy]e$/.test(tail))sound={a:"ey",e:"iy",i:"ay",o:"ow",u:"y-uw"}[c];
      else if(tail==="e")sound="iy";
      else if(tail==="o")sound="ow";
      else {sound=plain[c];if(next===c&&!/[aeiou]/.test(c))count=2;}
      if(sound)out.push(...split(sound));
      i+=count;
    }
    return out;
  }
  function overrides(input){
    if(typeof input!=="string"||input.length>4000)throw Error("Use up to 4,000 characters for pronunciation rules.");
    const map=Object.create(null);
    for(const line of input.split(/\r?\n/)){
      if(!line.trim())continue;
      const m=/^\s*([a-z]+(?:'[a-z]+)?)\s*=\s*([a-z -]+)\s*$/i.exec(line);
      if(!m)throw Error("Use one rule per line, such as river = R IH V ER.");
      const seq=m[2].trim().toUpperCase().split(/[ -]+/);
      if(seq.length>40||!seq.every(s=>sounds.includes(s)))throw Error("Use only the listed sound codes, up to 40 per word.");
      map[m[1].toLowerCase()]=seq;
    }
    return map;
  }
  function parse(text,rules="",focus=false){
    if(typeof text!=="string"||!text.trim()||text.length>6000)throw Error("Enter 1–6,000 characters of English.");
    const normalized=normalize(text),map=overrides(rules);
    if(/[^\x00-\x7f\u2000-\u206f]/u.test(normalized))throw Error("Use English letters, digits and punctuation. Spell out symbols.");
    const tokens=normalized.match(/[A-Za-z]+(?:'[A-Za-z]+)*|[.?!,:;\n—–]+/g)||[];
    const items=[];let n=0;
    for(const token of tokens){
      if(!/^[a-z]/i.test(token)){
        if(items.length)items.at(-1).pause+=token;
        continue;
      }
      const key=token.toLowerCase();
      const letters=/^[A-Z]{2,5}$/.test(token)&&!dict[key]&&!map[key]&&(!focus||!/^[A-Z]*[AEIOUY]/.test(token)||/^(UK|USA|USSR|BBC|FBI|CIA|TTS|AI|EU|UAE|PC)$/.test(token));
      const phones=letters?[...key].flatMap(c=>split(spell[c.charCodeAt(0)-97])):pronounce(key,map);
      if(!phones.length||phones.some(p=>!sounds.includes(p)))throw Error("Check pronunciation or spell a word another way.");
      if((n+=phones.length)>6500)throw Error("Split the passage into smaller sections.");
      items.push({word:key,phones,accent:/^[A-Z][A-Z']+$/.test(token)&&!letters,pause:"",rule:!!map[key],guess:!dict[key]&&!map[key]&&!letters});
    }
    if(!items.length)throw Error("Enter some English words.");
    return items;
  }
  globalThis.SpindleEnglish=Object.freeze({parse,vowels:Object.freeze(vowels),sounds:Object.freeze(sounds)});
})();
