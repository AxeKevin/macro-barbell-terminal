"""Download CSI index factsheets only. A sheet is a snapshot, never a time series.

fetch("YYYY-MM-DD") returns a mapping. Earlier monthly observations must be
preserved upstream with their actual capture dates; never backdate a new sheet.
Direct execution writes input/index.json atomically.
"""
import hashlib
import io
import json
import math
import os
import re
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

BASE = "https://oss-ch.csindex.com.cn/static/html/csindex/public/uploads/indices/detail/files/zh_CN/"
NAMES = {"H30269": "中证红利低波动", "000300": "沪深300", "000688": "科创50"}
METRICS = {
    "DY": ("股息率", "%", "按指数公司计算用股本计。指数股息率不代表基金可分配收益。"),
    "PE": ("滚动市盈率", "倍", "市值相对过去盈利的价格倍数。行业结构不同，不能直接据此判断高估或低估。"),
    "PB": ("市净率", "倍", "市值相对净资产的价格倍数，跨行业比较需考虑无形资产和盈利差异。"),
    "RET1M": ("近1个月收益率", "%", "月报列示的指数涨跌幅，非个人持仓收益。"),
    "RET3M": ("近3个月收益率", "%", "月报列示的三个月累计涨跌幅，非年化收益。"),
    "VOL1Y": ("近1年年化波动率", "%", "月报列示的历史年化波动率，不代表最大回撤。"),
}
NUMBER = r"[+-]?(?:\d+(?:\.\d+)?|\.\d+)"
LIMIT = 6 * 1024 * 1024


def _download(url):
    # Exact HTTPS host, no -L so an off-site redirect never becomes a data source.
    raw = subprocess.run(
        ["curl", "-q", "-fsS", "--proto", "=https", "--max-filesize", str(LIMIT),
         "--connect-timeout", "8", "--max-time", "17", "--retry", "1", url],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True, timeout=38,
    ).stdout
    if len(raw) > LIMIT or not raw.startswith(b"%PDF-"):
        raise ValueError("来源响应不是有效月报")
    return raw


def _first_page(raw):
    try:
        from pypdf import PdfReader
    except ImportError:
        if not shutil.which("pdftotext"):
            raise RuntimeError("未安装 pypdf 或 pdftotext")
        result = subprocess.run(
            ["pdftotext", "-layout", "-enc", "UTF-8", "-f", "1", "-l", "1", "-", "-"],
            input=raw, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            timeout=12, check=True,
        )
        return result.stdout.decode("utf-8")
    return PdfReader(io.BytesIO(raw)).pages[0].extract_text(extraction_mode="layout")


def _parse(text, code, asof):
    lines = ["".join(line.split()) for line in text.replace("−", "-").splitlines() if line.strip()]
    stamp = re.fullmatch(r"(\d{4})年(\d{1,2})月(\d{1,2})日", lines[0] if lines else "")
    if not stamp:
        raise ValueError("未识别月报日期")
    period = date(*map(int, stamp.groups()))
    if period > asof:
        raise ValueError("月报观测日期晚于查询日")
    if not any(s.endswith("指数代码" + code) for s in lines):
        raise ValueError("月报指数代码不匹配")
    vals = {}
    # On CSI's layout the P/E and 1Y volatility are on the same row.
    # Keep column labels and units as guards against layout changes.
    for key, label, pct in (("PE", "滚动市盈率", ""), ("PB", "市净率", ""), ("DY", "股息率", "%")):
        row = [re.search(label + "(" + NUMBER + ")" + pct + "$", s) for s in lines]
        row = [m for m in row if m]
        if len(row) == 1:
            vals[key] = float(row[0][1])
    vols = [re.match("^1年年化(" + NUMBER + ")%滚动市盈率", s) for s in lines]
    vols = [m for m in vols if m]
    if len(vols) == 1:
        vals["VOL1Y"] = float(vols[0][1])
    headers = [i for i, s in enumerate(lines[:-1]) if s.startswith("1个月3个月年初至今1年")]
    if len(headers) == 1:
        ret = re.match(r"^(" + NUMBER + r")%(" + NUMBER + r")%", lines[headers[0]+1])
        if ret:
            vals["RET1M"], vals["RET3M"] = float(ret[1]), float(ret[2])
    clean = {}
    for k, v in vals.items():
        if not math.isfinite(v):
            continue
        if k in ("DY", "VOL1Y") and v < 0:
            continue
        if k.startswith("RET") and v < -100:
            continue
        clean[k] = v
    return period.isoformat(), clean


def _one(code, asof):
    url = BASE + code + "factsheet.pdf"
    data, error, digest = {}, "", ""
    try:
        raw = _download(url)
        digest = hashlib.sha256(raw).hexdigest()
        day, data = _parse(_first_page(raw), code, asof)
    except (ValueError, RuntimeError) as exc:
        error = str(exc)[:120]
    except (OSError, subprocess.SubprocessError) as exc:
        error = "指数月报下载或提取失败 · " + type(exc).__name__
    except Exception as exc:
        error = "无法读取指数月报 · " + type(exc).__name__
    records = {}
    for key, (label, unit, note) in METRICS.items():
        record = {
            "name": NAMES[code] + " · " + label, "unit": unit, "freq": "M", "url": url,
            "source": "中证指数公司 · " + code + " 月报",
            "points": [[day, data[key]]] if key in data else [],
            "note": "仅作指数参照。月报第一页，日期为观测日，官网链接滚动更新。" + note,
        }
        if digest:
            record["sha256"] = digest
        if not record["points"]:
            record["error"] = error or "月报缺少可核验的" + label
        records[code + "_" + key] = record
    return records


def fetch(asof: str) -> dict:
    day = date.fromisoformat(asof)
    with ThreadPoolExecutor(max_workers=3) as pool:
        batches = pool.map(lambda code: _one(code, day), NAMES)
        return {k: row for batch in batches for k, row in batch.items()}


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="从中证指数官网获取月报快照")
    parser.add_argument("--asof", default=datetime.now(timezone(timedelta(hours=8))).date().isoformat())
    result = fetch(parser.parse_args().asof)
    target = Path(__file__).resolve().parent / "input" / "index.json"
    target.parent.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile("w", dir=target.parent, delete=False, encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2, allow_nan=False)
        f.write("\n")
    os.replace(f.name, target)
    print("指数月报", sum(bool(x["points"]) for x in result.values()), "/", len(result))
