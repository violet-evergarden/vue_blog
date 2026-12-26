/**
 * 构建期 Markdown 渲染器。
 *
 * 文章正文在构建时（Vite 插件 / 预渲染脚本）就转换为 HTML，
 * 浏览器端只需要展示字符串，因此 markdown-it 与 highlight.js
 * 都不会进入客户端 bundle。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import hljs from 'highlight.js'
import MarkdownItCallable, {
  type Env,
  type MarkdownIt,
  type Renderer,
  type Token,
} from 'markdown-it'
import type { TocItem } from '../src/types/post'

export interface RenderOptions {
  /** 站点自身的域名；与该域名不同的 http(s) 链接会标记为外部链接 */
  siteHost?: string
  /** 部署前缀（Vite 的 base），用于站内绝对路径；默认 '/' */
  base?: string
}

export interface RenderResult {
  html: string
  toc: TocItem[]
  /** 去除 Markdown 语法后的纯文本，用于生成搜索索引 */
  text: string
}

interface RenderEnv extends Env {
  toc: TocItem[]
  slugCounts: Map<string, number>
  siteHost?: string
  base: string
}

/** 代码块左上角显示的语言名称 */
const LANGUAGE_LABELS: Record<string, string> = {
  bash: 'Bash',
  c: 'C',
  cpp: 'C++',
  css: 'CSS',
  diff: 'Diff',
  dockerfile: 'Dockerfile',
  go: 'Go',
  html: 'HTML',
  java: 'Java',
  javascript: 'JavaScript',
  js: 'JavaScript',
  json: 'JSON',
  jsx: 'JSX',
  markdown: 'Markdown',
  md: 'Markdown',
  nginx: 'Nginx',
  plaintext: 'Text',
  py: 'Python',
  python: 'Python',
  rs: 'Rust',
  rust: 'Rust',
  scss: 'SCSS',
  sh: 'Shell',
  shell: 'Shell',
  sql: 'SQL',
  text: 'Text',
  ts: 'TypeScript',
  tsx: 'TSX',
  typescript: 'TypeScript',
  vue: 'Vue',
  xml: 'XML',
  yaml: 'YAML',
  yml: 'YAML',
  zsh: 'Zsh',
}

/**
 * highlight.js 没有内置语法的语言 → 借用的高亮语法。
 * Vue SFC 的模板部分与 HTML/XML 结构一致，用 xml 语法高亮即可；
 * 语言标签仍然显示 "Vue"。
 */
const HIGHLIGHT_ALIASES: Record<string, string> = {
  vue: 'xml',
}

const COPY_ICON =
  '<svg class="code-copy__icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'

/** 生成标题锚点 id，保留中日韩文字，去除标点 */
export function slugifyHeading(text: string): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_-]+/gu, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'section'
}

/**
 * 为站内绝对路径补上部署前缀（GitHub Pages 子路径等）。
 * 外部链接、协议相对链接（//）和相对路径保持不变。
 */
function withBase(url: string, base: string): string {
  if (base === '/' || !url.startsWith('/') || url.startsWith('//')) return url
  return base + url.slice(1)
}

/** 提取 inline token 中的纯文本（忽略 HTML 标签） */
function inlineText(token: Token): string {
  let text = ''
  for (const child of token.children ?? []) {
    if (child.type === 'text' || child.type === 'code_inline') {
      text += child.content
    } else if (child.children) {
      text += inlineText(child)
    }
  }
  return text
}

/** 从 token 流中提取纯文本，供搜索索引使用 */
function tokensToText(tokens: Token[]): string {
  const parts: string[] = []

  const walk = (list: Token[]) => {
    for (const token of list) {
      switch (token.type) {
        case 'text':
        case 'code_inline':
        case 'fence':
        case 'code_block':
        case 'image':
          parts.push(token.content)
          break
        case 'softbreak':
        case 'hardbreak':
          parts.push(' ')
          break
        case 'html_block':
        case 'html_inline':
          break
        default:
          if (token.children) walk(token.children)
      }
      // 块级 token 之间补一个空格，避免相邻段落的文字粘连
      if (token.type !== 'inline') parts.push(' ')
    }
  }

  walk(tokens)
  return parts.join('').replace(/\s+/g, ' ').trim()
}

interface ImageSize {
  width: number
  height: number
}

const PUBLIC_DIR = fileURLToPath(new URL('../public/', import.meta.url))
const imageSizeCache = new Map<string, ImageSize | null>()

function positiveSize(width: number, height: number): ImageSize | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null
  return { width: Math.round(width), height: Math.round(height) }
}

