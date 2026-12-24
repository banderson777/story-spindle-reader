
// Voice Designer 1.7 performance editor
const directorSheet=document.createElement("link");
directorSheet.rel="stylesheet";
directorSheet.href="/performance.css";
document.head.append(directorSheet);
import("/performance.js").then(({editor})=>{
  customElements.define("spindle-performance",class extends HTMLElement {
    connectedCallback(){
      const form=this.closest("form");
      if(!form||this.childNodes.length)return;
      const root=document.createElement("div");
      const hidden=document.createElement("input");
      hidden.type="hidden";hidden.name="performance";
      hidden.value=audioDraft.performance||"";
      this.append(root,hidden);
      const panel=editor(root,{
        text:()=>form.elements.text.value,
        who:()=>form.elements.character?.selectedOptions[0]?.textContent||"",
        changed:p=>{
          if(this.isConnected)hidden.value=audioDraft.performance=JSON.stringify(p);
        },
        send:fields=>api("/api/voice-designer","POST",{op:"vd.performance",...fields})
      });
      if(hidden.value)panel.restore(JSON.parse(hidden.value));
      form.elements.text.addEventListener("input",panel.words);
      form.addEventListener("formdata",event=>{
        if(hidden.value)event.formData.set("performance",JSON.stringify(panel.read()));
      });
      const review=document.createElement("label"),check=document.createElement("input");
      check.type="checkbox";check.name="voice_monitor";check.checked=!!audioDraft.monitorEnabled;
      check.onchange=()=>audioDraft.monitorEnabled=check.checked;
      review.className="sp-toggle";
      review.append(check,"Voice Quality Monitor");
      root.append(review);
      const hint=document.createElement("p");
      hint.textContent="A saved Regional performance carries over until you override it. Original bypasses acting edits.";
      root.append(hint);
    }
  });
});
