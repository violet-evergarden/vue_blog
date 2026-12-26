/**
 * 静态预渲染 + SEO 文件生成。
 *
 * 在 `vite build`（客户端）与 `vite build --ssr`（服务端）之后运行：
 * 1. 逐个路由执行 SSR，把渲染结果写入独立的 HTML 文件
 * 2. 生成 404.html、sitemap.xml、rss.xml、robots.txt、search-index.json
 *
 * 运行方式：tsx scripts/generate-static.ts
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderMarkdown } from '../plugins/markdown.ts'
import type { PostMeta } from '../src/types/post'
import { DIST_DIR, ROOT_DIR, SSR_DIR, buildSearchIndex, readAllPosts } from './lib/content.ts'

interface RenderResult {
  appHtml: string
  head: string
  status: number
}

interface SiteInfo {
  url: string
  name: string
  title: string
  description: string
  language: string
  author: { name: string }
}

interface ServerEntry {
  render(url: string): Promise<RenderResult>
  site: SiteInfo
}

/** 不参与预渲染的固定页面路由 */
const STATIC_ROUTES = ['/', '/posts', '/categories', '/tags', '/projects', '/about']

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function toRfc822(date: string): string {
  return new Date(`${date}T00:00:00Z`).toUTCString()
}

/** 路由对应的 HTML 文件：/posts/foo → dist/posts/foo.html */
function routeToFilePath(route: string): string {
  return route === '/' ? 'index.html' : `${route.slice(1)}.html`
}

async function writeDistFile(relativePath: string, content: string): Promise<void> {
  const filePath = path.join(DIST_DIR, relativePath)
  await fs.mkdir(path.dirname(filePath), { recursive: true })
  await fs.writeFile(filePath, content, 'utf-8')
}

function renderPage(template: string, result: RenderResult): string {
  const html = template
    .replace('<!--head-tags-->', () => result.head)
    .replace('<!--app-html-->', () => result.appHtml)

  if (/<!--(head-tags|app-html)-->/.test(html)) {
    throw new Error('HTML 模板缺少 <!--head-tags--> 或 <!--app-html--> 占位符')
  }
  return html
}

function buildSitemap(siteUrl: string, posts: PostMeta[]): string {
  const latest = posts[0]?.updated ?? posts[0]?.date
  const entries = [
    { loc: '/', lastmod: latest, changefreq: 'weekly', priority: '1.0' },
    { loc: '/posts', lastmod: latest, changefreq: 'weekly', priority: '0.9' },
    { loc: '/categories', lastmod: latest, changefreq: 'weekly', priority: '0.7' },
    { loc: '/tags', lastmod: latest, changefreq: 'weekly', priority: '0.6' },
    { loc: '/projects', lastmod: latest, changefreq: 'monthly', priority: '0.7' },
    { loc: '/about', changefreq: 'monthly', priority: '0.7' },
    ...posts.map((post) => ({
      loc: `/posts/${post.slug}`,
      lastmod: post.updated ?? post.date,
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ]

  const urls = entries.map(
    (entry) => `  <url>
    <loc>${escapeXml(siteUrl + entry.loc)}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ''}
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`
}

function buildRss(site: SiteInfo, posts: Array<{ meta: PostMeta; body: string }>): string {
  const siteHost = new URL(site.url).host

  const items = posts.slice(0, 50).map(({ meta, body }) => {
    const url = `${site.url}/posts/${meta.slug}`
    // RSS 阅读器不在站点上下文中，正文里的站内路径需要写成绝对地址
    const content = renderMarkdown(body, { siteHost, base: `${site.url}/` }).html.replace(
      /]]>/g,
      ']]]]><![CDATA[>',
    )
    const categories = [meta.category, ...meta.tags]
      .map((name) => `      <category>${escapeXml(name)}</category>`)
      .join('\n')

    return `    <item>
      <title>${escapeXml(meta.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${toRfc822(meta.date)}</pubDate>
      <description>${escapeXml(meta.description)}</description>
${categories}
      <content:encoded><![CDATA[${content}]]></content:encoded>
    </item>`
  })

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(site.title)}</title>
    <link>${escapeXml(site.url)}</link>
    <description>${escapeXml(site.description)}</description>
    <language>${escapeXml(site.language)}</language>
    <lastBuildDate>${toRfc822(posts[0]?.meta.updated ?? posts[0]?.meta.date ?? new Date().toISOString().slice(0, 10))}</lastBuildDate>
    <atom:link href="${escapeXml(`${site.url}/rss.xml`)}" rel="self" type="application/rss+xml"/>
${items.join('\n')}
  </channel>
</rss>
`
}

function buildRobots(siteUrl: string): string {
  return `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`
}

async function main(): Promise<void> {
  const startedAt = Date.now()
  const serverEntryPath = path.join(SSR_DIR, 'entry-server.js')

  let serverEntry: ServerEntry
  try {
    serverEntry = (await import(pathToFileURL(serverEntryPath).href)) as ServerEntry
  } catch (error) {
    throw new Error(
      `无法加载 SSR 入口 ${path.relative(ROOT_DIR, serverEntryPath)}，请先执行完整的构建流程。`,
      { cause: error },
    )
  }

  const { render, site } = serverEntry
  if (!/^https?:\/\//.test(site.url) || site.url.includes('example.com')) {
    console.warn(
      `[seo] 当前站点地址为 ${site.url}。部署前请设置环境变量 VITE_SITE_URL 为正式域名，否则 canonical、sitemap、RSS 中的链接不正确。`,
    )
  }

  const template = await fs.readFile(path.join(DIST_DIR, 'index.html'), 'utf-8')
  const posts = readAllPosts({ includeDrafts: false })
  const postRoutes = posts.map(({ meta }) => `/posts/${meta.slug}`)
  const routes = [...STATIC_ROUTES, ...postRoutes]

  // 1. 预渲染所有页面
  for (const route of routes) {
    const result = await render(route)
    if (result.status !== 200) {
      throw new Error(`路由 ${route} 渲染状态为 ${result.status}，请检查路由配置与文章 slug`)
    }
    await writeDistFile(routeToFilePath(route), renderPage(template, result))
  }

  // 2. 404 页面：Vercel 会以 404 状态码返回根目录下的 404.html
  const notFound = await render('/404')
  if (notFound.status !== 404) {
    throw new Error('未匹配路由应当渲染 404 页面')
  }
  await writeDistFile('404.html', renderPage(template, notFound))

  // 3. SEO 与搜索索引
  const postMetas = posts.map(({ meta }) => meta)
  await Promise.all([
    writeDistFile('sitemap.xml', buildSitemap(site.url, postMetas)),
    writeDistFile('rss.xml', buildRss(site, posts)),
    writeDistFile('robots.txt', buildRobots(site.url)),
    writeDistFile('search-index.json', JSON.stringify(buildSearchIndex(posts))),
  ])

  // 4. 清理中间产物
  await fs.rm(SSR_DIR, { recursive: true, force: true })

  console.log(
    `[prerender] 已生成 ${routes.length} 个页面 + 404.html、sitemap.xml、rss.xml、robots.txt、search-index.json（${Date.now() - startedAt}ms）`,
  )
}

await main()
