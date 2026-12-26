# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 常用命令

环境：Node.js `^22.18.0 || >=24.12.0`，pnpm 12（`packageManager` 已固定版本）。项目没有自动化测试，CI 通过类型检查、lint、格式检查和构建来验证改动。

```bash
pnpm install        # 安装依赖
pnpm dev            # 开发服务器 http://localhost:5173
pnpm build          # 完整构建：客户端 bundle → SSR bundle → 预渲染与 SEO 文件
pnpm preview        # 预览 dist/（含与生产一致的 404 行为）
pnpm type-check     # vue-tsc 类型检查（同时覆盖 src 与 vite/plugins/scripts）
pnpm lint           # ESLint；pnpm lint:fix 自动修复
pnpm format         # Prettier；pnpm format:check 仅检查
```

`.github/workflows/ci.yml` 在 PR 与 push 到 `master` 时依次执行 `type-check`、`lint`、`format:check`、`build`；`deploy.yml` 在 push 到 `master` 时用 `VITE_SITE_URL=https://violet-evergarden.github.io/vue_blog` 构建并发布到 GitHub Pages。

## 架构总览

纯前端静态博客（Vue 3 + TypeScript + Vite + Tailwind CSS v4），无后端、无数据库。Markdown 在**构建期**（Node.js）被渲染为 HTML，markdown-it 与 highlight.js 不会进入浏览器 bundle；服务端不参与运行时，只做预渲染（SSG）。

### 内容管线（三层，共用同一份读取逻辑）

1. **`scripts/lib/content.ts`**：Node 端内容读取层，也是元数据的唯一来源。负责解析 Front Matter、校验（缺 `title`/`date`、`slug` 重复/非法直接抛错并指出文件）、计算派生字段（`wordCount`、`readingTime`、缺省 `description`）、聚类分类/标签以及生成 `search-index.json`。Vite 插件与预渲染脚本都调用这里。
2. **`plugins/blog-content.ts`**（Vite 插件，`enforce: 'pre'`）：
   - 提供虚拟模块 `virtual:blog-posts`：全部文章元数据。正式构建过滤草稿，开发环境包含草稿。
   - 把 `src/content/**/*.md` 在构建期编译成 `{ meta, html, toc }` 模块；正式构建中草稿模块返回 `null`（不产生正文 chunk）。
   - 开发服务器提供 `/search-index.json`；内容文件增删改时整页刷新。
3. **`plugins/markdown.ts`**：构建期 markdown-it 渲染器。自定义规则：`##`–`####` 生成 CJK 友好的唯一 `id`、锚点并收集目录（`h1` 不入目录）；代码块做高亮 + 语言标签 + 复制按钮（`vue` 借用 `xml` 高亮）；表格包 `.table-scroll`；站外链接加 `target="_blank"`，站内绝对路径补部署前缀；图片懒加载 + 可放大（`tabindex="0"` 支持键盘）+ `title` 作图片说明，并在构建期读取 `public/` 本地图片尺寸写入 `width`/`height`；正文开头的一级标题会被移除。

### 浏览器端数据流与路由

- `src/utils/posts.ts` 从 `virtual:blog-posts` 读取元数据，用 `import.meta.glob('../content/posts/*.md', { import: 'default' })` 按文章懒加载正文（每篇独立 chunk），并提供分类/标签/精选/相邻/相关文章查询。
- `src/router/index.ts` 的 `beforeResolve` 守卫在进入 `/posts/:slug` 前调用 `loadPostContent`，保证页面组件渲染时能通过 `getLoadedPostContent` 同步读取正文（避免闪烁与水合不一致）；文章不存在或为草稿时按名称跳转到 `not-found` 路由并保留 URL。`scrollBehavior` 会等待页面过渡动画结束再处理锚点/滚动。
- 所有页面组件按路由懒加载；固定页面包括 `/`、`/posts`、`/posts/:slug`、`/categories`、`/tags`、`/projects`、`/about`。`/projects` 的数据在 `src/config/projects.ts`，新增页面路由时需同步 `scripts/generate-static.ts` 的 `STATIC_ROUTES` 与 sitemap。
- `src/composables/useScroll.ts` 的 `useScrollY()` 由多个组件共享同一个 passive scroll 监听；搜索弹窗与图片预览共用 `src/utils/scroll-lock.ts` 的引用计数滚动锁。搜索索引字段在 `src/utils/search.ts` 中通过 WeakMap 缓存。

### 构建与预渲染

`pnpm build` 三步：

1. `vite build`：客户端 bundle（`src/main.ts`）。
2. `vite build --ssr src/entry-server.ts --outDir .ssr`：SSR bundle。
3. `tsx scripts/generate-static.ts`：导入 `.ssr/entry-server.js`，逐个路由 `render(url)` 生成独立 HTML（`/` → `index.html`，其余 → `<route>.html`），并生成 `404.html`、`sitemap.xml`、`rss.xml`、`robots.txt`、`search-index.json`，最后删除 `.ssr`。

关键约束：

