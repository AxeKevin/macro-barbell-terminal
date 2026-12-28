"""Shanghai Gold Exchange daily report pagination and value guards, offline."""
import sys
import unittest
from datetime import date,timedelta
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import flows


def page(n=1,count=1,size=1,last='2026-12-25'):
    text=f'<script>var totalPage = {count};</script><input id="tzpage1" value="{n}" />'
    text+='<table><tr>'+''.join(f'<th>{c}</th>' for c in ('Date','Contract','Open','Highest','Lowest','Close'))+'</tr>'
    for j in range(size):
        day=(date.fromisoformat(last)-timedelta(days=j)).isoformat()
        text+='<tr><!--<td>1</td>-->'+''.join(f'<td>{c}</td>' for c in (day,'Au99.99','785.53','788.00','778.52','782.25'))+'</tr>'
    return (text+'</table>').encode()


class GoldChecks(unittest.TestCase):
    def test_all_pages(self):
        with patch.object(flows,'get',side_effect=[page(1,2,20),page(2,2,10,'2026-12-05')]) as get:
            rec=flows.gold('2026-12-28')['GOLD']
            self.assertEqual(len(rec['points']),30)
            self.assertEqual(rec['points'][-1],['2026-12-25',782.25])
            self.assertEqual(get.call_count,2)
            self.assertEqual(rec['url'],get.call_args_list[0][0][0])
            self.assertIn('start_date=2026-11-01',rec['url'])

    def test_missing_or_repeated_page_never_saved(self):
        first=page(1,2,20)
        for response in [[first,TimeoutError()],[first,first],[first,page(2,2,1)],
                         [first,page(2,3,20,'2026-12-04')],[page(1,2,3)],[page(1,1,0)]]:
            with patch.object(flows,'get',side_effect=response):
                rec=flows.gold('2026-12-28')['GOLD']
                self.assertFalse(rec['points'])
                self.assertIn('error',rec)

    def test_bad_prices_headers_dates_fail(self):
        for raw in [page().replace(b'782.25',b'900'),page().replace(b'782.25',b'nan'),
                    page().replace(b'Close',b'Weighted'),page(last='2026-12-30')]:
            with patch.object(flows,'get',return_value=raw):
                rec=flows.gold('2026-12-28')['GOLD']
                self.assertIn('error',rec)
                self.assertFalse(rec['points'])

    def test_year_boundary(self):
        with patch.object(flows,'get',return_value=page()):
            rec=flows.gold('2027-01-02')['GOLD']
            self.assertIn('start_date=2026-12-01',rec['url'])
            self.assertEqual(len(rec['points']),1)


if __name__=='__main__':
    unittest.main()
