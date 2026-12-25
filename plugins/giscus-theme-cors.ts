/**
 * Vite 插件：为本地开发 / 预览的自定义 Giscus 主题 CSS 添加 CORS 响应头。
 *
 * 生产环境由 GitHub Pages 自动返回 `Access-Control-Allow-Origin: *`；
 * 本地预览时 Giscus iframe（https://giscus.app）同样需要跨域加载
 * `/giscus/light.css` 与 `/giscus/dark.css`，否则主题样式会被浏览器拦截。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'

const GISCUS_THEME_PATH = /\/giscus\/(?:light|dark)\.css(?:[?#]|$)/

function giscusThemeCorsMiddleware(
  req: IncomingMessage,
  res: ServerResponse,
  next: (err?: unknown) => void,
): void {
  if (req.url && GISCUS_THEME_PATH.test(req.url)) {
    res.setHeader('Access-Control-Allow-Origin', '*')
  }
  next()
}

export function giscusThemeCors(): Plugin {
  return {
    name: 'giscus-theme-cors',
    configureServer(server) {
      server.middlewares.use(giscusThemeCorsMiddleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(giscusThemeCorsMiddleware)
    },
  }
}
