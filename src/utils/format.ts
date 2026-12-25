import { siteConfig } from '@/config/site'

/** 部署前缀，来自 Vite 的 base 配置：根路径部署为 /，GitHub Pages 子路径为 /vue_blog/ */
const BASE = import.meta.env.BASE_URL

/**
 * 为站内绝对路径补上部署前缀（图片、RSS、搜索索引等静态资源需要）。
 * 外部链接、协议相对链接（//）和相对路径保持不变。
 */
export function withBase(path: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) return path
  return BASE === '/' ? path : BASE + path.slice(1)
}

/** 去掉部署前缀，得到路由可以识别的站内路径 */
export function stripBase(path: string): string {
  if (BASE !== '/' && path.startsWith(BASE)) return path.slice(BASE.length - 1) || '/'
  return path
}

/** 2026-12-13 → 2026 年 12 月 13 日 */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-')
  if (!year || !month || !day) return date
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`
}

/** 2026-12-13 → 12.13 */
export function formatMonthDay(date: string): string {
  const [, month, day] = date.split('-')
  if (!month || !day) return date
  return `${month}.${day}`
}

/** 2026-12-13 → 2026.12.13 */
export function formatDotDate(date: string): string {
  return date.replaceAll('-', '.')
}

/** 将站内路径转换为绝对 URL，用于 canonical、Open Graph 等 */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  // siteConfig.author.avatar 等路径已经包含部署前缀，而 siteConfig.url 自身也以该前缀结尾，
  // 先去掉路径中已有的前缀，避免拼出 /vue_blog/vue_blog/...
  const baseRoot = BASE.endsWith('/') ? BASE.slice(0, -1) : BASE
  const hasBase = baseRoot !== '' && (path === baseRoot || path.startsWith(`${baseRoot}/`))
  const normalized = hasBase ? path.slice(baseRoot.length) || '/' : path
  return `${siteConfig.url}${normalized.startsWith('/') ? normalized : `/${normalized}`}`
}

/** 文章详情页的规范路径 */
export function postPath(slug: string): string {
  return `/posts/${slug}`
}
