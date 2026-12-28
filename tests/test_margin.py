"""Offline checks of public exchange field treatment."""
import sys
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import margin
import holdingsfeed

class MarginChecks(unittest.TestCase):
    row=dict(opDate='20261225',rzye=1135525210505,rzmre=58448193429,rzche=69525186513,
             rqylje=18613369882,rzrqjyzl=1154138580387)
    def test_parse(self):
        d,values=margin.parse({'result':[self.row]},date(2026,12,28))[0]
        self.assertEqual(d,date(2026,12,25))
        self.assertEqual(values['SSE_BUY'],58448193429)
        self.assertEqual(values['SSE_BAL'],1135525210505)
    def test_rejected(self):
        for row in [dict(self.row,rzmre=''),dict(self.row,rzye=0),dict(self.row,opDate='20270105')]:
            with self.assertRaises(ValueError):
                margin.parse({'result':[row]},date(2026,12,28))
    def test_unavailable(self):
        with patch.object(margin.subprocess,'run',side_effect=TimeoutError):
            result=margin.fetch('2026-12-28')
        self.assertTrue(all(x.get('error') and not x['points'] for x in result.values()))
    def test_cni_parse(self):
        sample="""指数全称 国证自由现金流指数 指数代码 980092
1M 3M YTD 3Y 5Y 3Y 5Y
自由现金流 -3% -6.44% -9.99% 9.5% 11.48% 18.47% 19.8%
1/2 2026年11月
医药卫生 12 3.64% PE PB ROE
公用事业 4 1.22% 13.16 1.23 9.31
"""
        stamp,v=holdingsfeed._parse_cni(sample,date(2026,12,28))
        self.assertEqual(stamp,'2026-11-30')
        self.assertEqual(v,{'PE':13.16,'PB':1.23,'RET1M':-3,'RET3M':-6.44,'VOL3Y':18.47})
        with self.assertRaises(ValueError):
            holdingsfeed._parse_cni(sample,date(2026,10,31))

if __name__=='__main__':
    unittest.main()
