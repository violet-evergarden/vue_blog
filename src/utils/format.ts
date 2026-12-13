import { siteConfig } from '@/config/site'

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
  return `${siteConfig.url}${path.startsWith('/') ? path : `/${path}`}`
}

/** 文章详情页的规范路径 */
export function postPath(slug: string): string {
  return `/posts/${slug}`
}
