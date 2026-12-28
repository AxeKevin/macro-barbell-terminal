"""离线复核数据口径，禁止测试触发网络或通知。"""
import math
import sys
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import cnfeed as cn


class ChineseSources(unittest.TestCase):
    def test_offline_never_emits_fallback(self):
        with patch.object(cn, "_get", side_effect=OSError("offline")):
            data = cn.fetch("2027-02-05")
        self.assertEqual(set(data), set(cn.SPEC))
        for record in data.values():
            self.assertEqual(record["points"], [])
            self.assertTrue(record["error"])

    def test_allowlist_and_future_release(self):
        with self.assertRaises(ValueError):
            cn._get("https://www.stats.gov.cn.example.org/file.html")
        a = '<a href="./202612/t20261209_123.html" title="2026年11月份居民消费价格同比上涨0.6%">'
        self.assertFalse(list(cn._report_links(cn.STATS, a, date(2026,12,8))))
        self.assertEqual(len(list(cn._report_links(cn.STATS, a, date(2026,12,9)))),1)
        other=a.replace("./202612", "https://other.example/202612")
        self.assertFalse(list(cn._report_links(cn.STATS, other, date(2026,12,10))))

    def test_curve_selects_correct_maturity_and_issuer(self):
        sample = [
            ['曲线名称','日期','30年','10年'],
            ['中债商业银行普通债收益率曲线(AAA)','2026-12-25','9.5','8.7'],
            ['中债国债收益率曲线','2026-12-25','1.9613','1.5497'],
            ['中债国债收益率曲线','2026-12-26','9.5','8.7'],
            ['中债国债收益率曲线','2026-12-24','NaN','-'],
        ]
        body=''.join('<tr><td>'+'</td><td>'.join(row)+'</td></tr>' for row in sample)
        rows=cn._curve(body,date(2026,12,1),date(2026,12,25))
        self.assertEqual(rows, {'CN10Y':{'2026-12-25':1.5497},'CN30Y':{'2026-12-25':1.9613}})

    def test_delayed_pmi(self):
        body = ('2026年2月中国采购经理指数运行情况'
                '2月份，制造业采购经理指数（PMI）为49.0%。'
                '非制造业新订单指数为42%。'
                '<table>生产新订单原材料库存从业人员<tr><td>2026年2月</td><td>49.0</td>'
                '<td>49.6</td><td>48.6</td><td>47.5</td><td>48.0</td><td>49.1</td></tr></table>')
        self.assertEqual(cn._parse_article('pmi',date(2026,3,4),body),
                         ('2026-02-01',{'CNPMI':49.0,'CNORDER':48.6}))
        self.assertEqual(cn._parse_article('pmi',date(2026,3,4),body.replace('>49.0<','>48.0<'))[1],{})

    def test_period_and_year_rollover(self):
        text=('12月末，广义货币（M2）余额300万亿元，同比增长6%。'
              '狭义货币（M1）余额90万亿元，同比下降1.2%。'
              '社会融资规模存量同比增长7%。')
        self.assertEqual(cn._parse_article('fin',date(2027,1,12),text),
                         ('2026-12-01',{'CNM1':-1.2,'CNM2':6.0,'CNTSF':7.0}))
        self.assertEqual(cn._parse_article('lpr',date(2026,12,21),
                         '1年期LPR为3.0%，5年期以上LPR为3.5%。'),
                         ('2026-12-01',{'CNLPR1':3.0,'CNLPR5':3.5}))

    def test_price_and_unemployment_scope(self):
        self.assertEqual(cn._parse_article('prices',date(2027,1,9),
                         '2026年12月份全国工业生产者出厂价格同比下降1.9%。')[1], {'CNPPI':-1.9})
        body=('1—11月份，全国城镇调查失业率平均值为5.2%，11月份，全国城镇调查失业率为5.1%。'
              '1—11月份，全国居民消费价格同比上涨0.9%。')
        self.assertEqual(cn._parse_article('labor',date(2026,12,15),body)[1], {'CNUNRATE':5.1})
        q='一季度，全国工业生产者出厂价格同比下降0.6%。其中，3月份同比上涨0.5%。'
        self.assertEqual(cn._parse_article('labor',date(2026,4,16),q)[1], {'CNPPI':.5})

    def test_empty_html(self):
        for kind in ('fin','pmi','lpr','labor','prices'):
            self.assertEqual(cn._parse_article(kind,date(2027,1,6),'Error')[1],{})


if __name__ == "__main__":
    unittest.main()
