/**
 * 纯前端全文搜索。
 *
 * 索引由构建期从 Markdown 文件生成（/search-index.json），
 * 这里只负责在浏览器中对索引做匹配、评分与摘要截取。
 */
import type { SearchDocument, SearchResult } from '@/types/search'

type SearchField = 'title' | 'tags' | 'category' | 'description' | 'content'

/** 各字段命中时的权重 */
const WEIGHTS: Record<SearchField, number> = {
  title: 10,
  tags: 6,
  category: 4,
  description: 3,
  content: 1,
}

/** 单个关键词在同一字段中的计分上限，避免长正文靠重复次数压过标题命中 */
const MAX_COUNT_PER_FIELD = 5

/** 摘要中关键词前后保留的字符数 */
const SNIPPET_RADIUS = 60

/** 将查询拆分为小写关键词（空格分隔，多个关键词为"且"的关系） */
export function splitKeywords(query: string): string[] {
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter((keyword) => keyword !== '')
}

function countOccurrences(text: string, keyword: string): number {
  let count = 0
  let index = text.indexOf(keyword)
  while (index !== -1) {
    count += 1
    index = text.indexOf(keyword, index + keyword.length)
  }
  return count
}

function buildSnippet(content: string, keywords: string[]): string {
  const lower = content.toLowerCase()

  let index = -1
  for (const keyword of keywords) {
    const found = lower.indexOf(keyword)
    if (found !== -1 && (index === -1 || found < index)) index = found
  }
  if (index === -1) return content.slice(0, SNIPPET_RADIUS * 2)

  const start = Math.max(0, index - SNIPPET_RADIUS)
  const end = Math.min(content.length, index + SNIPPET_RADIUS * 2)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < content.length ? '…' : ''
  return `${prefix}${content.slice(start, end).trim()}${suffix}`
}

export function searchPosts(
  documents: SearchDocument[],
  query: string,
  limit = 20,
): SearchResult[] {
  const keywords = splitKeywords(query)
  if (keywords.length === 0) return []

  const results: SearchResult[] = []

  for (const doc of documents) {
    const fields: Record<SearchField, string> = {
      title: doc.title.toLowerCase(),
      tags: doc.tags.join(' ').toLowerCase(),
      category: doc.category.toLowerCase(),
      description: doc.description.toLowerCase(),
      content: doc.content.toLowerCase(),
    }

    const haystack = Object.values(fields).join(' ')
    if (!keywords.every((keyword) => haystack.includes(keyword))) continue

    let score = 0
    const matched = new Set<SearchField>()

    for (const keyword of keywords) {
      for (const field of Object.keys(fields) as SearchField[]) {
        const count = countOccurrences(fields[field], keyword)
        if (count === 0) continue
        matched.add(field)
        score += Math.min(count, MAX_COUNT_PER_FIELD) * WEIGHTS[field]
      }
      // 标题以关键词开头：通常是用户想找的那篇
      if (fields.title.startsWith(keyword)) score += 5
    }

    results.push({
      doc,
      score,
      snippet: buildSnippet(doc.content, keywords),
      matchedIn: [...matched],
    })
  }

  return results
    .sort((a, b) => b.score - a.score || b.doc.date.localeCompare(a.doc.date))
    .slice(0, limit)
}
