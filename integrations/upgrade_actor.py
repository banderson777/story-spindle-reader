"""Checked changes for the local AI Voice Actor workspace."""
from upgrade_dialogue import once

MARKER="Voice Designer 2.0 AI Voice Actor"


def apply(rel,text):
    text=upgrade25(rel,text)
    if rel=="studio/server.py" and '"/independent.html"' not in text:
        text=once(text,'"/rehearsal.css", "/icon48.png"',
            '"/rehearsal.css", "/independent.html", "/licensed.html", "/workbench26.css", "/workbench26.js", "/register26.js", "/wave26.js", "/kokoro26.js", "/english26.js", "/speech26.js", "/icon48.png"')
    if rel=="studio/server.py" and '"/natural.html"' not in text:
        text=once(text,'"/speech26.js", "/icon48.png"',
            '"/speech26.js", "/speech27.js", "/natural.html", "/compare27.html", "/lab27.js", "/natural27.css", "/icon48.png"')
    if rel=="studio/server.py" and '"/neural.html"' not in text:
        text=once(text,'"/natural27.css", "/icon48.png"',
            '"/natural27.css", "/neural.html", "/neural28.js", "/course28.js", "/neural28.css", "/icon48.png"')
    if rel=="studio/server.py" and '"/export28.html"' not in text:
        text=once(text,'"/neural28.css", "/icon48.png"',
            '"/neural28.css", "/export28.js", "/export28.html", "/icon48.png"')
        newline="\r\n" if "\r\n" in text else "\n"
        marker='            elif self.command == "POST" and url.path == "/api/voice-designer":'
        route="""            elif self.command == "POST" and url.path == "/api/independent-output":
                self.reply(independent_output28(self.body()))
""".replace("\n",newline)
        text=once(text,marker,route+marker)
        start="def voice_designer(body):"
        bridge="""import threading as _voice_threading
_output_lock28 = _voice_threading.Lock()
_voice_output28 = None


def independent_output28(body):
    global _voice_output28
    from .samples import VOICE_PYTHON
    import runpy
    with _output_lock28:
        if _voice_output28 is None:
            _voice_output28 = runpy.run_path(str(DESIGNER_ROOT / "native" / "output28.py"))["studio_request"]
    return _voice_output28(body,VOICE_PYTHON)


""".replace("\n",newline)
        text=once(text,start,bridge+start)
    if rel=="studio/server.py" and '"/voice29.html"' not in text:
        text=once(text,'"/export28.html", "/icon48.png"',
            '"/export28.html", "/voice29.html", "/engine29.js", "/icon48.png"')
    if rel=="studio/server.py" and '"/voice30.html"' not in text:
        text=once(text,'"/engine29.js", "/icon48.png"',
            '"/engine29.js", "/voice30.html", "/waveform30.js", "/lab30.js", "/icon48.png"')
    if rel=="studio/server.py" and '"/voice31.html"' not in text:
        text=once(text,'"/lab30.js", "/icon48.png"',
            '"/lab30.js", "/voice31.html", "/purity31.js", "/icon48.png"')
    if rel=="studio/server.py" and '"/voice32.html"' not in text:
        text=once(text,'"/purity31.js", "/icon48.png"',
            '"/purity31.js", "/voice32.html", "/context32.js", "/weights32.js", "/actor32.js", "/icon48.png"')
    if rel=="studio/server.py" and '"/voice33.html"' not in text:
        text=once(text,'"/actor32.js", "/icon48.png"',
            '"/actor32.js", "/voice33.html", "/resonance33.js", "/weights33.js", "/icon48.png"')
    if rel=="studio/server.py" and '"/voice34.html"' not in text:
        text=once(text,'"/weights33.js", "/icon48.png"',
            '"/weights33.js", "/voice34.html", "/director34.js", "/weights34.js", "/icon48.png"')
    if rel=="studio/server.py" and '"/voice35.html"' not in text:
        text=once(text,'"/weights34.js", "/icon48.png"',
            '"/weights34.js", "/voice35.html", "/clarity35.js", "/monitor35.js", "/weights35.js", "/icon48.png"')
    return library40(rel,text)


def library40(rel,text):
    if rel=="studio/server.py" and '"/voice40.html"' not in text:
        return once(text,'"/weights35.js", "/icon48.png"',
            '"/weights35.js", "/voice40.html", "/voice40.css", "/voice40.js", "/icon48.png"')
    if rel=="web/audio.js" and 'href="/voice40.html"' not in text:
        link='<a class="secondary" href="/designer.html" target="_blank" rel="noopener">Voice Designer ↗</a>'
        return once(text,link,link+' <a class="secondary" href="/voice40.html" target="_blank" rel="noopener">Neural Library ↗</a>')
    return text


