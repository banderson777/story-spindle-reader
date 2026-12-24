"""No model is loaded. Tamper tests use disposable stand-ins only."""
import sys, hashlib, tempfile, json
from pathlib import Path
from unittest.mock import patch

base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/"native"))
import verified26 as policy

def denied(fn,*args):
    try:fn(*args)
    except ValueError:return
    raise AssertionError("Expected rejection")

source=policy.registry()
assert source["voices"]==json.loads((base/"extension/voice-data.json").read_text("utf8"))["standard"]
assert len(source["voices"])==28
assert [s["id"] for s in source["sources"] if s["use"] in ("strict","licensed")]==["formant26","kokoro1"]
for key in ("credits","mit","apache"):
    assert source[key] in (base/"docs/kokoro-credits.md").read_text("utf8")
with tempfile.TemporaryDirectory() as d:
    root=Path(d)
    changed=root/"register.js"
    changed.write_bytes(policy.REGISTER.read_bytes()+b" ")
    with patch.object(policy,"REGISTER",changed):denied(policy.registry)
    source["checksums"]={k:hashlib.sha256(k.encode()).hexdigest() for k in source["checksums"]}
    with patch.object(policy,"registry",return_value=source),patch.object(policy,"ROOT",root):
        denied(policy.verify)
        for name in source["checksums"]:(root/name).write_bytes(name.encode())
        called=[]
        def speak(*args):called.append(args)
        req=dict(op="vd.performance",action="licensed26",operation="speak",voice="bm_george",text="Hello.",speed=1,approved=True)
        for update in (dict(approved=False),dict(approved=1),dict(voice="custom-1"),dict(reference="anything"),dict(text=" "),
                       dict(speed=True),dict(speed=2),dict(operation="clone"),dict(text="a"*321)):
            denied(policy.handle,{**req,**update},speak)
        assert not called
        policy.handle(req,speak)
        assert called==[("Hello.","bm_george",1)]
        assert "SIWIS" in policy.notice(["bm_george"])
        for name in source["checksums"]:
            (root/name).write_bytes(b"changed")
            denied(policy.handle,req,speak)
            denied(policy.notice,["bm_george"])
            (root/name).write_bytes(name.encode())
        assert len(called)==1
print("Register pin, stock list, credits, consent, inputs, changed model and changed voice bundle passed.")
