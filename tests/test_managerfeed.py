"""Offline only: miniature EDGAR submission, cover and information table fixtures."""
import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import managerfeed as sec

CIK = '0000000123'
DAY = '2026-12-28'
ROOT = 'https://www.sec.gov/Archives/edgar/data/123/'


def submissions(amended=False):
    rec = {'form':['13F-HR','13F-HR','10-Q'],
           'filingDate':['2026-11-16','2026-08-13','2026-11-17'],
           'reportDate':['2026-09-30','2026-06-30','2026-09-30'],
           'accessionNumber':['0000000456-26-000003','0000000456-26-000002','unused'],
           'primaryDocument':['xslForm13F_X02/primary_doc.xml','primary_doc.xml','unused']}
    if amended:
        for key in rec:
            rec[key].insert(0, rec[key][0])
        rec['form'][0] = '13F-HR/A'
        rec['accessionNumber'][0] = '0000000456-26-000004'
        rec['filingDate'][0] = '2026-12-05'
    return {'name':'Example Manager','cik':123,'filings':{'recent':rec}}


def cover(period, form='13F-HR', amendment=''):
    return f'''<edgarSubmission xmlns="urn:sec">
    <headerData><submissionType>{form}</submissionType>
    <filerInfo><filer><credentials><cik>{CIK}</cik></credentials></filer>
    <periodOfReport>{period}</periodOfReport></filerInfo></headerData>
    <formData><coverPage><amendmentInfo><amendmentType>{amendment}</amendmentType></amendmentInfo>
    </coverPage><summaryPage><tableEntryTotal>3</tableEntryTotal><tableValueTotal>29</tableValueTotal>
    </summaryPage></formData></edgarSubmission>'''.encode()


def table():
    info = '''<ns:infoTable><ns:nameOfIssuer>EXAMPLE</ns:nameOfIssuer><ns:titleOfClass>COM</ns:titleOfClass>
    <ns:cusip>001234567</ns:cusip><ns:value>10</ns:value><ns:shrsOrPrnAmt><ns:sshPrnamt>2</ns:sshPrnamt>
    <ns:sshPrnamtType>SH</ns:sshPrnamtType></ns:shrsOrPrnAmt>'''
    return ('<ns:informationTable xmlns:ns="urn:table">'+
            (info+'</ns:infoTable>')*2+info+'<ns:putCall>Call</ns:putCall></ns:infoTable></ns:informationTable>').encode()


INDEX = b'''<table><tr><td><a href="other.xml">summary</a></td><td>13F-HR</td></tr>
 <tr><td><a href="/Archives/edgar/data/123/000000045626000003/xslForm13F_X02/hold.xml">hold.xml</a></td><td>INFORMATION TABLE</td></tr>
 <tr><td><a href="hold.xml">hold.xml</a></td><td>INFORMATION TABLE</td></tr></table>'''


class RequestTests(unittest.TestCase):
    def test_default_and_configured_headers(self):
        configured = 'Example Research research+edgar@example.org'
        for env, expected in [({}, 'Macro Barbell Terminal (+https://github.com/AxeKevin/macro-barbell-terminal)'),
                              ({'SEC_USER_AGENT': configured}, configured)]:
            with self.subTest(default=not env), patch.object(sec.os, 'environ', env), \
                    patch.object(sec, 'urlopen') as opener, patch.object(sec, '_NEXT', 0):
                opener.return_value.__enter__.return_value.read.return_value = b'{}'
                self.assertEqual(sec._get(ROOT), b'{}')
                opener.assert_called_once()
                self.assertEqual(opener.call_args.args[0].get_header('User-agent'), expected)

    def test_invalid_override_never_sent(self):
        for value in ('Example', 'Example noreply@example.org', 'Example a@users.noreply.github.com',
                      'Example research@example.org\r\nInjected: value', '示例 research@example.org'):
            with patch.object(sec.os, 'environ', {'SEC_USER_AGENT': value}), \
                    patch.object(sec, 'urlopen') as opener:
                with self.assertRaises(sec.InvalidUserAgent):
                    sec._get(ROOT)
                opener.assert_not_called()