def upgrade25(rel,text):
    text=previous(rel,text)
    if rel!="studio/server.py" or '"source25"' in text:return text
    if '"/motionActor.js"' not in text:
        text=once(text,'"/academy.js", "/icon48.png"',
            '"/academy.js", "/motion.js", "/motionActor.js", "/rehearsal.html", "/rehearsal.js", "/rehearsal.css", "/icon48.png"')
    anchor='                        reference = self.media / filename if filename else None'
    newline="\r\n" if "\r\n" in text else "\n"
    origin='                                reference = policy["studio_source"](reference)'
    remember='''                                if job["payload"].get("regional"):
                                    job["payload"]["regional"]["source25"] = reference.stem'''.replace("\n",newline)
    if origin in text:return once(text,origin,origin+newline+remember)
    guard='''                        if reference and job["sample"].get("voice") == "clone":
                            # Voice Designer 2.5 · verify every queued human source before synthesis.
                            import runpy
                            try:
                                policy = runpy.run_path(str(DESIGNER_ROOT / "native" / "rights.py"))
                                reference = policy["studio_source"](reference)
                            except (OSError, ValueError, TypeError, KeyError) as error:
                                raise StudioError("Recast with a verified live microphone family from Voice Designer. Files and internet voices are blocked.") from error'''
    return once(text,anchor,anchor+newline+guard.replace("\n",newline).replace(origin,origin+newline+remember))


def previous(rel,text):
    if rel=="studio/server.py" and MARKER in text and '"/academy.js"' not in text:
        if '"/critic.js"' not in text:
            text=once(text,'"/actor.js", "/icon48.png"','"/actor.js", "/critic.js", "/icon48.png"')
        if '"/human.js"' not in text:
            text=once(text,'"/critic.js", "/icon48.png"','"/critic.js", "/human.js", "/icon48.png"')
        return once(text,'"/human.js", "/icon48.png"','"/human.js", "/academy.js", "/icon48.png"')
    if MARKER in text:return text
    if rel=="studio/server.py":
        return once(text,'"/performance.css"}  # Voice Designer 1.7 performance editor',
                    '"/performance.css", "/studio.html", "/studio.js", "/studio.css", "/book.js", "/actor.js", "/critic.js", "/human.js", "/academy.js", "/icon48.png"}  # Voice Designer 1.7 performance editor · '+MARKER).replace(
                    '".json":"application/json"}[file.suffix]', '".json":"application/json",".png":"image/png"}[file.suffix]').replace(
                    'self.send_file(file, mime + "; charset=utf-8")','self.send_file(file, mime if file.suffix==".png" else mime + "; charset=utf-8")')
    if rel!="web/audio.js":return text
    anchor='        ${sharedVoicePanel(actor)}'
    text=once(text,anchor,anchor+'''
        <button type="button" class="secondary" id="open-actors">AI Voice Actor ↗</button>''')
    return text+"\n// "+MARKER+"""
document.addEventListener("click",event=>{
  if(event.target.id!=="open-actors")return;
  const projectId=project().id;
  const key=crypto.randomUUID();
  const bridge=new BroadcastChannel("actors-"+key);
  const tab=window.open("/studio.html?mode=cast&actor=1#"+key,"_blank");
  if(!tab){bridge.close();announce("Allow this local Studio tab to open.");return;}
  const timer=setInterval(()=>{if(tab.closed){clearInterval(timer);bridge.close();}},2000);
  bridge.onmessage=({data})=>{
    const reply=message=>bridge.postMessage({message});
    if(project()?.id!==projectId||!document.querySelector("#open-actors"))return reply("Return to Sound studio in the original film.");
    if(data?.request==="cast"){
      bridge.postMessage({roles:project().bible.filter(x=>x.kind==="Character").map(x=>x.name)});
      return;
    }
    if(typeof data?.line!=="string"||data.line.length>320||typeof data?.speaker!=="string")return;
    const actors=project().bible.filter(x=>x.kind==="Character"&&x.name.trim().toLowerCase()===data.speaker.trim().toLowerCase());
    if(actors.length!==1&&data.speaker!=="Narrator")return reply("Choose a speaker with a unique matching name in the film bible.");
    if(audioDraft.Dialogue&&audioDraft.Dialogue!==data.line&&!confirm("Replace the current draft line with this performance?"))return reply("Draft unchanged.");
    clearRegionalDraft();
    delete audioDraft.voice;delete audioDraft.speed;delete audioDraft.clone_source;
    audioDraft.lane="Dialogue";audioDraft.character=actors[0]?.id||"";
    audioDraft.Dialogue=data.line;
    audioDraft.performance=JSON.stringify(data.performance||null);
    if(!actors[0]&&state.voices.includes(data.voice))audioDraft.voice=data.voice;
    render();
    reply("Sent to Sound studio. Check the film voice and generate when ready.");
    announce("AI Voice Actor · "+data.speaker+" · "+data.time);
  };
});
"""
