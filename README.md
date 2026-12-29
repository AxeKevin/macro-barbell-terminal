# 宏观哑铃 · 中美市场观察

[打开看板](https://axekevin.github.io/macro-barbell-terminal/) · [状态](https://axekevin.github.io/macro-barbell-terminal/status.json) · [数据](https://axekevin.github.io/macro-barbell-terminal/macro_dashboard_data.json) · [自动更新](https://github.com/AxeKevin/macro-barbell-terminal/actions/workflows/daily_macro_sync.yml)

公开版覆盖利率、汇率、就业、通胀、指数月报、融资与期货持仓、跨资产和政策事件。每个指标保留单位、观察日期、解释和来源。首页供每周复核，调仓模拟仅使用浏览器当前页面中的临时假设，输入不上传，初始目标、偏离和回撤限额均留空。此站不操作账户，不提供下单服务。

「我的持仓」页签使用浏览器 Web Crypto 在本机解密。公开快照只带密文，不向服务器发送查看密码或解密结果，不持久保存明文口令或持仓。切换栏目保留当前会话。后台或闲置五分钟后隐藏持仓，未设置免密时需重新验证。仅在本人信任的 HTTPS 原站输入专用随机密码。日期未确认时以收件日归档。未见、数量增加、数量减少均为相邻快照观察，无法据此还原成交、分红或投资回报。

## 全球要闻早报

[最新一期](https://axekevin.github.io/macro-barbell-terminal/#briefing)按北京时间 09:30 截止，包含速读、金融与科技等四领域新闻、12 项独立的历史行情、后续观察和覆盖说明。可以筛选领域、展开全文、选择日期。页面最多展示近 30 期，单期地址为 `#briefing/YYYY-MM-DD`。使用 `?edition=YYYY-MM-DD#briefing` 可以在新一期发布后绕开先前缓存。未核实的点位与涨跌留空。

每日任务只将公开来源整理为单个 JSON 对象。请勿复制聊天记录、用户偏好、个人持仓或其他私人内容。使用 `scripts/input/briefings.json` 内的一期作为格式示例，校验规则见 `scripts/briefing.py`。新闻包含标题、分类、时间、署名、事实、可能影响和原文直链。行情行依次为代码、名称、带单位的读数、变动、观测日期、来源名及链接。缺失值用 JSON null。期号、来源及第一项至最后一项顺序均需核对。

`python3 scripts/publish_briefing.py /path/to/edition.json` 仅校验。已授权的日常同步使用相同命令追加 `--publish`。命令在临时目录读取主分支，只发布当期，拒绝覆盖已有日期。发布前执行离线构建、页面测试和变更范围检查，只有公共归档与两份 HTML 可以变化。只读确认远端提交后，还需要检查线上页面的 `briefing-date`。早报日期独立于行情版本，发布早报不重新抓取行情或 13F。公开仓库历史仍可保留较早的版本。

已获仓库写权限的云端任务若无法使用本地发布脚本，可在提交前核验公开内容和字段后，仅新增一个 `scripts/editions/YYYY-MM-DD.json`。该文件提交时即公开，只能包含可公开的单期对象。两种方式每次只选一种。自动构建只接收独立提交的北京当日新文件，核验后归档并发布。正常发布、同日重放、已有待处理文件或同日冲突均不得换渠道重投。无可用授权时保留上期。日常行情采集不读取待处理文件。

## 机构持仓与传导动画

- [传导动画](https://axekevin.github.io/macro-barbell-terminal/#learn/flow)用同样的 25 个基点降息，对比通胀降温、衰退担忧和市场早有预期。点击任一节点查看原因、反例和指标。切换情景会保留资产和步骤。76 个词条中的逐步解释位于 `web/learn_hops.json`。
- [机构持仓](https://axekevin.github.io/macro-barbell-terminal/#managers)列示六家机构的两期 SEC 13F，注明季末、披露日和原表。按 CUSIP、单位与期权方向合并，前五占比按本期非期权 SH 申报市值计算。已识别拆股按季度组合人工登记在 `web/managers.js`，暂停数量比较，其余原数未复权。超过 150 天的报告标为历史。机构申报无法还原个人交易。
- `scripts/disclosures.py` 在已有行情采集批次内核对 SEC 目录。核验失败保留已核实的原表和日期。遇 403 或 429 时停止本批次 SEC 请求，部分修订需人工核对。默认标识为项目名和公开仓库地址。可在仓库 Actions Secrets 中设置 `SEC_USER_AGENT`，按 [SEC 访问说明](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data) 填入项目名和有效联系邮箱。该值只传给采集步骤，作为发往 SEC 的请求头，不写入页面和日志。自定义格式无效时停止请求。

## 金融课堂

- [9 节情景课](https://axekevin.github.io/macro-barbell-terminal/#learn)从物价、利率和企业订单讲到红利、风险与跨境 ETF。每节配有插画、可切换的互动图解、分步讲解、可跳转的指标、基础词、反例和自测。例题数字均为假设，政策事件单独链接。
- [指标词典](https://axekevin.github.io/macro-barbell-terminal/#learn/index)覆盖 76 个看板指标和 18 个基础概念。按名称、代码或别名检索，点击指标可查看解释、传导路径和两个关联指标。公开直达地址可用 `#learn/2` 或 `#learn/DFII10`。
- 在主页、图谱、情景课关联图和事件图上悬停或触摸可读取就近真实观测。主图支持左右键及 Home、End、Esc。前值指当前图中前一条观测，遇到休市或缺数不补值。单期快照不绘制走势。
- 课堂图解和图标分别由 `web/lesson-scenes.js` 和 `web/lesson-icons.js` 渲染。九幅插画共用一张按课程顺序排列的 3 × 3 透明图集 `web/classroom.webp`，构建时嵌入 HTML，无需外部资源。动画遵循系统的减少动态效果设置。
- 更换序列或口径时同步复核 `web/learn_*.json` 和 `web/learn.js`。构建时核对指标覆盖及关联项，发布测试逐项检查跳转、读数区、词典与自测。教学解释不会随行情变化自动改写。

## 数据与时效

- 通过美联储圣路易斯分行 FRED、国家统计局、中国人民银行、中债、交易所、CFTC 与指数发布机构获取资料，FRED 转载来源另行注明。
- 76 项中 73 项参与自动更新。标普 500 指数、ICE 美国高收益债利差与 Coinbase 比特币现货在公开版只提供官方链接。历史事件对照采用 Cboe VIX 和美国 10 年期名义国债收益率。
- 日、周、月频超过 4、14、62 个自然日保守提示复核。月度数据的月初时间戳通常代表统计月份。节假日也可能触发提示。
- 禁止插值延长。获取异常会按来源重试，仍失败则保留历史与原日期，显示异常，所有来源均失败则停止新发布。按观测日保存修订，非严格的历史时点回测库。
- 旧版本 data/snapshots、config 和 web/template.html 仅保留作历史资料，不进入现行页面。面向程序的最新数据以 docs/macro_dashboard_data.json 的 meta 和 series 为准。

## 部署

GitHub Actions 的计划保留在 .github/workflows/daily_macro_sync.yml。计划抓取时间为北京时间每天 18:35 一次。推送代码只构建并发布已检查的批次，手动运行和计划任务会重新采集。GitHub 调度和 CDN 可能延迟。构建完成后同时输出 docs 和 dist。Pages 部署作业核对线上早报期号、实际嵌入的归档与行情批次，并逐一比对 HTML、状态和行情文件的 SHA-256。失败时检查 Actions 日志和线上内容。该流程不发送外部通知。

## 复现

需要 Python 3.11、uv、curl 和 Node 20 以上。已有数据的离线构建可省略第二行。根目录运行下列命令。

```sh
export PYTHONPATH=scripts
uv run --no-project --python 3.11 --with-requirements requirements.txt python scripts/fetch_macro_data.py
uv run --no-project --python 3.11 python scripts/build_site.py
uv run --no-project --python 3.11 python -m unittest discover -s tests
node tests/public.cjs
node tests/vault.cjs
diff -rq docs dist
```

源码仅用白名单字段构建。请勿向仓库添加实际资金、个人交易明细、截图或密钥。


## 个人设备

初次打开「我的持仓」时输入原长密码，选择仅本次查看、本机六位密码或记住此设备 30 天。默认仅本次。首次启用免密也会启用本机六位密码。免密有效期内使用同一浏览器配置的人可查看持仓。只有本人控制的设备才适合开启。按 Esc 或立即锁定会撤销免密，仍可使用本机密码。忘记此设备会移除本机授权。切换浏览器或清除站点数据后需使用原长密码重新授权。修改本机密码仅影响本浏览器。

六位密码只能用于已授权的浏览器。站点中的预设凭证以原长密码单独加密，本机凭证再由浏览器的不可导出密钥保护。仅在用户选择保存时写入 IndexedDB。有效免密授权包含不可导出的解锁密钥，期限由客户端执行。同一站点来源的脚本、浏览器与设备都必须可信。密码与设备授权不上传。周更新仅更换密封的周档，不替换设备授权资料。更换站点主密钥时必须配套更换设备初始化资料。

## 加密周档维护

GitHub Pages 提供静态页面。公开访问者可以下载密文。请勿将任何账户截图、明文档案、私钥原文或密码加入项目、日志与工作流。不得在公开页面复用其他服务的密码。站点代码的完整性取决于仓库、构建和托管账户安全。旧版本可能已缓存，密码泄露后应生成全新的密钥和密码重新发布，轮换不能撤回别人已保存的旧版本。

浏览器在本机使用 PBKDF2-SHA-256 与 AES-256-GCM 解封私钥。每期数据使用新的随机 AES-256-GCM 密钥和 IV，数据密钥由 RSA-OAEP-SHA-256 公钥封装。查看密码只用于初始生成和查看，增量发布不读取密码。不要在 CI 中执行初始化或提供明文。

在可信任的本地工作目录中，持有者用 node scripts/seal.cjs update <仓库以外的已核对完整周档路径> <独立保存的接收方指纹> 更新 web/sealed.json。更新前先核实完整历史、工具完整性和接收方指纹。任何检查失败就停止，保留上期。重新离线构建，运行 node tests/public.cjs 和 node tests/vault.cjs，逐项检查敏感信息后才可部署。公开构建只消费已密封的数据，不读取本地周档。
