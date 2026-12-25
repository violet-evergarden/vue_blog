/**
 * 文章与内容相关的类型定义。
 * 该文件被浏览器端代码和构建期（Node.js）代码共同引用，因此只包含纯类型。
 */

/** 文章元数据（来自 Markdown Front Matter + 构建期自动计算的字段） */
export interface PostMeta {
  /** 文章标题 */
  title: string
  /** 文章 URL 标识，不含斜杠；默认取文件名 */
  slug: string
  /** 文章摘要，同时用作详情页副标题与 SEO description */
  description: string
  /** 发布日期，格式 YYYY-MM-DD */
  date: string
  /** 更新日期，格式 YYYY-MM-DD；未填写时视为与发布日期相同 */
  updated?: string
  /** 分类名称 */
  category: string
  /** 标签列表 */
  tags: string[]
  /** 封面图片地址（相对于 public 目录，如 /images/covers/foo.svg） */
  cover?: string
  /** 社交分享图（建议 1200×630 位图，如 /images/og/foo.png）；省略时仅在 cover 为位图时使用 cover */
  ogImage?: string
  /** 是否为精选文章 */
  featured: boolean
  /** 是否为草稿；草稿不会进入正式构建 */
  draft: boolean
  /** 预计阅读时间（分钟），构建期自动计算 */
  readingTime: number
  /** 正文字数（中文按字、英文按词），构建期自动计算 */
  wordCount: number
  /** 源文件名（不含扩展名），用于按需加载对应的 Markdown 模块 */
  fileName: string
}

/** 目录项 */
export interface TocItem {
  /** 对应标题的 DOM id */
  id: string
  /** 标题纯文本 */
  text: string
  /** 标题层级（2 ~ 4） */
  level: number
}

/** 关于页面的 Front Matter */
export interface AboutMeta {
  title: string
  description: string
}

/** Markdown 文件经构建期转换后的模块结构 */
export interface MarkdownModule {
  meta: PostMeta | AboutMeta
  /** 渲染后的 HTML（代码高亮、标题锚点等已在构建期处理完成） */
  html: string
  /** 自动生成的目录 */
  toc: TocItem[]
}

/** 文章正文（按需加载） */
export interface PostContent {
  html: string
  toc: TocItem[]
}

/** 分类聚合信息 */
export interface CategoryInfo {
  name: string
  count: number
  posts: PostMeta[]
}

/** 标签聚合信息 */
export interface TagInfo {
  name: string
  count: number
  posts: PostMeta[]
}
