#!/usr/bin/env python3
"""
M4 静态看板构建与自检引擎 (build_site.py)
- 读取 data/macro_dashboard_data.json 与 web/template.html
- 执行 Watchdog 数据完整性校验
- 同时输出至 dist/ 与 docs/（支持 GitHub Pages 从 main /docs 分支零故障直出）
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(ROOT, "data", "macro_dashboard_data.json")
TPL_PATH = os.path.join(ROOT, "web", "template.html")
DIST_DIR = os.path.join(ROOT, "dist")
DOCS_DIR = os.path.join(ROOT, "docs")


def main():
    os.makedirs(DIST_DIR, exist_ok=True)
    os.makedirs(DOCS_DIR, exist_ok=True)
    if not os.path.exists(DATA_PATH):
        print(f"ERROR: Data file not found at {DATA_PATH}. Run fetch_macro_data.py first.", file=sys.stderr)
        sys.exit(1)

    with open(DATA_PATH, "r", encoding="utf-8") as f:
        payload = json.load(f)

    indicators = payload.get("indicators", {})
    dates = payload.get("dates", [])
    if len(indicators) < 30 or len(dates) < 60:
        print(f"WATCHDOG FAILED: indicators={len(indicators)}, dates={len(dates)}", file=sys.stderr)
        sys.exit(1)

    for iid, meta in indicators.items():
        if not meta.get("officialUrl") or not meta.get("officialSource"):
            print(f"WATCHDOG FAILED: Indicator {iid} missing official traceability source/url", file=sys.stderr)
            sys.exit(1)
        if len(meta.get("series", [])) != len(dates):
            print(f"WATCHDOG FAILED: Indicator {iid} series length mismatch", file=sys.stderr)
            sys.exit(1)

    with open(TPL_PATH, "r", encoding="utf-8") as f:
        tpl_html = f.read()

    js_inline = "window.MACRO_DASHBOARD_DATA = " + json.dumps(payload, ensure_ascii=False) + ";\n"
    final_html = tpl_html.replace('<script src="macro_data.js"></script>', f"<script>\n{js_inline}</script>")

    for target_dir in (DIST_DIR, DOCS_DIR):
        with open(os.path.join(target_dir, "index.html"), "w", encoding="utf-8") as f:
            f.write(final_html)
        with open(os.path.join(target_dir, "macro_dashboard_data.json"), "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)

    with open(os.path.join(DOCS_DIR, ".nojekyll"), "w", encoding="utf-8") as f:
        f.write("")

    out_html = os.path.join(DIST_DIR, "index.html")
    print(f"BUILD OK: {out_html} ({os.path.getsize(out_html)} bytes), synced to docs/, Watchdog passed for {len(indicators)} indicators.")


if __name__ == "__main__":
    main()
