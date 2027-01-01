<div align="center">

# FOYEGE · 马尔福（守护神·夜幕）

**dsh-theme-malfoy** — 为 DeepSeek Harness（DSH Web）打造的沉浸式主题：
四张 4K 壁纸每 60 秒低频轮播，浅杏橙气泡与输入框、深棕文字、助手消息半透明深色底衬，亮色壁纸下依然清晰可读。

[![npm](https://img.shields.io/badge/npm-dsh--theme--malfoy-F7BE82)](https://www.npmjs.com/package/dsh-theme-malfoy)
[![license](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![dsh](https://img.shields.io/badge/DSH-%E2%89%A50.2.0-1A0F06)](package.json)

**[中文](#中文) · [English](#english)**

</div>

![首页 · 守护神（壁纸 1）](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/01-hero-guardian.png)

## 中文

### 这一刻的界面

| | |
|---|---|
| ![壁纸 2 · 马尔福](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/02-wall-malfoy.png) | ![壁纸 3 · 起舞](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/03-wall-dance.png) |
| ![壁纸 4 · 阅读](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/04-wall-reading.png) | ![设置页](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/05-settings.png) |
| ![插件页（亮色壁纸下）](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/06-plugins.png) | |

### 特性

- **四张 4K 壁纸自动轮播（流畅优先）**：`assets/wall-1..4.png`（3840 × 2158 无损 PNG）以 240 秒为一个完整周期，每张停留 60 秒、切换时 2 秒交叉淡化。轮播由**低频 JS 每 60 秒切一次图 + CSS `opacity` 2 秒过渡**实现：仅在 2 秒淡化期间两层同时合成，其余 58 秒隐藏层 `display:none`、只剩一层静止 4K 图。这样避免了旧版 `@property <image>` 动画每帧重合成两层 4K 壁纸的问题（实测 DSH web 从 ~13 FPS 恢复到 ~60 FPS），且**零外部网络请求**（壁纸走本地路由）。开启系统「减少动态效果」时自动停留在首张壁纸。
- **一键配色不打架**：覆盖 133 个 DSH 设计 token（`--dsw-alias-*` / `--dsw-specific-*`），并叠加针对稳定 `data-*` 属性与组件局部类名的样式规则：
  - 用户气泡、输入框主体：浅杏橙 `#F7BE82`，文字深棕 `#1A0F06`（对比度 11.34:1）；占位提示 `#4A3420`（7.01:1）。
  - 正文与标题：暖白 `#F5EFE6`，次级文字 `#D6DEE4` / `#C2D0DA` / `#B4C3CF`。
  - 对话流：以每轮用户请求（`[data-chat-flow-kind="user"]`）为边界，把「发出请求 → 回答结束」整轮的行连成一片 `rgba(8, 13, 18, 0.58)` 圆角半透明玻璃，轮与轮之间留 20px 缝隙透出壁纸；次级文字在最亮壁纸均值上对比度 7.46:1，正文 10.28:1。
  - 侧边栏、顶栏、模态面板、设置 / 插件等整页：深色毛玻璃底（`backdrop-filter: blur`），在亮色壁纸下也能读清。
  - 弹出菜单 / 浮层（右键菜单、模型选择、搜索下拉）：`--dsw-menu-surface-fill`、`--dsw-alias-card-fill` 等菜单与浮层卡片 token 改为 94% 深色底，暖白文字对比度 14.79:1，避免白字压在宿主默认浅底上。
- **宿主半边只做一件事**：通过 `webServer` 注册 4 条 `exact` 静态路由 `/malfoy-bg/wall-N.png` 提供壁纸；浏览器半边失效时页面自动回落到纯色底，不白屏。
- **作者主页角标（不烧进壁纸）**：背景右下角有一枚 11px、默认 0.58 透明度的 `FOYEGE · 作者主页` 小角标，B站 / YouTube / X 每个站点各占一行、显示对应地址，**点击任意一行直接跳转该主页**；底部显示当前版本 `v0.1.1` 与「检查更新」按钮，点击后请求 npm registry 对比最新版本并提示「已是最新」或给出升级链接。鼠标靠近或键盘聚焦时才提亮，不打断阅读，也不改动壁纸 PNG 本身。
- **完全本地、无副作用**：平时不发起任何外部网络请求（仅点击站点行跳转、或点击「检查更新」时才访问对应网站 / npm registry），不读取凭据，不修改 DSH 宿主文件；卸载或停用插件时所有样式、token 覆盖与点击监听随 `ctx.effect` 自动撤销。
- **卸载干净**：`apply()` 里所有副作用都登记在 `ctx.effect`，停用或卸载时移除 `<style id="dsh-theme-malfoy">`、右下角角标、移除 `html[data-dsh-malfoy]` 属性并释放 token 覆盖。

### 安装

**方式一：从 npm 安装（推荐）**

```sh
dsh plugin --profile web add dsh-theme-malfoy
```

> 需要 DSH `>= 0.2.0-0`。安装后重启（或让 DSH 热重载）`web` profile，插件页出现「FOYEGE · 马尔福（守护神·夜幕）」条目即生效。

**方式二：在 DSH 插件市场里搜索**

在插件页搜索 `malfoy` 或 `FOYEGE · 马尔福（守护神·夜幕）`（插件发布到 npm 并进入市场索引后可见）。

**方式三：从本地源码 link 安装**

```sh
git clone https://github.com/EvilJoker/foyege-malfoy-theme.git
dsh plugin --profile web add "link:$PWD/foyege-malfoy-theme"
```

### 配置

本主题刻意不提供配置面板：四张壁纸、轮播节奏与配色都是设计的一部分。想微调可以 fork 后改 `lib/client.js` 顶部的 `WALL`、`TOKENS`，以及 `installWallpaper()` 里的 `STEP_MS` / `FADE_MS` 与 CSS 的 `transition: opacity 2s`，再运行 `npm run check`：

```sh
npm run check           # node --check + tools/verify.mjs（133 个 token、4 张壁纸、4 条路由、对比度与轮播机制）
```

本包没有运行时依赖，也不需要 `npm install`。

### 兼容性

| 环境 | 状态 |
|---|---|
| DSH Web（`dsh` 0.2.0-rc.2，Linux，干净 profile） | ✅ 实测通过：主题加载、4 壁纸轮播、输入框 / 气泡 / 对话 / 设置 / 插件页截图验收 |
| DSH Web（ContextBuddy 内置 DSH 0.4.0-rc.1，Linux，`web` profile 热加载） | ✅ 实测通过：壁纸、侧边栏玻璃、橙色输入框、插件页可读性正常 |
| DSH Web 其它 0.2.x | 理论可用（依赖 `data-*` 属性与 `--dsw-*` token 名，小版本改名可能造成局部样式失效） |
| DSH Desktop | 未实测（`dsh.client.platform` 为 `web`，桌面端若复用 Web 外壳应可用，欢迎反馈） |

若你的 DSH 版本里部分区域没有套上样式，请开 issue 并附上该页面的 DOM 片段（`data-*` 属性或类名）与截图，我会尽快适配。

### 常见问题

- **壁纸没加载 / 一片深蓝？** 宿主半边未激活（比如旧版 DSH 没有 `webServer` 服务）。此时主题仍会应用配色与透明底，只是没有壁纸图。
- **壁纸能换成自己的吗？** 可以，替换 `assets/wall-1..4.png` 为任意 PNG（建议 3840×2158 或同比例）即可，路由与文件名不变。
- **支持浅色模式吗？** 当前所有 token 的 light / dark 值一致，都是「夜幕」深色方案，会忽略系统浅色设置；这是有意的——壁纸与配色是一体的。

### 支持与打赏

这个主题**完全免费、MIT 开源**，不设付费墙，也不会有广告。如果它让你的 DSH 每天顺眼一点：欢迎点个 Star、提 issue / PR，或者把它推荐给同样在用 DSH 的朋友。

打赏入口**暂时还没有开通**——等用的人多起来，作者会在这里补上微信赞赏码 / 爱发电 / GitHub Sponsors 链接。在那之前，最好的支持就是反馈与分享。

### 目录结构

```
foyege-malfoy-theme/
├── package.json          # dsh.bundle + dsh.client 双清单，npm 元信息
├── cordis.patch.yml      # 插入插件行 id: dsh-theme-malfoy
├── lib/
│   ├── index.js          # 宿主半边：/malfoy-bg/wall-N.png 静态路由（webServer）
│   └── client.js         # 浏览器半边：token 覆盖 + 主题 CSS（未混淆）
├── assets/
│   ├── wall-1..4.png     # 4 张 3840×2158 无损壁纸
│   └── LICENSE.md        # 素材使用条款
├── locale/{zh,en}.json   # 插件市场本地化文案
├── docs/screenshots/     # README 与市场用截图
├── screenshots.json      # 截图清单（awesome-dsh-plugin 自动抓取用）
├── submission/           # 投稿草稿与提交清单
├── design/               # 多平台设计资产真源（brand / palette / platforms）
│   ├── brand.json        # 版本、角标文案、作者主页、轮播节奏、分发身份
│   ├── palette.json      # 调色板真源
│   └── platforms.json    # 平台适配包注册表
├── tools/
│   ├── verify.mjs        # 离线自检（结构 / 路由 / token / 对比度 / 轮播 / 真源）
│   └── build.py          # 多平台资产同步与漂移校验（--check / --sync）
├── LICENSE               # MIT（代码）+ 素材条款附注
└── README.md
```

### 多平台架构（一份资产，多个独立适配包）

主题家族遵循「**设计资产收敛成一份，各平台各自独立适配包**」的模式（同 Catppuccin）：分发机制各不相同的平台无法共用一个库，因此共享的是资产而非代码。

- 本仓库是**资产真源**：`design/brand.json`、`design/palette.json`、`assets/wall-1..4.png`。
- 每个平台是**独立仓库 + 独立分发**：DSH 是本仓库（npm + cordis.patch.yml）；WorkBuddy 桌面端是 [EvilJoker/patronus-night](https://github.com/EvilJoker/patronus-night)（CSS 槽位 + 本地脚本 + systemd 守卫）；新增平台在 `design/platforms.json` 登记后照此接入。
- 改一次配色 / 壁纸 / 版本号 / 作者主页，跑一次同步即可传到所有平台：

```sh
python3 tools/build.py --check   # 校验各平台与真源是否漂移（CI 自动跑 --target dsh）
python3 tools/build.py --sync    # 从真源同步到各平台，并在 WorkBuddy 仓库生成自包含常量模块
```

各平台适配包都自带生成后的资产副本（如 `patronus-night/tools/design_generated.py`），运行时不依赖本仓库路径，因此 `共享存储` 等挂载未就绪时也不会断链。

**子库（WorkBuddy 适配包）路径**
- GitHub：<https://github.com/EvilJoker/patronus-night>
- 本地：`../patronus-night`

### 作者主页

- B站：<https://space.bilibili.com/1383971575>
- YouTube：<https://www.youtube.com/@Fo_yege1664>
- X：<https://x.com/Foyege24>

### 致谢与参考

- 主题 API 与插件结构参考了 DSH 官方 `ui-theme` 设计以及社区开源插件 `dsh-yoimiya-theme`、`dsh-wallpaper-skin` 的公开实现。
- 壁纸为 `patronus-night` 主题系列素材，随本主题免费使用，详见 [`assets/LICENSE.md`](assets/LICENSE.md)。
- 本项目是**非官方粉丝向作品**，与 Warner Bros.、DeepSeek 均无关联；《哈利·波特》及其角色、世界观相关权利归其权利人所有。

### License

代码以 [MIT](LICENSE) 授权；`assets/` 下壁纸素材适用 [`assets/LICENSE.md`](assets/LICENSE.md)（可随主题使用与展示截图，禁止单独转售）。

---

## English

**FOYEGE · Malfoy (Patronus Night)** is a theme plugin for DeepSeek Harness (DSH) Web: four lossless 4K wallpapers (3840×2158) rotate every 60 seconds with a 2-second CSS crossfade over a 240-second loop, paired with apricot-orange (`#F7BE82`) user bubbles and composer on deep-brown text, warm-white body text, and translucent dark glass cards behind each conversation block (with gaps showing the wallpaper) plus full-page panels so everything stays readable over bright artwork.

- **Performance-first carousel**: a low-frequency 60s JS timer swaps the wallpaper with a 2-second CSS `opacity` crossfade, so only one static 4K layer is composited for 58s of every 60s (responsive even under CPU software rendering); respects `prefers-reduced-motion`. The host half only registers four exact static routes (`/malfoy-bg/wall-N.png`); no external network calls, no credentials, no host file edits.
- **Subtle author credit**: a low-opacity 11px `FOYEGE · Author Homepages` badge sits in the bottom-right corner over the wallpaper (never baked into the PNG), with Bilibili / YouTube / X on separate lines — each line is a clickable link that opens the corresponding homepage. A footer shows the current version (`v0.1.1`) and a "Check for updates" button that queries the npm registry on click and reports whether a newer version is available. It brightens only on hover/focus.
- **Clean uninstall**: every side effect is registered with `ctx.effect`; disabling the plugin removes the injected `<style>`, the credit badge and its click listener, and restores tokens.
- **Self-check**: `npm run check` verifies manifest, asset integrity, 133 tokens, routing handlers, CSS balance, carousel timing and WCAG contrast — with Node alone, no dependencies.

### Install

```sh
dsh plugin --profile web add dsh-theme-malfoy
# or from a clone:
dsh plugin --profile web add "link:$PWD/foyege-malfoy-theme"
```

Tested on DSH Web `0.2.0-rc.2` (clean profile, Linux) and ContextBuddy-bundled DSH `0.4.0-rc.1` (Linux, `web` profile, hot-loaded). Requires DSH `>= 0.2.0-0`. DSH Desktop is untested.

### Free & Donations

The theme is **free and MIT-licensed** — no paywall, no ads. If it makes your DSH nicer to look at, star the repo, open issues/PRs, or share it. A donation link (WeChat / Afdian / GitHub Sponsors) is **not open yet**; it will be added here once the user base grows.

### Creator links

[Bilibili](https://space.bilibili.com/1383971575) · [YouTube](https://www.youtube.com/@Fo_yege1664) · [X](https://x.com/Foyege24)

### Multi-platform architecture

One set of design assets, one independent adaptor package per platform (the Catppuccin model): this repo is the **source of truth** (`design/*.json`, `assets/wall-1..4.png`), while each platform ships its own self-contained package — DSH here (npm), WorkBuddy desktop at [EvilJoker/patronus-night](https://github.com/EvilJoker/patronus-night) (CSS slot + local scripts). Run `python3 tools/build.py --check` to detect drift or `--sync` to propagate asset changes; every adaptor embeds generated constants so it never depends on another repo's path at runtime.

**Child repo (WorkBuddy adaptor)**
- GitHub: <https://github.com/EvilJoker/patronus-night>
- Local: `../patronus-night`

### Disclaimer

Unofficial fan-made project, not affiliated with Warner Bros. or DeepSeek. Harry Potter characters and related rights belong to their respective owners. Wallpaper art is covered by [`assets/LICENSE.md`](assets/LICENSE.md).

### License

Code: [MIT](LICENSE). Wallpapers: [`assets/LICENSE.md`](assets/LICENSE.md).
