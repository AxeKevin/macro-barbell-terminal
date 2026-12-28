"""Offline checks of CSI extraction. This fixture never enters the published feed."""
import sys
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import indexfeed as m

PAGE = """2026年11月30日
全称  中证红利低波动指数 指数代码  H30269
发布日期 2013年12月19日
收益率
1个月 3个月 年初至今 1年
-0.33% 2.92% 0.91% -1.59%
波动率 基本面
1年年化 12.85% 滚动市盈率 8.73
3年年化 14.83% 市净率 .77
5年年化 15.54% 股息率 4.76%
"""
ASOF = date(2026, 12, 28)


class IndexFeedTests(unittest.TestCase):
    def test_valuation_columns(self):
        stamp, values = m._parse(PAGE, "H30269", ASOF)
        self.assertEqual(stamp, "2026-11-30")
        self.assertEqual(values, {"RET1M": -.33, "RET3M": 2.92, "DY": 4.76,
                                  "PE": 8.73, "PB": .77, "VOL1Y": 12.85})

    def test_no_shift_on_missing_value(self):
        _, values = m._parse(PAGE.replace("4.76%", "--"), "H30269", ASOF)
        self.assertNotIn("DY", values)
        self.assertEqual(values["PB"], .77)

    def test_wrong_index_and_future_date_rejected(self):
        with self.assertRaises(ValueError):
            m._parse(PAGE, "000300", ASOF)
        with self.assertRaises(ValueError):
            m._parse(PAGE, "H30269", date(2026, 11, 29))

    def test_fail_closed(self):
        with patch.object(m, "_download", side_effect=TimeoutError):
            batch = m.fetch(ASOF.isoformat())
        self.assertEqual(len(batch), 18)
        self.assertTrue(all(r.get("error") and not r["points"] for r in batch.values()))

    def test_no_new_values_on_year_change(self):
        day, _ = m._parse(PAGE, "H30269", date(2027, 2, 5))
        self.assertEqual(day, "2026-11-30")


if __name__ == "__main__":
    unittest.main()
