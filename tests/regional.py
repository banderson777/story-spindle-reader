"""Real model regression checks in an isolated library. No network or GPU required."""
import json
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
with tempfile.TemporaryDirectory() as home:
    os.environ["STORY_READER_HOME"]=home
    import accents as a
    import designer as d
    import regional as r
    import production
    import numpy as np
    prod=production.Production(None)
    def call(op,**args):return prod.handle({"op":"vd."+op,**args})
    def reject(fn):
        try:fn()
        except ValueError:return
        raise AssertionError("Invalid input accepted")
    try:
        choices=r.CHOICES
        assert len(choices)==21
        assert all(r.tokenizer().known(s)==s for v in choices.values() for s in v)
        p=dict(format=a.FORMAT,name="Western",region="Ireland",primary="Irish",
               values=dict(dict.fromkeys(a.KEYS,50),strength=100),phones={"goat":"oː","start":"aɹ"})
        for bad in (None,[],{"start":"../outside"},{"lot":"a sentence"},{"bad":"ʌ"}):
            reject(lambda:a.profile(dict(p,phones=bad)))
        transfer=dict(first=p,second=None,mix=0,only=True,engine="regional",**dict.fromkeys(a.AMOUNTS,100))
        reject(lambda:a.transfer(dict(transfer,engine="remote")))
        t=dict(amount=100,identity=85,preserveAccent=100,freedom=80,ageEnabled=False)
        text="At half past four, we parked the car beside the old stone bridge."
        config=d.profile(dict(preset="Neutral",gender="Unspecified",accent="Unspecified",strength="Natural",
                        text=text,notes="",values={k:50 for k,*_ in d.TRAITS},transform=t,transfer=transfer))
        gb=r.pronounce(text,{},True)[0]
        phones,changes=r.pronounce(text,config,True)
        assert "aɹ" in phones and "oː" in phones and len(changes)>=4
        assert r.pronounce(text,dict(config,transfer=dict(transfer,power=0)),True)==(gb,[])
        assert r.pronounce(text,dict(config,transfer=dict(transfer,pronunciation=0)),True)==(gb,[])
        blended=dict(config,transfer=dict(transfer,second=dict(p,phones={},primary="Australian"),mix=100))
        assert "ɐʊ" in r.pronounce(text,blended,True)[0]
        reject(lambda:r.pronounce(text,dict(config,dialect=dict(language="French")),True))
        assert r.learn([(r.samples(d.COLLECTION/"maeve.wav"),"Six cats.")])["matched"]==0
        # Supply a transcript and a British vowel cue, then carry the learned
        # change into another speaker's American pronunciation on unseen text.
        practice="After the bath, the last glass fell on the path. We asked for a dance."
        practice_config=dict(config,transfer=dict(transfer,first=dict(p,primary="British English",phones={})))
        sound=r.synth().create(r.pronounce(practice,practice_config,False)[0],voice="bm_george",is_phonemes=True)[0]
        evidence=r.learn([(sound,practice)])
        assert evidence["rules"].get("bath")=="ɑː",evidence
        learned=dict(p,primary="Unspecified",phones=evidence["rules"])
        applied=dict(config,transfer=dict(transfer,first=learned))
        assert "ɑː" in r.pronounce("The class arrived.",applied,False)[0]
        print("Repeated BATH pronunciation learned and applied to a different word.",flush=True)
        v=call("collect",key="bm_george",name="George")
        before=(d.LIBRARY/(v["id"]+".wav")).read_bytes()
        with patch.object(prod,"perform",side_effect=AssertionError("Unexpected prompt fallback")):
            batch=call("render",reference=v["id"],profile=config,compare=True,count=1)
            base=call("preview",id=batch["baseline"]["id"],draft=True)
            after=call("preview",id=batch["takes"][0]["id"],draft=True)
            assert base!=after and batch["regional"]["phones"]==phones
            saved=call("save",id=batch["takes"][0]["id"],name="Irish George")
            assert call("load",id=saved["id"])["profile"]==config
            prod.handle(dict(op="voices"))
            line="The farmer drove home on a lonely road."
            req=dict(op="render",voice="custom-"+saved["id"],engine="vox",text=line,speed=1)
            with patch.object(r,"process",wraps=r.process) as real:
                output=prod.handle(req)
                assert output[:4]==b"RIFF" and output!=after
                assert prod.handle(req)==output and real.call_count==1
                assert real.call_args.args[2]==line and real.call_args.args[4].stem==v["id"]
                print("Held-out Reader line",r.pronounce(line,config,True),flush=True)
            assert before==(d.LIBRARY/(v["id"]+".wav")).read_bytes()
            assert not a.ROOT.exists()
            print("Regional paired rendering, held-out Reader speech, caching, isolation and validation passed.",flush=True)
        target=r.samples(root/"docs/gentle-storyteller.wav")
        wav=r.synth().create(phones,voice="am_michael",is_phonemes=True)[0]
        rendered=r.convert_voice(wav,target,27)
        def emb(y):return r.embedding(r.spectrum(y)).ravel()
        def sim(s,t):return round(float(s@t/(np.linalg.norm(s)*np.linalg.norm(t))),3)
        original=sim(emb(wav),emb(target));converted=sim(emb(rendered),emb(target))
        print("OpenVoice reference embedding similarity before and after conversion",original,converted)
        assert converted>original and np.isfinite(rendered).all()
    finally:prod.close()
