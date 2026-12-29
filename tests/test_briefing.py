"""Public edition, date, privacy and link policy. No network."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import tempfile
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import briefing

class EditionTests(unittest.TestCase):
    def setUp(self):
        self.issue=json.loads(briefing.FILE.read_text(encoding='utf-8'))[0]
        self.today=self.issue['date']

    def rejects(self,obj):
        with self.assertRaises(ValueError):
            briefing.validate(obj,self.today)

    def test_market_shape_and_missing_values(self):
        self.assertEqual(briefing.read(self.today)[0], self.issue)
        first=self.issue['markets'][0]
        first[2:]=[None]*5
        briefing.validate(self.issue,self.today)
        first[3]='+1%'
        self.rejects(self.issue)
        self.issue['markets'].pop(0)
        self.rejects(self.issue)

    def test_no_private_or_unstructured_fields(self):
        self.rejects(dict(self.issue, extra='arbitrary'))
        for sample in ['你的持仓', 'libfile_0000', 'raw\nChat', '<script>', 'demo@example.com', 'https://example.com/']:
            self.rejects(dict(self.issue, highlights=[sample]))

    def test_only_public_source_links(self):
        for url in ['https://127.0.0.1/a','http://www.example.org/a','https://user@example.org/',
                    'javascript:alert(1)','https://chatgpt.com/c/example',
                    'https://www.example.org/secret', 'https://example.org/a?token=abc',
                    'https://example.org/a?%74oken=abc']:
            with self.subTest(url=url):
                self.rejects(dict(self.issue, watch=[['关注新公告','来源',url]]))

    def test_newest_first_no_duplicate_or_future(self):
        with tempfile.TemporaryDirectory() as directory:
            p=Path(directory)/'archive.json'
            old=dict(self.issue,date='2010-01-01',markets=deepcopy(self.issue['markets']))
            for row in old['markets']:
                if row[4]:row[4]='2009-12-31'
            p.write_text(json.dumps([self.issue,old]))
            self.assertEqual(len(briefing.read(self.today,p)),2)
            for rows in ([],[self.issue]*2,[old,self.issue],[old]*31):
                p.write_text(json.dumps(rows))
                with self.assertRaises(ValueError):
                    briefing.read(self.today,p)
        self.rejects(dict(self.issue,date='2099-01-01'))
        self.issue['markets'][0][4]='2099-01-01'
        self.rejects(self.issue)
