/** 搜索索引中的单篇文档（构建期生成，运行时通过 /search-index.json 获取） */
export interface SearchDocument {
  slug: string
  title: string
  description: string
  category: string
  tags: string[]
  date: string
  /** 去除 Markdown 语法后的正文纯文本 */
  content: string
}

/** 搜索结果 */
export interface SearchResult {
  doc: SearchDocument
  score: number
  /** 命中正文时截取的上下文片段 */
  snippet: string
  /** 关键词命中的字段 */
  matchedIn: Array<'title' | 'description' | 'tags' | 'category' | 'content'>
}
