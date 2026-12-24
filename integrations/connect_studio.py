"""Install the Voice Designer integration points in an adjacent Story Spindle Studio.
Run with --check for a dry run. Existing unrelated changes and line endings are preserved.
"""
import argparse
import json
from pathlib import Path
import upgrade_dialogue
import upgrade_performance
import upgrade_clone
import upgrade_actor

ROOT = Path(__file__).resolve().parents[2] / "Local Image and Video Generation"
SERVER = '''
# Story Spindle Voice Designer v1.4
DESIGNER_ROOT = Path(os.environ.get("STORY_SPINDLE_DESIGNER", ROOT.parent / "Voice Plugin for Google Chrome"))
DESIGNER_FILES = {"/designer.html", "/designer.js", "/designer.css", "/voice-data.json", "/accents.js"}


def voice_designer(body):
    """Delegate only designer actions to the installed local voice environment."""
    import subprocess
    from .samples import VOICE_PYTHON
    if body.get("op") not in ("vd.list", "vd.preview", "vd.load", "vd.render", "vd.save",
                              "vd.ingest", "vd.prepare", "vd.family", "vd.analyze", "vd.analysis", "vd.store",
                              "vd.sample", "vd.collect", "vd.accent"):
        raise StudioError("Unsupported Voice Designer action.")
    script = DESIGNER_ROOT / "native" / "designer.py"
    if not script.is_file() or not VOICE_PYTHON.is_file():
        raise StudioError("Check STORY_SPINDLE_DESIGNER and the local audio installation.")
    message = json.dumps(body).encode()
    if len(message) > (15 * 1024**2 if body["op"] == "vd.ingest" else 131072):
        raise StudioError("Voice settings are too large.")
    result = subprocess.run([str(VOICE_PYTHON), "-B", str(script)], input=message, stdout=subprocess.PIPE,
                            stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    if result.returncode:
        raise StudioError("Could not start Voice Designer. Check its installation.")
    reply = json.loads(result.stdout)
    if "error" in reply:
        raise StudioError(reply["error"])
    return reply

'''
SOUND = '''
// Story Spindle Voice Designer v1
function sharedVoicePanel(actor) {
  return §<div class="field-block">
    <div class="actions"><strong>Shared voices</strong>
      <button type="button" class="secondary" id="vd-browse">Load library</button></div>
    <div id="vd-voices" hidden>
      <label>Library voice<select id="vd-choice"></select></label>
      <audio id="vd-audio" controls hidden></audio>
      <div class="actions">
        <button type="button" class="secondary" id="vd-preview">Preview</button>
        <button type="button" class="secondary" id="vd-cast">${actor ? "Cast for " + esc(actor.name) : "Add to media library"}</button>
      </div>
    </div>
    <p class="hint" id="vd-hint">Choose a character above to assign a saved voice, or import it as a media asset.</p>
  </div>§;
}

document.addEventListener("click", event => {
  const action = event.target.closest("button")?.id;
  if (!["vd-browse", "vd-preview", "vd-cast"].includes(action)) return;
  run(async () => {
    const select = $("#vd-choice"), audio = $("#vd-audio"), info = $("#vd-hint");
    const request = body => api("/api/voice-designer", "POST", body);
    if (action === "vd-browse") {
      const {voices} = await request({op:"vd.list"});
      select.innerHTML = options(voices.map(v => [v.id, v.name + " · " + v.id.slice(-5)]), select.value);
      select.onchange = () => {
        audio.pause();
        audio.removeAttribute("src");
        audio.hidden = true;
      };
      select.onchange();
      $("#vd-voices").hidden = !voices.length;
      $("#vd-browse").textContent = "Refresh library";
      info.textContent = voices.length ? "Casting saves a project copy of the selected take." : "Save a take in Voice Designer, then refresh the library.";
      return;
    }
    if (!select.value) throw new Error("Load the voice library first.");
    const name = select.selectedOptions[0].textContent;
    const actor = project().bible.find(item => item.id === audioDraft.character && item.kind === "Character");
    if (action === "vd-cast" && actor?.voice && !confirm("Replace the current voice for " + actor.name + "? The old recording stays in the media library.")) return;
    const take = await request({op:"vd.preview",id:select.value});
    if (action === "vd-preview") {
      audio.src = "data:audio/wav;base64," + take.audio;
      audio.hidden = false;
      await audio.play();
      return;
    }
    const file = new File([Uint8Array.fromBase64(take.audio)], name.replace(/[^a-zA-Z0-9 _-]/g, "_") + ".wav", {type:"audio/wav"});
    await saveProject();
    if (actor) {
      audioDraft.voice = "clone";
      delete audioDraft.speed;
    }
    await uploadFiles(actor ? "voice-" + actor.id : "library", [file]);
    announce(actor ? "Shared voice assigned to " + actor.name + "." : "Shared voice added to the media library.");
  });
});
'''.replace('§',chr(96)).replace(chr(92)+'$', '$')


