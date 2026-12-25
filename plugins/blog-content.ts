/**
 * Vite 插件：Markdown 内容系统。
 *
 * 1. `virtual:blog-posts` —— 全部已发布文章的元数据（列表、分类、标签都由此派生）
 * 2. `src/content` 目录下的 `.md` 文件 —— 在构建期渲染为 `{ meta, html, toc }` 模块，
 *    配合 `import.meta.glob` 实现按文章粒度的代码分割
 * 3. 开发服务器下提供 `/search-index.json`，与正式构建产物保持一致
 */
import path from 'node:path'
import { loadEnv, type Plugin } from 'vite'
import {
  ABOUT_FILE,
  ROOT_DIR,
  buildSearchIndex,
  readAbout,
  readAllPosts,
  readPost,
} from '../scripts/lib/content.ts'
import type { MarkdownModule } from '../src/types/post'
import { renderMarkdown } from './markdown.ts'

const VIRTUAL_POSTS = 'virtual:blog-posts'
const RESOLVED_POSTS = `\0${VIRTUAL_POSTS}`
const CONTENT_DIR = path.join(ROOT_DIR, 'src/content')

/** 安全地序列化数据并写入 JS 模块 */
function serialize(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function isContentFile(filePath: string): boolean {
  const relative = path.relative(CONTENT_DIR, filePath)
  return !relative.startsWith('..') && !path.isAbsolute(relative) && relative.endsWith('.md')
}

function compileMarkdown(
  filePath: string,
  siteHost: string | undefined,
  base: string,
  isBuild: boolean,
): string {
  let module: MarkdownModule

  if (filePath === ABOUT_FILE) {
    const { meta, body } = readAbout()
    const { html, toc } = renderMarkdown(body, { siteHost, base })
    module = { meta, html, toc }
  } else {
    const { meta, body } = readPost(filePath)
    // 草稿不进入正式构建：既不出现在文章列表中，也不生成包含正文的 chunk
    if (isBuild && meta.draft) return 'export default null'
    const { html, toc } = renderMarkdown(body, { siteHost, base })
    module = { meta, html, toc }
  }

  return `export default ${serialize(module)}`
}

export function blogContent(): Plugin {
  let isBuild = false
  let siteHost: string | undefined
  let base = '/'

  return {
    name: 'blog-content',
    // 必须在 Vite 内置的资源插件之前接管 .md 文件的加载
    enforce: 'pre',

    configResolved(config) {
      isBuild = config.command === 'build'
      base = config.base
      const env = loadEnv(config.mode, config.root, 'VITE_')
      const siteUrl = env.VITE_SITE_URL
      try {
        siteHost = siteUrl ? new URL(siteUrl).host : undefined
      } catch {
        siteHost = undefined
      }
    },

    resolveId(id) {
      if (id === VIRTUAL_POSTS) return RESOLVED_POSTS
      return null
    },

    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        // 开发环境没有预渲染内容：移除占位注释，避免客户端水合时出现节点不匹配
        return isBuild
          ? html
          : html.replace('<div id="app"><!--app-html--></div>', '<div id="app"></div>')
      },
    },

    load(id) {
      if (id === RESOLVED_POSTS) {
        const posts = readAllPosts({ includeDrafts: !isBuild }).map((post) => post.meta)
        return `export default ${serialize(posts)}`
      }

      const filePath = id.split('?')[0] ?? ''
      if (isContentFile(filePath)) {
        return compileMarkdown(filePath, siteHost, base, isBuild)
      }
      return null
    },

    handleHotUpdate({ file, server }) {
      if (!isContentFile(file)) return

      // 内容文件变化会影响文章列表、分类、标签等派生数据，直接整页刷新最简单可靠
      const virtualModule = server.moduleGraph.getModuleById(RESOLVED_POSTS)
      if (virtualModule) server.moduleGraph.invalidateModule(virtualModule)
      server.ws.send({ type: 'full-reload' })
      return []
    },

    configureServer(server) {
      const reloadOnChange = (file: string) => {
        if (isContentFile(file)) server.ws.send({ type: 'full-reload' })
      }
      // 新增或删除文章时 import.meta.glob 的结果会变化，同样需要刷新
      server.watcher.on('add', reloadOnChange)
      server.watcher.on('unlink', reloadOnChange)

      // 客户端通过 withBase('/search-index.json') 请求，中间件路径需要带上部署前缀
      const searchIndexPath = `${base}search-index.json`
      server.middlewares.use(searchIndexPath, (_req, res) => {
        const index = buildSearchIndex(readAllPosts({ includeDrafts: false }))
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify(index))
      })
    },
  }
}
