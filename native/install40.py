"""Explicit, one-time Windows installation. No downloads during synthesis."""
from pathlib import Path
import hashlib
import subprocess
import sys
import tempfile
from library40 import ROOT, registry, files, inspect_voice

def install():
    source = registry()
    if ROOT.exists():
        for key in source["voices"]:
            inspect_voice(key, force=True)
        print("Verified existing Story Spindle 4.0 installation.")
        return
    with tempfile.TemporaryDirectory(dir=ROOT.parent, prefix="install-spindle40-") as tmp:
        stage = Path(tmp) / "spindle40"
        stage.mkdir()
        subprocess.run([sys.executable, "-B", "-m", "pip", "--isolated", "install",
            "--disable-pip-version-check", "--target", str(stage / "runtime"),
            "--no-compile", "--no-deps", "--only-binary=:all:", "--require-hashes",
            "-r", str(Path(__file__).with_name("piper40-requirements.txt"))], check=True)
        for voice in source["voices"]:
            base = f'{source["repository"]}/resolve/{source["revision"]}/en/en_US/{voice}/medium/'
            for file, expected in files(voice, stage):
                file.parent.mkdir(exist_ok=True)
                print("Fetching", file.name, flush=True)
                subprocess.run(["curl.exe", "-q", "-fsSL", "--proto", "=https", "--proto-redir", "=https",
                    "--max-time", "180", "--retry", "2", "--max-filesize", "64000000",
                    "--output", str(file), base + file.name], check=True)
                if hashlib.sha256(file.read_bytes()).hexdigest() != expected:
                    raise ValueError("Official file did not match the registry. Installation stopped.")
        subprocess.run([sys.executable, "-B", "-c", "from piper_tts import PiperVoice"],
                       cwd=stage / "runtime", check=True)
        print("All six voice files verified.")
        return stage.rename(ROOT)

if __name__ == "__main__":
    install()
