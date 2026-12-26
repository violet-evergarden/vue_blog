/**
 * SEO：页面标题、描述、Open Graph、Twitter Card、canonical 与 JSON-LD。
 *
 * - 预渲染（SSR）时：由 entry-server.ts 收集并写入 HTML 的 <head>
 * - 客户端导航时：直接更新 document.head
 */
import { siteConfig } from '@/config/site'
import { absoluteUrl } from '@/utils/format'

export interface SeoOptions {
  /** 页面标题；传入 siteConfig.title 时视为完整标题，不再追加站点名 */
  title: string
  description: string
  /** 页面路径，例如 /posts/hello-world */
  path: string
  /** 分享图片（站内路径或绝对 URL） */
  image?: string
  type?: 'website' | 'article'
  publishedTime?: string
  modifiedTime?: string
  /** 404 等页面：不希望被搜索引擎收录 */
  noindex?: boolean
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>
}

interface SeoMeta {
  attr: 'name' | 'property'
  key: string
  content: string
}

interface SeoData {
  title: string
  metas: SeoMeta[]
  canonical: string
  /** RSS 订阅地址 */
  feed: string
  jsonLd: Array<Record<string, unknown>>
}

function buildSeoData(options: SeoOptions): SeoData {
  const title =
    options.title === siteConfig.title ? options.title : `${options.title} · ${siteConfig.name}`
  const canonical = absoluteUrl(options.path)
  const image = absoluteUrl(options.image ?? siteConfig.shareImage)
  const type = options.type ?? 'website'

  const metas: SeoMeta[] = [
    { attr: 'name', key: 'description', content: options.description },
    { attr: 'property', key: 'og:title', content: title },
    { attr: 'property', key: 'og:description', content: options.description },
    { attr: 'property', key: 'og:type', content: type },
    { attr: 'property', key: 'og:url', content: canonical },
    { attr: 'property', key: 'og:site_name', content: siteConfig.name },
    { attr: 'property', key: 'og:locale', content: siteConfig.language.replace('-', '_') },
    { attr: 'property', key: 'og:image', content: image },
    { attr: 'property', key: 'og:image:alt', content: title },
    { attr: 'name', key: 'twitter:card', content: 'summary_large_image' },
    { attr: 'name', key: 'twitter:title', content: title },
    { attr: 'name', key: 'twitter:description', content: options.description },
    { attr: 'name', key: 'twitter:image', content: image },
    { attr: 'name', key: 'twitter:image:alt', content: title },
  ]

  if (type === 'article') {
    if (options.publishedTime) {
      metas.push({
        attr: 'property',
        key: 'article:published_time',
        content: options.publishedTime,
      })
    }
    if (options.modifiedTime) {
      metas.push({
        attr: 'property',
        key: 'article:modified_time',
        content: options.modifiedTime,
      })
    }
  }

  if (options.noindex) {
    metas.push({ attr: 'name', key: 'robots', content: 'noindex, nofollow' })
  }

  const jsonLd = options.jsonLd
    ? Array.isArray(options.jsonLd)
      ? options.jsonLd
      : [options.jsonLd]
    : []

  // RSS 订阅链接由这里生成（而不是写在 index.html 里），
  // 这样预渲染出的地址会带上部署前缀，客户端导航时也能保持正确
  const feed = absoluteUrl('/rss.xml')

  return { title, metas, canonical, feed, jsonLd }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 生成 <head> 中的标签字符串（预渲染时使用） */
function renderHead(data: SeoData): string {
  const tags = [
    `<title>${escapeHtml(data.title)}</title>`,
    ...data.metas.map(
      (meta) => `<meta ${meta.attr}="${meta.key}" content="${escapeHtml(meta.content)}">`,
    ),
    `<link rel="canonical" href="${escapeHtml(data.canonical)}">`,
    `<link rel="alternate" type="application/rss+xml" title="RSS 订阅" href="${escapeHtml(data.feed)}">`,
  ]

  if (data.jsonLd.length > 0) {
    const json = JSON.stringify(data.jsonLd).replace(/</g, '\\u003c')
    tags.push(`<script type="application/ld+json">${json}</script>`)
  }

  return tags.join('\n')
}

/** 上一次写入 document.head 的 meta key，用于清理不再需要的标签 */
const appliedKeys = new Set<string>()

function applyToDom(data: SeoData): void {
  document.title = data.title

  const nextKeys = new Set<string>()
  for (const meta of data.metas) {
    nextKeys.add(meta.key)
    let element = document.head.querySelector<HTMLMetaElement>(`meta[${meta.attr}="${meta.key}"]`)
    if (!element) {
      element = document.createElement('meta')
      element.setAttribute(meta.attr, meta.key)
      document.head.appendChild(element)
    }
    element.setAttribute('content', meta.content)
  }

  for (const key of appliedKeys) {
    if (!nextKeys.has(key)) {
      document.head.querySelector(`meta[name="${key}"], meta[property="${key}"]`)?.remove()
    }
  }
  appliedKeys.clear()
  for (const key of nextKeys) appliedKeys.add(key)

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
  }
  canonical.setAttribute('href', data.canonical)

  let feed = document.head.querySelector<HTMLLinkElement>(
    'link[rel="alternate"][type="application/rss+xml"]',
  )
  if (!feed) {
    feed = document.createElement('link')
    feed.setAttribute('rel', 'alternate')
    feed.setAttribute('type', 'application/rss+xml')
    feed.setAttribute('title', 'RSS 订阅')
    document.head.appendChild(feed)
  }
  feed.setAttribute('href', data.feed)

  let script = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]')
  if (data.jsonLd.length > 0) {
    if (!script) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      document.head.appendChild(script)
    }
    script.textContent = JSON.stringify(data.jsonLd)
  } else {
    script?.remove()
  }
}

let ssrData: SeoData | null = null

/** 在页面组件的 setup 中调用，设置当前页面的 SEO 信息 */
export function useSeo(options: SeoOptions): void {
  const data = buildSeoData(options)
  if (import.meta.env.SSR) {
    ssrData = data
  } else {
    applyToDom(data)
  }
}

/** 取出并清空 SSR 阶段收集到的 <head> 标签 */
export function takeSsrHead(): string {
  const data = ssrData
  ssrData = null
  return data ? renderHead(data) : ''
}
