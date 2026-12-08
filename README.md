# Macro & Barbell — 中美宏观与跨资产拐点监控终端（公网独立版）

> **100% 脱离任何企业内网依赖 · 纯 Python 标准库零依赖构建 · GitHub Actions + GitHub Pages / Cloudflare Pages 永久免费托管**

本工程为您专属定制的个人宏观与跨资产量化监控系统，核心围绕 **「A股中证红利低波底仓 + 科创/AI科技成长进攻（哑铃策略） + 场内标普500ETF定投」** 打造，涵盖 **6 大模块、34 项中美官方公开指标、13 大历史级宏观拐点事件字典（2006–2026）**、**2006-01 至 2026-12 共 252 个月度周期** 与 **6+5 因子双核市场温度计量化模型**。

---

## 一、 数据更新机制（全量幂等重拉 + 每日归档）

| 维度 | 方案 | 理由 |
| :--- | :--- | :--- |
| 拉取方式 | **每次全量重拉**（2006 至今日全量历史） | 34 项指标全量体积仅 ~250KB，7 秒内完成；全量幂等可自愈，某天漏跑不会永久丢数 |
| 不做增量 | 不采用“只拉昨天一天” | 增量一旦某次运行失败就会永久断档，且各源改版/补发历史值时无法回补 |
| 历史归档 | `data/snapshots/YYYY-MM-DD.json` **append-only** | 每天新增当日快照，永不删除旧文件；可直接 `git diff` 追溯任意一天的温度计取值 |
| 失败保护 | 单源 4 秒熔断 + 保留上期值 | 任一官方接口挂掉不影响整体构建 |

---

## 一、 工程目录结构（极简解耦设计）

```text
macro-barbell-terminal/
├── .github/workflows/
│   └── daily_macro_sync.yml      # GitHub Actions 每日早晚自动抓取 + 构建 + 部署 Pages 流水线
├── config/
│   ├── indicators_dict.json      # 【核心资产1】34项中美官方指标字典（含官方链接、三段式传导逻辑、阈值）
│   └── events_dict.json          # 【核心资产2】8大历史宏观拐点事件字典（自动打标在10年趋势图上）
├── scripts/
│   ├── fetch_macro_data.py       # 官方数据抓取、5年滚动Mid-Rank分位数、10因子双核温度计计算引擎
│   └── build_site.py             # Watchdog 数据完整性自检 + 合成零依赖单页站点 dist/index.html
├── web/
│   └── template.html             # Apple 极简白底风格前端模板（左侧导航 + 顶部温度计 + 右侧滑出抽屉）
├── data/
│   ├── macro_dashboard_data.json # 自动生成的最新时间序列与量化温度计 JSON 数据
│   └── snapshots/                # 每日 append-only 归档快照 YYYY-MM-DD.json（历史可回溯）
├── dist/
│   └── index.html                # 构建产物（既可部署到任何公网静态托管，也可在 Mac 上直接双击打开）
├── run_local.sh                  # 家用 Mac 本地一键拉取更新并自动在浏览器打开预览的脚本
└── requirements.txt              # 零第三方强依赖说明（仅用 Python3 内置标准库即可跑通全部流程）
```

---

## 二、 为什么这套架构能跑 5 年不崩？（长期稳定性设计）

1. **零第三方 Python 包强依赖**：
   很多开源爬虫项目跑半年就崩，是因为依赖了复杂的 `pandas` / `selenium` / `playwright` 版本，云端镜像一升级就报错。本项目 `fetch_macro_data.py` 与 `build_site.py` **100% 使用 Python 标准库（`urllib`, `json`, `math`, `datetime`）编写**，在任何机器、任何年份的 Python 3.8~3.13 环境下都能秒级跑通。
2. **单源熔断隔离（Circuit Breaker）**：
   34 个指标分属不同官方源（美联储 FRED、财政部、中债登、统计局、央行、中证指数）。任何一个接口网络抖动或超时（默认 4 秒熔断），脚本会自动保留上期高保真基线并继续完成构建，绝不会因为单个接口波动导致整个页面白屏。
3. **双字典配置与代码分离**：
   以后你想修改某个指标的解读口诀、调整告警分位数阈值、或者新增一个重大宏观政策事件（比如某次美联储大幅降息），**完全不用改代码**，直接打开 `config/indicators_dict.json` 或 `config/events_dict.json` 改文字即可。

---

## 三、 3 分钟部署到个人公网（0 成本，在家用 Mac / 手机随时看）

### 方式 A：GitHub Actions + GitHub Pages（最省心，一站式全免费）

1. **创建你的个人 GitHub 仓库**：
   * 登录你的个人 GitHub 账号，右上角点击 `+` -> `New repository`。
   * 仓库名填 `macro-barbell-terminal`（建议选 **Public** 以免费使用 GitHub Pages；若选 Private 需 GitHub Pro 账号或直接搭配下方 Cloudflare Pages 免费托管私有仓库）。
