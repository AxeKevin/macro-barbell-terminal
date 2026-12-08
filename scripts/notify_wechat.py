import json
import os
import re
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen


DATA_PATH = Path(__file__).resolve().parents[1] / "dist" / "macro_dashboard_data.json"
DASHBOARD_URL = "https://axekevin.github.io/macro-barbell-terminal/"


def main():
    key = os.environ.get("SERVERCHAN_SENDKEY", "").strip()
    if not key:
        print("::warning::SERVERCHAN_SENDKEY is not configured; skipped WeChat notification.")
        return
    if not re.fullmatch(r"SCT[A-Za-z0-9]+", key):
        raise SystemExit("Expected a ServerChan Turbo SendKey beginning with SCT.")

    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    updated = data["meta"]["updatedAt"]
    period = data["meta"]["latestPeriod"]
    body = {
        "title": f"宏观看板已更新｜{updated[:10]}",
        "desp": (
            f"- 构建数据时间：{updated}（北京时间）\n"
            f"- 看板最新展示期：{period}（各指标实际观测日不同）\n\n"
            "风险提示请在站内告警中心查看，并核对数据来源及观测日。\n\n"
            f"[打开宏观看板]({DASHBOARD_URL})"
        ),
    }
    request = Request(
        f"https://sctapi.ftqq.com/{key}.send",
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json;charset=utf-8"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=15) as response:
            result = json.load(response)
    except (URLError, TimeoutError, ValueError):
        raise SystemExit("ServerChan notification request failed or returned invalid JSON.") from None
    if not isinstance(result, dict) or result.get("code") != 0:
        raise SystemExit("ServerChan did not accept the notification. Check the provider console.")
    print("ServerChan accepted the notification; confirm delivery in WeChat.")


if __name__ == "__main__":
    main()
