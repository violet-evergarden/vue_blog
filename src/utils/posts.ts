/**
 * 文章数据访问层。
 *
 * 元数据来自构建期生成的虚拟模块；正文通过 import.meta.glob 按需加载，
 * 每篇文章是一个独立 chunk，只有进入详情页时才会下载。
 */
import type { CategoryInfo, MarkdownModule, PostContent, PostMeta, TagInfo } from '@/types/post'
import postsData from 'virtual:blog-posts'

/** 全部已发布文章，按发布时间倒序 */
export const posts: PostMeta[] = postsData

/** 文章正文模块（懒加载；正式构建中草稿对应的模块为 null） */
const contentModules = import.meta.glob<MarkdownModule | null>('../content/posts/*.md', {
  import: 'default',
})

const contentLoaders = new Map<string, () => Promise<MarkdownModule | null>>()
for (const [path, loader] of Object.entries(contentModules)) {
  const fileName = path.split('/').pop()?.replace(/\.md$/, '')
  if (fileName) contentLoaders.set(fileName, loader)
}

const contentCache = new Map<string, PostContent>()

/**
 * 按需加载文章正文；文章不存在或未发布时返回 null。
 * 路由守卫会先调用该函数，页面组件通过 getLoadedPostContent 同步读取。
 */
export async function loadPostContent(slug: string): Promise<PostContent | null> {
  const meta = getPostBySlug(slug)
  if (!meta) return null

  const cached = contentCache.get(slug)
  if (cached) return cached

  const loader = contentLoaders.get(meta.fileName)
  if (!loader) return null

  const module = await loader()
  if (!module) return null

  const content: PostContent = { html: module.html, toc: module.toc }
  contentCache.set(slug, content)
  return content
}

/** 读取已经加载完成的文章正文 */
export function getLoadedPostContent(slug: string): PostContent | null {
  return contentCache.get(slug) ?? null
}

export function getPostBySlug(slug: string): PostMeta | undefined {
  return posts.find((post) => post.slug === slug)
}

/** 精选文章 */
export function getFeaturedPosts(): PostMeta[] {
  return posts.filter((post) => post.featured)
}

/** 上一篇（更早发布）与下一篇（更晚发布） */
export function getAdjacentPosts(slug: string): { previous?: PostMeta; next?: PostMeta } {
  const index = posts.findIndex((post) => post.slug === slug)
  if (index === -1) return {}
  return { previous: posts[index + 1], next: posts[index - 1] }
}

/**
 * 相关文章：优先推荐同分类、标签重合度高的文章，
 * 数量不足时用最新文章补齐。
 */
export function getRelatedPosts(post: PostMeta, limit = 3): PostMeta[] {
  const others = posts.filter((candidate) => candidate.slug !== post.slug)

  const scored = others
    .map((candidate) => {
      const sharedTags = candidate.tags.filter((tag) => post.tags.includes(tag)).length
      const score = sharedTags * 2 + (candidate.category === post.category ? 3 : 0)
      return { candidate, score }
    })
    .sort((a, b) => b.score - a.score || b.candidate.date.localeCompare(a.candidate.date))

  const related = scored.filter((item) => item.score > 0).map((item) => item.candidate)
  const fallback = others.filter((candidate) => !related.includes(candidate))
  return [...related, ...fallback].slice(0, limit)
}

function groupBy(getKey: (post: PostMeta) => string): Map<string, PostMeta[]> {
  const groups = new Map<string, PostMeta[]>()
  for (const post of posts) {
    const key = getKey(post)
    const group = groups.get(key)
    if (group) {
      group.push(post)
    } else {
      groups.set(key, [post])
    }
  }
  return groups
}

function compareByCount(
  a: { name: string; count: number },
  b: { name: string; count: number },
): number {
  return b.count - a.count || a.name.localeCompare(b.name, 'zh-CN')
}

/** 标签 → 文章列表（一篇文章可以属于多个标签） */
const tagMap = new Map<string, PostMeta[]>()
for (const post of posts) {
  for (const tag of post.tags) {
    const list = tagMap.get(tag)
    if (list) list.push(post)
    else tagMap.set(tag, [post])
  }
}

/** 全部分类，按文章数量倒序 */
export const categories: CategoryInfo[] = [...groupBy((post) => post.category)]
  .map(([name, list]) => ({ name, count: list.length, posts: list }))
  .sort(compareByCount)

/** 全部标签，按文章数量倒序 */
export const tags: TagInfo[] = [...tagMap]
  .map(([name, list]) => ({ name, count: list.length, posts: list }))
  .sort(compareByCount)

export function getPostsByTag(tag: string): PostMeta[] {
  return tagMap.get(tag) ?? []
}

export function getPostsByCategory(category: string): PostMeta[] {
  return posts.filter((post) => post.category === category)
}

export function getTagCount(tag: string): number {
  return tagMap.get(tag)?.length ?? 0
}
