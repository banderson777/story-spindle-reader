"""Checked v1.7 hooks for the existing Studio dialogue queue."""
from pathlib import Path
from upgrade_dialogue import once

MARKER="Voice Designer 1.7 performance editor"


def apply(rel,text):
    if MARKER in text:return text
    if rel=="studio/server.py":
        text=once(text,'"/voice-data.json", "/accents.js"}','"/voice-data.json", "/accents.js", "/performance.js", "/performance.css"}  # '+MARKER)
        text=once(text,'"vd.sample", "vd.collect", "vd.accent"):', '"vd.sample", "vd.collect", "vd.accent", "vd.performance"):')
        text=once(text,'                            output, duration = voice_transfer.synthesize_regional(job, Path(folder), reference)',
                  '''                            output, duration = voice_transfer.synthesize_regional(job, Path(folder), reference)
                        elif job["payload"].get("acting"):
                            output, duration = voice_transfer.synthesize_directed(job, Path(folder), reference)''')
        return once(text,'                voice_transfer.attach(self, job, assets)',
                    '''                voice_transfer.attach(self, job, assets)
            if job.get("acting_result") or job.get("regional_result"):
                acting = job.get("acting_result") or {}
                job["sample"].update(performance_style=acting.get("style"), voice_report=acting.get("summary"))''')
    if rel=="web/audio.js":
        text=once(text,'        ${regionalPanel(voice, actor, speakers, regional)}',
                  '''        ${regionalPanel(voice, actor, speakers, regional)}
        <spindle-performance></spindle-performance>''')
        text=once(text,'  if (field.form?.id !== "sample-form") return;', '''  if (field.form?.id !== "sample-form" || field.closest("spindle-performance")) return;
  if (field.name === "voice" || field.name === "character" || field.name === "regional_voice") delete audioDraft.performance;''')
        text=once(text,'      ${sample.changes ?', '''      ${sample.performance_style ? `<p class="hint">Performance · ${esc(sample.performance_style)}</p>` : ""}
      ${sample.voice_report ? `<details><summary>Voice Quality Monitor</summary><p>${esc(sample.voice_report)}</p></details>` : ""}
      ${sample.changes ?''')
        return text+Path(__file__).with_name("performance_panel.js").read_text("utf8")
    return text
