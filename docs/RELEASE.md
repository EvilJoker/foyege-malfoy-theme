# 发布与版本规划 / Release & versioning

面向维护者：**打上 `v*` tag 即自动完成整套发布**，长期免手工操作。

## 一、日常发版（唯一需要记住的命令）

改完代码、提交后，在本仓库执行一条命令即可：

```sh
npm run release:patch     # 修 bug / 调样式 → 0.1.1
npm run release:minor     # 换壁纸 / 新增视觉或功能 → 0.2.0
npm run release:major     # 定型 → 1.0.0
```

它会依次做：检查在 `main` 分支、检查工作区干净、`npm run check` 自检、`npm version` 改版本号并提交 + 打 `v*` tag、`git push origin main --follow-tags`。

如果你更喜欢自己控制每一步，等价于：

```sh
npm version patch         # 或 minor / major
git push --follow-tags
```

推送 `v*` tag 后，`.github/workflows/release.yml` 会自动完成：

1. 校验 tag 与 `package.json` 版本一致（不一致直接失败）；
2. `npm run check`（94 个 token、4 张壁纸、静态路由、对比度、卸载清理）；
3. **发布 npm**（OIDC Trusted Publishing，免 token、免 2FA、带 provenance 签名）；
4. 轮询 registry 确认版本真正可见（防 npm staged publishing 卡在待批准）；
5. `npm pack` 打包 `.tgz`；
6. 创建 GitHub Release，自动生成 release notes 并附上 `.tgz`。

进度页：<https://github.com/EvilJoker/foyege-malfoy-theme/actions>

## 二、一次性配置（让第 3 步长期自动，只需做一次）

npm 发布需要鉴权，二选一；**推荐 1**，两者可同时配置（1 优先、2 兜底）。

### 方式 1：OIDC Trusted Publisher（推荐，无密钥、免 2FA）

在 npmjs.com 登录你的 npm 账号 → 打开 <https://www.npmjs.com/package/dsh-theme-malfoy/access> → **Publishing access** → **Set up connection / Add trusted publisher**，选择 **GitHub Actions**，填写：

| 字段 | 值 |
|---|---|
| Repository owner | `EvilJoker` |
| Repository name | `foyege-malfoy-theme` |
| Workflow filename | `release.yml` |
| Environment name | 留空 |

⚠️ 这一步属于 npm **账号级安全设置变更**，npm 会要求用账号的 **2FA（认证器 6 位码或安全密钥）**确认，bypass-2FA token 不能代替。配好后，以后每次打 tag 都不再需要任何 2FA 或 token，且发布产物带 provenance 签名。

> 先决条件已满足：`dsh-theme-malfoy` 已在 npm 上存在（首版 `0.1.0` 已发布），所以现在可以直接配置。

### 方式 2：仓库 Secret `NPM_TOKEN`（兜底，若一时不便做 2FA 确认）

在 npmjs.com → Access Tokens 建一个 **Granular Access Token**：权限 `Read and write`（或仅此包）、勾选 **Bypass two-factor authentication**。把生成的 `npm_...` 值存到 GitHub 仓库 → Settings → Secrets and variables → Actions → New repository secret，名为 `NPM_TOKEN`。

则 workflow 在没配 Trusted Publisher 时会自动改用该 token 发布。注意 token 需按 npm 有效期轮换；OIDC 配好后可删掉该 Secret。

> 恢复码（recovery codes）**不能用于 `npm publish`**，用恢复码登录还会触发 npm 的 72 小时安全冻结（禁止发布、禁止建 token）。

## 三、已完成的里程碑

- `0.1.0`：npm 首版（带 2 个 provenance 签名）+ GitHub Release `v0.1.0`。
- **OIDC Trusted Publisher 已配置并激活为 `Status: Valid`**（`EvilJoker/foyege-malfoy-theme` + `release.yml`）；临时 bypass-2FA token 已删除，账号不再依赖长寿 token。
- `0.1.1`：通过 `npm run release:patch` 打 `v0.1.1` tag，**由 GitHub Actions 全自动完成**：自检 → OIDC 发布 npm（带 provenance）→ 确认 registry 可见 → 创建 GitHub Release `v0.1.1` 并附 `.tgz`。整条长期自动发布链路已实测跑通。
- `0.1.2`：补发带完整右下角作者主页角标的 `lib/client.js`（`0.1.1` 发布的 client 为旧版），同时把 `engines.dsh` 放宽到 `>=0.1.0-0`。同样由 tag 触发自动发布。
- `0.2.0`：DSH Web（Windows / WSL）与 Desktop 全端实测通过后的正式版；与 WorkBuddy 子库 `patronus-night@0.2.0` 版本号对齐，封面角标改为发版时自动同步，不再写死。
- `0.3.0`：角标中 / 英双语切换（默认跟随系统语言，`localStorage` 记住手动选择，整张角标文案两套；真源 `design/brand.json` 的 `i18n` 与 `labelEn/titleEn/starText*`），与子库 `patronus-night@0.3.0` 同步发布。

## 四、版本规划建议

语义化版本；`0.x` 阶段 npm 中 `^0.1.0` 只匹配 `0.1.x`，用户不会被你的视觉大改被动升级。

| 变化 | 版本号 | 例子 |
|---|---|---|
| 修 bug、调对比度、改文案 | `0.1.1` / `0.1.2`（patch） | 某页面选择器修复 |
| 用户可感知的视觉或功能变化 | `0.2.0`（minor） | 换壁纸、改配色、适配新版 DSH |
| 样式与接口定型、外部用户稳定使用 | `1.0.0`（major） | DSH 正式版跑稳后再考虑 |

两条与版本号无关、但每次发版都要检查的规则：

1. **换壁纸必须递增 `lib/client.js` 的 `ASSET_V`**，即便只是 patch。否则用户浏览器会缓存旧图 `Cache-Control: max-age=86400`（24 小时）。
2. **主题靠 `[data-*]` 与 CSS Modules `_局部名` 匹配 DSH 内部 DOM**，而 DSH 仍在快速迭代（本机实测过 `0.2.0-rc.2` 与 `0.4.0-rc.1`）。每次 DSH 升级后应跑一次界面实测，若结构变化则在 README 兼容表补一行并视情况发新 minor。

## 五、幂等与排查

- `release.yml` 对「该版本已在 npm 上」做了幂等跳过：`0.1.0` 手工发完后直接 `git tag v0.1.0 && git push origin v0.1.0` 也能跑通、只建 Release，不报错。
- `E401 Unable to authenticate`：Trusted Publisher 的 owner/repo/workflow 与 OIDC 声明不一致，或 workflow 文件名写错。
- `E422 Failed to validate repository information`：`package.json` 的 `repository.url` 与 Trusted Publisher 注册的仓库不一致。
- `not visible on npm after publish (may be staged)`：npm 新包/新版本进了暂存区待网页批准；确认 Trusted Publisher 或 `NPM_TOKEN` 已生效后重跑该 workflow。
- `403 Two-factor authentication ... required to publish`：只会出现在手工发布时，需要 `--otp`；不要用恢复码。
