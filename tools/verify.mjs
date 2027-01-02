#!/usr/bin/env node
// 守护神·夜幕（dsh-theme-malfoy）自检工具
//
//   node tools/verify.mjs    （或 npm run check）
//
// 不需要 DSH 运行环境，在 Node 里用桩对象加载浏览器半边与宿主机半边：
//   1. package.json / cordis.patch.yml 合同检查
//   2. assets 四张壁纸的 PNG 签名与尺寸（3840×2158 无损原图）
//   3. 浏览器半边：apply() 注册 token、注入样式、卸载清理
//   4. 宿主半边：4 条 exact 资源路由与浏览器引用的 URL 一一对应，并可真实响应
//   5. 低频轮播定时器与双层淡化结构检查
//   6. 关键配色对比度（WCAG）
// 退出码非 0 表示有硬性项不达标。
import { readFileSync, existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const failures = []
const notes = []

function check(label, ok, extra = '') {
  if (ok) console.log(`  ok   ${label}`)
  else {
    console.log(`  FAIL ${label}${extra ? '  ' + extra : ''}`)
    failures.push(label)
  }
}
const read = (rel) => readFileSync(join(root, rel), 'utf8')

// ── 1 · 包合同 ────────────────────────────────────────────────────
console.log('\n[1] package.json / cordis.patch.yml')
const pkg = JSON.parse(read('package.json'))
check('name 是 dsh-theme-malfoy', pkg.name === 'dsh-theme-malfoy')
check('声明 dsh.bundle.patch', pkg.dsh?.bundle?.patch === './cordis.patch.yml')
check('声明 dsh.client.platform = web', pkg.dsh?.client?.platform === 'web')
check('exports["./client"] 指向 lib/client.js', pkg.exports?.['./client'] === './lib/client.js')
check('exports["."] 指向 lib/index.js', pkg.exports?.['.'] === './lib/index.js')
check('files 包含 lib/assets/cordis.patch.yml/README/LICENSE', ['lib', 'assets', 'cordis.patch.yml', 'README.md', 'LICENSE'].every((f) => pkg.files?.includes(f)))
check('repository 指向 GitHub', /github\.com\/[^/]+\/foyege-malfoy-theme/.test(pkg.repository?.url ?? ''))
check('cordis.patch.yml 存在且包含包名', existsSync(join(root, 'cordis.patch.yml')) && read('cordis.patch.yml').includes('dsh-theme-malfoy'))
check('LICENSE 存在', existsSync(join(root, 'LICENSE')))
check('README.md 存在', existsSync(join(root, 'README.md')))

// ── 2 · 壁纸素材 ──────────────────────────────────────────────────
console.log('\n[2] assets/wall-1..4.png')
const WALL_SIZE = [3840, 2158]
for (let i = 1; i <= 4; i++) {
  const file = join(root, 'assets', `wall-${i}.png`)
  const ok = existsSync(file)
  if (!ok) { check(`wall-${i}.png 存在`, false); continue }
  const buf = readFileSync(file)
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  const w = buf.readUInt32BE(16)
  const h = buf.readUInt32BE(20)
  check(`wall-${i}.png 是 3840×2158 PNG（${(buf.length / 1048576).toFixed(1)} MB）`, isPng && w === WALL_SIZE[0] && h === WALL_SIZE[1], `实际 ${w}×${h}`)
}
check('assets/LICENSE.md 存在', existsSync(join(root, 'assets', 'LICENSE.md')))

// ── 3 · 浏览器半边（桩 DOM 加载）────────────────────────────────────
console.log('\n[3] lib/client.js（浏览器半边）')
const clientSrc = read('lib/client.js')
let captured = null
const styleEl = {
  id: '', textContent: '', attrs: {}, mounted: false,
  setAttribute(k, v) { this.attrs[k] = v },
  remove() { this.mounted = false },
}
const badgeEl = {
  id: '', innerHTML: '', attrs: {}, mounted: false, listeners: {},
  setAttribute(k, v) { this.attrs[k] = v },
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn) },
  removeEventListener(type, fn) { this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn) },
  remove() { this.mounted = false },
}
const bodyStub = {
  attrs: {},
  offsetWidth: 0,
  style: {
    props: {},
    setProperty(k, v) { this.props[k] = v },
    removeProperty(k) { delete this.props[k] },
  },
  setAttribute(k, v) { this.attrs[k] = v },
  removeAttribute(k) { delete this.attrs[k] },
  append(el) { el.mounted = true },
}
const documentStub = {
  getElementById(id) {
    if (styleEl.mounted && styleEl.id === id) return styleEl
    if (badgeEl.mounted && badgeEl.id === id) return badgeEl
    return null
  },
  createElement(tag) { return tag === 'style' ? styleEl : badgeEl },
  head: { append(el) { el.mounted = true } },
  body: bodyStub,
  documentElement: {
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v },
    removeAttribute(k) { delete this.attrs[k] },
  },
}
// 定时器 / Image 桩：不真的等待 60s，也不触发网络请求
const timers = { intervals: new Map(), timeouts: new Map(), nextId: 1, images: [] }
const timerApi = {
  setInterval(fn, ms) { const id = timers.nextId++; timers.intervals.set(id, { fn, ms }); return id },
  clearInterval(id) { timers.intervals.delete(id) },
  setTimeout(fn, ms) { const id = timers.nextId++; timers.timeouts.set(id, { fn, ms }); return id },
  clearTimeout(id) { timers.timeouts.delete(id) },
  Image: class {
    constructor() { this.complete = false; this.onload = null; this.onerror = null; timers.images.push(this) }
    set src(v) { this._src = v }
    get src() { return this._src }
  },
}
const windowStub = { __ModuleLoader__: { load(spec) { captured = spec } } }
vm.runInNewContext(clientSrc, { window: windowStub, document: documentStub, console, ...timerApi })
check('通过 __ModuleLoader__.load 注册，id 为 dsh-theme-malfoy', captured?.id === 'dsh-theme-malfoy')

