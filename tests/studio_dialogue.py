"""Build disposable, synthetic Studio test voices. Run through studio_dialogue.cjs."""
from pathlib import Path
import os
import sys
import json

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "native"))
home = Path(os.environ["STORY_READER_HOME"]).resolve()
assert home.parent == root / ".test-output" / "dialogue" and not (home / "Voices").exists()
import designer as d
import production
import accents
import studio_dialogue as bridge

prod = production.Production(None)
def call(op, **fields):
    return prod.handle({"op": "vd." + op, **fields})

try:
    profile = dict(name="West coast", region="Ireland", format=accents.FORMAT, primary="Irish",
                   values=dict(dict.fromkeys(accents.KEYS, 50), strength=100), phones={"start":"aɹ","goat":"oː"})
    accent = call("accent", action="save", profile=profile)
    transfer = dict(first=profile, second=None, mix=0, only=True, engine="regional", **dict.fromkeys(accents.AMOUNTS,100))
    settings = dict(preset="Neutral", gender="Unspecified", accent="Unspecified", strength="Natural",
                    notes="Private notes", values={k:50 for k,*_ in d.TRAITS}, text="The boat was by the old bridge.",
                    transform=dict(amount=100,identity=90,preserveAccent=100,freedom=80,ageEnabled=False),
                    transfer=transfer)
    ids = {"accent":accent["id"]}
    for key in ["bm_george","maeve"]:
        ref = call("collect",key=key,name=key)
        ids["plain"]=ref["id"]
        take = call("render",profile=settings,reference=ref["id"],count=1)["takes"][0]
        ids[key] = call("save",id=take["id"],name="Regional "+key)["id"]
        saved = bridge.pack(ids[key])
        assert "Private notes" not in json.dumps(saved["recipe"])
        assert settings["text"] not in json.dumps(saved["recipe"])
        assert ("tone" in saved["recipe"]["target"]) == (key=="maeve")
    (home/"fixtures.json").write_text(json.dumps(ids))
    print("Prepared Kokoro and OpenVoice casts.")
finally:
    prod.close()
