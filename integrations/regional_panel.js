
// Voice Designer 1.6 regional dialogue
let studioAccents = [];

function clearRegionalDraft() {
  for (const key of ["regional_voice", "regional_accent", "regional_amount", "regional_timing", "regional_quality"]) delete audioDraft[key];
}

function regionalPanel(voice, actor, speakers, active) {
  if (voice === "design") return "";
  const saved = voice === "regional";
  const selected = audioDraft.regional_voice || actor?.voice;
  const speaker = speakers.find(a => a.id === selected) || speakers[0];
  const choices = studioAccents.map(a => [a.id, a.label]);
  const current = audioDraft.regional_accent || "";
  if (current && !choices.some(([id]) => id === current)) choices.unshift([current, "Unavailable · choose another accent"]);
  return `<div class="field-block">
    <div class="actions"><strong>Regional pronunciation</strong>
      <button class="secondary" type="button" id="vd-accents">${studioAccents.length ? "Refresh accents" : "Load accents"}</button></div>
    ${saved ? `<label>Project voice<select name="regional_voice" required>${options(speakers.map(a =>
      [a.id, a.name+" · "+a.id.slice(-5)]), speaker?.id)}</select></label>` : ""}
    ${choices.length ? `<label>English pronunciation<select name="regional_accent">${options(choices, current,
      saved ? "Saved map · "+speaker?.regional : "Original pronunciation")}</select></label>` : ""}
    ${active ? `<label>Voice quality<select name="regional_quality">${options([
          ...(saved ? [["saved","Use saved quality"]] : []),["original","Original"],["fidelity","High Fidelity"],
          ["character","Character"]], audioDraft.regional_quality || (saved ? "saved" : "fidelity"))}</select></label>
      <p class="hint">Original bypasses accent and effects. High Fidelity softens vowel changes. Character applies the full map.</p>
      <div class="fields two">
        <label>Accent amount (%)<input type="number" name="regional_amount" min="0" max="100" step="1" required value="${esc(audioDraft.regional_amount ?? 100)}"></label>
        <label>Timing<select name="regional_timing">${options([["saved", saved ? "Saved settings" : "Profile timing"],
          ["only","Pronunciation only"],["full","Include rhythm"]], audioDraft.regional_timing || "saved")}</select></label></div>
      <p class="hint">${saved ? "Using "+esc(speaker?.regional)+(current ? " with a line-specific accent." : ".") : "Using a local accent map."}
      Amount scales the saved strength. English speech sounds and timing replace written acting cues for this line.</p>` :
      '<p class="hint">Apply a local accent to the selected speaker, or load a Regional take from Shared voices.</p>'}
  </div>`;
}

document.addEventListener("click", event => {
  if (event.target.closest("button")?.id !== "vd-accents") return;
  run(async () => {
    const {items, guides} = await api("/api/voice-designer", "POST", {op:"vd.accent", action:"list"});
    studioAccents = items.filter(({profile}) => guides.includes(profile.primary) || Object.keys(profile.phones || {}).length)
      .map(({id,profile}) => ({id,label:profile.name+" · "+profile.region+" · "+id.slice(-4)}));
    render();
    if (!studioAccents.length) announce("Save an English accent or edit its sound map in Voice Designer first.");
  });
});

async function importRegionalVoice(identifier, actor) {
  await saveProject();
  const item = await api("/api/regional-voice", "POST", {id:identifier, project:projectId});
  if (actor) {
    actor.voice = item.id;
    markDirty();
    await saveProject();
  }
  clearRegionalDraft();
  audioDraft.voice = "regional";
  audioDraft.regional_voice = item.id;
  delete audioDraft.speed;
  await refresh();
  render();
  announce(actor ? "Regional voice assigned to "+actor.name+"." : "Regional voice added to this film and selected for dialogue.");
}