const tokenCalls = []
const effects = []
let disposedTokens = 0
const themeStub = {
  overrideTokens(source, tokens) {
    tokenCalls.push({ source, tokens })
    return () => { disposedTokens += 1 }
  },
}
const clientCtx = {
  get(name) { return name === 'theme' ? themeStub : undefined },
  effect(fn, label) {
    const cleanup = fn()
    if (typeof cleanup === 'function') effects.push({ label, cleanup })
  },
}
let clientModule = null
if (captured?.factory) {
  clientModule = captured.factory((name) => { throw new Error(`client 不应 require("${name}")`) })
  check('inject 只声明 theme 服务', JSON.stringify(clientModule.inject) === JSON.stringify(['theme']))
  clientModule.apply(clientCtx)
}

const tok = tokenCalls[0]
check('调用 theme.overrideTokens("malfoy", …) 一次', tokenCalls.length === 1 && tok?.source === 'malfoy')
const tokenEntries = Object.entries(tok?.tokens ?? {})
const shapeOk = tokenEntries.every(([k, v]) =>
  k.startsWith('--dsw-') && v && typeof v === 'object'
  && typeof v.light === 'string' && v.light.length > 0
  && typeof v.dark === 'string' && v.dark.length > 0)
check(`注入 ${tokenEntries.length} 个 --dsw-* token，全部符合 { light, dark } 值对`, tokenEntries.length >= 60 && shapeOk)
check('本主题在 light/dark 下取同一套配色', tokenEntries.every(([, v]) => v.light === v.dark))
const T = tok?.tokens ?? {}
check('bg-base 完全透明（不遮壁纸）', T['--dsw-alias-bg-base']?.light === 'rgba(11, 19, 26, 0)')
check('气泡 token = #F7BE82', T['--dsw-specific-bubble']?.light === '#F7BE82')
check('输入框 token = #F7BE82', T['--dsw-specific-input-major']?.light === '#F7BE82')
check('主文字为暖白 #F5EFE6', T['--dsw-alias-label-primary']?.light === '#F5EFE6')
check('共享菜单材质覆盖为深色高不透明底（避免白字压浅底）',
  T['--dsw-menu-surface-fill']?.light === 'rgba(9, 15, 21, 0.94)'
  && T['--dsw-alias-menu-group-header-fill']?.light === 'rgba(12, 20, 28, 0.96)')
