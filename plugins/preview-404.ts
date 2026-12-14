/**
 * Vite 插件：让 `vite preview` 的 404 行为与生产环境保持一致。
 *
 * 预渲染站点没有 SPA 回退：访问不存在的地址时，Vercel 会返回根目录下的
 * 404.html 和 404 状态码。默认的 vite preview 会回退到 index.html（200），
 * 这里改为返回 404.html（404），方便在本地验证 404 页面。
 */
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

export function preview404(): Plugin {
  let outDir = 'dist'
  let base = '/'

  /** 请求路径在构建产物中是否存在对应文件（文件本身、.html 或目录下的 index.html） */
  function resolveFile(pathname: string): string | undefined {
    const target = path.resolve(outDir, `.${pathname}`)
    if (target !== outDir && !target.startsWith(outDir + path.sep)) return undefined

    const candidates = [target, `${target}.html`, path.join(target, 'index.html')]
    return candidates.find((candidate) => {
      try {
        return fs.statSync(candidate).isFile()
      } catch {
        return false
      }
    })
  }

  return {
    name: 'preview-404',

    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
      base = config.base
    },

    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next()

        let pathname: string
        try {
          pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
        } catch {
          return next()
        }

        // 这个中间件注册在 Vite 内置中间件之前，拿到的是带部署前缀的原始路径。
        // 先去掉前缀（GitHub Pages 子路径 /vue_blog/），再查找构建产物。
        if (base !== '/') {
          // 不带斜杠的前缀路径本身（/vue_blog）交给 Vite 重定向
          if (pathname === base.slice(0, -1)) return next()
          if (pathname.startsWith(base)) pathname = `/${pathname.slice(base.length)}`
        }

        if (pathname === '/' || resolveFile(pathname)) return next()

        const notFoundPage = path.join(outDir, '404.html')
        if (!fs.existsSync(notFoundPage)) return next()

        res.statusCode = 404
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(notFoundPage))
      })
    },
  }
}
