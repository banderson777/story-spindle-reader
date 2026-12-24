"""Same-seed, held-out sentences from two bundled synthetic UK speakers."""
import os,sys,tempfile,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/"native"))
out=root/".test-output"/"clone_bench"
out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as home:
    os.environ["STORY_READER_HOME"]=home
    from production import Production,convert
    import quality
    transcript="The rain had stopped. I could see the little red boat at the far end of the harbour."
    text="We reached the station just before the last train left for London."
    runs=[]
    prod=Production(None)
    try:
        for speaker in ("bm_george","bf_isabella"):
            reference=root/"native"/"collection"/(speaker+".wav")
            for mode in ("classic","advanced","guided"):
                target=out/f"{speaker}-{mode}.wav"
                path=prod.perform(text,"",17083,reference,advanced=mode!="classic",
                                  prompt=reference if mode=="guided" else None,transcript=transcript)
                convert(path,target,"-c:a","pcm_s16le")
                runs.append((speaker,mode,target,reference))
                print(speaker,mode,target.stat().st_size,flush=True)
    finally:prod.close()
    results=[]
    for speaker,mode,target,reference in runs:
        report=quality.monitor(target,text,reference)
        print(speaker,mode,report,flush=True)
        results.append(dict(speaker=speaker,mode=mode,report=report))
    (out/"results.json").write_text(json.dumps(results),"utf8")