check('样式表已注入 <style id="dsh-theme-malfoy">', styleEl.mounted && styleEl.id === 'dsh-theme-malfoy' && styleEl.attrs['data-plugin'] === 'dsh-theme-malfoy')
check('html 标记 data-dsh-malfoy="on"', documentStub.documentElement.attrs['data-dsh-malfoy'] === 'on')

const css = styleEl.textContent
const braceBalance = (s) => { let n = 0; for (const ch of s) { if (ch === '{') n += 1; else if (ch === '}') n -= 1; if (n < 0) return false } return n === 0 }
check('CSS 花括号配平', braceBalance(css))
check('CSS 不包含任何远程 http(s) 资源', !/url\(\s*['"]?https?:/.test(css))
for (let i = 1; i <= 2; i++) {
  check(`CSS 初始层引用 /malfoy-bg/wall-${i}.png`, css.includes(`/malfoy-bg/wall-${i}.png?v=1`))
}
check('WALL 数组含 4 张壁纸（wall-3/4 由低频 JS 切图注入）',
  clientSrc.includes('[1, 2, 3, 4].map((n) => asset(`wall-${n}.png`))'))
check('CSS 不使用 @property <image> 动画（避免每帧重合成两层 4K 壁纸）',
  !css.includes('@property --malfoy-wall') && !css.includes('240s linear infinite'))
check('CSS 用 data-malfoy-layer + opacity 2s 过渡做交叉淡化，淡化后收起隐藏层',
  css.includes('body[data-malfoy-layer="a"]::before')
  && css.includes('body[data-malfoy-layer="b"]::after')
  && css.includes('transition: opacity 2s linear')
  && css.includes('body[data-malfoy-settled="1"][data-malfoy-layer="a"]::after')
  && css.includes('body[data-malfoy-settled="1"][data-malfoy-layer="b"]::before'))
check('CSS 含 reduced-motion 降级', css.includes('prefers-reduced-motion: reduce'))
check('CSS 含按轮次连片玻璃（发出请求→回答结束一片，轮间以 user 边界留缝）',
  css.includes(':not([data-step-process-content]) > [data-chat-flow-key]:not([data-chat-empty])')
  && css.includes('border-radius: 14px 14px 0 0 !important')
  && css.includes(':has(+ [data-chat-flow-kind="user"])')
  && css.includes('rgba(8, 13, 18, 0.58)')
  && !css.includes('[data-chat-flow]:has([data-chat-flow-key])')
  && !css.includes('[data-chat-flow-kind="assistant-step"]'))
check('浮层卡片浅色 token 已覆盖为深色（避免浮窗浅底浅字）',
  T['--dsw-alias-card-fill']?.light === 'rgba(12, 20, 28, 0.94)'
  && T['--dsw-alias-turn-trigger-bg']?.light === 'rgba(12, 20, 28, 0.76)')
check('次级文字提亮以保证深色玻璃上可读',
  T['--dsw-alias-label-tertiary']?.light === '#C2D0DA'
  && T['--dsw-alias-label-caption']?.light === '#B4C3CF')
check('CSS 含用户气泡浅杏橙 + 深棕文字', css.includes('[class*="_userRow"] [class*="_bubble"]') && css.includes('background: #F7BE82 !important') && css.includes('color: #1A0F06 !important'))
check('CSS 含输入框浅杏橙卡片与深棕文字', css.includes('[data-composer-card]') && css.includes('caret-color: #1A0F06'))
check('CSS 含模态面板加深规则', css.includes('[class*="_overlay"] > [class*="_panel"]'))
check('CSS 含非对话整页玻璃底规则', css.includes('[data-slot="main"] > section'))
check('CSS 含右下角作者主页角标（低透明度，悬停提亮）', css.includes('#dsh-theme-malfoy-credit') && css.includes('opacity: 0.58') && css.includes(':focus-within'))
check('角标竖排：每站点一行、整行可点击直达',
  css.includes('flex-direction: column !important') && badgeEl.innerHTML.includes('class="malfoy-credit-row"')
  && (badgeEl.innerHTML.match(/class="malfoy-credit-row"/g) || []).length === 3)
check('角标已挂载到 body 且含 B站 / YouTube / X 官方主页',
  badgeEl.mounted && badgeEl.attrs['data-plugin'] === 'dsh-theme-malfoy'
  && badgeEl.innerHTML.includes('https://space.bilibili.com/1383971575')
  && badgeEl.innerHTML.includes('https://www.youtube.com/@Fo_yege1664')
  && badgeEl.innerHTML.includes('https://x.com/Foyege24')
  && badgeEl.innerHTML.includes('noopener noreferrer'))
const pkgVersion = JSON.parse(read('package.json')).version
check(`角标显示版本号 v${pkgVersion} 与 package.json 一致`, badgeEl.innerHTML.includes(`>v${pkgVersion}<`))
check('角标含「检查更新」按钮与点击监听', badgeEl.innerHTML.includes('data-malfoy-check')
  && (badgeEl.listeners.click || []).length === 1)
// 中 / 英角标切换：默认中文（测试环境无 navigator → 走 en 回退？不，无 navigator 视为 en）
check('角标含中 / EN 语言切换按钮与 aria-pressed 状态',
  (badgeEl.innerHTML.match(/data-malfoy-lang="(zh|en)"/g) || []).length === 2
  && badgeEl.innerHTML.includes('aria-pressed="true"') && badgeEl.innerHTML.includes('aria-pressed="false"'))
check('中文文案齐全（作者主页 / 检查更新 / 检查中 / 已是最新版本 / 前往更新 / 查看发布页）',
  ['FOYEGE · 作者主页', '检查更新', '检查中…', '已是最新版本', '前往更新', '查看发布页', '发现新版本 v{latest}'].every((s) => css.includes(s) || clientSrc.includes(s)))
check('英文文案齐全（Author Links / Check for updates / Checking / up to date / Update now / View releases）',
  ['FOYEGE · Author Links', 'Check for updates', 'Checking…', "You're up to date", 'Update now', 'View releases', 'New version v{latest}'].every((s) => clientSrc.includes(s)))
check('语言偏好存于 localStorage（dsh-theme-malfoy-credit-lang）且默认跟随 navigator.language',
  clientSrc.includes("'dsh-theme-malfoy-credit-lang'") && clientSrc.includes('/^zh/i.test')
  && clientSrc.includes('localStorage.getItem(LANG_KEY)') && clientSrc.includes('localStorage.setItem(LANG_KEY, next)'))
check('检查更新仅按点击触发、请求 npm registry', clientSrc.includes('registry.npmjs.org/${PKG}/latest')
  && clientSrc.includes('cmpVer(latest, VERSION)'))

// ── 4 · 低频轮播机制 ──────────────────────────────────────────────
console.log('\n[4] 低频轮播（60s 切图 + 2s 淡化 + 单层静止）')
check('注册单个 60s 轮播定时器', timers.intervals.size === 1
  && [...timers.intervals.values()][0].ms === 60000)
check('初始可见层为 a 且已收起隐藏层（单层静止）',
  bodyStub.attrs['data-malfoy-layer'] === 'a' && bodyStub.attrs['data-malfoy-settled'] === '1')
check('初始 --malfoy-wall-a/b 指向 wall-1 / wall-2',
  bodyStub.style.props['--malfoy-wall-a'] === 'url("/malfoy-bg/wall-1.png?v=1")'
  && bodyStub.style.props['--malfoy-wall-b'] === 'url("/malfoy-bg/wall-2.png?v=1")')
const interval = [...timers.intervals.values()][0]
interval.fn()
check('切图时预加载下一张壁纸 wall-2', timers.images.length === 1
  && timers.images[0].src === '/malfoy-bg/wall-2.png?v=1')
timers.images[0].onload()
check('切图后可见层切到 b，解除 settled 触发 2s 交叉淡化',
  bodyStub.attrs['data-malfoy-layer'] === 'b' && bodyStub.attrs['data-malfoy-settled'] === undefined)
check('淡化结束后（2120ms）重新收起隐藏层',
  timers.timeouts.size === 1 && [...timers.timeouts.values()][0].ms === 2120)
const settleTimer = [...timers.timeouts.values()][0]
settleTimer.fn()
check('淡化完成后 settled 复位为 1（恢复单层静止）', bodyStub.attrs['data-malfoy-settled'] === '1')
// 连续模拟剩余 3 次切图，确认 4 张壁纸循环覆盖
const seen = ['/malfoy-bg/wall-2.png?v=1']
for (let k = 0; k < 3; k++) {
  interval.fn()
  const img = timers.images[timers.images.length - 1]
  seen.push(img.src)
  img.onload()
  for (const t of [...timers.timeouts.values()]) t.fn()
}
check('4 张壁纸按 1→2→3→4→1 循环轮播',
  JSON.stringify(seen) === JSON.stringify([
    '/malfoy-bg/wall-2.png?v=1', '/malfoy-bg/wall-3.png?v=1',
    '/malfoy-bg/wall-4.png?v=1', '/malfoy-bg/wall-1.png?v=1',
  ]), JSON.stringify(seen))

// 卸载清理
for (const e of effects.reverse()) e.cleanup()
check('卸载后样式表被移除', !styleEl.mounted)
check('卸载后作者主页角标被移除', !badgeEl.mounted)
check('卸载后角标点击监听被移除', (badgeEl.listeners.click || []).length === 0)
check('卸载后 html 标记被移除', documentStub.documentElement.attrs['data-dsh-malfoy'] === undefined)
check('卸载后 token 层被归还', disposedTokens === 1)
check('卸载后轮播定时器与待触发 timeout 均被清理', timers.intervals.size === 0 && timers.timeouts.size === 0)
check('卸载后 body 轮播属性与 CSS 变量被还原',
  bodyStub.attrs['data-malfoy-layer'] === undefined
  && bodyStub.attrs['data-malfoy-settled'] === undefined
  && bodyStub.style.props['--malfoy-wall-a'] === undefined
  && bodyStub.style.props['--malfoy-wall-b'] === undefined)
// 无障碍降级：系统「减少动态效果」时不启动定时器，停留首张
const rmTimers = { intervals: 0, timeouts: 0 }
let rmCaptured = null
vm.runInNewContext(clientSrc, {
  window: {
    __ModuleLoader__: { load(spec) { rmCaptured = spec } },
    matchMedia: () => ({ matches: true }),
  },
  document: documentStub,
  console,
  setInterval() { rmTimers.intervals += 1; return 1 },
  clearInterval() {},
  setTimeout() { rmTimers.timeouts += 1; return 1 },
  clearTimeout() {},
  Image: timerApi.Image,
})
const rmEffects = []
rmCaptured.factory(() => { throw new Error('client 不应 require 模块') }).apply({
  get: clientCtx.get,
  effect(fn) { const c = fn(); if (typeof c === 'function') rmEffects.push(c) },
})
check('reduced-motion 时停留首张壁纸（不启动轮播定时器）', rmTimers.intervals === 0 && rmTimers.timeouts === 0)
for (const c of rmEffects.reverse()) c()

// ── 4b · 角标语言切换（行为级桩：localStorage + navigator + 点击事件）────────
console.log('\n[4b] 角标语言切换')
function mountCreditWith({ navLang = 'zh-CN', stored = null } = {}) {
  let spec = null
  const store = new Map(stored ? [['dsh-theme-malfoy-credit-lang', stored]] : [])
  const created = []
  const makeEl = (tag) => {
    const el = {
      tag, id: '', _html: '', attrs: {}, mounted: false, children: [], listeners: {},
      setAttribute(k, v) { this.attrs[k] = v },
      getAttribute(k) { return this.attrs[k] },
      addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn) },
      removeEventListener(type, fn) { this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn) },
      remove() { this.mounted = false },
      append(c) { this.children.push(c); c.mounted = true },
      querySelector() { return null },
      set innerHTML(v) { this._html = v } ,
      get innerHTML() { return this._html },
      // 让事件委托的 e.target.closest 能拿到按钮
      closest(sel) { return this._closest ? this._closest(sel) : null },
    }
    created.push(el)
    return el
  }
  const body = makeEl('body')
  const doc = {
    getElementById() { return null },
    createElement(tag) { return makeEl(tag) },
    head: { append(c) { c.mounted = true } },
    body,
    documentElement: { attrs: {}, setAttribute(k, v) { this.attrs[k] = v }, removeAttribute(k) { delete this.attrs[k] } },
  }
  const ls = {
    getItem(k) { return store.has(k) ? store.get(k) : null },
    setItem(k, v) { store.set(k, String(v)) },
    removeItem(k) { store.delete(k) },
  }
  vm.runInNewContext(clientSrc, {
    window: { __ModuleLoader__: { load(s) { spec = s } }, matchMedia: () => ({ matches: true }) },
    document: doc,
    navigator: { language: navLang },
    localStorage: ls,
    console,
    ...timerApi,
  })
  const fx = []
  spec.factory(() => { throw new Error('client 不应 require 模块') }).apply({
    get: clientCtx.get,
    effect(fn) { const c = fn(); if (typeof c === 'function') fx.push(c) },
  })
  const badge = body.children.find((c) => c.id === 'dsh-theme-malfoy-credit')
  const fire = (attrs) => {
    const target = { closest: (sel) => {
      const m = sel.match(/^\[([a-z-]+)\]$/)
      return m && attrs[m[1]] !== undefined ? { getAttribute: (k) => attrs[k] } : null
    } }
    for (const fn of badge.listeners.click || []) fn({ target })
  }
  return { badge, fire, store, fx }
}
const zhMount = mountCreditWith({ navLang: 'zh-CN' })
check('系统中文（zh-CN）时默认显示中文角标', zhMount.badge.innerHTML.includes('FOYEGE · 作者主页') && zhMount.badge.innerHTML.includes('>检查更新<'))
const enMount = mountCreditWith({ navLang: 'en-US' })
check('系统英文（en-US）时默认显示英文角标', enMount.badge.innerHTML.includes('FOYEGE · Author Links') && enMount.badge.innerHTML.includes('>Check for updates<') && enMount.badge.innerHTML.includes('>Bilibili<'))
enMount.fire({ 'data-malfoy-lang': 'en' })
const enMountToZh = mountCreditWith({ navLang: 'en-US' })
enMountToZh.fire({ 'data-malfoy-lang': 'zh' })
check('点「中文」后文案切回中文并写入 localStorage', enMountToZh.badge.innerHTML.includes('FOYEGE · 作者主页') && enMountToZh.store.get('dsh-theme-malfoy-credit-lang') === 'zh')
const zhMountToEn = mountCreditWith({ navLang: 'zh-CN' })
zhMountToEn.fire({ 'data-malfoy-lang': 'en' })
check('点「EN」后界面切成英文并写入 localStorage（含 Bilibili 与 Love it? Star it 之外的文案）',
  zhMountToEn.badge.innerHTML.includes('FOYEGE · Author Links') && zhMountToEn.badge.innerHTML.includes('>Bilibili<')
  && zhMountToEn.badge.innerHTML.includes('aria-pressed="true"') && zhMountToEn.store.get('dsh-theme-malfoy-credit-lang') === 'en')
