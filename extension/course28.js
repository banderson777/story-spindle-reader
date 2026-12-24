// Checkpoints contain reproducible local training instructions, never imported weights.
(()=>{
  const key="spindle.controller.28",net=SpindleNeural,$=id=>document.getElementById(id);
  let history=[4],changed,training=false,blocked=false;
  const note=s=>$("trainNote").textContent=s;
  function sync(busy=blocked){
    blocked=busy;
    for(const button of $("course").querySelectorAll("button"))button.disabled=busy||training;
    $("rollback28").disabled=busy||training||history.length<2;
    $("train28").disabled=busy||training||net.epochs()>=32;
    $("epoch").textContent=net.epochs()+" passes · "+(net.epochs()===4?"baseline":"local");
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(history));}
    catch{note("Checkpoint active for this session. Storage unavailable.");}
  }
  function load(n){
    if(n===net.epochs())return;
    net.set(n);history.push(n);history=history.slice(-12);
    note("Using the design’s training recipe for this session.");sync();
  }
  function init(invalidate){
    changed=invalidate;
    if(location.protocol==="file:")$("openCast28").hidden=true;
    try{
      const list=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(list)&&list.length&&list.length<=12&&list.every(n=>Number.isInteger(n)&&n>=1&&n<=32)){
        history=list;net.set(history.at(-1));
      }
    }catch{note("Local storage unavailable. Training can run in memory.");}
    $("train28").onclick=async()=>{
      training=true;changed();sync();note("Generating independent examples and validating…");
      try{
        await SpindleWave.checkRegister(SpindleRegister);
        await new Promise(r=>setTimeout(r,20));
        const before=net.report(),candidate=net.report(Math.min(32,net.epochs()+4));
        const win=candidate.error<before.error;
        if(win){history.push(candidate.epochs);history=history.slice(-12);net.set(candidate.epochs);}
        note("Held-out mean squared error "+before.error.toPrecision(4)+" → "+candidate.error.toPrecision(4)+
          (win?". Improved checkpoint active. Review it by ear.":". Previous checkpoint retained."));
        if(win)save();
        changed();
      }catch(e){note(e.message);}
      finally{training=false;sync();}
    };
    $("rollback28").onclick=()=>{
      if(history.length<2)return;
      history.pop();net.set(history.at(-1));note("Earlier checkpoint restored.");save();changed();
    };
    $("clear28").onclick=()=>{
      try{localStorage.removeItem(key);}catch{note("Check browser storage before deleting this checkpoint.");return;}
      history=[4];net.release();note("Checkpoints removed. Default training will run on demand. Listening preferences are separate.");changed();
    };
    $("proof28").onclick=async()=>{
      try{
        const pin=await SpindleWave.checkRegister(SpindleRegister);
        const evidence={version:"2.8",sourceRegister:pin,...net.report(),objective:"Predict authored synthesis controls",history,
          humanRecordings:0,externalWeights:0,manuscriptTraining:false,benchmarkTraining:false};
        SpindleWave.download(new Blob([JSON.stringify(evidence,null,2)],{type:"application/json"}),"training-2.8.json");
      }catch(e){note(e.message);}
    };
    sync();
  }
  globalThis.SpindleCourse={init,sync,load};
})();
