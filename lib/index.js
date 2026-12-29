/**
 * dsh-theme-malfoy — Host 半边
 *
 * 只做一件事：把浏览器半边 CSS 引用的四张壁纸挂成静态资源路由。
 *   /malfoy-bg/wall-1.png  守护
 *   /malfoy-bg/wall-2.png  马尔福特写
 *   /malfoy-bg/wall-3.png  跳舞
 *   /malfoy-bg/wall-4.png  奔跑
 *
 * - 资源从本文件所在位置解析，包放在任何目录都能工作；
 * - 路由冲突只告警跳过，不让整个 profile 加载失败；
 * - 查询串（?v=1）按 pathname 匹配，用于浏览器缓存失效。
 */
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const assets = join(here, '..', 'assets')

const ROUTES = [
  { path: '/malfoy-bg/wall-1.png', file: join(assets, 'wall-1.png') },
  { path: '/malfoy-bg/wall-2.png', file: join(assets, 'wall-2.png') },
  { path: '/malfoy-bg/wall-3.png', file: join(assets, 'wall-3.png') },
  { path: '/malfoy-bg/wall-4.png', file: join(assets, 'wall-4.png') },
]

export default {
  name: 'dsh-theme-malfoy',
  inject: ['webServer'],
  apply(ctx) {
    let registered = 0
    for (const route of ROUTES) {
      let dispose
      try {
        dispose = ctx.webServer.register({
          kind: 'exact',
          path: route.path,
          handler: async (req, res) => {
            try {
              const bytes = await readFile(route.file)
              res.writeHead(200, {
                'Content-Type': 'image/png',
                'Content-Length': bytes.length,
                'Cache-Control': 'public, max-age=86400',
              })
              res.end(bytes)
            } catch (err) {
              console.error(`[malfoy-theme] 资源读取失败: ${route.path}`, err)
              res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
              res.end('malfoy wallpaper not found')
            }
          },
        })
      } catch (err) {
        console.warn(`[malfoy-theme] 路由 ${route.path} 已被占用，跳过:`, err?.message ?? err)
        continue
      }
      ctx.effect(() => dispose)
      registered += 1
    }
    console.log(`[malfoy-theme] Host 半边就绪（${registered}/${ROUTES.length} 条壁纸路由）`)
  },
}
