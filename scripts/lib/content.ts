/**
 * 构建期内容读取层。
 *
 * Vite 插件（开发与构建）和预渲染脚本共用这一套逻辑，
 * 保证文章元数据、搜索索引、sitemap、RSS 的数据来源完全一致。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import type { AboutMeta, PostMeta } from '../../src/types/post'
import type { SearchDocument } from '../../src/types/search'
import { extractText } from '../../plugins/markdown.ts'

export const ROOT_DIR = fileURLToPath(new URL('../..', import.meta.url))
export const POSTS_DIR = path.join(ROOT_DIR, 'src/content/posts')
export const ABOUT_FILE = path.join(ROOT_DIR, 'src/content/about.md')
export const DIST_DIR = path.join(ROOT_DIR, 'dist')
export const SSR_DIR = path.join(ROOT_DIR, '.ssr')

/** 磁盘上的一篇文章：元数据 + Markdown 正文 */
export interface PostSource {
  filePath: string
  meta: PostMeta
  body: string
}

const CJK_PATTERN = /[㐀-䶿一-鿿豈-﫿]/g
const LATIN_WORD_PATTERN = /[A-Za-z0-9_]+(?:['’-][A-Za-z0-9_]+)*/g
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/

function fail(filePath: string, message: string): never {
  throw new Error(`[content] ${path.relative(ROOT_DIR, filePath)}：${message}`)
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function asBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') return value.trim().toLowerCase() === 'true'
  return false
}

/** 将 YAML 解析出的日期（可能是 Date 或字符串）统一为 YYYY-MM-DD */
function normalizeDate(value: unknown): string | undefined {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10)
  }
  const text = asString(value)
  if (DATE_PATTERN.test(text)) return text
  return undefined
}

/** 统计字数：中文按字，英文按词 */
export function countWords(text: string): number {
  const cjk = text.match(CJK_PATTERN)?.length ?? 0
  const latin = text.replace(CJK_PATTERN, ' ').match(LATIN_WORD_PATTERN)?.length ?? 0
  return cjk + latin
}

/** 估算阅读时间（分钟）：中文约 350 字/分钟，英文约 220 词/分钟 */
export function estimateReadingTime(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / 320))
}

/** 读取并校验单篇文章 */
export function readPost(filePath: string): PostSource {
  const { data, content } = matter(fs.readFileSync(filePath, 'utf-8'))
  const fileName = path.basename(filePath, '.md')

  const title = asString(data.title)
  if (!title) fail(filePath, 'front matter 缺少必填字段 title')

  const date = normalizeDate(data.date)
  if (!date) fail(filePath, 'front matter 缺少必填字段 date，或格式不是 YYYY-MM-DD')

  const updated = normalizeDate(data.updated)
  if (data.updated !== undefined && !updated) {
    fail(filePath, 'front matter 字段 updated 的格式不是 YYYY-MM-DD')
  }

  const slug = asString(data.slug) || fileName
  if (!SLUG_PATTERN.test(slug)) {
    fail(filePath, `slug "${slug}" 只能包含字母、数字、连字符和下划线，且以字母或数字开头`)
  }

  const rawTags = data.tags
  const tags = (Array.isArray(rawTags) ? rawTags : rawTags === undefined ? [] : [rawTags])
    .map((tag) => asString(tag))
    .filter((tag) => tag !== '')

  const body = content.trim()
  const wordCount = countWords(body)
  const plainText = extractText(body)
  const description = asString(data.description) || `${plainText.slice(0, 120)}…`

  const meta: PostMeta = {
    title,
    slug,
    description,
    date,
    updated,
    category: asString(data.category) || '未分类',
    tags,
    cover: asString(data.cover) || undefined,
    ogImage: asString(data.ogImage) || undefined,
    featured: asBoolean(data.featured),
    draft: asBoolean(data.draft),
    readingTime: estimateReadingTime(wordCount),
    wordCount,
    fileName,
  }

  return { filePath, meta, body }
}

/** 读取全部文章，按发布时间倒序排列 */
export function readAllPosts(options: { includeDrafts: boolean }): PostSource[] {
  const files = fs
    .readdirSync(POSTS_DIR)
    .filter((name) => name.endsWith('.md') && !name.startsWith('_') && !name.startsWith('.'))
    .sort()

  const posts = files.map((name) => readPost(path.join(POSTS_DIR, name)))

  const slugs = new Map<string, string>()
  for (const post of posts) {
    const duplicated = slugs.get(post.meta.slug)
    if (duplicated) {
      fail(post.filePath, `slug "${post.meta.slug}" 与 ${duplicated} 重复`)
    }
    slugs.set(post.meta.slug, path.basename(post.filePath))
  }

  return posts
    .filter((post) => options.includeDrafts || !post.meta.draft)
    .sort(
      (a, b) => b.meta.date.localeCompare(a.meta.date) || a.meta.slug.localeCompare(b.meta.slug),
    )
}

/** 读取关于页面（front matter 可选） */
export function readAbout(): { meta: AboutMeta; body: string } {
  const { data, content } = matter(fs.readFileSync(ABOUT_FILE, 'utf-8'))
  return {
    meta: {
      title: asString(data.title) || '关于',
      description: asString(data.description),
    },
    body: content.trim(),
  }
}

/** 生成纯前端全文搜索索引 */
export function buildSearchIndex(posts: PostSource[]): SearchDocument[] {
  return posts.map(({ meta, body }) => ({
    slug: meta.slug,
    title: meta.title,
    description: meta.description,
    category: meta.category,
    tags: meta.tags,
    date: meta.date,
    content: extractText(body),
  }))
}
