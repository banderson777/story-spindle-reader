"""Chrome native messaging host. Only a single short passage is rendered at a time."""
import base64
import io
import json
import os
from pathlib import Path
import struct
import sys
import wave

ROOT = Path(os.environ.get("FRAMEFORGE_AUDIO_ROOT", "H:/Frameforge/audio"))
VOICES = tuple(json.loads((Path(__file__).resolve().parents[1]/"extension/voice-data.json").read_text("utf8"))["standard"])
ORIGIN = "chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/"
HEADER = struct.Struct("<I")
BLOCK = 384 * 1024  # Base64 plus JSON must fit Chrome's 1 MiB reply limit.


def receive(stream):
    header = stream.read(HEADER.size)
    if len(header) != HEADER.size:
        return None
    length, = HEADER.unpack(header)
    if length > 15 * 1024**2:
        return None
    packet = stream.read(length)
    if len(packet) != length:
        return None
    request = json.loads(packet)
    if length > 131072 and (not isinstance(request, dict) or request.get("op") != "vd.ingest"):
        return None
    return request


def send(stream, message):
    data = json.dumps(message, separators=(",", ":")).encode()
    stream.write(HEADER.pack(len(data)))
    stream.write(data)
    stream.flush()


def render(model, text, voice, speed):
    import numpy as np

    samples, rate = model.create(text, voice=voice, speed=speed, lang="en-us" if voice.startswith("a") else "en-gb")
    if not len(samples):
        raise ValueError("No speech")
    audio = io.BytesIO()
    with wave.open(audio, "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", ""))
        wav.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
    return audio.getvalue()


def serve(source, output):
    model = None
    production = None
    writer = None
    def standard(text, voice, speed):
        nonlocal model
        import verified26
        if voice not in verified26.verify(ROOT)["voices"]:
            raise ValueError("Unknown stock voice.")
        if model is None:
            from kokoro_onnx import Kokoro
            model = Kokoro(str(ROOT / "kokoro-v1.0.onnx"), str(ROOT / "voices-v1.0.bin"))
        return render(model, text, voice, speed)

    try:
        while (request := receive(source)) is not None:
            if not isinstance(request, dict):
                return
            try:
                action=request.get("op")
                if request=={"op":"catalogue41"}:
                    import rights41
                    result=rights41.catalogue()
                elif action in ("library40","speak40"):
                    import library40
                    if action=="library40":
                        if set(request)!={"op"}:raise ValueError("Unexpected library fields.")
                        result=library40.status()
                    else:
                        result=library40.render(request)
                elif action=="folder28":
                    import output28
                    result=output28.folder_action(request)
                elif action=="start28":
                    import output28
                    if writer:writer.close()
                    writer=output28.Writer(request)
                    result={"ready":True}
                elif action in ("part28","finish28","cancel28"):
                    if not writer:raise ValueError("Start an export first.")
                    if action=="part28":
                        result=writer.append(request,standard)
                    else:
                        try:result=writer.finish(request) if action=="finish28" else {"cancelled":True}
                        finally:
                            writer.close()
                            writer=None
                elif request.get("op")=="vd.performance" and request.get("action")=="licensed26":
                    import verified26
                    result=verified26.handle(request,standard)
                elif "op" in request:
                    if not production:
                        from production import Production
                        production = Production(standard)
                    result = production.handle(request)
                else:
                    text, voice = request.get("text"), request.get("voice")
                    speed = request.get("speed", 1.0)
                    if (not isinstance(text, str) or not 0 < len(text) <= 320 or not text.strip()
                            or voice not in VOICES or type(speed) not in (int, float) or not 0.7 <= speed <= 1.5):
                        raise ValueError("Invalid text or voice.")
                    result = standard(text,voice,speed)
            except ValueError as exc:
                send(output, {"error":str(exc)[:240]})
                continue
            except Exception as exc:
                send(output, {"error":f"Local operation failed ({type(exc).__name__}). Check the audio environment and retry."})
                continue
            if isinstance(result, bytes):
                for i in range(0, len(result), BLOCK):
                    send(output, {"pcm":base64.b64encode(result[i:i+BLOCK]).decode("ascii"),
                                  "end": i + BLOCK >= len(result)})
            else:
                send(output, result)
    finally:
        if writer:writer.close()
        if production:
            production.close()


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] != ORIGIN:
        sys.exit("Start from Story Spindle Reader in Chrome.")
    # Keep native library output out of the framed message stream.
    output = os.fdopen(os.dup(sys.stdout.fileno()), "wb")
    os.dup2(sys.stderr.fileno(), sys.stdout.fileno())
    try:
        serve(sys.stdin.buffer, output)
    except (BrokenPipeError, EOFError, json.JSONDecodeError):
        pass
