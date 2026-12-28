"""FRED observations for a private research dashboard. No key or pip dependencies.

fetch(asof) reads *today's vintage*. Dates identify observation periods, not
publication dates. Passing an older asof truncates observations, it does NOT
reconstruct the information set of a past date. Do not use for as-of backtests.
Check the upstream owner’s license before redistribution or public deployment.
"""
from __future__ import annotations

import csv
import hashlib
import io
import math
import subprocess
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone

BASE = "https://fred.stlouisfed.org/"
# id: (Chinese name, unit, frequency, origin, method note)
SERIES = {
    "DFEDTARU": ("联邦基金目标利率上限", "%", "D", "美联储", "政策目标区间上界，按生效日看变化。与联邦基金实际成交利率分列。"),
    "DGS10": ("美国 10 年国债收益率", "%", "D", "美联储", "固定期限名义收益率。可由增长、实际利率或通胀补偿驱动。"),
    "DGS2": ("美国 2 年国债收益率", "%", "D", "美联储", "固定期限名义收益率，对未来货币政策路径较敏感。"),
    "T10Y2Y": ("美债 10 年减 2 年利差", "个百分点", "D", "圣路易斯联储", "同日十年期减两年期，直接取发布的利差序列。与两端利率的更新时点可能不同。"),
    "DFII10": ("美国 10 年实际利率", "%", "D", "美联储", "10 年期通胀保值国债固定期限实际收益率。利率抬升会增加远期现金流的折现压力。"),
    "VIXCLS": ("VIX 隐含波动率", "点", "D", "Cboe", "来源为 Cboe Global Markets，经 FRED 收录 [VIXCLS]。以期权价格估算标普 500 未来约 30 天的年化波动率。这里只取收盘值，不能反映日内峰值或预测涨跌。"),
    "BAMLH0A0HYM2": ("美国高收益债信用利差", "%", "D", "ICE", "ICE BofA 美国高收益债期权调整利差。1% 等于 100 基点。走阔时需要核查信用压力，历史范围受数据授权限制。"),
    "PCEPILFE": ("美国核心 PCE 同比", "%", "M", "BEA", "剔除食品和能源的季调消费支出价格指数，与上年同月相比。可因修订变化。美联储长期通胀目标对应总体 PCE。"),
    "CPIAUCNS": ("美国 CPI 同比", "%", "M", "BLS", "城市消费者全项目 CPI 未季调指数，与上年同月相比。"),
    "PPIFID": ("美国 PPI 同比", "%", "M", "BLS", "最终需求生产者价格未季调指数，与上年同月相比。生产成本向消费者传导时可能被利润率吸收。"),
    "PAYEMS": ("美国新增非农就业", "千人", "M", "BLS", "季调非农就业总量减去上个自然月的总量。按最新修订值计算，可能与首次公告不同。"),
    "UNRATE": ("美国失业率", "%", "M", "BLS", "季调 U-3 失业率。分母是劳动力人口，要与就业人数和劳动参与率结合看。"),
    "SAHMREALTIME": ("实时萨姆规则指标", "个百分点", "M", "Claudia Sahm", "失业率三个月均值相对过去十二个月内该均值低点的升幅。基于发布时信息构造，不能代替完整经济周期判断。"),
    "ICSA": ("美国初请失业金人数", "人", "W", "美国劳工部", "每周首次申请失业保险的季调人数，日期为截至周六的统计周，节假日会影响波动。"),
    "DCOILWTICO": ("WTI 原油现货", "美元/桶", "D", "EIA", "美国库欣地区 WTI 现货报价，不能代替布伦特价格或期货连续合约。"),
    "DTWEXBGS": ("美联储广义美元指数", "点", "D", "美联储", "名义贸易加权广义美元指数，2006 年 1 月为 100。不能沿用 ICE 美元指数的水平阈值。"),
    "DEXCHUS": ("美元兑人民币", "元/美元", "D", "美联储", "纽约中午汇率，数值上行代表人民币对美元走弱。与境内交易时刻及基金估值汇率有差异。"),
    "DEXJPUS": ("美元兑日元", "日元/美元", "D", "美联储", "纽约中午汇率。下行意味着日元对美元走强，单凭汇率不能确认套利交易平仓。"),
    "CBBTCUSD": ("比特币现货", "美元/枚", "D", "Coinbase", "通过 FRED 取得 Coinbase 单一交易场所报价。仅用于观察风险偏好，不能代表全球统一价格。"),
    "SP500": ("标普 500 价格指数", "点", "D", "S&P DJI", "美元计价收盘指数，不含分红再投资。与人民币场内 ETF 的净值和溢价分开。"),
    "SOFR": ("美国担保隔夜融资利率", "%", "D", "纽约联储", "以美债为担保的隔夜融资利率。与 IORB 对比时只取共同观测日。"),
    "IORB": ("美联储准备金余额利率", "%", "D", "美联储", "美联储向合格机构支付的准备金余额利率。与 SOFR 比较可观察短期资金市场压力。"),
    "WALCL": ("美联储总资产", "百万美元", "W", "美联储", "周三合并资产负债表总资产，不等于流入股市的资金。"),
    "PCOPPUSDM": ("国际铜价月均值", "美元/吨", "M", "IMF", "国际货币基金组织公布的铜价月均值，仅用于观察大宗商品定价。与特定期货合约结算价分开。"),
    "PSOYBUSDM": ("国际大豆价格月均值", "美元/吨", "M", "IMF", "国际货币基金组织公布的大豆价格月均值。与 CBOT 交割月期货、国内豆粕价格分开。"),
}
YOY = {"PCEPILFE", "CPIAUCNS", "PPIFID"}
POSITIVE = YOY | {"PAYEMS", "DEXCHUS", "DEXJPUS", "DTWEXBGS", "CBBTCUSD", "SP500", "PCOPPUSDM", "PSOYBUSDM", "WALCL"}
NONNEGATIVE = {"ICSA", "VIXCLS", "UNRATE"}


