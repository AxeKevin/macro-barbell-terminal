"""Offline tests. No live market requests."""
import unittest
from datetime import date
from unittest.mock import patch

import usfeed

AS_OF = date(2027, 1, 5)


def parse(sid, text):
    return usfeed._parse(sid, ("observation_date," + sid + "\n" + text).encode(), AS_OF)


class FredTests(unittest.TestCase):
    def test_cross_year_and_future(self):
        self.assertEqual(parse("VIXCLS", "2026-12-30,10\n2026-12-31,.\n2027-01-04,27\n2027-01-06,29"),
                         [["2026-12-30", 10], ["2027-01-04", 27]])

    def test_cpi_yoy_calendar_base_and_missing_month(self):
        text = "2025-09-01,100\n2025-11-01,120\n2026-09-01,108\n2026-10-01,109\n2026-11-01,112\n2027-01-01,900\n"
        for sid in usfeed.YOY:
            self.assertEqual(parse(sid, text), [["2026-09-01", 8], ["2026-11-01", -6.6667]])

    def test_change_exact_prior_month(self):
        self.assertEqual(parse("PAYEMS", "2025-12-01,159215\n2026-01-01,159209"), [["2026-01-01", -6]])
        with self.assertRaises(ValueError):
            parse("PAYEMS", "2025-12-01,200\n2026-01-01,198\n2026-03-01,140")

    def test_invalid_rows(self):
        for row in ["2026-11-31,2", "2026-11-30,NaN", "2026-11-30,inf", "2026-11-30,1,2",
                    "2026-12-01,3\n2026-12-01,4", "2026-12-01,3\n2026-11-01,4",
                    "2026-11-30,-1", "2026-11-30,.", ""]:
            with self.subTest(row=row), self.assertRaises(ValueError):
                parse("VIXCLS", row)
        with self.assertRaises(ValueError):
            usfeed._parse("VIXCLS", b"observation_date,DGS10\n2026-12-01,3.2", AS_OF)
        with self.assertRaises(ValueError):
            parse("PAYEMS", "2026-02-03,1")

    def test_negative_yields_not_removed(self):
        self.assertEqual(parse("DFII10", "2022-01-05,-0.8"), [["2022-01-05", -0.8]])

    def test_isolated_source_errors(self):
        def dummy(sid):
            if sid == "VIXCLS":
                return b"observation_date,VIXCLS\n2026-12-01,23.4\n"
            if sid == "DGS2":
                return b"<!doctype html>"
            raise OSError("offline")
        with patch.object(usfeed, "_download", dummy):
            records = usfeed.fetch("2027-01-05")
        self.assertEqual(list(records), [k for k in usfeed.SERIES if k not in usfeed.LINKS_ONLY])
        self.assertEqual(records["VIXCLS"]["points"], [["2026-12-01", 23.4]])
        for key, record in records.items():
            if key != "VIXCLS":
                self.assertTrue(record["error"])
                self.assertFalse(record["points"])


if __name__ == "__main__":
    unittest.main()