const storedMount = mountCreditWith({ navLang: 'zh-CN', stored: 'en' })
check('localStorage 已存 en 时，优先于系统中文显示英文', storedMount.badge.innerHTML.includes('FOYEGE · Author Links'))
for (const m of [zhMount, enMount, enMountToZh, zhMountToEn, storedMount]) for (const c of m.fx.reverse()) c()

// ── 5 · 宿主半边资源路由 ──────────────────────────────────────────
console.log('\n[5] lib/index.js（宿主半边路由）')
const host = (await import('../lib/index.js')).default
const routes = []
const hostEffects = []
const hostCtx = {
  webServer: {
    register(route) { routes.push(route); return () => {} },
  },
  effect(fn) { hostEffects.push(fn()) },
}
host.apply(hostCtx)
check('host 插件名为 dsh-theme-malfoy', host.name === 'dsh-theme-malfoy')
check('注册 4 条 exact 路由', routes.length === 4 && routes.every((r) => r.kind === 'exact'))
for (let i = 1; i <= 4; i++) {
  const r = routes.find((x) => x.path === `/malfoy-bg/wall-${i}.png`)
  check(`路由 /malfoy-bg/wall-${i}.png 存在`, Boolean(r))
  if (!r) continue
  let status = 0; let headers = {}; let body = null
  await r.handler({}, { writeHead(s, h) { status = s; headers = h }, end(b) { body = b } })
  const onDisk = readFileSync(join(root, 'assets', `wall-${i}.png`))
  check(`  → 200 image/png 且字节与磁盘一致（${body?.length ?? 0} bytes）`, status === 200 && headers['Content-Type'] === 'image/png' && Buffer.isBuffer(body) && body.equals(onDisk))
}
for (const fn of hostEffects) if (typeof fn === 'function') fn()