2. **上传本工程文件**：
   * 在你的家用 Mac 上解压 `macro-barbell-terminal.zip`，打开终端（Terminal）进入该目录，执行：
     ```bash
     git init
     git branch -M main
     git add .
     git commit -m "init: macro & barbell monitoring terminal"
     git remote add origin https://github.com/<你的GitHub用户名>/macro-barbell-terminal.git
     git push -u origin main
     ```
3. **开启 GitHub Pages 自动发布（只需点 1 次）**：
   * 打开 GitHub 仓库页面 -> 点击顶部 **`Settings`** -> 左侧菜单点击 **`Pages`**。
   * 在 **`Build and deployment`** -> **`Source`** 下拉框中，选择 **`GitHub Actions`**。
4. **触发首次运行并获取你的专属网址**：
   * 点击仓库顶部 **`Actions`** -> 左侧点击 **`Daily Macro & Barbell Sync & Deploy`** -> 右侧点击 **`Run workflow`**。
   * 等待约 25 秒变绿后，你的专属公网看板就永久上线了：
     `https://<你的GitHub用户名>.github.io/macro-barbell-terminal/`
   * 你可以把这个网址添加到 iPhone 桌面（Safari 打开 -> 分享 -> **添加到主屏幕**），效果跟原生 App 一模一样。

---

### 方式 B：GitHub 私有仓库 + Cloudflare Pages（国内直连速度最快，支持私有仓库完全免费）

如果你希望代码仓库保持 **Private（私有）**，且在国内不挂代理也能秒开网页，强烈推荐搭配 **Cloudflare Pages**（永久免费）：

1. 按上面步骤 1~2 把代码推送到你的 GitHub **Private（私有）仓库**（GitHub Actions 依然会每天早晚自动抓取最新数据并 Commit 到仓库的 `dist/index.html`）。
2. 登录免费的 [Cloudflare Dashboard](https://dash.cloudflare.com/) -> 左侧点击 **`Workers & Pages`** -> **`Create`** -> 切到 **`Pages`** 标签 -> **`Connect to Git`**。
3. 授权选中你的 `macro-barbell-terminal` 仓库：
   * **Build command（构建命令）**：留空（或填 `python3 scripts/build_site.py`）
   * **Build output directory（构建输出目录）**：填 `dist`
4. 点击 **`Save and Deploy`**。以后每次 GitHub Actions 每天定时更新完数据推送到仓库，Cloudflare Pages 会在 5 秒内自动同步更新全球 CDN 节点！

---

## 四、 家用 Mac 本地随时查看与调试方法

当你坐在家里的 MacBook Pro 前，想自己改点东西或者立刻拉取最新数据看一眼时，只需要打开终端进入工程目录，运行一行命令：

```bash
bash run_local.sh
```

它会自动完成 3 件事：
1. 直连公网官方接口（FRED / 中债 / 统计局 / 央行 / 中证指数）更新最新一期数据；
2. 重新计算 34 项指标的 5 年滚动分位数与「红利 vs 科技双核市场温度计」；
3. 生成最新的 `dist/index.html` 并**自动调用 Mac 浏览器打开看板**。

---

## 五、 可选进阶：配置免费 FRED 官方 API Key（提升美股/美债接口配额）

默认情况下，`scripts/fetch_macro_data.py` 已经内置了美联储 FRED 免 Key 官方 CSV 直连通道（`https://fred.stlouisfed.org/graph/fredgraph.csv?id=...`），开箱即用。

如果你希望使用美联储官方 JSON API 通道（速度更快）：
1. 访问圣路易斯联储官网免费申请页面：[FRED API Key Request](https://fredaccount.stlouisfed.org/apikeys)（注册账号点一下即可免费生成 32 位 Key）。
2. 在你的 GitHub 仓库 -> `Settings` -> `Secrets and variables` -> `Actions` -> `New repository secret`：
   * Name 填：`FRED_API_KEY`
   * Secret 填：你的 32 位 Key
   脚本检测到该环境变量后会自动优先走官方 JSON API。

## 六、可选：用 Server酱 Turbo 接收个人微信通知

1. 微信扫码登录 [Server酱 Turbo](https://sct.ftqq.com/)，在「消息通道」只选个人微信接收通道，按页面引导完成绑定，并复制以 `SCT` 开头的 SendKey。Server酱³ 的 `sctp` 密钥不适用。
2. 在 [仓库的 Actions secrets](https://github.com/AxeKevin/macro-barbell-terminal/settings/secrets/actions) 新建 `SERVERCHAN_SENDKEY`，值为 SendKey。不要把它写进代码、命令或聊天记录。
3. 定时运行部署成功后发送一条更新提示（排程为北京时间 18:35，GitHub 可能延迟触发）。普通 `push` 和 `Run workflow` 不发送，未配置密钥时跳过。免费微信服务号卡片可能只显示标题。
4. 先用 Server酱控制台测试微信通道，再查首次定时运行的 `Send WeChat Summary via ServerChan Turbo` 步骤。API 受理不等于微信已送达，以微信实收为准。如果发送失败，站点部署结果不回滚；不要为补发盲目重跑定时任务。
