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
    qt = data.get("quantThermometer") or {}
    ac = data.get("alertCenter") or {}
    deploy_status = os.environ.get("PAGES_DEPLOY_STATUS", "success").strip()
    active_cnt = ac.get("activeCount", 0)
    active_titles = " · ".join(ac.get("activeTitles") or []) or "无触发"
    deploy_note = (
        "GitHub Pages 已同步上线"
        if deploy_status == "success"
        else "数据已提交仓库（Pages CDN 偶发延迟，稍后刷新生效）"
    )
    body = {
        "title": f"宏观看板已更新｜{updated[:10]}（告警 {active_cnt} 条）",
        "desp": (
            f"- **构建数据时间**：{updated}（北京时间）\n"
            f"- **双核温度计**：红利防御 `{qt.get('currentDividendScore', '-')}` 分 vs 科技进攻 `{qt.get('currentTechScore', '-')}` 分\n"
            f"- **建议定投配比**：**{qt.get('recommendedWeight', '-')}**\n"
            f"- **站内风险告警**：`{active_cnt} / {ac.get('totalRules', 12)}` 条生效（{active_titles}）\n"
            f"- **发布状态**：{deploy_note}\n\n"
            f"[👉 打开宏观看板]({DASHBOARD_URL})"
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