def _canonical(raw: str) -> date:
    d = date.fromisoformat(raw)
    if d.isoformat() != raw:
        raise ValueError("日期应为 YYYY-MM-DD")
    return d


def _parse(sid: str, data: bytes, cutoff: date) -> list:
    data_rows = csv.reader(io.StringIO(data.decode("utf-8-sig")), strict=True)
    header = next(data_rows, None)
    if header not in (["observation_date", sid], ["DATE", sid]):
        raise ValueError("字段名或序列代码与 FRED 不符")
    freq = SERIES[sid][2]
    prev = None
    observed = {}
    for row in data_rows:
        if not row:
            continue
        if len(row) != 2:
            raise ValueError("CSV 列数异常")
        d = _canonical(row[0].strip())
        if prev is not None and d <= prev:
            raise ValueError("存在重号或倒序观测")
        prev = d
        if freq == "M" and d.day != 1:
            raise ValueError("月度记录未按统计月对齐")
        if d > cutoff or row[1].strip() in {"", "."}:
            continue
        # All monthly series in this catalogue publish after the period ends.
        if freq == "M" and d >= cutoff.replace(day=1):
            continue
        v = float(row[1])
        if (not math.isfinite(v) or sid in POSITIVE and v <= 0
                or sid in NONNEGATIVE and v < 0 or sid == "UNRATE" and v > 100):
            raise ValueError("观测值超出定义域")
        observed[d] = v
    if not observed:
        raise ValueError("没有可用观测")
    latest = max(observed)
    # Daily history spans at least six full years, monthly data at least 20.
    first_year = cutoff.year - {"D": 6, "W": 10, "M": 20}[freq]
    out = []
    for d, v in observed.items():
        if d.year < first_year:
            continue
        if sid in YOY or sid == "PAYEMS":
            if sid in YOY:
                earlier = d.replace(year=d.year - 1)
            else:
                earlier = date(d.year - (d.month == 1), (d.month - 2) % 12 + 1, 1)
            # Exact calendar keys. Never use the previous available value as a substitute.
            if earlier not in observed:
                if d == latest:
                    raise ValueError("最新月份缺少精确比较基期")
                continue
            base = observed[earlier]
            v = round(100 * (v / base - 1), 4) if sid in YOY else v - base
        if not math.isfinite(v):
            raise ValueError("派生结果无效")
        out.append([d.isoformat(), v])
    if not out:
        raise ValueError("目标区间没有观测")
    return out


def _download(sid: str) -> bytes:
    url = BASE + "graph/fredgraph.csv?id=" + sid
    proc = subprocess.run(
        ["curl", "-q", "--fail", "--silent", "--show-error", "--proto", "=https",
         "--connect-timeout", "15", "--max-time", "25", "--retry", "1",
         "--retry-delay", "1", "--max-filesize", "4000000", url],
        capture_output=True, timeout=56, check=True,
    )
    return proc.stdout


def _one(sid: str, cutoff: date) -> dict:
    name, unit, freq, origin, note = SERIES[sid]
    rec = dict(name=name, unit=unit, freq=freq, url=BASE+"series/"+sid,
               source="FRED · " + origin, note=note, points=[])
    try:
        data = _download(sid)
        rec["points"] = _parse(sid, data, cutoff)
        rec["fetchedAt"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
        rec["rawSha256"] = hashlib.sha256(data).hexdigest()
    except subprocess.CalledProcessError as exc:
        rec["error"] = "FRED 下载失败，curl 退出码 " + str(exc.returncode)
    except (subprocess.TimeoutExpired, OSError):
        rec["error"] = "FRED 下载超时或 curl 不可用"
    except (ValueError, csv.Error, OverflowError):
        rec["error"] = "FRED 数据格式、单位或比较基期校验未通过"
    return rec


LINKS_ONLY=('SP500','BAMLH0A0HYM2','CBBTCUSD')

def fetch(asof: str) -> dict[str, dict]:
    """Fetch latest vintage, excluding observations after asof. Errors are per-series."""
    cutoff = _canonical(asof)
    selected=[k for k in SERIES if k not in LINKS_ONLY]
    with ThreadPoolExecutor(max_workers=2) as pool:
        return dict(zip(selected, pool.map(lambda sid: _one(sid, cutoff), selected)))