- **每个页面组件必须在 `setup` 中调用 `useSeo()`**（`src/composables/useSeo.ts`）。SSR 阶段它收集 head 数据，`entry-server.ts` 的 `takeSsrHead()` 取不到时会直接抛错；客户端阶段则直接更新 `document.head`。RSS 链接也由 `useSeo` 生成。
- `index.html` 中的 `<!--head-tags-->` 与 `<!--app-html-->` 占位符由 `generate-static.ts` 替换；`plugins/font-preload.ts` 在构建时把字体 preload 注入到 `<!--head-tags-->` 前。
- `src/main.ts` 检测 `#app` 是否已有预渲染内容：有则用 `createSSRApp` 水合，无（开发环境）则 `createApp`；两者都等待 `router.isReady()` 后再挂载。
- 组件必须 SSR 安全：渲染路径中不能访问 `window`/`document`/`localStorage`，放到 `onMounted` 中。主题 store 初始固定为浅色，深色类由 `index.html` 内联脚本在首屏前加到 `<html>` 上。不要引入渲染期随机值或仅客户端可用的条件分支，否则水合不匹配。
- `src/entry-server.ts` 还导出 `site`（来自 `src/config/site.ts`），供 `generate-static.ts` 生成 sitemap/RSS。`generate-static.ts` 会用文章的绝对 URL 作为 `base` 重新渲染 Markdown 用于 RSS 正文。
- 服务端代码（`vite.config.ts`、`plugins/`、`scripts/`）使用 `.ts` 后缀导入，由 `tsconfig.node.json` 检查；共享类型放在 `src/types/post.ts`（纯类型，Node 与浏览器共用）。

### 部署前缀（base）与链接

- `vite.config.ts` 默认 `base: '/vue_blog/'`（GitHub Pages 项目站点子路径），可通过环境变量 `VITE_BASE` 覆盖（根路径部署如 Vercel 设为 `/`）。
- 浏览器端静态资源/站内绝对路径用 `src/utils/format.ts` 的 `withBase()` / `stripBase()`；路由 history 与头像使用 `import.meta.env.BASE_URL`；Markdown 渲染器内部也有对应的 `withBase`。
- `VITE_SITE_URL` 用于 canonical、Open Graph、`sitemap.xml`、`rss.xml` 的绝对地址，GitHub Pages 场景要包含子路径。未设置时默认 `https://example.com` 并在构建时告警。
- 站点名、作者、导航、每页文章数等集中在 `src/config/site.ts`。

### 评论系统

- 评论仅出现在文章详情页，组件为 `src/components/comments/GiscusComments.vue`，基于 Giscus + GitHub Discussions（无后端、无数据库）。
- 配置在 `src/config/giscus.ts`，从 `VITE_GISCUS_REPO`、`VITE_GISCUS_REPO_ID`、`VITE_GISCUS_CATEGORY`、`VITE_GISCUS_CATEGORY_ID` 读取（本地写 `.env`，已被忽略；线上通过 `deploy.yml` 映射的 Actions Variables 注入）；任一项缺失时不注入脚本，而是显示配置提示。
- 评论映射使用 `data-mapping="pathname"`，每篇文章独立讨论；自定义主题位于 `public/giscus/light.css` 与 `dark.css`，组件用 `window.location.origin + withBase('/giscus/...')` 拼出绝对 URL 填入 `data-theme`，并监听 `useThemeStore().isDark`，通过 `postMessage` 发送 `{ giscus: { setConfig: { theme: <url> } } }` 动态切换（不重建 iframe）。
- 组件开启 `data-emit-metadata="1"` 读取 `discussion.totalCommentCount` 在外层标题旁显示评论数；`data-loading="lazy"` 配合 IntersectionObserver 在接近视口时才注入脚本。`plugins/giscus-theme-cors.ts` 为本地 dev/preview 的 `/giscus/*.css` 补 CORS 头（GitHub Pages 生产环境默认返回 `Access-Control-Allow-Origin: *`）。
- 卸载或路由切换时需清理 iframe、script、监听与 `#giscus-css`；编辑该组件时保持这些清理逻辑完整。

### 路由与 404

预渲染站点没有 SPA 回退：每个页面都是真实 HTML 文件（`vercel.json` 用 `cleanUrls` 把 `/posts/slug` 映射到 `posts/slug.html`）。`plugins/preview-404.ts` 让 `vite preview` 对不存在的路径返回 `404.html` + 404 状态码，与生产一致。

### 样式

- Tailwind CSS v4（`@tailwindcss/vite`），配置即 CSS：`src/assets/styles/main.css` 定义 `@theme` 与设计令牌（`--bg`、`--surface`、`--fg`、`--muted`、`--accent` 等颜色，以及 `--content-width`、`--reading-width`、`--radius-card` 等布局/圆角 Token，对应工具类 `bg-surface`、`text-fg`、`text-muted`、`border-line` 等），深色模式用 `.dark` 类（自定义 `@custom-variant`）。
- 正文 HTML 通过 `v-html` 插入，样式写在 `src/assets/styles/prose.css` 的普通类选择器下（不是 Tailwind 工具类）；代码高亮样式在 `highlight.css`。
- 文章正文交互（复制代码、图片放大、站内链接走前端路由）统一由 `src/components/post/PostContent.vue` 的事件委托处理。
- `src/pages/PostDetail.vue` 中头部、正文与目录共用同一网格：主内容列固定 `50rem`，宽屏时右侧追加 `15rem` 目录列，保证左边缘对齐。

## 内容编写

- 文章放在 `src/content/posts/*.md`；`_` 或 `.` 开头的文件会被忽略。Front Matter 必填 `title`、`date`（`YYYY-MM-DD`）；`slug` 默认取文件名，只能含字母、数字、`-`、`_` 且不可重复。`draft: true` 的文章仅开发环境可见，正式构建不生成页面、不进列表与索引。可选 `ogImage` 指定位图分享图（社交平台不渲染 SVG 封面，缺省时回退到站点默认分享图 `siteConfig.shareImage`）。
- 关于页为 `src/content/about.md`（Front Matter 可选）。封面与配图放 `public/images/`，引用路径以 `/images/` 开头；本地图片会在构建期自动写入 `width`/`height`。
- 项目页数据在 `src/config/projects.ts`（仅维护真实项目，截图放 `public/images/projects/`）。
- 完整字段说明、部署步骤与常见问题见 `README.md`。
