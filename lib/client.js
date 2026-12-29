// dsh-theme-malfoy — 浏览器半边（FOYEGE · Malfoy / 守护神·夜幕）
//
// 由包的 ./client 导出注册进 DSH Web 模块加载器；cordis 采纳 exports 上的
// apply / inject 作为插件对象。
//
// 三件事：
//   1. 四张 4K 壁纸每 60 秒轮播（2 秒交叉淡化，240 秒一循环），纯 CSS 实现
//   2. 通过 theme.overrideTokens 写一套固定的深色玻璃 + 浅杏橙调色板
//      （light / dark 两种偏好下取值相同，因此不受系统明暗切换影响）
//   3. 注入主题样式表：侧边栏玻璃、助手消息底衬、橙色用户气泡与输入框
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
    const TEXT_3 = '#AEBDC8'
    const TEXT_DIM = '#7E909D'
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
      '--dsw-alias-label-caption': p('#9AAAB8'),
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

/* ── 1 · 四图壁纸轮播（纯 CSS：60s/张，2s 交叉淡化，240s 一循环）──────
   body::before 承载第 1/3 张，body::after 承载第 2/4 张并负责淡入淡出。
   1920/4K 原图无损展示，不加全屏遮罩；可读性由各内容面板自己的深色
   玻璃底衬保证。 */
@property --malfoy-wall-b {
  syntax: "<image>";
  inherits: false;
  initial-value: url("${WALL[0]}");
}
@property --malfoy-wall-a {
  syntax: "<image>";
  inherits: false;
  initial-value: url("${WALL[1]}");
}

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
}
body::before {
  background-image: var(--malfoy-wall-b) !important;
  animation: malfoy-wall-b-swap 240s linear infinite !important;
}
body::after {
  opacity: 0;
  background-image: var(--malfoy-wall-a) !important;
  animation: malfoy-wall-a-swap 240s linear infinite, malfoy-wall-a-fade 240s linear infinite !important;
}
@keyframes malfoy-wall-b-swap {
  0%, 49.14% { --malfoy-wall-b: url("${WALL[0]}"); }
  49.2%, 99.14% { --malfoy-wall-b: url("${WALL[2]}"); }
  99.2%, 100% { --malfoy-wall-b: url("${WALL[0]}"); }
}
@keyframes malfoy-wall-a-swap {
  0%, 74.14% { --malfoy-wall-a: url("${WALL[1]}"); }
  74.2%, 100% { --malfoy-wall-a: url("${WALL[3]}"); }
}
@keyframes malfoy-wall-a-fade {
  0% { opacity: 0; }
  24.1667% { opacity: 0; }
  25% { opacity: 1; }
  49.1667% { opacity: 1; }
  50% { opacity: 0; }
  74.1667% { opacity: 0; }
  75% { opacity: 1; }
  99.1667% { opacity: 1; }
  100% { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  body::before { animation: none !important; }
  body::after { display: none !important; }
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

/* ── 3.5 · 非对话页面（插件 / 模型 / 其他整页）：深色玻璃底 ───────
   聊天页保留透明壁纸；其余整页内容在亮色壁纸（如 wall-4）上直接放
   白字会看不清，所以给整个主区域加一层深色毛玻璃。 */
[data-slot="main"] > section,
[data-slot="main"] > div:not([data-slot="main.conversation"]) {
  background: linear-gradient(180deg, rgba(8, 13, 18, 0.62), rgba(8, 13, 18, 0.72)) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.12) !important;
  backdrop-filter: blur(18px) saturate(1.12) !important;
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

/* ── 6 · 助手消息：整条深色半透明底衬 ────────────────────────────
   壁纸是亮色 4K 原图，正文直接浮在上面会读不清；每条助手消息自带
   一块 rgba(8,13,18,0.5) 的圆角底衬，负外边距抵消内边距，不改变
   消息流排版。 */
[data-chat-flow-key][data-chat-flow-kind="assistant-step"] {
  background: rgba(8, 13, 18, 0.5) !important;
  border-radius: 18px !important;
  padding: 12px 16px !important;
  margin: -12px -16px !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.12), 0 10px 30px rgba(0, 0, 0, 0.16) !important;
  color: ${TEXT} !important;
}
[data-chat-flow-key][data-chat-flow-kind="turn-process"] {
  background: rgba(8, 13, 18, 0.36) !important;
  border-radius: 14px !important;
  padding: 8px 12px !important;
  margin: -8px -12px !important;
  box-shadow: inset 0 0 0 1px rgba(247, 190, 130, 0.08) !important;
}

/* 代码块保持等宽，表格边框用暖金 */
[data-chat-flow-key] pre,
[data-chat-flow-key] code {
  text-shadow: none !important;
}
[data-chat-flow-key] table {
  background: rgba(8, 13, 18, 0.35) !important;
}
`

    const STYLE_ID = 'dsh-theme-malfoy'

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
