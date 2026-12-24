"""Protocol and WAV verification with the actual Windows launcher and Kokoro."""
import base64
import importlib.util
import io
import json
import subprocess
import wave
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "native"
spec = importlib.util.spec_from_file_location("reader", root / "reader.py")
reader = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reader)


def exchange(process, text, voice, speed=1):
    reader.send(process.stdin, {"text":text, "voice":voice, "speed":speed})
    packets = []
    while True:
        packet = read_audio(process.stdout)
        if "error" in packet:
            return packet["error"]
        packets.append(base64.b64decode(packet["pcm"], validate=True))
        if packet["end"]:
            break
    with wave.open(io.BytesIO(b"".join(packets)), "rb") as f:
        assert f.getframerate() == 24000 and f.getsampwidth() == 2 and f.getnchannels() == 1
        assert f.getnframes() > 2400 and any(f.readframes(f.getnframes()))
    return len(packets)


def read_audio(stream):
    header = stream.read(4)
    assert len(header) == 4, "No reply received"
    length, = reader.HEADER.unpack(header)
    assert 0 < length < 1024 * 1024
    return json.loads(stream.read(length))


with subprocess.Popen([str(root / "reader.cmd"),reader.ORIGIN],stdin=subprocess.PIPE,stdout=subprocess.PIPE) as process:
    try:
        for text, voice, speed in [("a"*321,"bf_emma",1),("hello","unknown",1),("hello","bm_lewis",3)]:
            assert "Invalid" in exchange(process,text,voice,speed)
        sample = "The early train to London stopped at a small village, while the afternoon train raced straight through. "
        assert exchange(process,sample*2,"bf_emma",0.7) > 1
        for voice in reader.VOICES:
            assert exchange(process,"A story begins.",voice,1.2) >= 1
        assert len(set(reader.VOICES))==28
        print("Real WAV audio, all 28 English voices, speed, multipart audio and invalid requests passed.")
    finally:
        process.stdin.close()
        process.wait(timeout=15)
