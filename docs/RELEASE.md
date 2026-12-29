# 发布与版本规划 / Release & versioning

面向维护者：如何把 `dsh-theme-malfoy` 发到 npm 并让 GitHub Actions 自动产出 Release。

## 一、两条发布路径

npm 的 OIDC Trusted Publishing 有一个先决条件：**包必须已经存在于 registry 上，才能配置 Trusted Publisher**。因此首版与后续版本走不同的路：

| | 首版 `0.1.0`（包还不存在） | 之后每一版 |
|---|---|---|
| 谁发布 | 本机手工 `npm publish`，过账号 2FA | 推 `v*` tag，CI 用 OIDC 自动发布 |
| 验证码 | 需要 TOTP 6 位动态码 | 不需要，也不存 npm token |
| 原因 | npm 不允许给不存在的包配置 Trusted Publisher | Trusted Publisher 已配好 |

> 恢复码（recovery codes）**不能用于 `npm publish`**；用恢复码登录会触发 npm 的 72 小时安全冻结，期间禁止发布、禁止创建 token。只从 Google Authenticator 读当前 6 位动态码。

## 二、首版发布（一次性）

1. 确认已登录：`npm whoami --registry=https://registry.npmjs.org/`（应为 `ashtonsun`）。
2. 自检：`npm run check`。
3. 从认证器读取当前 6 位动态码，立刻执行：

   ```sh
   npm publish --registry=https://registry.npmjs.org/ --access public --otp=<6位动态码>
   ```

4. 校验：`npm view dsh-theme-malfoy version` 返回 `0.1.0`。

## 三、配置 Trusted Publisher（首版发完后一次性）

在 npmjs.com 登录 → 打开 <https://www.npmjs.com/package/dsh-theme-malfoy/access> → **Publishing access** → **Add trusted publisher**，填写：

- Publisher: **GitHub Actions**
- Repository owner: `EvilJoker`
- Repository name: `foyege-malfoy-theme`
- Workflow filename: `release.yml`
- Environment name: 留空

保存后，`.github/workflows/release.yml` 即可免 token、免动态码发布，并自动生成 provenance 证明。

## 四、之后的日常发版

```sh
# 1. 改代码、按需递增 lib/client.js 里的 ASSET_V（换壁纸时必须）
npm version patch   # 或 minor / major：改 package.json + 提交 + 打 tag
git push --follow-tags
```

推送 `v*` tag 后 `release.yml` 自动执行：校验 tag 与 `package.json` 版本一致 → `npm run check` → OIDC 发布 npm → `npm pack` → 创建 GitHub Release（自动生成 release notes 并附 `.tgz`）。

`release.yml` 对「该版本已在 npm 上」做了幂等跳过：所以首版手工发完 `0.1.0` 后直接 `git tag v0.1.0 && git push origin v0.1.0`，也能跑通并得到第一个 GitHub Release，不会因重复发布而报错。

## 五、版本规划建议

采用语义化版本，考虑到 `0.x` 阶段用户的 `^0.1.0` 只匹配 `0.1.x`：

| 变化 | 版本号 | 例子 |
|---|---|---|
| 修 bug、调对比度、改文案 | `0.1.1` / `0.1.2`（patch） | 某页面选择器修复 |
| 用户可感知的视觉或功能变化 | `0.2.0`（minor） | 换壁纸、改配色、适配新版 DSH |
| 样式与接口定型、外部用户稳定使用 | `1.0.0`（major） | DSH 正式版跑稳后再考虑 |

两条与版本号无关、但每次发版都要检查的规则：

1. **换壁纸必须递增 `lib/client.js` 的 `ASSET_V`**，即便只是 patch。否则用户浏览器会缓存旧图 `Cache-Control: max-age=86400`（24 小时）。
2. **主题靠 `[data-*]` 与 CSS Modules `_局部名` 匹配 DSH 内部 DOM**，而 DSH 仍在快速迭代（本机实测过 `0.2.0-rc.2` 与 `0.4.0-rc.1`）。每次 DSH 升级后应跑一次界面实测，若结构变化则在 README 兼容表补一行并视情况发新 minor。

## 六、排查

- `E401 Unable to authenticate`：npm Trusted Publisher 的 owner/repo/workflow 与 OIDC 声明不一致，或 workflow 文件名写错。
- `E422 Failed to validate repository information`：`package.json` 的 `repository.url` 与 Trusted Publisher 注册的仓库不一致。
- `403 Two-factor authentication ... required to publish`：只在手工首版发布时出现，需要 `--otp`；不要用恢复码。
- CI 在 Actions 页面可见：`https://github.com/EvilJoker/foyege-malfoy-theme/actions`。
