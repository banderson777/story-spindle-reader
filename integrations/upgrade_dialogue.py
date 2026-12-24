"""Small, checked upgrades to Studio's existing Designer hooks."""
from pathlib import Path
import hashlib

MARKER = "Voice Designer 1.5 regional dialogue"


def compatible(text,expected):
    if hashlib.sha256(text.strip().encode()).hexdigest()!=expected:
        raise RuntimeError("Studio's previous Designer integration has local edits. Review before updating.")


def quality(text):
    if "// Voice Designer 1.6 regional dialogue" in text:return text
    head,marker,tail=text.partition("// "+MARKER)
    if marker:
        compatible(marker+tail,"40a1b752b78066e2f060fdb5006787dc18a4cded9071be177b71a4d2c35b0c22")
        text=head+Path(__file__).with_name("regional_panel.js").read_text("utf8")
    return once(text,'sample.regional_engine, sample.speed + "×"',
                '({original:"Original", fidelity:"High Fidelity", character:"Character"})[sample.regional_quality], sample.regional_engine, sample.speed + "×"')


def once(text, old, new):
    if text.count(old) != 1:
        raise RuntimeError("Unexpected Studio file. Missing unique hook: " + old[:90])
    return text.replace(old, new, 1)


def server(text):
    text = once(text, 'from . import leonardo', 'from . import leonardo\nfrom . import voice_transfer  # '+MARKER)
    text = once(text, 'key not in ("jobs", "workflows")', 'key not in ("jobs", "workflows", "regional_voices")')
    text = once(text, '        name = sample["lane"]', '''        voice_transfer.prepare(self.state, project, sample, payload, data)
        name = sample["lane"]''')
    text = once(text, '                        output, duration = synthesize(job["sample"], Path(folder), self.media / filename if filename else None)',
                '''                        reference = self.media / filename if filename else None
                        if job["sample"].get("regional"):
                            output, duration = voice_transfer.synthesize_regional(job, Path(folder), reference)
                        else:
                            output, duration = synthesize(job["sample"], Path(folder), reference)''')
    text = once(text, '            self.change_job(job["id"], status="complete", outputs=[asset["id"] for asset in assets],',
                '''            if job.get("regional_result"):
                voice_transfer.attach(self, job, assets)
                find(self.state["jobs"], job["id"], "Job")["sample"] = job["sample"]
            self.change_job(job["id"], status="complete", outputs=[asset["id"] for asset in assets],''')
    text = once(text, '        self.state["jobs"] = revised_jobs', '''        self.state["jobs"] = revised_jobs
        saved_voice = self.state.get("regional_voices", {}).pop(identifier, None)''')
    text = once(text, '            project.update(previous)\n            self.state["jobs"] = jobs',
                '''            project.update(previous)
            if saved_voice is not None:
                self.state["regional_voices"][identifier] = saved_voice
            self.state["jobs"] = jobs''')
    anchor = '            elif self.command == "POST" and url.path == "/api/voice-designer":'
    return once(text, anchor, '''            elif self.command == "POST" and url.path == "/api/regional-voice":
                self.reply(voice_transfer.import_voice(self.studio, self.body(), find), 201)
''' + anchor)


def samples(text):
    text = once(text, '        if voice in ("clone", "design"):', '''        if voice == "regional" or data.get("regional_accent"):
            # Voice Designer 1.5 regional dialogue
            if len(sample["text"]) > 500:
                raise StudioError("Split Regional dialogue into lines of up to 500 characters.")
            if voice == "clone":
                if not actor or not actor.get("voice"):
                    raise StudioError("Choose a character with a voice recording.")
                sample["reference"] = actor["voice"]
            elif voice != "regional" and voice not in available_voices():
                raise StudioError("Choose a saved Regional voice, a recording or a Kokoro speaker.")
        elif voice in ("clone", "design"):''')
    text = once(text, '    if rendered != raw:', '''    return finish_speech(sample, work, rendered)


def finish_speech(sample, work, rendered):
    raw = work / "speech.wav"
    if rendered != raw and sample["speed"] == 1:
        raw = rendered
    if rendered != raw:''')
    return text


def bridge():
    return Path(__file__).with_name("voice_transfer.py").read_text("utf8")


