"""Hardware integration check. Uses only a fictional scene and isolated library."""
from pathlib import Path
import subprocess, os, struct, json, time, base64, wave, io, uuid
out = Path(".test-output").resolve()/("production-"+uuid.uuid4().hex[:6])
out.mkdir(parents=True)
env = dict(os.environ, STORY_READER_EXPORTS=str(out), STORY_READER_HOME=str(out/"Reader"))
start = time.monotonic()
p = subprocess.Popen([str(Path("native/reader.cmd").resolve()),"chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/"],
                     stdin=subprocess.PIPE,stdout=subprocess.PIPE,env=env)
def request(op,**params):
    data=json.dumps(dict(op=op,**params)).encode()
    p.stdin.write(struct.pack("<I",len(data))+data)
    p.stdin.flush()
    audio = bytearray()
    while True:
        n, = struct.unpack("<I",p.stdout.read(4))
        assert 0<n<1024*1024
        reply=json.loads(p.stdout.read(n))
        assert "error" not in reply,reply
        if "pcm" in reply:
            audio.extend(base64.b64decode(reply["pcm"]))
            if not reply["end"]: continue
            with wave.open(io.BytesIO(audio)) as w:
                assert w.getframerate()==24000 and w.getnframes()>2000
            reply=audio
        print(round(time.monotonic()-start,1),op,len(reply),flush=True)
        return reply
try:
    print(out,flush=True)
    request("voices")
    line=dict(voice="bf_emma",text="The old theatre was silent. Then the curtain moved.",hint="British storyteller. Hushed, tense, rising suspense.")
    first=request("render",**line)
    (out/"Emma.wav").write_bytes(first)
    assert first==request("render",**line)
    request("design",hint="British man with a rich baritone voice, warm and thoughtful.")
    voice=request("save",name="Test actor")["id"]
    assert voice in dict(request("voices")["voices"])
    other=dict(voice=voice,text="Is somebody there?",hint="British English. Quiet and anxious.")
    reply=request("render",**other)
    (out/"Actor.wav").write_bytes(reply)
    for fmt in ["wav","mp3"]:
        request("begin")
        request("append",**line)
        request("append",**other)
        path=Path(request("finish",title="Theatre",format=fmt)["path"])
        assert path.stat().st_size>2048
    request("release")
    result=request("direct",rows=[[0,"D","Is somebody there?"],[1,"N","James whispered."]])
    assert result["cues"][0]["speaker"]=="James",result
    request("release")
finally:
    p.stdin.close()
    p.wait(timeout=45)
