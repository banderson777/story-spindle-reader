"""Install the two pinned UK stock packages only. Never overwrite existing assets."""
from contextlib import nullcontext
from pathlib import Path
import subprocess
import tempfile
import rights41 as rights
import install40

def install():
    rights.check_local()
    install40.install()
    reg=rights.registry()
    root=rights.ROOT
    root.mkdir(exist_ok=True)
    target=root/"models"
    with (nullcontext() if target.exists() else tempfile.TemporaryDirectory(dir=root,prefix="stage-")) as tmp:
        stage=target if tmp is None else Path(tmp)/"models"
        for key in ("northern","southern"):
            base=f'{reg["publisher"]}/resolve/{reg["revision"]}/en/en_GB/{reg[key]["package"]}/medium/'
            for path,expected in rights.package(key,stage):
                if stage!=target:
                    path.parent.mkdir(exist_ok=True,parents=True)
                    subprocess.run(["curl.exe","-q","-fsSL","--proto","=https","--proto-redir","=https",
                                    "--max-time","180","--retry","2","--max-filesize","80000000",
                                    "--output",str(path),base+path.name],check=True)
                if not path.is_file() or rights.digest(path)!=expected:
                    raise ValueError("Unexpected British library contents. Review the installation.")
            print("Verified",key)
        if stage!=target:
            stage.rename(target)
    print("Private stock voices installed. No commercial permissions granted.")

if __name__=="__main__":
    install()
