"""Studio regional queue and lifecycle. No running worker or existing project is touched."""
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

root = Path(__file__).resolve().parents[2] / "Local Image and Video Generation"
sys.path.insert(0, str(root))
from studio.server import Studio, StudioError, new_project, uid
from studio.voice_transfer import import_voice, prepare
from studio.server import find


class RegionalQueue(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        work = Path(folder.name)
        self.enterContext(patch.dict(os.environ, {"STORY_READER_HOME": str(work)}))
        with patch("threading.Thread.start"):
            self.studio = Studio(work / "data")
        self.film = self.studio.state["projects"][0]
        self.query = dict(project=self.film["id"], lane="Dialogue", text="A different line.", voice="regional")
        self.recipe = {"target": {"tone": [0.127]}, "profile": {"transfer": {}}}
        with patch("studio.voice_transfer.helper", return_value=dict(label="West", recipe=self.recipe,
                   name="Test", audio="UklGRg==")):
            self.asset = import_voice(self.studio, dict(project=self.film["id"], id=uid()), find)
        self.query.update(regional_voice=self.asset["id"])
        self.accent = uid()
        self.file = work / "Accents" / (self.accent + ".json")
        self.file.parent.mkdir()
        self.file.write_text(json.dumps({"profile":{"format":"Story Spindle Accent 1","name":"Coast"}}))

    def test_invalid_and_cross_project_selections(self):
        other = new_project("Unrelated")
        self.studio.state["projects"].append(other)
        for bad in [dict(project=other["id"]), dict(regional_voice="../outside"),dict(regional_amount=True),
                    dict(regional_amount=110),dict(regional_timing="unknown"),dict(regional_accent="../outside"),
                    dict(regional_quality="fake"),dict(text="a"*501),dict(voice="design",regional_accent=self.accent)]:
            with self.subTest(bad=bad), self.assertRaises(StudioError):
                self.studio.queue_sample({**self.query,**bad})
        self.assertEqual(self.studio.state["jobs"], [])

    def test_queued_snapshot_and_cleanup(self):
        self.studio.queue_sample(dict(self.query,regional_accent=self.accent))
        self.file.write_text("{}")
        job = self.studio.state["jobs"][0]
        self.assertEqual(job["payload"]["regional"]["recipe"]["profile"]["transfer"]["first"]["name"],"Coast")
        self.assertEqual(self.recipe["profile"]["transfer"],{})
        self.assertNotIn("tone",json.dumps(self.studio.view()))
        with self.assertRaises(StudioError):
            self.studio.remove_asset(self.film,self.asset)
        self.studio.change_job(job["id"],status="failed",payload=None)
        with patch.object(self.studio,"save",side_effect=OSError("test")):
            with self.assertRaises(OSError):
                self.studio.remove_asset(self.film,self.asset)
        self.assertIn(self.asset["id"],self.studio.state["regional_voices"])
        self.studio.remove_asset(self.film,self.asset)
        self.assertNotIn(self.asset["id"],self.studio.state["regional_voices"])

    def test_advanced_source_and_project_copy(self):
        saved=uid()
        with patch("studio.voice_transfer.helper", return_value=dict(advanced=True,recipe={"advanced":saved},
                   name="Local",audio="UklGRg==")):
            asset=import_voice(self.studio,dict(project=self.film["id"],id=saved),find)
        self.assertTrue(asset["advanced"])
        self.assertNotIn("regional",asset)
        self.assertNotIn(saved,json.dumps(self.studio.view()))
        for source in ("saved","advanced"):
            sample=dict(lane="Dialogue",voice="clone",reference=asset["id"])
            payload={}
            prepare(self.studio.state,self.film,sample,payload,dict(clone_source=source,voice_monitor="on"))
            self.assertTrue(payload["acting"]["monitor"])
            if source=="saved":
                self.assertNotIn("advanced",payload["acting"])
                self.assertNotIn("advanced",sample)
            else:
                self.assertEqual(payload["acting"]["advanced"],saved)
                self.assertTrue(sample["advanced"])

    def test_unrelated_lane(self):
        self.studio.queue_sample(dict(self.query,lane="Music",seconds=5))
        job = self.studio.state["jobs"][0]
        self.assertNotIn("regional",job["payload"])


if __name__ == "__main__":
    unittest.main()