def insert_once(text, anchor, replacement):
    if text.count(anchor)!=1:
        raise RuntimeError("Unexpected Studio version. No changes written. Missing unique marker: "+anchor[:80])
    return text.replace(anchor,replacement)


def server(text):
    if "# Story Spindle Voice Designer v1\n" in text:
        text=insert_once(text, "# Story Spindle Voice Designer v1\n", "# Story Spindle Voice Designer v1.1\n")
        text=insert_once(text, '"vd.render", "vd.save"):', '"vd.render", "vd.save",\n                              "vd.ingest", "vd.prepare", "vd.family"):')
        text=insert_once(text, "if len(message) > 131072:",
                           'if len(message) > (15 * 1024**2 if body["op"] == "vd.ingest" else 131072):')
    if "# Story Spindle Voice Designer v1.1\n" in text:
        text=insert_once(text, "# Story Spindle Voice Designer v1.1\n", "# Story Spindle Voice Designer v1.2\n")
        text=insert_once(text, '"vd.prepare", "vd.family"):', '"vd.prepare", "vd.family", "vd.analyze", "vd.analysis", "vd.store"):')
    if "# Story Spindle Voice Designer v1.2\n" in text:
        text=insert_once(text, "# Story Spindle Voice Designer v1.2\n", "# Story Spindle Voice Designer v1.3\n")
        text=insert_once(text, '"vd.analysis", "vd.store"):', '"vd.analysis", "vd.store",\n                              "vd.sample", "vd.collect"):')
    if "# Story Spindle Voice Designer v1.3\n" in text:
        text=insert_once(text, "# Story Spindle Voice Designer v1.3\n", "# Story Spindle Voice Designer v1.4\n")
        text=insert_once(text, '"/designer.css", "/voice-data.json"}', '"/designer.css", "/voice-data.json", "/accents.js"}')
        return insert_once(text, '"vd.sample", "vd.collect"):', '"vd.sample", "vd.collect", "vd.accent"):')
    text=insert_once(text, "class Handler(BaseHTTPRequestHandler):", SERVER+"\nclass Handler(BaseHTTPRequestHandler):")
    anchor='            elif self.command == "POST" and url.path == "/api/assets":'
    text=insert_once(text,anchor,'''            elif self.command == "POST" and url.path == "/api/voice-designer":
                self.reply(voice_designer(self.body()))
'''+anchor)
    anchor='        elif url.path.startswith("/media/"):'
    return insert_once(text,anchor,'''        elif url.path in DESIGNER_FILES:
            file = DESIGNER_ROOT / "extension" / url.path[1:]
            mime = {".html":"text/html",".js":"application/javascript",".css":"text/css",".json":"application/json"}[file.suffix]
            self.send_file(file, mime + "; charset=utf-8")
'''+anchor)


def sound(text):
    anchor='"Create samples for the film bible and scene timeline.")'
    text=insert_once(text,anchor,'''\"Create samples for the film bible and scene timeline.\",
    '<a class="secondary" href="/designer.html" target="_blank" rel="noopener">Voice Designer ↗</a>')''')
    anchor='        ${actor?.voice ?'
    return insert_once(text,anchor,'        ${sharedVoicePanel(actor)}\n'+anchor)+SOUND


