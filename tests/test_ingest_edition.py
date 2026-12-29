"""Use only a disposable archive and a copy of the public schema example."""
from datetime import date, timedelta
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'scripts'))
import ingest_edition as ingest
import publish_briefing as pub


class ImportTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name).resolve()
        self.archive = self.root/pub.ARCHIVE
        self.archive.parent.mkdir(parents=True)
        template = pub._read(pub.ROOT/pub.ARCHIVE)[0]
        today = date.fromisoformat(template['date']) + timedelta(days=1)
        self.day = str(today)
        self.issue = dict(template, date=self.day)
        self.name = f'scripts/editions/{self.day}.json'
        self.source = self.root/self.name
        self.source.parent.mkdir()
        self.source.write_text(json.dumps(self.issue))
        self.archive.write_text(json.dumps([template]))
        self.previous = self.archive.read_bytes()

    def run_import(self, name=None):
        return ingest.import_one(self.root, name or self.name, self.day)

    def test_single_addition_and_exact_replay(self):
        self.assertEqual(self.run_import(), 'imported')
        self.assertEqual(pub._read(self.archive), [self.issue]+json.loads(self.previous))
        saved = self.archive.read_bytes()
        self.assertEqual(self.run_import(), 'exists')
        self.source.write_text(json.dumps(dict(self.issue, highlights=['不同的公开摘要'])))
        with self.assertRaisesRegex(pub.Refused, 'edition_conflict'):
            self.run_import()
        self.assertEqual(self.archive.read_bytes(), saved)

    def test_fields_and_contents_checked_before_writing(self):
        for data in [self.previous.decode(), json.dumps(dict(self.issue, date='2024-06-01')),
                     json.dumps(dict(self.issue, highlights=['私人周档'])),
                     json.dumps(self.issue)[:-1]+',"date":"'+self.day+'"}',
                     ' '*131073+json.dumps(self.issue)]:
            self.source.write_text(data)
            with self.assertRaises((pub.Refused, ValueError, TypeError)):
                self.run_import()
            self.assertEqual(self.archive.read_bytes(), self.previous)

    def test_wrong_filename_symlinks_and_other_paths_rejected(self):
        for name in (pub.ARCHIVE, 'scripts/editions/2000-01-01.json',
                     '../'+self.name, str(self.source), self.name+'\nextra'):
            with self.assertRaises(pub.Refused):
                self.run_import(name)
        self.source.unlink()
        self.source.symlink_to(self.archive)
        with self.assertRaises(pub.Refused):
            self.run_import()
        self.assertEqual(self.archive.read_bytes(), self.previous)