function readSvgSize(text: string): ImageSize | null {
  const viewBox =
    /viewBox\s*=\s*["']\s*[-+\d.eE]+\s+[-+\d.eE]+\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s*["']/i.exec(text)
  if (viewBox?.[1] && viewBox[2]) {
    const size = positiveSize(Number(viewBox[1]), Number(viewBox[2]))
    if (size) return size
  }
  const width = /\bwidth\s*=\s*["'](\d+(?:\.\d+)?)(?:px)?["']/i.exec(text)?.[1]
  const height = /\bheight\s*=\s*["'](\d+(?:\.\d+)?)(?:px)?["']/i.exec(text)?.[1]
  if (width && height) return positiveSize(Number(width), Number(height))
  return null
}

function readPngSize(buf: Buffer): ImageSize | null {
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null
  return positiveSize(buf.readUInt32BE(16), buf.readUInt32BE(20))
}

function readGifSize(buf: Buffer): ImageSize | null {
  if (buf.length < 10 || buf.toString('ascii', 0, 3) !== 'GIF') return null
  return positiveSize(buf.readUInt16LE(6), buf.readUInt16LE(8))
}

function readJpegSize(buf: Buffer): ImageSize | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null
  let offset = 2
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1
      continue
    }
    let marker = buf[offset + 1]
    while (marker === 0xff && offset + 2 < buf.length) {
      offset += 1
      marker = buf[offset + 1]
    }
    if (marker === undefined) break
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2
      continue
    }
    if (offset + 4 > buf.length) break
    const length = buf.readUInt16BE(offset + 2)
    if (length < 2) break
    const isSof =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    if (isSof) {
      if (offset + 9 > buf.length) break
      return positiveSize(buf.readUInt16BE(offset + 7), buf.readUInt16BE(offset + 5))
    }
    offset += 2 + length
  }
  return null
}

function readWebpSize(buf: Buffer): ImageSize | null {
  if (
    buf.length < 30 ||
    buf.toString('ascii', 0, 4) !== 'RIFF' ||
    buf.toString('ascii', 8, 12) !== 'WEBP'
  ) {
    return null
  }
  const chunk = buf.toString('ascii', 12, 16)
  if (chunk === 'VP8X') {
    return positiveSize(1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3))
  }
  if (chunk === 'VP8L' && buf.length >= 25) {
    const bits = buf.readUInt32LE(21)
    return positiveSize((bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1)
  }
  if (chunk === 'VP8 ') {
    return positiveSize(buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff)
  }
  return null
}