class ManagerTests(unittest.TestCase):
    def setUp(self):
        fake = patch.object(sec, '_get')
        self.get = fake.start()
        self.addCleanup(fake.stop)
        self.meta = submissions()
        self.older = [INDEX, cover('06-30-2026'), table()]
        self.newer = [INDEX, cover('09-30-2026'), table()]

    def fetch(self, previous=None, day=DAY):
        self.get.side_effect = [json.dumps(self.meta).encode(), *self.older, *self.newer]
        return sec.fetch(CIK, day, previous)

    def test_rows_currency_and_reuse(self):
        result = self.fetch()
        old, new = result['reports']
        self.assertEqual(old['period'],'2026-06-30')
        self.assertEqual(new['filed'],'2026-11-16')
        self.assertEqual(new['url'],ROOT+'000000045626000003/0000000456-26-000003-index.htm')
        self.assertEqual(new['table'],ROOT+'000000045626000003/xslForm13F_X02/hold.xml')
        self.assertEqual(self.get.call_args.args[0], ROOT+'000000045626000003/hold.xml')
        self.assertEqual(new['rows'][0],['EXAMPLE','COM','001234567',10,2,'SH',''])
        self.assertEqual(new['rows'][0], new['rows'][1])
        self.assertEqual(new['rows'][2][-1], 'Call')
        self.assertEqual(new['total'], 29)  # cover rounding retained
        old['url'] += 'l'
        self.get.reset_mock()
        self.assertEqual(self.fetch(result),result)
        self.get.assert_called_once_with('https://data.sec.gov/submissions/CIK0000000123.json')

    def test_restatement_replaces_original_and_incremental_rejected(self):
        prev = self.fetch()
        self.meta = submissions(amended=True)
        self.older = []
        self.assertEqual(self.fetch(prev, '2026-12-01'), prev)
        self.newer[1] = cover('09-30-2026','13F-HR/A','NEW HOLDINGS')
        with self.assertRaisesRegex(ValueError,'Partial'):
            self.fetch(prev)
        self.newer[1] = cover('09-30-2026','13F-HR/A','RESTATEMENT')
        rec = self.fetch(prev)['reports'][-1]
        self.assertIn('000004-index.htm', rec['url'])
        self.assertEqual(rec['filed'],'2026-12-05')
        self.assertEqual(prev['reports'][-1]['filed'],'2026-11-16')

    def test_stale_directory_cannot_undo_same_quarter_restatement(self):
        self.meta = submissions(amended=True)
        self.newer[1] = cover('09-30-2026','13F-HR/A','RESTATEMENT')
        verified = self.fetch()
        self.meta = submissions()
        for date in ['2026-11-16', '2026-12-05']:
            self.meta['filings']['recent']['filingDate'][0] = date
            self.get.reset_mock()
            with self.assertRaisesRegex(ValueError, 'roll back'):
                self.fetch(verified)
            self.assertEqual(self.get.call_count, 1)

    def test_reject_wrong_manager_date_bad_total_missing_rows_and_unknown_units(self):
        wrong = cover('09-30-2026').replace(CIK.encode(),b'987')
        for bad in [wrong,cover('06-30-2026'),cover('09-30-2026').replace(b'>29<',b'>290<'),
                    cover('09-30-2026').replace(b'>3<',b'>5<')]:
            self.newer[1] = bad
            with self.assertRaises(ValueError):
                self.fetch()
        self.newer[1] = cover('09-30-2026')
        for bad in [table().replace(b'>SH<',b'>XYZ<'),table().replace(b'>10<',b'>-10<'),
                    table().replace(b'>Call<',b'>unknown<'),b'<!DOCTYPE foo><informationTable/>']:
            self.newer[2] = bad
            with self.assertRaises(ValueError):
                self.fetch()

    def test_bad_period_and_wrong_submission_fail(self):
        for key, val in [('form','13F-NT'),('reportDate','2026-03-31'),
                         ('accessionNumber','../test'),('primaryDocument','../file.xml')]:
            self.meta = submissions()
            self.meta['filings']['recent'][key][0] = val
            with self.assertRaises(ValueError):
                self.fetch()
        self.meta['cik']=555
        with self.assertRaisesRegex(ValueError,'manager mismatch'):
            self.fetch()

    def test_404_extension_only_and_no_retry_on_throttling(self):
        self.older.insert(0,HTTPError('SEC',404,'missing',{},None))
        self.assertTrue(self.fetch()['reports'][0]['url'].endswith('-index.html'))
        self.older[0] = HTTPError('SEC',429,'rate limit',{},None)
        self.get.reset_mock()
        with self.assertRaises(HTTPError):
            self.fetch()
        self.assertEqual(self.get.call_count,2)


if __name__ == '__main__':
    unittest.main()
