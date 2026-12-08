#!/usr/bin/env bash
# 家用 Mac 本地一键拉取最新官方数据、重算温度计并打开看板预览
set -e
cd "$(dirname "$0")"

echo "[1/3] 正在从公开官方数据源更新指标并计算双核市场温度计..."
ENABLE_FRED_DIRECT=1 python3 scripts/fetch_macro_data.py

echo "[2/3] 正在执行 Watchdog 自检并生成静态看板 dist/index.html..."
python3 scripts/build_site.py

echo "[3/3] 构建完成！文件位于: $(pwd)/dist/index.html"
if [[ "$OSTYPE" == "darwin"* ]]; then
  open dist/index.html
fi