def samples(text):
    old='''VOICES = ("af_heart", "af_bella", "af_sarah", "af_nicole", "am_michael", "am_adam",
          "am_fenrir", "am_echo", "bf_emma", "bf_isabella", "bm_george", "bm_lewis")'''
    keys=json.loads((Path(__file__).resolve().parents[1]/"extension/voice-data.json").read_text("utf8"))["standard"]
    extra=[key for key in keys if '"'+key+'"' not in old]
    return insert_once(text,old,"# Story Spindle Voice Designer v1.3\n"+old+" + "+repr(tuple(extra)))


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    changes=[]
    for rel,modify,upgrade in [("studio/server.py",server,upgrade_dialogue.server),
                               ("web/audio.js",sound,upgrade_dialogue.sound),
                               ("studio/samples.py",samples,upgrade_dialogue.samples),
                               ("web/app.js",None,upgrade_dialogue.app)]:
        target=ROOT/rel
        raw=target.read_bytes()
        marker={sound:b"Story Spindle Voice Designer v1",samples:b"Story Spindle Voice Designer v1.3",
                server:b"Story Spindle Voice Designer v1.4",None:b""}[modify]
        previous=upgrade_dialogue.MARKER.encode() in raw
        if modify==server and upgrade_actor.MARKER.encode() in raw and b'"/export28.html"' not in raw:
            updated=upgrade_actor.apply(rel,raw.decode("utf8"))
            compile(updated,rel,"exec")
            changes.append((target,raw,updated))
            continue
        if modify in (sound,server) and upgrade_performance.MARKER.encode() in raw and upgrade_actor.MARKER.encode() not in raw:
            upgrade=lambda value:value
            previous=False
        elif b"// Voice Designer 1.6 regional dialogue" in raw or previous and modify!=sound:
            if modify not in (sound,server) or upgrade_performance.MARKER.encode() in raw:
                print("Already integrated:",rel)
                continue
            upgrade=lambda value:value
            previous=False
        linebreak="\r\n" if b"\r\n" in raw else "\n"
        updated=raw.decode("utf8").replace("\r\n","\n")
        if previous:
            upgrade=upgrade_dialogue.quality
        elif marker not in raw:
            updated=modify(updated)
        updated=upgrade_actor.apply(rel,upgrade_clone.apply(rel,upgrade_performance.apply(rel,upgrade(updated)))).replace("\n",linebreak)
        if rel.endswith(".py"): compile(updated,rel,"exec")
        changes.append((target,raw,updated))
    target=ROOT/"studio/speech.py"
    raw=target.read_bytes()
    if b"verified26.py" not in raw:
        check="""    import os, runpy
    from pathlib import Path
    base=Path(os.environ.get("STORY_SPINDLE_DESIGNER",Path(__file__).resolve().parents[2]/"Voice Plugin for Google Chrome"))
    verify=runpy.run_path(str(base/"native"/"verified26.py"))["verify"]
    if voice not in verify(Path.cwd())["voices"]:
        raise ValueError("Only registered stock voices can be used.")
"""
        if b'    model = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")' not in raw:
            raise RuntimeError("Check the local speech driver before updating.")
        if b"\r\n" in raw: check=check.replace("\n","\r\n")
        updated=upgrade_dialogue.once(raw.decode("utf8"),"    model = Kokoro(",check+"    model = Kokoro(")
        compile(updated,str(target),"exec")
        changes.append((target,raw,updated))
    module=ROOT/"studio/voice_transfer.py"
    bridge=upgrade_dialogue.bridge()
    compile(bridge,str(module),"exec")
    if not module.exists():
        changes.insert(0,(module,None,bridge))
    elif module.read_text("utf8")!=bridge:
        raw=module.read_bytes()
        try:
            upgrade_dialogue.compatible(module.read_text("utf8"),"a42821d8f7627480a8dddf1b2ae939d1fcbb8a7d61d083f613d8d12b9ac7a60e")
        except RuntimeError:
            try:
                upgrade_dialogue.compatible(module.read_text("utf8"),"d6256096747fbf4586fe91d9241d8179b5562c30802f90a8a6de1a0f3bb03c37")
            except RuntimeError:
                try:
                    upgrade_dialogue.compatible(module.read_text("utf8"),"5e1e71293874499f513e931e9bd5ac39b0ed13073df16acd19ef6539e179087d")
                except RuntimeError:
                    upgrade_dialogue.compatible(module.read_text("utf8"),"74137504c5e7e6f5c89ace0fe79192ecf98b789f39250d6b55f6662ae083e1e4")
        changes.insert(0,(module,raw,bridge.replace("\n","\r\n") if b"\r\n" in raw else bridge))
    for target,raw,updated in changes:
        if (target.read_bytes() if target.exists() else None)!=raw: raise RuntimeError("File changed during update")
    for target,raw,updated in changes:
        if not args.check: target.write_bytes(updated.encode("utf8"))
        print("Checked" if args.check else "Updated", target.name)
