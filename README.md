# 宏观哑铃 · 中美市场观察

[打开看板](https://axekevin.github.io/macro-barbell-terminal/) · [状态](https://axekevin.github.io/macro-barbell-terminal/status.json) · [数据](https://axekevin.github.io/macro-barbell-terminal/macro_dashboard_data.json) · [自动更新](https://github.com/AxeKevin/macro-barbell-terminal/actions/workflows/daily_macro_sync.yml)

公开版覆盖利率、汇率、就业、通胀、指数月报、融资与期货持仓、跨资产和政策事件。每个指标保留单位、观察日期、解释和来源。首页供每周复核，调仓模拟仅使用浏览器当前页面中的临时假设，输入不上传，初始目标、偏离和回撤限额均留空。此站不操作账户，不提供下单服务。

持仓复盘页签只读取本人选择的本地周档 JSON。文件在内存中使用，不提交到网络，不写入浏览器存储。关闭或刷新页面即清空。日期未确认时以收件日归档。未见、数量增加、数量减少均为相邻快照观察，无法据此还原成交、分红或投资回报。

## 数据与时效

- 通过美联储圣路易斯分行 FRED、国家统计局、中国人民银行、中债、交易所、CFTC 与指数发布机构获取资料，FRED 转载来源另行注明。
- 76 项中 73 项参与自动更新。标普 500 指数、ICE 美国高收益债利差与 Coinbase 比特币现货在公开版只提供官方链接。历史事件对照采用 Cboe VIX 和美国 10 年期名义国债收益率。
- 日、周、月频超过 4、14、62 个自然日保守提示复核。月度数据的月初时间戳通常代表统计月份。节假日也可能触发提示。
- 禁止插值延长。获取异常会按来源重试，仍失败则保留历史与原日期，显示异常，所有来源均失败则停止新发布。按观测日保存修订，非严格的历史时点回测库。
- 旧版本 data/snapshots、config 和 web/template.html 仅保留作历史资料，不进入现行页面。面向程序的最新数据以 docs/macro_dashboard_data.json 的 meta 和 series 为准。

## 部署

GitHub Actions 的计划保留在 .github/workflows/daily_macro_sync.yml。计划抓取时间为北京时间每天 18:35 一次。推送代码只构建并发布已检查的批次，手动运行和计划任务会重新采集。GitHub 调度和 CDN 可能延迟。构建完成后同时输出 docs 和 dist。Pages 部署作业校验线上 HTML 与 JSON 的版本一致，失败时检查 Actions 日志和线上版本，不根据提交时间宣告完成。该流程不发送外部通知。

## 复现

需要 Python 3.11、uv、curl 和 Node 20 以上。已有数据的离线构建可省略第二行。根目录运行下列命令。

```sh
export PYTHONPATH=scripts
uv run --no-project --python 3.11 --with-requirements requirements.txt python scripts/fetch_macro_data.py
uv run --no-project --python 3.11 python scripts/build_site.py
uv run --no-project --python 3.11 python -m unittest discover -s tests
node tests/public.cjs
```

源码仅用白名单字段构建。请勿向仓库添加实际资金、个人交易明细、截图或密钥。
