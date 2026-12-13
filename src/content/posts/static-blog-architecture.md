---
title: '用 Vite 打造纯静态博客：内容、构建与部署'
slug: 'static-blog-architecture'
description: '这个博客没有数据库也没有后端。这篇文章拆解它的架构：Markdown 如何变成页面，静态预渲染如何工作，以及为什么这样设计。'
date: '2026-11-10'
category: '前端开发'
tags:
  - Vite
  - SSG
  - 架构
  - 前端
cover: '/images/covers/static-blog-architecture.svg'
featured: true
draft: false
---

# 用 Vite 打造纯静态博客：内容、构建与部署

这个博客是一个纯前端项目：没有数据库，没有后端服务，所有文章都是仓库里的 Markdown 文件。推送代码之后，Vercel 会自动构建并部署，产物是一堆可以直接托管的静态文件。

这篇文章拆解它的完整架构，以及每个设计决策背后的理由。

## 整体流程

![从 Markdown 到静态页面的构建流程](/images/posts/ssg-pipeline.svg '构建流程：Markdown 文件经过构建期处理，生成元数据、HTML 与搜索索引')

整条链路可以概括为：

```text
src/content/posts/*.md
        │
        ├─ 解析 Front Matter ──▶ 文章元数据（列表、分类、标签）
        ├─ markdown-it 渲染  ──▶ 正文 HTML + 目录
        └─ 提取纯文本       ──▶ 搜索索引
                │
                ▼
        SSR 预渲染每个路由 ──▶ dist/posts/<slug>.html
```

关键点是：**所有重计算都发生在构建期**。浏览器拿到手的已经是渲染好的 HTML，不需要再下载 markdown-it 和 highlight.js。

## 为什么选择静态预渲染

| 方案                | 首屏内容         | SEO                    | 部署复杂度     | 适用场景                 |
| ------------------- | ---------------- | ---------------------- | -------------- | ------------------------ |
| 纯客户端渲染（SPA） | 需要等待 JS 执行 | 差，爬虫可能拿不到内容 | 最低           | 后台系统、工具类应用     |
| 静态预渲染（SSG）   | 直接返回 HTML    | 好，每页独立 HTML      | 低，纯静态托管 | 博客、文档、营销页面     |
| 服务端渲染（SSR）   | 直接返回 HTML    | 好                     | 高，需要服务器 | 内容实时变化、个性化页面 |

博客的内容在构建时就已经确定，天然适合 SSG。预渲染之后，每个文章 URL 都对应一个真实存在的 HTML 文件：直接访问、刷新、分享、收录都不会出问题。

## 内容系统：两个入口

### 元数据：虚拟模块

文章列表、分类、标签都派生自同一份元数据。为了避免把所有文章的正文都打进主包，构建时生成一个只包含元数据的虚拟模块：

```typescript
// 构建期生成的虚拟模块
declare module 'virtual:blog-posts' {
  const posts: PostMeta[]
  export default posts
}
```

页面直接导入它：

```typescript
import posts from 'virtual:blog-posts'

export const categories = groupBy(posts, (post) => post.category)
export const tags = groupBy(posts, (post) => post.tags)
```

### 正文：按需加载

每篇文章的正文是独立的模块，配合 `import.meta.glob` 的懒加载模式，只有进入详情页时才会下载对应文件：

```typescript
// 懒加载：每篇文章一个 chunk
const modules = import.meta.glob<MarkdownModule>('../content/posts/*.md')

export async function loadPostContent(slug: string) {
  const loader = modules[`../content/posts/${slug}.md`]
  return loader ? await loader() : null
}
```

这样既满足了"新增 Markdown 文件自动生效"，又保证了首屏体积不会随着文章数量增长。

## Markdown 在构建期渲染

Vite 插件接管 `.md` 文件的加载，在构建期完成全部处理：

1. 用 gray-matter 解析 Front Matter，并校验必填字段；
2. 用 markdown-it 渲染正文；
3. 用 highlight.js 完成代码高亮；
4. 为标题生成锚点 id，同时收集目录；
5. 把站外链接标记为新标签页打开。

最终每个 `.md` 文件变成一个普通的 JS 模块：

```typescript
export default {
  meta: { title: '...', slug: '...', date: '...' },
  html: '<p>渲染后的正文</p>',
  toc: [{ id: '第一节', text: '第一节', level: 2 }],
}
```

这样做的好处很直接：**浏览器端零解析开销**。代码高亮的 CSS 仍然需要下载，但高亮逻辑本身不需要。

> 标题 id 直接使用中文文本（`#第一节`），这是 VitePress、Astro 等工具的常见做法。中文锚点可读性更好，也更有利于搜索引擎理解页面结构。

## 预渲染是怎么完成的

构建分为三步：

```bash
vite build                                      # 1. 客户端 bundle
vite build --ssr src/entry-server.ts            # 2. 服务端 bundle
tsx scripts/generate-static.ts                  # 3. 逐个路由渲染并写入 HTML
```

第三步会加载服务端 bundle，对每个路由执行一次渲染：

```typescript
for (const route of routes) {
  const { appHtml, head, status } = await render(route)
  const html = template
    .replace('<!--head-tags-->', () => head)
    .replace('<!--app-html-->', () => appHtml)
  await writeFile(routeToFilePath(route), html)
}
```

每个页面因此拥有独立的 `<title>`、`<meta name="description">`、Open Graph 标签、canonical 链接和 JSON-LD 结构化数据。这些内容在 HTML 源码里，爬虫不需要执行 JavaScript 就能读取。

同一脚本还会生成 `sitemap.xml`、`rss.xml`、`robots.txt`、`404.html` 和搜索索引。

## 搜索：构建时生成索引

搜索索引是一个独立的 JSON 文件，包含每篇文章的标题、摘要、标签和正文纯文本：

```json
[
  {
    "slug": "vue-development",
    "title": "Vue 3 开发实践",
    "description": "...",
    "tags": ["Vue", "TypeScript"],
    "content": "用了几年 Vue 3 之后..."
  }
]
```

用户第一次打开搜索弹窗时才加载这个文件，之后的匹配、评分、高亮都在浏览器内完成，不需要任何服务端接口。

## 部署

最终产物是完全静态的 `dist` 目录，可以部署在任何静态托管服务上。以 Vercel 为例，配置只有几行：

```json
{
  "buildCommand": "pnpm build",
  "outputDirectory": "dist",
  "framework": "vite",
  "cleanUrls": true
}
```

`cleanUrls` 让 `/posts/vue-development` 映射到 `posts/vue-development.html`，同时把带尾斜杠的地址重定向到不带尾斜杠的规范地址。根目录下的 `404.html` 会被自动用作 404 页面。

## 写在最后

这套架构没有任何取巧的部分：内容是文件，构建是脚本，部署是静态托管。我认为这正是它适合个人博客的原因——**几乎没有需要长期维护的基础设施**，十年之后它依然能跑起来。

完整的源码就是你现在正在浏览的这个网站。