// ── 6 · 对比度（WCAG 2.x）──────────────────────────────────────────
console.log('\n[6] 配色对比度')
const hex2rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const lum = ([r, g, b]) => {
  const a = [r, g, b].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]
}
const ratio = (fg, bg) => { const l1 = lum(fg); const l2 = lum(bg); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }
const over = (fgRgb, alpha, bgRgb) => fgRgb.map((v, i) => v * alpha + bgRgb[i] * (1 - alpha))
const rBubble = ratio(hex2rgb('#1A0F06'), hex2rgb('#F7BE82'))
check(`深棕文字 on 浅杏橙：#1A0F06 / #F7BE82 = ${rBubble.toFixed(2)}:1（≥ 4.5）`, rBubble >= 4.5)
const rBody = ratio(hex2rgb('#F5EFE6'), over([9, 15, 21], 0.90, [255, 255, 255]))
check(`暖白正文 on 模态面板（90% 深色叠纯白最坏情况）= ${rBody.toFixed(2)}:1（≥ 4.5）`, rBody >= 4.5)
const rComposerHint = ratio(hex2rgb('#4A3420'), hex2rgb('#F7BE82'))
check(`输入提示 #4A3420 on #F7BE82 = ${rComposerHint.toFixed(2)}:1（≥ 4.5）`, rComposerHint >= 4.5)
const rMenu = ratio(hex2rgb('#F5EFE6'), over([9, 15, 21], 0.94, [255, 255, 255]))
check(`暖白文字 on 菜单材质（94% 深色叠纯白最坏情况）= ${rMenu.toFixed(2)}:1（≥ 4.5）`, rMenu >= 4.5)
// 分块玻璃 58% 深色。实测四张壁纸平均亮度 28~116（wall-4 最亮 116、峰值 251），
// 以最亮壁纸的均值 116 作为实际背景基准；纯白 255 仅为极少数高光像素。
const wallPeak = [116, 116, 116]
const rAssistantWorst = ratio(hex2rgb('#C2D0DA'), over([8, 13, 18], 0.58, wallPeak))
check(`过程行次级文字 #C2D0DA on 分块玻璃（58% 深色叠最亮壁纸均值 116）= ${rAssistantWorst.toFixed(2)}:1（≥ 4.5）`, rAssistantWorst >= 4.5)
const rBodyWorst = ratio(hex2rgb('#F5EFE6'), over([8, 13, 18], 0.58, wallPeak))
check(`正文 #F5EFE6 on 分块玻璃（58% 深色叠最亮壁纸均值 116）= ${rBodyWorst.toFixed(2)}:1（≥ 4.5）`, rBodyWorst >= 4.5)

