# 开发与维护说明

写给想改代码、换素材或参与维护的人。普通用户看根目录的 [README](../README.md) 就够了。

## 目录结构

```
foyege-malfoy-theme/
├── package.json          # dsh.bundle + dsh.client 双清单，npm 元信息
├── cordis.patch.yml      # 插入插件行 id: dsh-theme-malfoy
├── lib/
│   ├── index.js          # 宿主半边：/malfoy-bg/wall-N.png 静态路由（webServer）
│   └── client.js         # 浏览器半边：token 覆盖 + 主题 CSS（未混淆）
├── assets/
│   ├── wall-1..4.png     # 4 张 3840×2158 无损壁纸（设计真源素材）
│   └── LICENSE.md        # 素材使用条款
├── locale/{zh,en}.json   # 插件市场本地化文案
├── docs/
│   ├── DEVELOPING.md     # 本文件
│   ├── RELEASE.md        # 发版流程
│   └── screenshots/      # README 与市场用截图
├── screenshots.json      # 截图清单（awesome-dsh-plugin 自动抓取用）
├── submission/           # 投稿草稿与提交清单
├── design/               # 多平台设计资产真源
│   ├── brand.json        # 版本、角标文案、作者主页、GitHub 入口与点 Star 引导、轮播节奏
│   ├── palette.json      # 调色板真源
│   └── platforms.json    # 平台适配包注册表
├── tools/
│   ├── verify.mjs        # 离线自检（结构 / 路由 / token / 对比度 / 轮播 / 真源）
│   ├── build.py          # 多平台资产同步与漂移校验（--check / --sync）
│   └── release.sh        # 发版辅助
├── LICENSE
└── README.md
```

## 工作原理（DSH 适配）

- **宿主半边 `lib/index.js`**：通过 `webServer` 注册 4 条 `exact` 静态路由 `/malfoy-bg/wall-N.png` 提供壁纸，只做这一件事。浏览器半边失效时页面自动回落到纯色底，不白屏。
- **浏览器半边 `lib/client.js`**：
  - 注入 `<style id="dsh-theme-malfoy">` 并给 `<html>` 加 `html[data-dsh-malfoy]`；
  - 覆盖 133 个 DSH 设计 token（`--dsw-alias-*` / `--dsw-specific-*`），叠加针对稳定 `data-*` 属性与组件局部类名的样式规则：
    - 用户气泡、输入框主体浅杏橙 `#F7BE82`，文字深棕 `#1A0F06`（对比度 11.34:1）；占位提示 `#4A3420`（7.01:1）；
    - 正文与标题暖白 `#F5EFE6`，次级文字 `#D6DEE4` / `#C2D0DA` / `#B4C3CF`；
    - 对话流以每轮用户请求（`[data-chat-flow-kind="user"]`）为边界，把「发出请求 → 回答结束」整轮的行连成一片 `rgba(8, 13, 18, 0.58)` 圆角半透明玻璃，轮与轮之间留 20px 缝隙透出壁纸（次级文字在最亮壁纸均值上 7.46:1，正文 10.28:1）；
    - 侧栏、顶栏、模态面板、设置 / 插件等整页用深色毛玻璃（`backdrop-filter: blur`）；
    - 弹出菜单 / 浮层（右键菜单、模型选择、搜索下拉）改 `--dsw-menu-surface-fill`、`--dsw-alias-card-fill` 等 token 为 94% 深色底（暖白文字 14.79:1）。
  - **轮播**：`STEP_MS = 60000`、`FADE_MS = 2000`。低频 JS 每 60 秒切一次图 + CSS `opacity` 2 秒过渡；仅淡化期间两层同时合成，其余 58 秒隐藏层 `display:none`，只有一层静止 4K 图（早先用 `@property <image>` 动画每帧重合成两层，实测 DSH web 只有 ~13 FPS，现为 ~60 FPS）。`prefers-reduced-motion` 时停在首张。
  - **作者角标**：背景右下角 11px、默认 0.58 透明度，B站 / YouTube / X 每站一行可点，底部是版本号、中 / EN 语言切换与「检查更新」（点击时请求 npm registry 对比最新版本）。不烧进壁纸 PNG。角标中英文案由 `design/brand.json` 的 `i18n` 提供；默认跟随 `navigator.language`（zh 开头为中文，其余英文），点「中文 / EN」后写入 `localStorage` 的 `dsh-theme-malfoy-credit-lang`，之后以手动选择为准。
  - **清理**：所有副作用登记在 `ctx.effect`，停用/卸载时移除 `<style>`、右下角角标和 `html[data-dsh-malfoy]` 并释放 token 覆盖。