/** 读取 public/ 下本地图片的固有尺寸，用于 width/height 属性减少 CLS */
function readLocalImageSize(src: string): ImageSize | null {
  if (!src.startsWith('/') || src.startsWith('//')) return null
  const cleanPath = src.split(/[?#]/)[0]
  if (!cleanPath) return null

  const filePath = path.resolve(PUBLIC_DIR, cleanPath.replace(/^\/+/, ''))
  if (!filePath.startsWith(PUBLIC_DIR)) return null
  if (imageSizeCache.has(filePath)) return imageSizeCache.get(filePath) ?? null

  let size: ImageSize | null = null
  try {
    const ext = path.extname(filePath).toLowerCase()
    if (ext === '.svg') {
      size = readSvgSize(fs.readFileSync(filePath, 'utf8').slice(0, 4096))
    } else if (ext === '.png') {
      size = readPngSize(fs.readFileSync(filePath))
    } else if (ext === '.gif') {
      size = readGifSize(fs.readFileSync(filePath))
    } else if (ext === '.jpg' || ext === '.jpeg') {
      size = readJpegSize(fs.readFileSync(filePath))
    } else if (ext === '.webp') {
      size = readWebpSize(fs.readFileSync(filePath))
    }
  } catch {
    size = null
  }
  imageSizeCache.set(filePath, size)
  return size
}

function createMarkdownIt(): MarkdownIt {
  const md = new MarkdownItCallable({
    html: true,
    linkify: true,
    typographer: false,
  })

  // 标题：生成唯一 id、收集目录，并追加可点击的锚点链接
  md.renderer.rules.heading_open = (tokens, idx, options, env, self: Renderer) => {
    const { toc, slugCounts } = env as RenderEnv
    const token = tokens[idx]!
    const inline = tokens[idx + 1]
    const text = inline?.type === 'inline' ? inlineText(inline) : ''
    const level = Number(token.tag.slice(1))

    const base = slugifyHeading(text)
    const seen = slugCounts.get(base) ?? 0
    slugCounts.set(base, seen + 1)
    const id = seen === 0 ? base : `${base}-${seen}`

    token.attrSet('id', id)
    if (level >= 2 && level <= 4) {
      toc.push({ id, text, level })
    }
    if (inline?.children) {
      inline.children.push({
        type: 'html_inline',
        content: `<a class="heading-anchor" href="#${encodeURIComponent(id)}" aria-hidden="true" tabindex="-1">#</a>`,
      } as Token)
    }

    return self.renderToken(tokens, idx, options)
  }

  // 代码块：语法高亮 + 语言标签 + 复制按钮
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx]!
    const info = token.info ? md.utils.unescapeAll(token.info).trim() : ''
    const lang = (info.split(/\s+/)[0] ?? '').toLowerCase()
    // 未注册的语言使用普通代码样式；Vue 等语言先映射到等价语法再高亮
    const highlightLang = HIGHLIGHT_ALIASES[lang] ?? lang
    const known = highlightLang !== '' && hljs.getLanguage(highlightLang) !== undefined

    let code = md.utils.escapeHtml(token.content)
    if (known) {
      try {
        code = hljs.highlight(token.content, {
          language: highlightLang,
          ignoreIllegals: true,
        }).value
      } catch {
        // 高亮失败时退回到纯文本
      }
    }

    const label = LANGUAGE_LABELS[lang] ?? (lang || 'Text')
    return [
      '<div class="code-block">',
      '<div class="code-block__head">',
      `<span class="code-block__lang">${md.utils.escapeHtml(label)}</span>`,
      `<button class="code-copy" type="button" data-copy-code aria-label="复制代码">${COPY_ICON}<span class="code-copy__text" aria-live="polite">复制</span></button>`,
      '</div>',
      `<pre class="hljs"><code class="language-${md.utils.escapeHtml(lang || 'text')}">${code}</code></pre>`,
      '</div>\n',
    ].join('')
  }

  // 表格：外层包裹可横向滚动的容器。
  // tabindex 让键盘用户也能滚动超宽表格；role="region" 便于读屏软件识别。
  md.renderer.rules.table_open = () =>
    '<div class="table-scroll" role="region" aria-label="表格" tabindex="0"><table>'
  md.renderer.rules.table_close = () => '</table></div>\n'

  // 链接：站外链接在新标签页安全打开
  const defaultLinkOpen =
    md.renderer.rules.link_open ??
    ((tokens, idx, options, _env, self: Renderer) => self.renderToken(tokens, idx, options))

  md.renderer.rules.link_open = (tokens, idx, options, env, self: Renderer) => {
    const { siteHost, base } = env as RenderEnv
    const token = tokens[idx]!
    const href = String(token.attrGet('href') ?? '')
    if (/^https?:\/\//i.test(href)) {
      let host: string
      try {
        host = new URL(href).host
      } catch {
        // 无法解析的地址按站外链接处理
        host = ''
      }
      if (host !== '' && host !== siteHost) {
        token.attrSet('target', '_blank')
        token.attrSet('rel', 'noopener noreferrer')
        token.attrJoin('class', 'external-link')
      }
    } else {
      // 站内绝对路径（/posts/xxx、/rss.xml）补上部署前缀
      token.attrSet('href', withBase(href, base))
    }
    return defaultLinkOpen(tokens, idx, options, env, self)
  }

  // 图片：懒加载 + 支持点击放大；title 作为图片说明
  md.renderer.rules.image = (tokens, idx, options, env, self: Renderer) => {
    const { base } = env as RenderEnv
    const token = tokens[idx]!
    const src = token.attrGet('src')
    if (typeof src === 'string') {
      const size = readLocalImageSize(src)
      if (size) {
        token.attrSet('width', String(size.width))
        token.attrSet('height', String(size.height))
      }
      token.attrSet('src', withBase(src, base))
    }
    // 覆盖 markdown-it 默认 image 规则后需要自行把子 token 渲染回 alt，
    // 否则会保留空的 alt 属性，丢失图片说明
    token.attrSet('alt', self.renderInlineAsText(token.children ?? [], options, env))
    token.attrSet('loading', 'lazy')
    token.attrSet('decoding', 'async')
    token.attrSet('tabindex', '0')
    token.attrJoin('class', 'zoomable')

    const title = token.attrGet('title')
    const image = self.renderToken(tokens, idx, options)
    return typeof title === 'string' && title !== ''
      ? `${image}<span class="image-caption">${md.utils.escapeHtml(title)}</span>`
      : image
  }

  return md
}

let instance: MarkdownIt | undefined

function getMarkdownIt(): MarkdownIt {
  instance ??= createMarkdownIt()
  return instance
}

/**
 * 如果正文第一行就是一级标题，则将其移除：
 * 详情页已经单独渲染文章标题，正文中无需重复。
 */
function stripLeadingTitle(source: string): string {
  return source.replace(/^\s*#\s+[^\n]*\n+/, '')
}

/** 将 Markdown 渲染为 HTML，同时返回目录与纯文本 */
export function renderMarkdown(source: string, options: RenderOptions = {}): RenderResult {
  const md = getMarkdownIt()
  const env: RenderEnv = {
    toc: [],
    slugCounts: new Map(),
    siteHost: options.siteHost,
    base: options.base ?? '/',
  }
  const tokens = md.parse(stripLeadingTitle(source), env)
  const html = md.renderer.render(tokens, md.options, env)

  return { html, toc: env.toc, text: tokensToText(tokens) }
}

/** 仅提取纯文本（用于搜索索引） */
export function extractText(source: string): string {
  return tokensToText(getMarkdownIt().parse(stripLeadingTitle(source), {}))
}