def sound(text):
    text = once(text, '  const voice = audioDraft.voice || defaultVoice;', '''  const speakers = project().assets.filter(a => a.kind === "audio" && a.regional &&
    (!a.job || a.id === actor?.voice || a.id === audioDraft.regional_voice));
  if (asset(actor?.voice)?.regional) defaultVoice = "regional";
  const voice = audioDraft.voice === "regional" && !speakers.length ? defaultVoice : audioDraft.voice || defaultVoice;
  const regional = voice === "regional" || Boolean(voice !== "design" && audioDraft.regional_accent);''')
    text = once(text, '  const formats =', '''  if (speakers.length) presets.unshift(["regional", "Regional · project voice"]);
  const formats =''')
    text = once(text, '(directed ? "VOXCPM2 · LOCAL"', '(regional ? "REGIONAL · LOCAL" : directed ? "VOXCPM2 · LOCAL"')
    text = once(text, '        ${voice === "design" ? `<label>Voice audition',
                '''        ${regionalPanel(voice, actor, speakers, regional)}
        ${voice === "design" ? `<label>Voice audition''')
    text = once(text, '        ${directed ? `<p class="hint">', '        ${regional ? "" : directed ? `<p class="hint">')
    text = once(text, 'dialogue && directed ? 500', 'dialogue && (directed || regional) ? 500')
    text = once(text, 'dialogue && (directed ? !state.clone_ready', 'dialogue && !regional && (directed ? !state.clone_ready')
    text = once(text, '  if (key === "character") {', '''  if (key === "character" || key === "voice") clearRegionalDraft();
  if (key === "character") {''')
    text = once(text, '|| key === "voice") render();', '|| key === "voice" || key === "regional_voice" || key === "regional_accent") render();')
    text = once(text, '    const detail = sample.voice ?', '''    const detail = sample.regional ? ["Regional", sample.speaker_name || sample.voice, sample.accent,
      sample.regional_amount + "%", sample.regional_timing === "only" ? "Pronunciation only" : "",
      sample.regional_engine, sample.speed + "×"].filter(Boolean).join(" · ") : sample.voice ?''')
    text = once(text, '      ${job.outputs.map(asset)', '''      ${sample.changes ? `<details><summary>Pronunciation changes</summary><p>${esc(sample.changes.join(" · ") || "No sound substitutions for this line.")}</p></details>` : ""}
      ${job.outputs.map(asset)''')
    text = once(text, 'actor && sample.voice !== "clone"', 'actor && (sample.regional || sample.voice !== "clone")')
    text = once(text, '      delete audioDraft.voice;', '      clearRegionalDraft();\n      delete audioDraft.voice;')
    text = once(text, '      select.innerHTML = options(voices.map(v => [v.id, v.name + " · " + v.id.slice(-5)]), select.value);',
                '''      select.innerHTML = options(voices.map(v => [v.id, v.name + (v.regional ? " · Regional" : "") + " · " + v.id.slice(-5)]), select.value);''')
    text = once(text, '        audio.pause();', '''        const regional = voices.find(v => v.id === select.value)?.regional;
        select.dataset.regional = String(!!regional);
        info.textContent = regional ? "Casting keeps the pronunciation map and local target voice settings in this film." :
          "Casting saves a project copy of the selected take.";
        audio.pause();''')
    text = once(text, '      info.textContent = voices.length ? "Casting saves a project copy of the selected take." :',
                '      if (!voices.length) info.textContent =')
    text = once(text, '    const take = await request({op:"vd.preview",id:select.value});',
                '''    if (action === "vd-cast" && select.dataset.regional === "true") return importRegionalVoice(select.value, actor);
    const take = await request({op:"vd.preview",id:select.value});''')
    text = once(text, '      audioDraft.voice = "clone";', '      clearRegionalDraft();\n      audioDraft.voice = "clone";')
    return quality(text) + Path(__file__).with_name("regional_panel.js").read_text("utf8")


def app(text):
    return once(text, 'for (const field of ["seconds", "speed", "seed", "audition"]) {',
                '// '+MARKER+'\n      for (const field of ["seconds", "speed", "seed", "audition", "regional_amount"]) {')