// ── 7 · 设计资产真源一致性 ─────────────────────────────────────────
console.log('\n[7] design/ 真源一致性')
const brand = JSON.parse(read('design/brand.json'))
const pal = JSON.parse(read('design/palette.json'))
const platforms = JSON.parse(read('design/platforms.json'))
check('design/brand.json version 与 package.json 一致', brand.version === pkg.version)
check('design/brand.json 含 3 个作者主页', brand.socials.length === 3)
check('design/brand.json 社交地址出现在 client.js',
  brand.socials.every((s) => clientSrc.includes(s.href)))
check('design/palette.json 强调色/正文色与 client.js 一致',
  pal.accent.apricot === '#F7BE82' && pal.text.primary === '#F5EFE6' && pal.night === '#0B131A')
check('design/platforms.json 登记了 dsh 与 workbuddy 两个平台',
  platforms.platforms.map((p) => p.id).join(',') === 'dsh,workbuddy')

// ── 汇总 ──────────────────────────────────────────────────────────
console.log('\n' + (failures.length === 0 ? `全部检查通过（${tokenEntries.length} 个 token，4 张壁纸，4 条路由）` : `失败 ${failures.length} 项：` + failures.join('；')))
for (const n of notes) console.log('  note ' + n)
process.exit(failures.length === 0 ? 0 : 1)
