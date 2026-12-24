"""Upgrade Studio without replacing unrelated project features."""
from upgrade_dialogue import once

MARKER="Voice Designer 1.8 advanced cloning"


def apply(rel,text):
    if rel!="web/audio.js" or MARKER in text:return text
    text=once(text,'(v.regional ? " · Regional" : "")',
              '(v.regional ? " · Regional" : v.advanced && v.editable ? " · Advanced" : "")')
    text=once(text,'''        const regional = voices.find(v => v.id === select.value)?.regional;
        select.dataset.regional = String(!!regional);
        info.textContent = regional ?''','''        // '''+MARKER+'''
        const chosen = voices.find(v => v.id === select.value);
        const regional = chosen?.regional, advanced = !regional && chosen?.advanced && chosen.editable;
        select.dataset.regional = String(!!regional || !!advanced);
        info.textContent = advanced ? "Casting links this voice to the local Designer library and keeps a copy of the audition." : regional ?''')
    text=once(text,'  audioDraft.voice = "regional";\n  audioDraft.regional_voice = item.id;',
              '''  if (item.advanced) {
    audioDraft.voice = actor ? "clone" : "";
    audioDraft.clone_source = "advanced";
  } else {
    audioDraft.voice = "regional";
    audioDraft.regional_voice = item.id;
  }''')
    text=once(text,'  announce(actor ? "Regional voice assigned',
              '''  if (item.advanced) return announce(actor ? "Advanced clone assigned to "+actor.name+"." : "Advanced clone added to the media library.");
  announce(actor ? "Regional voice assigned''')
    text=once(text,'        ${regionalPanel(voice, actor, speakers, regional)}',
              '''        ${regionalPanel(voice, actor, speakers, regional)}
        ${voice === "clone" && !regional && asset(actor?.voice)?.advanced ?
          `<label>Clone source<select name="clone_source">${options([["advanced","Advanced · local originals"],["saved","Saved audio · project copy"]], audioDraft.clone_source || "advanced")}</select></label>` : ""}''')
    return once(text,'["AI voice", sample.voice, sample.audition','[sample.advanced ? "Advanced clone" : "AI voice", sample.voice, sample.audition')
