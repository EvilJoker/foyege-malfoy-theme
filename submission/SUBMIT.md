# 投稿清单（dsh-theme-malfoy / foyege-malfoy-theme）

> 目标：**免费开源、先积累用户，后续再开打赏**。所有条目均不带付费/赞助链接（README 只留了「打赏暂未开通」的说明）。
> 下单前逐项打勾；涉及外部公开发布的动作请由仓库所有者执行或明确授权后执行。

## 0 · 发布前准备（按顺序）

- [ ] **建 GitHub 公开仓库并推送**（仓库地址需与 `package.json` 的 `repository` 完全一致）：
  ```sh
  gh repo create EvilJoker/foyege-malfoy-theme --public --source=. --remote=origin --push
  ```
  若仓库已存在则改为 `git remote add origin git@github.com:EvilJoker/foyege-malfoy-theme.git && git push -u origin main`。
- [ ] **加仓库 topic**（awesome-dsh-plugin 的 CI 会检查）：`dsh-plugin`、`dsh-theme`、`dsh-skin`、`deepseek-harness`。
  ```sh
  gh repo edit EvilJoker/foyege-malfoy-theme --add-topic dsh-plugin,dsh-theme,dsh-skin,deepseek-harness
  ```
- [ ] **确认 `screenshots.json` 的 6 张图在默认分支可访问**（路径相对于仓库根、仓库公开、图片随提交入库）。
- [ ] **确认仓库创建已满 24 小时**（awesome-dsh-plugin 硬性要求，CI 自动检查；新建当天提交必被拒）。
- [ ] **发布 npm 包**（包名 `dsh-theme-malfoy`，已确认 npmjs 上 404 可占）：
  ```sh
  # 本机默认 registry 是内网镜像，发布须显式指定 npmjs，并先登录个人 npm 账号
  npm login --registry https://registry.npmjs.org
  npm publish --registry https://registry.npmjs.org --access public
  ```
  发布前再看一眼 `package.json` 的 `version`（0.1.0）、`files`（lib/assets/locale/cordis.patch.yml/README/LICENSE/screenshots.json）、`repository`、`engines.dsh`。
  发布后验证：`curl -s https://registry.npmjs.org/dsh-theme-malfoy | head -c 200`，并另建一个干净 profile 实测 `dsh plugin --profile web add dsh-theme-malfoy`。

## 1 · awesome-dsh-plugin（已调研，格式已核对）

- 仓库：https://github.com/awesome-dsh-plugin/awesome-dsh-plugin
- PR 只需新增一个文件：`data/plugins/EvilJoker__foyege-malfoy-theme.yml`，内容直接用本目录的 [`awesome-dsh-plugin.yml`](./awesome-dsh-plugin.yml)。
- 要求核对：
  - [x] `package.json` 声明了 `dsh.bundle.patch`（`./cordis.patch.yml`）与 `dsh.client`；
  - [x] 代码真实可运行、非占位；
  - [ ] 仓库满 24 小时（见上）；
  - [ ] 已加 `dsh-plugin` topic；
  - [x] 描述只陈述功能、无营销词、无 `: ` 裸冒号问题（英文描述整体加单引号）。
- 提交后不要手改 README（由维护脚本生成）。

## 2 · dsh-skin-market / dsh-market

- 先看该仓库最新的提交说明（不同时期可能是 `registry/skins/<owner>__<repo>.yml` 或在仓库开 issue），核心字段通常包括：仓库地址、npm 包名、`dsh.bundle` + `dsh.client` 声明、`cordis.patch.yml` 与包名一致、预览截图。
- 本项目已具备：
  - `dsh.bundle.patch` → `./cordis.patch.yml`，`insert` 行 `id: dsh-theme-malfoy` / `name: dsh-theme-malfoy`；
  - `dsh.client`：`{ platform: "web", inject: [], immediately: true }`；
  - 预览图：`docs/screenshots/*.png` + `screenshots.json`；
  - 市场文案：`locale/zh.json`、`locale/en.json` 的 `meta.title` / `meta.description`。
- 本地 DSH 插件市场的自建仓库索引（`dshmarket`）也会抓 npm 包，npm 发布后通常无需单独操作。

## 3 · 其它可投目录（建议按用户量逐步投）

| 去处 | 入口 | 说明 |
|---|---|---|
| dsh-plugin.org | 网站提交入口 / 对应 GitHub 仓库 PR | 社区插件目录，投递前核对最新表单字段 |
| deepseekharnessplugins.com | 站点 Submit 表单 | 填仓库地址、npm 包名、分类 theme、描述（英文） |
| dsh.so / dshhub.org | 站点提交入口 | 第三方聚合站，通常自动同步 awesome 列表或 npm |
| GitHub Topics | 仓库 topic `dsh-plugin` | 所有目录/爬虫的通用索引信号 |

## 4 · 后续（等用户量起来再做）

- [ ] 开通打赏：在 README「支持与打赏」和 GitHub Sponsors（`.github/FUNDING.yml`）补微信赞赏码 / 爱发电 / GitHub Sponsors 链接；正文与安装说明**不设付费**。
- [ ] 按实际用户反馈补 DSH Desktop 实测、其它 0.2.x 版本的适配 issue。
- [ ] 规划 FOYEGE 主题系列跨系统扩展（其它宿主的皮肤插件）时，单独建仓库并保持本仓库只做 DSH。
