"""Local capture provenance. Never accept a client-supplied file or origin tag for cloning."""
import hashlib
import json
import os
from pathlib import Path
import re

LIVE = "live-microphone-2.5"
BLOCK = ("Cloning requires a new live microphone recording of a consenting person present locally. "
         "Internet voices, files, replays and unverified older references are blocked.")


def fingerprint(path):
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 4 * 1024 ** 2:
        raise ValueError(BLOCK)
    return hashlib.sha256(path.read_bytes()).hexdigest()


def captured(path, meta, kind):
    if not (meta.get("kind") == kind and meta.get("origin") == LIVE and
            meta.get("authorized") is True and meta.get("sha256") == fingerprint(path)):
        raise ValueError(BLOCK)


def entry(path):
    side = path.with_suffix(".json")
    if path.is_symlink() or side.is_symlink() or not path.is_file() or not side.is_file():
        raise ValueError(BLOCK)
    item = json.loads(side.read_text("utf8"))
    if not isinstance(item, dict):
        raise ValueError(BLOCK)
    return item


def verify(path, seen=frozenset()):
    """Recheck the family tree, including supporting clips, before synthesis."""
    if path in seen or len(seen) >= 64:
        raise ValueError(BLOCK)
    item = entry(path)
    kind = item.get("kind")
    if kind == "import":
        captured(path, item, kind)
        return
    if kind == "collection":
        key = item.get("collection")
        if not isinstance(key, str) or not re.fullmatch("[A-Za-z0-9_-]+", key):
            raise ValueError(BLOCK)
        if fingerprint(path) != fingerprint(Path(__file__).parent / "collection" / (key+".wav")):
            raise ValueError(BLOCK)
        return
    if kind not in ("take","baseline","design"):
        raise ValueError(BLOCK)
    profile=item.get("profile") or {}
    if not isinstance(profile,dict) or not item.get("sha256") and (not profile or "seed" not in item):
        raise ValueError(BLOCK)
    if item.get("sha256") and fingerprint(path) != item["sha256"]:
        raise ValueError(BLOCK)
    parent = item.get("reference")
    clone = profile.get("clone")
    if clone is not None and (not isinstance(clone,dict) or not isinstance(clone.get("extras",[]),list)):
        raise ValueError(BLOCK)
    if not parent:
        if clone or item.get("family") or profile.get("transform"):
            raise ValueError(BLOCK)
        return
    for key in [parent, *((clone or {}).get("extras", []))]:
        if not isinstance(key,str) or not re.fullmatch("[0-9a-f]{32}",key):
            raise ValueError(BLOCK)
        source = path.with_name(key+".wav")
        if clone:
            captured(source,entry(source),"import")
        else:
            verify(source,seen | {path})


def studio_source(path, library=None):
    """Studio asset names and metadata are untrusted. Require an exact library match."""
    library = library or Path(os.environ.get("STORY_READER_HOME",Path(os.environ["LOCALAPPDATA"])/"StorySpindleReader"))/"Voices"
    wanted = fingerprint(path)
    for candidate in library.glob("*.wav"):
        try:
            if candidate.stat().st_size == path.stat().st_size and fingerprint(candidate) == wanted:
                verify(candidate)
                return candidate
        except (ValueError, OSError, TypeError, AttributeError):
            continue
    raise ValueError(BLOCK)
