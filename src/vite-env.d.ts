/// <reference types="vite/client" />

/** 构建期生成的虚拟模块：全部已发布文章的元数据 */
declare module 'virtual:blog-posts' {
  const posts: import('./types/post').PostMeta[]
  export default posts
}

/** Markdown 文件在构建期被转换为 { meta, html, toc } 模块 */
declare module '*.md' {
  const module: import('./types/post').MarkdownModule
  export default module
}

interface ImportMetaEnv {
  /** 网站正式域名，例如 https://blog.example.com */
  readonly VITE_SITE_URL?: string
  /** Giscus 评论：GitHub 仓库（owner/repo） */
  readonly VITE_GISCUS_REPO?: string
  /** Giscus 评论：仓库 ID */
  readonly VITE_GISCUS_REPO_ID?: string
  /** Giscus 评论：Discussion 分类名称 */
  readonly VITE_GISCUS_CATEGORY?: string
  /** Giscus 评论：Discussion 分类 ID */
  readonly VITE_GISCUS_CATEGORY_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
