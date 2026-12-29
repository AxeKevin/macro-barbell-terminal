"""Offline manager update tests with disposable synthetic holdings only."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import call, patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import disclosures as feed


DAY = '2026-12-28'


def example(cik):
    def report(q, period, filed):
        accession = f'{cik}-26-00000{q}'
        folder = f'https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accession.replace("-", "")}/'
        return dict(period=period, filed=filed, total=500, url=folder+accession+'-index.htm',
                    table=folder+'xslForm13F_X02/hold.xml',
                    rows=[['Example issuer', 'COM', '001234567', 500, 2, 'SH', '']])
    return dict(cik=cik, name='Example manager', checked='2026-12-27', error=False,
                reports=[report(2,'2026-06-30','2026-08-13'),report(3,'2026-09-30','2026-11-16')])


class DisclosureTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / 'test.json'
        self.old = [example(cik) for cik in feed.CIKS]
        self.path.write_text(json.dumps(self.old), encoding='utf8')
        env = patch.object(feed.os, 'environ', {'SEC_USER_AGENT':'Example Research research@example.org'})
        env.start()
        self.addCleanup(env.stop)
        # Simulated failures must not emit real GitHub Actions warnings.
        warn = patch.object(feed, 'print', create=True)
        self.warn = warn.start()
        self.addCleanup(warn.stop)
        fake = patch.object(feed.managerfeed, 'fetch')
        self.fetch = fake.start()
        self.addCleanup(fake.stop)

    def test_blocked_stops_batch_keeps_verified_dates(self):
        for code in (403, 429):
            with self.subTest(status=code):
                self.fetch.reset_mock()
                self.warn.reset_mock()
                self.fetch.side_effect = [self.old[0], HTTPError('SEC',code,'private response 192.0.2.1',{},None)]
                feed.update(DAY,self.path)
                self.assertEqual(self.fetch.call_count,2)
                self.assertEqual(self.warn.call_args_list,
                    [call('::warning::Retaining SEC filings',feed.CIKS[1],f'HTTP {code} (batch stopped)')] +
                    [call('::warning::Retaining SEC filings',cik,'not attempted (batch stopped)')
                     for cik in feed.CIKS[2:]])
                self.assertEqual(feed.read(DAY,self.path),
                    [dict(self.old[0],checked=DAY)] + [dict(r,error=True) for r in self.old[1:]])

    def test_default_agent_notice_once_per_batch(self):
        self.fetch.side_effect = self.old
        with patch.object(feed.os, 'environ', {}):
            feed.update(DAY,self.path)
        self.warn.assert_called_once_with('::notice::SEC using public project name and URL. No contact email configured.')
        self.assertEqual(self.fetch.call_count,len(self.old))
        self.assertEqual(feed.read(DAY,self.path),[dict(r,checked=DAY) for r in self.old])

    def test_invalid_override_stops_before_fetch_preserving_dates(self):
        with patch.object(feed.os, 'environ', {'SEC_USER_AGENT':'Example research@example.org\n'}):
            feed.update(DAY,self.path)
        self.fetch.assert_not_called()
        self.assertEqual(self.warn.call_args_list,
            [call('::warning::Invalid SEC_USER_AGENT. No SEC requests attempted.')] +
            [call('::warning::Retaining SEC filings',cik,'not attempted (batch stopped)') for cik in feed.CIKS])
        self.assertEqual(feed.read(DAY,self.path),[dict(r,error=True) for r in self.old])

    def test_timeout_and_bad_totals_preserve_each_manager_until_recovered(self):
        broken = example(feed.CIKS[1])
        broken['reports'][1]['total'] += 100
        self.fetch.side_effect = [TimeoutError(), broken, *self.old[2:]]
        feed.update(DAY,self.path)
        self.assertEqual(feed.read(DAY,self.path),
            [dict(r,error=True) for r in self.old[:2]] + [dict(r,checked=DAY) for r in self.old[2:]])
        self.fetch.side_effect = self.old
        feed.update(DAY,self.path)
        self.assertEqual(feed.read(DAY,self.path),[dict(r,checked=DAY) for r in self.old])

    def test_failed_publish_keeps_original_and_cleans_temporary_data(self):
        original = self.path.read_bytes()
        self.fetch.side_effect = self.old
        with patch.object(feed.os, 'replace',side_effect=OSError('read-only')):
            with self.assertRaises(OSError):
                feed.update(DAY,self.path)
        self.assertEqual(original,self.path.read_bytes())
        self.assertEqual(list(self.path.parent.iterdir()),[self.path])

    def test_mismatched_archive_rejected_before_fetch(self):
        self.old[0]['reports'][0]['table'] = self.old[0]['reports'][1]['table']
        self.path.write_text(json.dumps(self.old), encoding='utf8')
        with self.assertRaisesRegex(ValueError,'Mismatched'):
            feed.update(DAY,self.path)
        self.fetch.assert_not_called()


if __name__ == '__main__':
    unittest.main()
