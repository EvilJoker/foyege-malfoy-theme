<div align="center">

# FOYEGE · 马尔福（守护神·夜幕）

**给 DeepSeek Harness（DSH）的 4K 壁纸主题**  
四张壁纸自动轮播 · 杏橙气泡 · 夜幕毛玻璃

[![npm](https://img.shields.io/badge/npm-dsh--theme--malfoy-F7BE82)](https://www.npmjs.com/package/dsh-theme-malfoy)
[![license](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![dsh](https://img.shields.io/badge/DSH-%E2%89%A50.1-1A0F06)](package.json)

[中文](#中文) · [English](#english)

</div>

![首页 · 守护神（壁纸 1）](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/01-hero-guardian.png)

## 中文

### 预览

| | |
|---|---|
| ![壁纸 2 · 马尔福](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/02-wall-malfoy.png) | ![壁纸 3 · 起舞](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/03-wall-dance.png) |
| ![壁纸 4 · 阅读](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/04-wall-reading.png) | ![设置页](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/05-settings.png) |
| ![插件页（亮色壁纸下）](https://raw.githubusercontent.com/EvilJoker/foyege-malfoy-theme/main/docs/screenshots/06-plugins.png) | |

### 特性

- **四张 4K 壁纸，每分钟换一张**——淡入淡出很轻，不抢注意力，也不拖慢界面；系统开了「减少动态效果」时会安静地停在第一张。
- **亮色壁纸上照样读得清**——杏橙色气泡和输入框配深棕文字，正文是暖白色；每一轮对话都是一张半透明的深色卡片，背后壁纸若隐若现；侧栏、设置、弹窗和右键菜单都压了一层深色毛玻璃。
- **右下角一枚小角标**——淡淡地列出 B站 / YouTube / X 主页，点一下直达；旁边有版本号和「检查更新」。底部「中文 / EN」可一键切换中英文，默认跟随系统语言并记住选择。不挡内容，鼠标靠近才变亮。
- **平时不联网**——只有你点主页链接或「检查更新」时才会访问网络；不读凭据，不改 DSH 本身的文件。
- **卸得干净**——停用插件，界面立刻回到原样，不留配置、不留垃圾文件。

### 安装

需要 DSH `0.1.0` 或更新版本（`0.2.0` 起有完整壁纸轮播，更早版本自动降级为配色）：

```sh
dsh plugin --profile web add dsh-theme-malfoy
```

重启（或重载）`web` profile，插件页出现「FOYEGE · 马尔福（守护神·夜幕）」即生效。也可以在 DSH 插件市场里搜索 `malfoy` 安装。

> 从源码安装、想换自己的壁纸、或者想了解实现与多平台结构，见 [docs/DEVELOPING.md](docs/DEVELOPING.md)。

### 兼容性

| 环境 | 情况 |
|---|---|
| DSH Web | ✅ 实测可用（0.2.0-rc.2、0.4.0-rc.1）；其他版本按能力自动降级 |
| DSH Desktop | 待实测 |

如果个别页面没套上样式，开个 issue 带上截图和 DSH 版本号就行，我会尽快补上。

### 常见问题

- **只看到深色配色、没有壁纸？** 旧版 DSH 还没有壁纸服务，主题会自动降级为配色；升级到 0.2.0 以上即可看到四张壁纸轮播。
- **能把壁纸换成自己的吗？** 可以，见 [docs/DEVELOPING.md](docs/DEVELOPING.md)。
- **有浅色模式吗？** 没有。「夜幕」和浅色界面是两种气质，这里从头到尾都是夜景。

### 其他平台

同一套壁纸和配色也做成了 **WorkBuddy 桌面端皮肤**（npm `patronus-night`，终端运行 `npx patronus-night` 安装）：[EvilJoker/patronus-night](https://github.com/EvilJoker/patronus-night)。

### 支持 FOYEGE

主题**完全免费、MIT 开源**，没有付费墙，也不会有广告。做这个主题纯粹是出于对 FOYEGE 的马尔福的喜爱，所以也把 FOYEGE 的主页链接内置在了角标里。觉得好看的话，去 GitHub 点个 Star，或者推荐给同样在用 DSH 的朋友；有问题、有需求、有想法，欢迎在 [Issues](https://github.com/EvilJoker/foyege-malfoy-theme/issues) 里留言，后续会持续把更多 FOYEGE 马尔福的照片更新进主题里。打赏入口暂时没开，等用的人多起来再补在这里。

作者主页：[B站](https://space.bilibili.com/1383971575) · [YouTube](https://www.youtube.com/@Fo_yege1664) · [X](https://x.com/Foyege24)

### 致谢与声明

- 主题结构与思路参考了 DSH 官方 `ui-theme`，以及社区插件 `dsh-yoimiya-theme`、`dsh-wallpaper-skin` 的公开实现。
- 壁纸是「守护神·夜幕」系列素材，随主题免费使用，详见 [assets/LICENSE.md](assets/LICENSE.md)。
- 本项目是非官方粉丝作品，与 Warner Bros.、DeepSeek 均无关联；《哈利·波特》及其角色、世界观的相关权利归其权利人所有。

### License

代码以 [MIT](LICENSE) 授权；`assets/` 下的壁纸素材适用 [assets/LICENSE.md](assets/LICENSE.md)（可随主题使用、可截图展示，请勿单独转售）。

---

## English

**FOYEGE · Malfoy (Patronus Night)** is a theme for DeepSeek Harness (DSH) Web: four 4K wallpapers that change every minute, apricot-orange bubbles and composer, warm-white text, and frosted dark glass behind every turn, page and popover — so everything stays readable over bright artwork.

### Features

- **Four 4K wallpapers, one per minute** — soft fade, light on performance; pauses on the first wallpaper when reduced motion is on.
- **Readable on any wallpaper** — apricot `#F7BE82` bubbles and composer with deep-brown text, warm-white body copy, and dark frosted glass for the sidebar, settings, popovers and each conversation turn.
- **A tiny credit badge** — bottom-right, low-key: links to Bilibili / YouTube / X, the current version, and a "Check for updates" button. Brightens only on hover.
- **Quiet by default** — no network requests unless you click a creator link or "Check for updates". No credentials read, no host files touched.
- **Clean removal** — disable the plugin and the UI is back to normal.

### Install

Requires DSH `>= 0.1.0` (full wallpaper rotation from 0.2.0; older versions fall back to colors):

```sh
dsh plugin --profile web add dsh-theme-malfoy
```

Restart (or reload) the `web` profile and look for "FOYEGE · 马尔福（守护神·夜幕）" on the plugins page. You can also search `malfoy` in the DSH plugin marketplace.

### Also for WorkBuddy

The same wallpapers and palette are available as a WorkBuddy desktop skin (npm `patronus-night`, install with `npx patronus-night`): [EvilJoker/patronus-night](https://github.com/EvilJoker/patronus-night).

### Support FOYEGE

The theme is free and MIT-licensed — no paywall, no ads. It was made purely out of love for FOYEGE's Malfoy, and FOYEGE's homepage links are built into the bottom-right badge. If you like it, star the repo or share it with a friend; questions, requests and ideas are welcome in [Issues](https://github.com/EvilJoker/foyege-malfoy-theme/issues), and more FOYEGE Malfoy photos will keep being added in future updates. Donations are not open yet.

Creator: [Bilibili](https://space.bilibili.com/1383971575) · [YouTube](https://www.youtube.com/@Fo_yege1664) · [X](https://x.com/Foyege24)

### Disclaimer & License

Unofficial fan-made theme; not affiliated with Warner Bros. or DeepSeek. Code under [MIT](LICENSE); wallpaper art under [`assets/LICENSE.md`](assets/LICENSE.md). Development notes (source install, custom wallpapers, architecture) are in [docs/DEVELOPING.md](docs/DEVELOPING.md).