- 平时零外部网络请求；只有点击站点行或「检查更新」才访问对应网站 / npm registry。

## 本地开发与自检

```sh
git clone https://github.com/EvilJoker/foyege-malfoy-theme.git
dsh plugin --profile web add "link:$PWD/foyege-malfoy-theme"
npm run check     # node --check + tools/verify.mjs：133 个 token、4 张壁纸、4 条路由、对比度与轮播机制
```

本包没有运行时依赖，不需要 `npm install`。

## 自定义

主题不提供配置面板：四张壁纸、轮播节奏与配色都是设计的一部分。想调整可以 fork 后改：

- 壁纸：替换 `assets/wall-1..4.png`（建议 3840×2158 或同比例 PNG，文件名与路由不变）；
- 颜色：`design/palette.json` → 跑 `python3 tools/build.py --sync --target dsh` 或直接改 `lib/client.js` 顶部的 `WALL`、`TOKENS`；
- 节奏：`lib/client.js` 里 `installWallpaper()` 的 `STEP_MS` / `FADE_MS`，以及 CSS 的 `transition: opacity 2s`；
- 改完跑一次 `npm run check`。

## 多平台架构（一份资产，多个独立适配包）

主题家族遵循「设计资产收敛成一份，各平台各自独立适配包」的模式（同 Catppuccin）：分发机制各不相同的平台无法共用一个库，因此共享的是资产而非代码。

- 本仓库是**资产真源**：`design/brand.json`、`design/palette.json`、`assets/wall-1..4.png`。
- 每个平台是**独立仓库 + 独立分发**：DSH 是本仓库（npm `dsh-theme-malfoy` + `cordis.patch.yml`）；WorkBuddy 桌面端是 [EvilJoker/patronus-night](https://github.com/EvilJoker/patronus-night)（npm `patronus-night`，`npx patronus-night` 安装）。新增平台在 `design/platforms.json` 登记后照此接入。

改一次配色 / 壁纸 / 版本号 / 作者主页，跑一次同步即可传到各平台：

```sh
python3 tools/build.py --check      # 校验各平台与真源是否漂移（CI 自动跑 --target dsh）
python3 tools/build.py --sync       # 从真源同步到各平台，并在 WorkBuddy 仓库生成自包含常量模块
```

- WorkBuddy 仓库路径默认取环境变量 `PATRONUS_NIGHT_ROOT`；未设置时按与父库同级的 `../patronus-night` 推断，也可用 `--workbuddy-root /path/to/patronus-night` 显式指定。
- 同步产物：`lib/client.js` 中标记的常量与 `SOCIALS` / `LABEL_EN` 块、`package.json` 的 version；WorkBuddy 仓库的 `tools/design_generated.py`（含 `SOCIALS_EN`、`I18N`、英文静态兜底文案）与壁纸副本。
- 各平台适配包都自带生成后的资产副本（如 `patronus-night/tools/design_generated.py`），运行时不依赖本仓库路径。
- 注意：`patronus-night/packages/workbuddy/install.mjs` 顶部也有一份作者角标数据（含 `SOCIALS_EN` 与 `I18N`），改动 `design/brand.json` 的版本 / 社交链接 / GitHub 入口 / i18n 时需手动同步这一处。

## 发版

见 [docs/RELEASE.md](RELEASE.md)。发布由 `v*` tag 触发 GitHub Actions（npm Trusted Publishing / OIDC + GitHub Release），日常发版用 `npm run release:patch|minor|major`（内部调用 `tools/release.sh`）。
