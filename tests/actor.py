import os,sys,tempfile,json
from pathlib import Path
sys.path.insert(0,str(Path("native").resolve()))
from unittest.mock import patch
with tempfile.TemporaryDirectory() as folder:
    os.environ.update(STORY_READER_HOME=folder,STORY_SPINDLE_DATA=folder)
    from production import Production
    import actor
    p=Production(None)
    rows=[[0,"D","Did you tell him?","Mara","whispered"],[1,"N","Mara whispered.","",""],[2,"D","I gave you my word.","Ellis",""],[3,"D","Then why is he here?","",""]]
    def scene(ai):return p.handle(dict(op="vd.performance",action="scene",rows=rows,ai=ai,known=[["Mara",[],"Worried"],["Ellis",[],"A reluctant ally"]]))
    try:
        r=scene(False)
        assert r["cues"][0]["performance"]["mix"]["whisper"] and not r["cues"][1]["performance"]["mix"]
        assert r["cues"][3]["review"]
        with patch("director.direct",side_effect=ValueError()),patch("director.unload"):
            assert scene(True)["notice"]
        with patch("director.direct",return_value=dict(cast=[],cues=[dict(index=0,speaker="Wrong",beat=-9,
                surface=rows[0][2],direction="Hushed",underlying="fear",restraint=900),dict(index=100,speaker="X")])),patch("director.unload"):
            r=scene(True)
            assert r["cues"][0]["speaker"]=="Mara" and r["cues"][0]["beat"]>=50
            assert r["cues"][0]["mind"]["surface"]=="Hushed"
            assert r["cues"][0]["mind"]["restraint"]==50
            assert r["cues"][0]["mind"]["underlying"]=="fear"
        partial=dict(cast=[],cues=[dict(index=j) for j in (0,1,3)])
        repair=dict(cast=[],cues=[dict(index=0,intent="Reassure Mara",speaker="Other")])
        with patch("director.direct",side_effect=[partial,repair]) as direct,patch("director.unload"):
            r=scene(True)
            assert not r["notice"] and direct.call_count==2
            assert r["cues"][2]["intent"]=="Reassure Mara" and r["cues"][2]["speaker"]=="Ellis"
            assert direct.call_args.args[0]==[[0,*rows[2][1:]]]
            assert direct.call_args.kwargs["following"]==[rows[3][2]]
        with patch("director.direct",return_value=dict(cast=[],cues=[dict(index=0)])),patch("director.unload") as unload:
            p.standard=lambda *args:None
            scene(True)
            scene(True)
            assert p.analysing and p.gpu and not unload.called
            p.handle(dict(op="release"))
            assert not p.analysing and not p.gpu and unload.call_count==1
            p.standard=None
        if "--real" in sys.argv:
            r=scene(True)
            print(r["method"],r["notice"],[(c["speaker"],c["listener"],c["intent"],c["beat"],c["performance"]["mix"]) for c in r["cues"]])
            assert r["method"]=="Gemma" and len(r["cues"])==4
        print("Speaker constraints, local fallback, delivery tags and metadata validation passed.")
    finally:p.close()
