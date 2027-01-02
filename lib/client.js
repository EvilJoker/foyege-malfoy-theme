// dsh-theme-malfoy — 浏览器半边（FOYEGE · Malfoy / 守护神·夜幕）
//
// 由包的 ./client 导出注册进 DSH Web 模块加载器；cordis 采纳 exports 上的
// apply / inject 作为插件对象。
//
// 三件事：
//   1. 四张 4K 壁纸每 60 秒轮播（低频 JS 切图 + CSS 2 秒交叉淡化，240 秒一循环）
//   2. 通过 theme.overrideTokens 写一套固定的深色玻璃 + 浅杏橙调色板
//      （light / dark 两种偏好下取值相同，因此不受系统明暗切换影响）
//   3. 注入主题样式表：侧边栏玻璃、助手消息底衬、橙色用户气泡与输入框
//   4. 右下角低存在感 DOM 角标：提醒 FOYEGE 的 B站 / YouTube / X 主页
//
// 选择器策略：DSH 组件样式表使用 CSS Modules（哈希 + 局部名），哈希随构建
// 变化。这里只使用稳定的 data-* 属性与 [class*="_局部名"] 子串匹配，不写死
// 哈希前缀。
//
// 所有副作用都登记在 ctx.effect 上：禁用或卸载插件时页面会完全复原。
window.__ModuleLoader__.load({
  id: 'dsh-theme-malfoy',
  factory: () => {
    var module = { exports: {} }
    var exports = module.exports

    // ── 资源 ──────────────────────────────────────────────────────
    // 与 lib/index.js 的 exact 路由一一对应；改过 assets/ 里的文件要递增
    // ASSET_V，让浏览器缓存失效（路由只按 pathname 匹配，查询串不影响命中）。
    const BG = '/malfoy-bg'
    const ASSET_V = '1'
    const asset = (file) => `${BG}/${file}?v=${ASSET_V}`
    const WALL = [1, 2, 3, 4].map((n) => asset(`wall-${n}.png`))

    // ── 调色板 ────────────────────────────────────────────────────
    // overrideTokens 要求每个 token 都是 { light, dark } 值对（运行时校验会
    // 拒绝裸字符串）。主题在两套系统偏好下保持同一套外观，所以两边同值。
    const p = (value) => ({ light: value, dark: value })

    const APRICOT = '#F7BE82' // 浅杏橙：气泡、输入框、强调
    const APRICOT_HI = '#FFD3A3'
    const INK = '#1A0F06' // 杏橙上的深棕文字
    const TEXT = '#F5EFE6' // 深色玻璃上的暖白正文
    const TEXT_2 = '#D6DEE4'
    const TEXT_3 = '#C2D0DA' // 过程行 / 图标行次级文字：提亮以保证深色玻璃上可读
    const TEXT_DIM = '#9AAEBB'
    const NIGHT = '#0B131A'

    const TOKENS = {
      // ── 底色 / 表面 ────────────────────────────────────────────
      // bg-base 必须完全透明：DSH 会在 frame 等多层容器上铺它，任何不透明
      // 值都会把壁纸盖住。需要承载内容的表面改用下面几层半透明深色。
      '--dsw-alias-bg-base': p('rgba(11, 19, 26, 0)'),
      '--dsw-alias-bg-layer-1': p('rgba(9, 15, 21, 0.62)'),
      '--dsw-alias-bg-layer-2': p('rgba(12, 20, 28, 0.84)'),
      '--dsw-alias-bg-layer-3': p('rgba(16, 26, 36, 0.88)'),
      '--dsw-alias-bg-overlay': p('rgba(9, 16, 23, 0.94)'),
      '--dsw-alias-bg-document-preview': p('rgba(9, 16, 23, 0.94)'),
      '--dsw-alias-bg-module-platform': p('rgba(247, 190, 130, 0.06)'),
      '--dsw-alias-bg-multi-select': p('rgba(247, 190, 130, 0.18)'),
      '--dsw-alias-bg-skeleton': p('rgba(255, 255, 255, 0.07)'),
      '--dsw-alias-bg-mask-1': p('rgba(5, 10, 14, 0.16)'),
      '--dsw-alias-bg-mask-2': p('rgba(5, 10, 14, 0.28)'),
      '--dsw-alias-bg-mask-3': p('rgba(5, 10, 14, 0.42)'),
      '--dsw-alias-bg-mask-drop': p('rgba(5, 10, 14, 0.34)'),
      '--dsw-alias-bg-mask-photo': p('rgba(5, 10, 14, 0.50)'),

      // ── 浮层 / 菜单 ────────────────────────────────────────────
      // 共享菜单（右键菜单 / 模型浮层 / 搜索下拉）的材质由 MenuSurface 的
      // .material 使用 --dsw-menu-surface-fill 绘制，必须先于文字色覆盖为
      // 深色高不透明底，否则暖白文字压在宿主默认浅底上会看不清。
      '--dsw-menu-surface-fill': p('rgba(9, 15, 21, 0.94)'),
      '--dsw-alias-menu-group-header-fill': p('rgba(12, 20, 28, 0.96)'),
      '--dsw-alias-menu-icon': p('#C2CED8'),
      '--dsw-menu-backdrop-filter': p('blur(10px) saturate(1.1)'),
      '--dsw-specific-menu': p('rgba(10, 17, 24, 0.92)'),
      '--dsw-specific-tip': p('rgba(16, 26, 36, 0.96)'),
      '--dsw-alias-tooltip-bg': p('rgba(16, 26, 36, 0.96)'),
      '--dsw-alias-toast-bg': p('rgba(16, 26, 36, 0.96)'),
      '--dsw-specific-login-input': p('rgba(10, 17, 24, 0.72)'),

      // ── 侧边栏 ─────────────────────────────────────────────────
      '--dsw-specific-sidebar-fill': p('rgba(8, 13, 18, 0.62)'),
      '--dsw-specific-sidebar-nav-item-hover': p('rgba(247, 190, 130, 0.10)'),
      '--dsw-specific-sidebar-nav-item-active': p('rgba(247, 190, 130, 0.18)'),
      '--dsw-specific-sidebar-nav-item-active-accent': p('rgba(247, 190, 130, 0.30)'),

      // ── 气泡 / 输入框 ──────────────────────────────────────────
      '--dsw-specific-bubble': p(APRICOT),
      '--dsw-specific-bubble-highlight': p(APRICOT_HI),
      '--dsw-specific-input-major': p(APRICOT),
      '--dsw-specific-selector': p('rgba(26, 15, 6, 0.10)'),

      // ── 文字 ───────────────────────────────────────────────────
      '--dsw-alias-label-primary': p(TEXT),
      '--dsw-alias-label-primary-bluish': p(TEXT),
      '--dsw-alias-label-primary-dimmed': p(TEXT),
      '--dsw-alias-label-primary-foreground': p(INK),
      '--dsw-alias-label-primary-inverted': p(INK),
      '--dsw-alias-label-secondary': p(TEXT_2),
      '--dsw-alias-label-tertiary': p(TEXT_3),
      '--dsw-alias-label-caption': p('#B4C3CF'),
      '--dsw-alias-label-dimmed': p(TEXT_DIM),
      '--dsw-alias-label-document-preview': p('#E9EFF3'),
      '--dsw-alias-link': p(APRICOT_HI),

      // ── 品牌 / 强调 ────────────────────────────────────────────
      '--dsw-alias-brand-primary': p(APRICOT),
      '--dsw-alias-brand-primary-invert': p(INK),
      '--dsw-alias-brand-text': p(APRICOT),
      '--dsw-alias-state-business-primary': p(APRICOT),
      '--dsw-alias-state-business-tertiary': p('rgba(247, 190, 130, 0.18)'),

      // ── 描边 ───────────────────────────────────────────────────
      '--dsw-alias-border-l1': p('rgba(247, 190, 130, 0.16)'),
      '--dsw-alias-border-l2': p('rgba(247, 190, 130, 0.26)'),
      '--dsw-alias-border-l2-darkmode-thin': p('rgba(247, 190, 130, 0.16)'),
      '--dsw-alias-border-l3': p('rgba(247, 190, 130, 0.34)'),
      '--dsw-alias-border-l4': p('rgba(247, 190, 130, 0.44)'),
      '--dsw-alias-border-inverted': p('rgba(247, 190, 130, 0.50)'),
      '--dsw-alias-border-inverted2': p('rgba(247, 190, 130, 0.30)'),

      // ── 交互态 ─────────────────────────────────────────────────
      '--dsw-alias-interactive-bg-hover': p('rgba(247, 190, 130, 0.12)'),
      '--dsw-alias-interactive-bg-hover-accent': p('rgba(247, 190, 130, 0.22)'),
      '--dsw-alias-interactive-bg-hover-danger': p('rgba(255, 107, 97, 0.18)'),
      '--dsw-alias-interactive-bg-hover-solid': p('rgba(30, 40, 50, 0.92)'),
      '--dsw-alias-interactive-bg-active': p('rgba(247, 190, 130, 0.20)'),

      // ── 按钮 ───────────────────────────────────────────────────
      '--dsw-alias-button-primary-fill': p(APRICOT),
      '--dsw-alias-button-primary-hover': p(APRICOT_HI),
      '--dsw-alias-button-primary-dimmed': p('rgba(247, 190, 130, 0.38)'),
      '--dsw-alias-button-info-fill': p(APRICOT),
      '--dsw-alias-button-info-hover': p(APRICOT_HI),
      '--dsw-alias-button-contrast-fill': p('#0E171F'),
      '--dsw-alias-button-elevated-fill': p('rgba(24, 33, 42, 0.92)'),
      '--dsw-alias-button-floating-fill': p('rgba(10, 17, 24, 0.72)'),
      '--dsw-alias-button-floating-hover': p('rgba(16, 26, 36, 0.86)'),
      '--dsw-alias-button-tool-bar-fill': p('rgba(12, 20, 28, 0.55)'),
      '--dsw-alias-button-tool-bar-fill-invisible': p('rgba(0, 0, 0, 0)'),
      '--dsw-alias-button-tool-bar-hover': p('rgba(247, 190, 130, 0.16)'),
      '--dsw-alias-button-ghost-active-fill': p('rgba(247, 190, 130, 0.18)'),
      '--dsw-alias-button-ghost-active-hover': p('rgba(247, 190, 130, 0.26)'),
      '--dsw-alias-button-ghost-active-border': p('rgba(247, 190, 130, 0.36)'),

      // ── 语义状态 ───────────────────────────────────────────────
      '--dsw-alias-state-success-primary': p('#8FD9A8'),
      '--dsw-alias-state-success-secondary': p('#B7EACB'),
      '--dsw-alias-state-success-tertiary': p('rgba(143, 217, 168, 0.16)'),
      '--dsw-alias-state-warn-primary': p('#FFC66E'),
      '--dsw-alias-state-warn-secondary': p('#FFE0B0'),
      '--dsw-alias-state-warn-tertiary': p('rgba(255, 198, 110, 0.16)'),
      '--dsw-alias-state-warn-label': p('#FFD08A'),
      '--dsw-alias-state-error-primary': p('#FF9B8A'),
      '--dsw-alias-state-error-secondary': p('#FFC3BA'),
      '--dsw-alias-state-idle-primary': p('#9FB0BE'),
      '--dsw-alias-code-diff-added': p('rgba(127, 199, 154, 0.16)'),
      '--dsw-alias-code-diff-deleted': p('rgba(255, 107, 97, 0.16)'),

      // ── Markdown / 代码 ────────────────────────────────────────
      '--dsw-alias-markdown-code-block': p('rgba(5, 10, 14, 0.74)'),
      '--dsw-alias-markdown-code-block-banner': p('rgba(247, 190, 130, 0.07)'),
      '--dsw-alias-markdown-code-segment-selected': p('rgba(247, 190, 130, 0.12)'),
      '--dsw-alias-markdown-code-segment-unselected': p('rgba(247, 190, 130, 0.04)'),
      '--dsw-alias-markdown-inline-code': p('rgba(247, 190, 130, 0.20)'),
      '--dsw-alias-markdown-placeholder': p('rgba(247, 190, 130, 0.34)'),
      '--dsw-alias-markdown-tag': p('rgba(247, 190, 130, 0.16)'),
      '--dsw-alias-markdown-citation': p('rgba(247, 190, 130, 0.16)'),

      // ── 滚动条 ─────────────────────────────────────────────────
      '--dsw-alias-scrollbar-bg-l1': p('rgba(0, 0, 0, 0)'),
      '--dsw-alias-scrollbar-hover-l1': p('rgba(247, 190, 130, 0.34)'),
      '--dsw-alias-scrollbar-bg-l2': p('rgba(8, 13, 18, 0.30)'),
      '--dsw-alias-scrollbar-hover-l2': p('rgba(247, 190, 130, 0.46)'),

      // ── 浮层卡片 / 弹出面板 ────────────────────────────────────
      // 宿主默认 --dsw-alias-card-fill 为 rgb(250,250,250) 浅色，浮窗、
      // 模型/智能体选择卡片、输入栏上方浮层都会用到；不覆盖就会浅底浅字。
      '--dsw-alias-card-fill': p('rgba(12, 20, 28, 0.94)'),
      '--dsw-alias-card-fill-hover': p('rgba(18, 28, 38, 0.96)'),
      '--dsw-alias-card-tile-fill': p('rgba(247, 190, 130, 0.06)'),
      '--dsw-alias-turn-trigger-bg': p('rgba(12, 20, 28, 0.76)'),
      '--dsw-alias-turn-trigger-bg-hover': p('rgba(247, 190, 130, 0.12)'),
      '--dsw-alias-appearance-selected-fill': p('rgba(247, 190, 130, 0.16)'),
      '--dsw-alias-appearance-selected-border': p('rgba(247, 190, 130, 0.40)'),
      '--dsw-alias-hovercard-bg': p('rgba(12, 20, 28, 0.96)'),
      '--dsw-alias-tooltip-key-bg': p('rgba(255, 255, 255, 0.14)'),
      '--dsw-alias-tooltip-label': p('#F5EFE6'),
      '--dsw-alias-toast-label': p('#F5EFE6'),
      '--dsw-alias-toast-action': p(APRICOT_HI),
      '--dsw-alias-switch-thumb': p('#F5EFE6'),
      '--dsw-alias-bg-document-selection': p('rgba(247, 190, 130, 0.28)'),
      '--dsw-alias-border-selected': p('rgba(247, 190, 130, 0.45)'),
      '--dsw-alias-brand-primary-new-colorprimary-new-color': p(APRICOT),
      '--dsw-alias-state-done-primary': p('#C8B6FF'),
      '--dsw-alias-trajectory-accent': p(APRICOT),
      '--dsw-alias-label-shimmer': p('rgba(245, 239, 230, 0.22)'),
      '--dsw-alias-label-deep-diving': p(APRICOT_HI),
      '--dsw-alias-label-deep-diving-shimmer': p('rgba(255, 211, 163, 0.45)'),
      '--dsw-specific-guide-hero': p('rgba(8, 13, 18, 0.55)'),
      '--dsw-specific-file-upload-track': p('rgba(247, 190, 130, 0.12)'),
      // 浅色 diff / JSON 树底在高亮壁纸上会形成刺眼白块，一并深色化
      '--dsw-alias-file-diff-added-bg': p('rgba(127, 199, 154, 0.14)'),
      '--dsw-alias-file-diff-added-gutter': p('rgba(127, 199, 154, 0.08)'),
      '--dsw-alias-file-diff-added-marker': p('#7FC79A'),
      '--dsw-alias-file-diff-deleted-bg': p('rgba(255, 107, 97, 0.14)'),
      '--dsw-alias-file-diff-deleted-gutter': p('rgba(255, 107, 97, 0.08)'),
      '--dsw-alias-file-diff-deleted-marker': p('#FF9B8A'),
      '--dsw-alias-json-tree-icon': p('#9AAEBB'),
      '--dsw-alias-json-tree-keyword': p('#99C8FF'),
      '--dsw-alias-json-tree-number': p('#99C8FF'),
      '--dsw-alias-json-tree-property': p('#5DB0D7'),
      '--dsw-alias-json-tree-punctuation': p('#E8EAED'),
      '--dsw-alias-json-tree-string': p('#F28B82'),
    }

    // ── 版本与更新检查 ──────────────────────────────────────────────
    // 与 package.json 的 version 保持一致；「检查更新」仅在点击时才请求
    // npm registry，对比 latest 版本并给出升级入口，平时不发任何网络请求。
    const VERSION = '0.2.0'
    const PKG = 'dsh-theme-malfoy'
    const REGISTRY_LATEST = `https://registry.npmjs.org/${PKG}/latest`
    const RELEASES_URL = 'https://github.com/EvilJoker/foyege-malfoy-theme/releases'
    const PKG_URL = `https://www.npmjs.com/package/${PKG}`

    const cmpVer = (a, b) => {
      const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0)
      const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0)
      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const d = (pa[i] || 0) - (pb[i] || 0)
        if (d !== 0) return d
      }
      return 0
    }

    // ── 样式表 ────────────────────────────────────────────────────
    const css = `
/* ═══════════════════════════════════════════════════════════════════
   FOYEGE · Malfoy — 守护神·夜幕（dsh-theme-malfoy）
   ═══════════════════════════════════════════════════════════════════ */

html {
  background-color: ${NIGHT} !important;
}

body {
  background: transparent !important;
  color: ${TEXT} !important;
  /* shiki 语法高亮：覆盖浅色默认值，换成深色底上的暖色系 */
  --shiki-foreground: #F2EBE0 !important;
  --shiki-token-constant: #F7BE82 !important;
  --shiki-token-string: #A8D5A2 !important;
  --shiki-token-comment: #8FA3B0 !important;
  --shiki-token-keyword: #FF9E8A !important;
  --shiki-token-parameter: #FFD28F !important;
  --shiki-token-function: #DDB8FF !important;
  --shiki-token-string-expression: #B8E0A8 !important;
  --shiki-token-punctuation: #C9D4DC !important;
  --shiki-token-link: #8CC8FF !important;
}
body[data-ds-dark-theme] {
  --shiki-foreground: #F2EBE0 !important;
  --shiki-token-constant: #F7BE82 !important;
  --shiki-token-string: #A8D5A2 !important;
  --shiki-token-comment: #8FA3B0 !important;
  --shiki-token-keyword: #FF9E8A !important;
  --shiki-token-parameter: #FFD28F !important;
  --shiki-token-function: #DDB8FF !important;
  --shiki-token-string-expression: #B8E0A8 !important;
  --shiki-token-punctuation: #C9D4DC !important;
  --shiki-token-link: #8CC8FF !important;
}

/* ── 1 · 四图壁纸轮播（60s/张，2s 交叉淡化，240s 一循环）──────────
   性能要点：不要对 <image> 类型自定义属性做 CSS 动画。旧版用 @property
   + 240s @keyframes 切换 4K 壁纸，浏览器会每一帧重新解析并合成两层全屏
   4K 图，实测把 DSH web 从 ~60 FPS 拖到 ~13 FPS。
   改为低频 JS 每 60s 切一次图 + CSS opacity 2s 过渡：
   - 仅 2s 交叉淡化期间两层同时参与合成；
   - 其余 58s 隐藏层 display:none，只剩一层静止 4K 图，CPU 软件渲染下
     也能保持流畅。可读性仍由各内容面板自己的深色玻璃底衬保证。 */
body::before,
body::after {
  content: "" !important;
  position: fixed !important;
  inset: 0 !important;
  z-index: -1 !important;
  pointer-events: none !important;
  background-color: ${NIGHT} !important;
  background-size: cover !important;
  background-position: 62% 40% !important;
  background-repeat: no-repeat !important;
  opacity: 0;
}
body::before { background-image: var(--malfoy-wall-a, url("${WALL[0]}")) !important; }
body::after  { background-image: var(--malfoy-wall-b, url("${WALL[1]}")) !important; }

/* data-malfoy-layer 指向当前可见层；切换时靠 opacity 过渡做 2s 交叉淡化 */
body[data-malfoy-layer="a"]::before,
body[data-malfoy-layer="b"]::after {
  opacity: 1;
  transition: opacity 2s linear;
}
body[data-malfoy-layer="b"]::before,
body[data-malfoy-layer="a"]::after {
  opacity: 0;
  transition: opacity 2s linear;
}
/* 淡化结束后收起隐藏层，避免 58s 里持续双层全屏合成 */
body[data-malfoy-settled="1"][data-malfoy-layer="a"]::after,
body[data-malfoy-settled="1"][data-malfoy-layer="b"]::before {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  body::before, body::after { transition: none !important; }
}

/* 主框架透明，让壁纸透上来 */
[class*="_frame"],
[class*="_centerCol"],
[class*="_rightbarCol"] {
  background-color: transparent !important;
  background-image: none !important;
}

/* 选区与滚动条 */
::selection {
  background: rgba(247, 190, 130, 0.45);
  color: #1A0F06;
}
::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb {
  background: rgba(247, 190, 130, 0.28);
  border: 3px solid transparent;
  border-radius: 999px;
  background-clip: content-box;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(247, 190, 130, 0.5);
  background-clip: content-box;
}

/* ── 2 · 侧边栏：深色毛玻璃 ─────────────────────────────────────── */
[data-slot="sidebar"] > div {
  background: rgba(8, 13, 18, 0.62) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.2) !important;
  backdrop-filter: blur(18px) saturate(1.2) !important;
  box-shadow: inset -1px 0 0 rgba(247, 190, 130, 0.14), 12px 0 40px rgba(0, 0, 0, 0.18) !important;
  color: ${TEXT} !important;
}
[class*="_brandMark"] svg,
[data-slot="sidebar.brand.mark"] svg {
  color: ${APRICOT} !important;
}
[class*="_brandName"] {
  color: #FFE7CC !important;
  letter-spacing: 0.04em;
}
button[class*="_newSession"] {
  background: linear-gradient(135deg, rgba(247, 190, 130, 0.24), rgba(247, 190, 130, 0.10)) !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.42), 0 6px 22px rgba(0, 0, 0, 0.22) !important;
  color: #FFE9D2 !important;
  border-radius: 12px !important;
}
button[class*="_newSession"]:hover {
  background: linear-gradient(135deg, rgba(247, 190, 130, 0.34), rgba(247, 190, 130, 0.16)) !important;
  box-shadow: inset 0 0 0 1px rgba(255, 214, 170, 0.62), 0 8px 26px rgba(0, 0, 0, 0.28) !important;
}
[class*="_sessionRow"][class*="_selected"] {
  background: rgba(247, 190, 130, 0.16) !important;
  box-shadow: inset 2px 0 0 ${APRICOT} !important;
}

/* ── 3 · 顶栏与首页 hero ────────────────────────────────────────── */
header[class*="_header"]:not([class*="_headerBlank"]) {
  background: rgba(8, 13, 18, 0.48) !important;
  -webkit-backdrop-filter: blur(16px) saturate(1.15) !important;
  backdrop-filter: blur(16px) saturate(1.15) !important;
  box-shadow: inset 0 -1px 0 rgba(247, 190, 130, 0.12) !important;
}
[class*="_stack"] > [class*="_headline"] {
  background: rgba(8, 13, 18, 0.46) !important;
  border-radius: 24px !important;
  padding: 12px 26px !important;
  width: fit-content !important;
  margin: 0 auto !important;
  -webkit-backdrop-filter: blur(12px) saturate(1.1) !important;
  backdrop-filter: blur(12px) saturate(1.1) !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.24), 0 16px 46px rgba(0, 0, 0, 0.28) !important;
  color: ${TEXT} !important;
}
[class*="_stack"] > [class*="_headline"] [class*="_fish"] {
  color: ${APRICOT} !important;
}
[data-phase="hero"] button[class*="_workspace"],
[data-phase="hero"] button[class*="_seat"] {
  background: rgba(8, 13, 18, 0.52) !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.26) !important;
  color: #FFE9D2 !important;
  border-radius: 16px !important;
  -webkit-backdrop-filter: blur(10px) !important;
  backdrop-filter: blur(10px) !important;
}
/* 模态面板（设置等）：比普通卡片更不透明 + 背景模糊，避免壁纸透上来干扰阅读 */
[class*="_overlay"] > [class*="_panel"] {
  background: rgba(9, 15, 21, 0.90) !important;
  -webkit-backdrop-filter: blur(22px) saturate(1.15) !important;
  backdrop-filter: blur(22px) saturate(1.15) !important;
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55), inset 0 0 0 1px rgba(247, 190, 130, 0.16) !important;
}

/* ── 3.5 · 对话流：按轮次连成一片玻璃（发出请求 → 回答结束 = 一片）──
   一轮对话在 DSH 里是平铺的多个 [data-chat-flow-key]（用户请求、过程行、
   正文、折叠过程组、图标行），没有单一包裹容器。这里以每轮的起点
   [data-chat-flow-kind="user"] 作分片边界：同轮各行 margin-top: 0、
   无圆角、背景连续拼成一片；片首加圆角 + 上间距，片尾用 :has(+ user)
   收圆角，轮与轮之间留出 20px 缝隙透出壁纸。
   用 :not([data-step-process-content]) 排除折叠组内部成员，避免嵌套双框；
   用 box-sizing: border-box 保证 padding 不撑破列宽、不与文字错位。 */
[data-chat-flow]:not([data-step-process-content]) > [data-chat-flow-key]:not([data-chat-empty]),
[data-slot="conversation.chat.flow"] > [data-chat-flow-key]:not([data-chat-empty]) {
  box-sizing: border-box !important;
  background: rgba(8, 13, 18, 0.58) !important;
  border-radius: 0 !important;
  margin-top: 0 !important;
  padding: 2px 14px !important;
}
/* 片首：用户发出请求这一行，开启新的一片 */
[data-chat-flow]:not([data-step-process-content]) > [data-chat-flow-key][data-chat-flow-kind="user"],
[data-slot="conversation.chat.flow"] > [data-chat-flow-key][data-chat-flow-kind="user"] {
  margin-top: 20px !important;
  padding-top: 10px !important;
  border-radius: 14px 14px 0 0 !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.10), 0 -4px 18px rgba(0, 0, 0, 0.12) !important;
}
/* 片尾：下一行是新一轮的用户请求，收下圆角并留出轮间距 */
[data-chat-flow]:not([data-step-process-content]) > [data-chat-flow-key]:has(+ [data-chat-flow-kind="user"]),
[data-slot="conversation.chat.flow"] > [data-chat-flow-key]:has(+ [data-chat-flow-kind="user"]) {
  padding-bottom: 10px !important;
  border-radius: 0 0 14px 14px !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.10), 0 4px 18px rgba(0, 0, 0, 0.14) !important;
}
/* 最后一轮没有后续 user 行，同样收下圆角 */
[data-chat-flow]:not([data-step-process-content]) > [data-chat-flow-key]:last-child,
[data-slot="conversation.chat.flow"] > [data-chat-flow-key]:last-child {
  padding-bottom: 10px !important;
  border-radius: 0 0 14px 14px !important;
}

/* ── 3.6 · 非对话页面（插件 / 模型 / 其他整页）：深色玻璃底 ───────
   其余整页内容在亮色壁纸（如 wall-4）上直接放白字会看不清，
   给整个主区域加一层深色毛玻璃。 */
[data-slot="main"] > section,
[data-slot="main"] > div:not([data-slot="main.conversation"]) {
  background: rgba(8, 13, 18, 0.62) !important;
  -webkit-backdrop-filter: blur(8px) saturate(1.1) !important;
  backdrop-filter: blur(8px) saturate(1.1) !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.10) !important;
}

/* ── 4 · 输入框：浅杏橙卡片 + 深棕文字 ──────────────────────────── */
[data-composer-card] {
  --dsw-alias-label-primary: ${INK} !important;
  --dsw-alias-label-primary-bluish: ${INK} !important;
  --dsw-alias-label-primary-dimmed: ${INK} !important;
  --dsw-alias-label-secondary: #3A2A19 !important;
  --dsw-alias-label-tertiary: #5C4630 !important;
  --dsw-alias-label-caption: #5C4630 !important;
  --dsw-alias-label-dimmed: #6B543C !important;
  --dsw-alias-label-primary-foreground: #FFE7C8 !important;
  --dsw-alias-label-primary-inverted: ${INK} !important;
  --dsw-alias-border-l1: rgba(26, 15, 6, 0.18) !important;
  --dsw-alias-border-l2: rgba(26, 15, 6, 0.28) !important;
  --dsw-alias-border-l3: rgba(26, 15, 6, 0.36) !important;
  --dsw-alias-border-l4: rgba(26, 15, 6, 0.46) !important;
  --dsw-alias-interactive-bg-hover: rgba(26, 15, 6, 0.10) !important;
  --dsw-alias-interactive-bg-hover-solid: rgba(26, 15, 6, 0.18) !important;
  --dsw-alias-interactive-bg-active: rgba(26, 15, 6, 0.16) !important;
  --dsw-specific-selector: rgba(26, 15, 6, 0.10) !important;
  --dsw-alias-button-info-fill: ${INK} !important;
  --dsw-alias-button-info-hover: #2F1D0C !important;
  --dsw-alias-button-primary-fill: ${INK} !important;
  --dsw-alias-button-primary-hover: #2F1D0C !important;
  --dsw-elevation-stroke-color: rgba(255, 236, 214, 0.65) !important;
  background: linear-gradient(135deg, #F7BE82 0%, #F5B676 55%, #F9C891 100%) !important;
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.38), inset 0 0 0 1px rgba(255, 236, 214, 0.5) !important;
  color: ${INK} !important;
  caret-color: ${INK} !important;
}
[data-composer-card] [data-composer-input],
[data-composer-card] [contenteditable] {
  color: ${INK} !important;
  caret-color: ${INK} !important;
}
[data-composer-card] [data-composer-placeholder] {
  color: #4A3420 !important;
  opacity: 1 !important;
}
[data-composer-card] button[class*="_primary"] {
  background: ${INK} !important;
  color: #FFE3C0 !important;
}
[data-composer-card] button[class*="_primary"]:hover:not(:disabled) {
  background: #2F1D0C !important;
}

/* ── 5 · 用户气泡：浅杏橙 + 深棕文字 ────────────────────────────── */
[class*="_userRow"] [class*="_bubble"] {
  background: ${APRICOT} !important;
  color: ${INK} !important;
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.24), inset 0 0 0 1px rgba(255, 236, 214, 0.42) !important;
}
[class*="_userRow"] [class*="_bubble"] * {
  color: ${INK} !important;
  text-shadow: none !important;
}
[class*="_userRow"] [class*="_bubble"] a {
  color: #6B3A0C !important;
  text-decoration-color: currentColor !important;
}
[class*="_userRow"] [class*="_bubble"] code {
  background: rgba(26, 15, 6, 0.12) !important;
  color: ${INK} !important;
  border-radius: 5px !important;
  padding: 1px 5px !important;
}
[data-message-attachments] [class*="_fileCard"] {
  background: rgba(8, 13, 18, 0.62) !important;
  color: ${TEXT} !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.24) !important;
}
[data-message-attachments] [class*="_fileCard"] * {
  color: inherit !important;
}

/* ── 6 · 代码块与表格 ────────────────────────────────────────────
   底衬已统一提到 3.5 节的 [data-chat-flow] 整列玻璃上，不再逐行加框，
   避免负外边距导致的框错位；次级文字对比度由 label-tertiary/caption
   token 保证。代码块保持等宽，表格边框用暖金。 */
[data-chat-flow-key] pre,
[data-chat-flow-key] code {
  text-shadow: none !important;
}
[data-chat-flow-key] table {
  background: rgba(8, 13, 18, 0.35) !important;
}

/* ── 7 · 作者主页角标（浮在背景右下角，不烧进壁纸图片）─────────────
   每个站点一行、整行可点击直达；默认 0.58 透明度 + 11px 小字，安静地
   提醒出处，鼠标靠近或键盘聚焦才提亮。z-index 压在内容面板之下，
   不抢对话焦点。 */
#dsh-theme-malfoy-credit {
  position: fixed !important;
  right: 24px !important;
  bottom: 68px !important;
  z-index: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-end;
  gap: 2px;
  padding: 8px 12px;
  border-radius: 12px;
  background: rgba(8, 13, 18, 0.28);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.18);
  color: rgba(245, 239, 230, 0.82);
  font-size: 11px;
  line-height: 1.5;
  letter-spacing: 0.02em;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  opacity: 0.58;
  transition: opacity 180ms ease, background 180ms ease;
  user-select: none;
}
#dsh-theme-malfoy-credit .malfoy-credit-title {
  font-size: 9px;
  letter-spacing: 0.12em;
  opacity: 0.72;
  margin-bottom: 2px;
}
#dsh-theme-malfoy-credit a.malfoy-credit-row {
  display: flex !important;
  align-items: baseline;
  gap: 8px;
  padding: 1px 0;
  color: inherit !important;
  text-decoration: none !important;
  border-bottom: 1px solid transparent;
}
#dsh-theme-malfoy-credit .malfoy-credit-site {
  min-width: 46px;
  text-align: right;
  font-weight: 600;
}
#dsh-theme-malfoy-credit .malfoy-credit-url {
  font-size: 10px;
  opacity: 0.72;
}
#dsh-theme-malfoy-credit .malfoy-credit-foot {
  display: flex !important;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 5px;
  padding-top: 5px;
  border-top: 1px solid rgba(245, 239, 230, 0.14);
  font-size: 9px;
}
#dsh-theme-malfoy-credit .malfoy-credit-ver {
  letter-spacing: 0.06em;
  opacity: 0.7;
}
#dsh-theme-malfoy-credit .malfoy-credit-check,
#dsh-theme-malfoy-credit .malfoy-credit-lang-btn {
  appearance: none;
  border: 1px solid rgba(247, 190, 130, 0.4);
  border-radius: 999px;
  background: rgba(247, 190, 130, 0.08);
  color: ${APRICOT_HI};
  font: 400 9px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  letter-spacing: 0.02em;
  padding: 2px 8px;
  cursor: pointer;
  transition: background 180ms ease, border-color 180ms ease, color 180ms ease;
}
#dsh-theme-malfoy-credit .malfoy-credit-check:hover,
#dsh-theme-malfoy-credit .malfoy-credit-check:focus-visible,
#dsh-theme-malfoy-credit .malfoy-credit-lang-btn:hover,
#dsh-theme-malfoy-credit .malfoy-credit-lang-btn:focus-visible {
  background: rgba(247, 190, 130, 0.22);
  border-color: ${APRICOT_HI};
}
#dsh-theme-malfoy-credit .malfoy-credit-check:disabled { opacity: 0.6; cursor: default; }
#dsh-theme-malfoy-credit .malfoy-credit-langs {
  display: inline-flex !important;
  align-items: center;
  gap: 4px;
}
#dsh-theme-malfoy-credit .malfoy-credit-lang-btn { padding: 1px 6px; opacity: 0.7; }
#dsh-theme-malfoy-credit .malfoy-credit-lang-btn[aria-pressed="true"] {
  background: rgba(247, 190, 130, 0.24);
  border-color: ${APRICOT_HI};
  opacity: 1;
  font-weight: 600;
}
#dsh-theme-malfoy-credit .malfoy-credit-status {
  max-width: 220px;
  margin-top: 4px;
  font-size: 9px;
  line-height: 1.5;
  color: ${APRICOT_HI};
  text-align: right;
  white-space: normal;
}
#dsh-theme-malfoy-credit .malfoy-credit-status a {
  color: ${APRICOT_HI} !important;
  text-decoration: underline;
  border-bottom: none !important;
}
#dsh-theme-malfoy-credit:hover,
#dsh-theme-malfoy-credit:focus-within {
  opacity: 1;
  background: rgba(8, 13, 18, 0.62);
}
#dsh-theme-malfoy-credit a.malfoy-credit-row:hover,
#dsh-theme-malfoy-credit a.malfoy-credit-row:focus-visible {
  color: ${APRICOT_HI} !important;
  border-bottom-color: rgba(247, 190, 130, 0.55);
}
@media (prefers-reduced-motion: reduce) {
  #dsh-theme-malfoy-credit { transition: none !important; }
}
`

    const STYLE_ID = 'dsh-theme-malfoy'
    const BADGE_ID = 'dsh-theme-malfoy-credit'

    // 作者主页地址取自 Foyege 官方 YouTube 频道（@Fo_yege1664）的 sameAs 外链，
    // 与「全网同名：Foyege」一致；只作为背景角标，不写入壁纸 PNG。
    const SOCIALS = [
      { label: 'B站', url: 'space.bilibili.com/1383971575', href: 'https://space.bilibili.com/1383971575', title: 'FOYEGE · 哔哩哔哩' },
      { label: 'YouTube', url: '@Fo_yege1664', href: 'https://www.youtube.com/@Fo_yege1664', title: 'FOYEGE · YouTube' },
      { label: 'X', url: 'x.com/Foyege24', href: 'https://x.com/Foyege24', title: 'FOYEGE · X' },
    ]
    const LABEL_EN = {
      'B站': 'Bilibili',
      'YouTube': 'YouTube',
      'X': 'X',
    }
    // 角标中 / 英两套界面文案（真源：design/brand.json 的 i18n）
    const I18N = {
      zh: {
        creditTitle: 'FOYEGE · 作者主页',
        check: '检查更新',
        checkTitle: '检查 npm 上的最新版本',
        checking: '检查中…',
        latest: '已是最新版本',
        newVersion: '发现新版本 v{latest} · ',
        updateLink: '前往更新',
        failed: '检查失败 · ',
        releasesLink: '查看发布页',
        langGroup: '切换角标语言',
        langZh: '中文',
        langEn: 'EN',
        langZhTitle: '切换为中文',
        langEnTitle: 'Switch to English',
      },
      en: {
        creditTitle: 'FOYEGE · Author Links',
        check: 'Check for updates',
        checkTitle: 'Check the latest version on npm',
        checking: 'Checking…',
        latest: "You're up to date",
        newVersion: 'New version v{latest} · ',
        updateLink: 'Update now',
        failed: 'Check failed · ',
        releasesLink: 'View releases',
        langGroup: 'Switch badge language',
        langZh: '中文',
        langEn: 'EN',
        langZhTitle: '切换为中文',
        langEnTitle: 'Switch to English',
      },
    }

    /** 挂载样式表；重复激活时先撤掉旧节点，避免叠加。 */
    function installStyles() {
      document.getElementById(STYLE_ID)?.remove()
      const el = document.createElement('style')
      el.id = STYLE_ID
      el.setAttribute('data-plugin', 'dsh-theme-malfoy')
      el.textContent = css
      document.head.append(el)
      return () => el.remove()
    }

    /** 挂载右下角作者主页角标；重复激活时先撤掉旧节点。
        角标支持中 / 英两套文案：默认跟随系统语言（navigator.language 以 zh 开头为中文，
        其余为英文）；用户点底部「中文 / EN」后写入 localStorage，之后以手动选择为准。 */
    function installCredit() {
      document.getElementById(BADGE_ID)?.remove()
      const el = document.createElement('div')
      el.id = BADGE_ID
      el.setAttribute('data-plugin', 'dsh-theme-malfoy')

      const LANG_KEY = 'dsh-theme-malfoy-credit-lang'
      const readStoredLang = () => {
        try {
          const v = localStorage.getItem(LANG_KEY)
          return v === 'zh' || v === 'en' ? v : null
        } catch {
          return null
        }
      }
      const systemLang = () => {
        const nav = typeof navigator !== 'undefined' && navigator ? navigator : null
        return nav && /^zh/i.test(String(nav.language || '')) ? 'zh' : 'en'
      }
      let lang = readStoredLang() || systemLang()
      const T = (key, extra) => {
        let text = (I18N[lang] && I18N[lang][key]) || I18N.zh[key] || ''
        if (extra && extra.latest !== undefined) text = text.replace('{latest}', String(extra.latest))
        return text
      }

      function render() {
        el.innerHTML =
          `<div class="malfoy-credit-title">${T('creditTitle')}</div>` +
          SOCIALS.map((s) =>
            `<a class="malfoy-credit-row" href="${s.href}" target="_blank" rel="noopener noreferrer" title="${s.title}">` +
            `<span class="malfoy-credit-site">${lang === 'en' ? (LABEL_EN[s.label] || s.label) : s.label}</span>` +
            `<span class="malfoy-credit-url">${s.url}</span></a>`
          ).join('') +
          `<div class="malfoy-credit-foot">` +
          `<span class="malfoy-credit-ver">v${VERSION}</span>` +
          `<span class="malfoy-credit-langs" role="group" aria-label="${T('langGroup')}">` +
          `<button type="button" class="malfoy-credit-lang-btn" data-malfoy-lang="zh" aria-pressed="${lang === 'zh'}" title="${T('langZhTitle')}">${T('langZh')}</button>` +
          `<button type="button" class="malfoy-credit-lang-btn" data-malfoy-lang="en" aria-pressed="${lang === 'en'}" title="${T('langEnTitle')}">${T('langEn')}</button>` +
          `</span>` +
          `<button type="button" class="malfoy-credit-check" data-malfoy-check title="${T('checkTitle')}">${T('check')}</button>` +
          `</div>` +
          `<div class="malfoy-credit-status" aria-live="polite" hidden></div>`
      }
      render()

      // 事件委托：检查更新（点按钮才请求 npm registry）+ 语言切换（写 localStorage，零网络）。
      async function onClick(e) {
        const langBtn = e.target && e.target.closest && e.target.closest('[data-malfoy-lang]')
        if (langBtn) {
          const next = langBtn.getAttribute('data-malfoy-lang')
          if (next === 'zh' || next === 'en') {
            lang = next
            try { localStorage.setItem(LANG_KEY, next) } catch { /* 隐私模式等不可写时忽略 */ }
            render()
          }
          return
        }
        const btn = e.target && e.target.closest && e.target.closest('[data-malfoy-check]')
        if (!btn) return
        const status = el.querySelector && el.querySelector('.malfoy-credit-status')
        if (!status) return
        btn.disabled = true
        status.hidden = false
        status.textContent = T('checking')
        try {
          const res = await fetch(REGISTRY_LATEST, { cache: 'no-store' })
          if (!res.ok) throw new Error('HTTP ' + res.status)
          const data = await res.json()
          const latest = String(data.version || '')
          if (cmpVer(latest, VERSION) > 0) {
            status.innerHTML =
              `${T('newVersion', { latest })}<a href="${PKG_URL}" target="_blank" rel="noopener noreferrer">${T('updateLink')}</a>`
          } else {
            status.textContent = T('latest')
          }
        } catch (err) {
          status.innerHTML =
            `${T('failed')}<a href="${RELEASES_URL}" target="_blank" rel="noopener noreferrer">${T('releasesLink')}</a>`
        } finally {
          btn.disabled = false
        }
      }
      el.addEventListener('click', onClick)
      document.body.append(el)
      return () => { el.removeEventListener('click', onClick); el.remove() }
    }

    /** 低频壁纸轮播：每 60s 切一次图，仅 2s 交叉淡化，其余 58s 单层静止。
        不在 CSS 里对 <image> 自定义属性做动画，避免每帧重合成两层 4K 图。
        所有定时器与 body 属性都在 effect 清理函数里撤销。 */
    function installWallpaper() {
      const body = document.body
      if (!body || !body.style || !body.setAttribute) return () => {}
      const FADE_MS = 2000
      const STEP_MS = 60000
      let idx = 0
      let layer = 'a'
      let settledTimer = 0
      const setVar = (l, url) =>
        body.style.setProperty(l === 'a' ? '--malfoy-wall-a' : '--malfoy-wall-b', `url("${url}")`)
      setVar('a', WALL[0])
      setVar('b', WALL[1])
      body.setAttribute('data-malfoy-layer', 'a')
      body.setAttribute('data-malfoy-settled', '1')

      const step = () => {
        const nextIdx = (idx + 1) % WALL.length
        const nextLayer = layer === 'a' ? 'b' : 'a'
        const nextUrl = WALL[nextIdx]
        let done = false
        const activate = () => {
          if (done) return
          done = true
          setVar(nextLayer, nextUrl)
          body.removeAttribute('data-malfoy-settled')
          void body.offsetWidth // 让新背景与 opacity:0 先生效，再触发 2s 过渡
          body.setAttribute('data-malfoy-layer', nextLayer)
          idx = nextIdx
          layer = nextLayer
          clearTimeout(settledTimer)
          settledTimer = setTimeout(() => body.setAttribute('data-malfoy-settled', '1'), FADE_MS + 120)
        }
        const img = new Image()
        img.onload = activate
        img.onerror = activate
        img.src = nextUrl
        if (img.complete) activate()
      }
      let timer = 0
      const cleanup = () => {
        clearInterval(timer)
        clearTimeout(settledTimer)
        body.removeAttribute('data-malfoy-layer')
        body.removeAttribute('data-malfoy-settled')
        body.style.removeProperty('--malfoy-wall-a')
        body.style.removeProperty('--malfoy-wall-b')
      }
      // 系统「减少动态效果」时停留在首张壁纸，不启动轮播定时器。
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return cleanup
      timer = setInterval(step, STEP_MS)
      return cleanup
    }

    const inject = ['theme']

    const apply = (ctx) => {
      const theme = ctx.get('theme')
      if (theme === undefined) return

      // token 叠加层：不碰主题注册表，内置 light/dark/system 偏好照常可切。
      // 主题呈现器把这些值作为 body 内联样式下发，压过组件样式表里的同类声明。
      const disposeTokens = theme.overrideTokens('malfoy', TOKENS)
      ctx.effect(() => disposeTokens, 'malfoy-theme: token layer')

      const disposeStyles = installStyles()
      ctx.effect(() => disposeStyles, 'malfoy-theme: stylesheet')

      const disposeCredit = installCredit()
      ctx.effect(() => disposeCredit, 'malfoy-theme: author credit')

      const disposeWallpaper = installWallpaper()
      ctx.effect(() => disposeWallpaper, 'malfoy-theme: wallpaper carousel')

      // 供使用者写自己的叠加 CSS：html[data-dsh-malfoy="on"] { ... }
      ctx.effect(() => {
        document.documentElement.setAttribute('data-dsh-malfoy', 'on')
        return () => document.documentElement.removeAttribute('data-dsh-malfoy')
      }, 'malfoy-theme: root marker')
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
