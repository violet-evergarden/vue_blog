# 个人博客

一个纯前端、无数据库、无后端的个人博客：所有文章都是仓库里的 Markdown 文件，构建后生成可以直接托管的静态网站。

技术栈：**Vue 3 + TypeScript + Vite + Tailwind CSS**，采用静态预渲染（SSG），每篇文章生成独立 HTML。

## 特性

- **内容与代码分离**：新增文章只需要在 `src/content/posts/` 下放一个 `.md` 文件，文章列表、分类、标签、搜索索引、目录、站点地图都会自动生成。
- **阅读体验优先**：正文限宽、标题锚点、吸顶目录与滚动高亮、代码高亮与一键复制、表格横向滚动、图片点击放大（支持键盘操作）、文章小结、阅读进度条、上一篇 / 下一篇、相关文章。
- **纯前端全文搜索**：搜索索引在构建时生成，`Ctrl/Cmd + K` 打开，支持键盘导航、关键词高亮、搜索结果历史与标题优先匹配，不依赖任何外部搜索服务。
- **项目展示**：`/projects` 页面由 `src/config/projects.ts` 统一管理，展示真实项目、截图、技术栈与相关链接。
- **深色模式**：浅色为默认主题，状态保存到 `localStorage`，首屏无闪烁。
- **SEO**：每篇文章独立 HTML、Title、Description、Open Graph、Twitter Card、canonical、JSON-LD，自动生成 `sitemap.xml`、`rss.xml`、`robots.txt`。
- **性能**：路由懒加载、每篇文章独立 chunk、Markdown 与代码高亮在构建期完成（markdown-it 和 highlight.js 不进入浏览器包）、字体自托管。

## 快速开始

环境要求：Node.js `^22.18.0 || >=24.12.0`，pnpm 12。

```bash
pnpm install      # 安装依赖
pnpm dev          # 启动开发服务器 http://localhost:5173
pnpm build        # 构建，生成 dist/
pnpm preview      # 预览构建产物 http://localhost:4173
```

| 命令                | 说明                                                               |
| ------------------- | ------------------------------------------------------------------ |
| `pnpm dev`          | 开发服务器，修改 Markdown 后自动刷新                               |
| `pnpm build`        | 类型无关的完整构建：客户端 bundle → SSR bundle → 预渲染与 SEO 文件 |
| `pnpm preview`      | 本地预览 `dist/`，行为与生产环境一致（含 404 状态码）              |
| `pnpm type-check`   | TypeScript 类型检查（`vue-tsc`）                                   |
| `pnpm lint`         | ESLint 检查                                                        |
| `pnpm lint:fix`     | ESLint 自动修复                                                    |
| `pnpm format`       | Prettier 格式化                                                    |
| `pnpm format:check` | Prettier 格式检查                                                  |

## 目录结构

```text
.
├── .github/workflows/ci.yml     # 类型检查、代码规范、格式检查、构建
├── .github/workflows/deploy.yml # 推送到 master 后构建并发布到 GitHub Pages
├── public/                      # 静态资源（原样复制到 dist）
│   ├── giscus/                  # Giscus 自定义主题（light.css / dark.css）
│   ├── images/                  # 头像、封面图、文章配图、分享图、项目截图
│   ├── favicon.svg / favicon.ico
├── plugins/                     # 构建期插件（Node.js 环境）
│   ├── blog-content.ts          # Markdown 内容系统：元数据虚拟模块 + 正文转换
│   ├── markdown.ts              # markdown-it 渲染器（目录、锚点、高亮、复制按钮）
│   ├── font-preload.ts          # 为字体文件注入 preload
│   ├── giscus-theme-cors.ts     # 本地为 Giscus 主题 CSS 添加 CORS 响应头
│   └── preview-404.ts           # 让 vite preview 的 404 行为与生产环境一致
├── scripts/
│   ├── lib/content.ts           # 内容读取层（Vite 插件与预渲染脚本共用）
│   └── generate-static.ts       # 预渲染 + sitemap / RSS / robots / 搜索索引
├── src/
│   ├── assets/styles/           # Tailwind CSS、字体、正文排版、代码高亮样式
│   ├── components/              # 组件（layout / post / search / common / comments）
│   ├── composables/             # useSeo、useScrollY、useTocActive、useMounted
│   ├── config/site.ts           # 站点配置（个人信息、导航、社交链接）
│   ├── config/giscus.ts         # Giscus 评论配置（环境变量读取与校验）
│   ├── config/projects.ts       # 项目数据（Projects 页面）
│   ├── content/                 # 内容
│   │   ├── posts/*.md           # 文章
│   │   └── about.md             # 关于页面
│   ├── layouts/DefaultLayout.vue
│   ├── pages/                   # 页面（Home / Posts / PostDetail / Categories / Tags / Projects / About / NotFound）
│   ├── router/index.ts
│   ├── stores/                  # Pinia：主题、界面状态
│   ├── types/                   # 类型定义
│   ├── utils/                   # 文章数据访问、搜索、格式化、结构化数据、滚动锁
│   ├── App.vue / main.ts        # 客户端入口
│   └── entry-server.ts          # SSR 入口（仅构建期使用）
├── .env.example                 # 环境变量模板
├── index.html                   # HTML 模板
├── vercel.json                  # Vercel 配置
└── vite.config.ts
```

## 写文章

在 `src/content/posts/` 下新建 `.md` 文件即可，文件名建议使用英文短横线命名。

### Front Matter

```markdown
---
title: 'Vue 3 开发实践'
slug: 'vue-development'
description: '记录 Vue 3 项目开发中的一些经验。'
date: '2026-12-13'
updated: '2026-12-13'
category: '前端开发'
tags:
  - Vue
  - TypeScript
  - 前端
cover: '/images/covers/vue-development.svg'
featured: true
draft: false
---

# Vue 3 开发实践

这里是文章正文。
```

| 字段          | 必填 | 说明                                                                                                         |
| ------------- | ---- | ------------------------------------------------------------------------------------------------------------ |
| `title`       | 是   | 文章标题                                                                                                     |
| `date`        | 是   | 发布日期，格式 `YYYY-MM-DD`                                                                                  |
| `slug`        | 否   | 文章 URL 标识，默认取文件名；只能包含字母、数字、连字符、下划线，且不能重复                                  |
| `description` | 否   | 摘要，同时用作详情页副标题和 SEO description；省略时自动截取正文开头                                         |
| `updated`     | 否   | 更新日期，格式同上                                                                                           |
| `category`    | 否   | 分类，默认"未分类"                                                                                           |
| `tags`        | 否   | 标签列表                                                                                                     |
| `cover`       | 否   | 封面图片路径（相对于 `public/`）；省略时使用按文章生成的渐变底色                                             |
| `ogImage`     | 否   | 社交分享图（建议 1200×630 的 png/jpg/webp）；省略时仅在 `cover` 为位图时使用 `cover`，否则使用站点默认分享图 |
| `featured`    | 否   | 是否为精选文章（首页展示），默认 `false`                                                                     |
| `draft`       | 否   | 是否为草稿，默认 `false`                                                                                     |

字段填写有误（例如缺少 `title`、`date` 格式不对、`slug` 重复）时，构建会直接报错并指出文件名。

### 草稿

`draft: true` 的文章：

- **开发环境**：出现在文章列表中并带有"草稿"标记，可以正常预览。
- **正式构建**：不进入文章列表、搜索索引、站点地图和 RSS，也不生成 HTML 页面，访问其 URL 返回 404。

仓库中的 `draft-next-post.md` 就是一篇用于演示的草稿。

### 正文语法

支持标准 Markdown，另外：

- **标题**：`##` ~ `####` 会生成目录和锚点；正文开头的一级标题会被自动移除（详情页已经显示标题）。
- **代码块**：使用 ` ```语言 ` 指定语言，自动语法高亮并带复制按钮。
- **表格**：自动包裹横向滚动容器。
- **图片**：`![说明](路径 "可选图注")`，点击可放大预览，图片说明显示在图片下方。
- **链接**：站外链接在新标签页打开；站内链接（`/posts/xxx`）使用前端路由跳转。

封面和配图放在 `public/images/` 下，引用时以 `/images/` 开头。

### 关于页面

`src/content/about.md` 使用同样的 Markdown 语法，Front Matter 可选（`title`、`description`）。

## 站点配置

### 个人信息

修改 `src/config/site.ts`：站点名称、标题、简介、头像、GitHub、邮箱、导航、ICP 备案号、每页文章数。页面和 SEO 文件都会自动使用最新配置。

> `hello@example.com` 仍是占位邮箱，发布前请替换；GitHub 链接已指向 `violet-evergarden`。

### 站点地址与部署前缀

- `VITE_SITE_URL` 用于生成 canonical、Open Graph、`sitemap.xml`、`rss.xml`、`robots.txt` 中的绝对地址，需要包含部署前缀（不要以斜杠结尾）。本地可复制 `.env.example` 为 `.env` 后填写。
- `VITE_BASE` 控制资源与路由的部署前缀，默认 `/vue_blog/`；根路径部署（如 Vercel）时设为 `/`。

未设置 `VITE_SITE_URL` 时构建会给出警告，并使用默认值 `https://example.com`。

## 评论系统（Giscus）

文章详情页的评论基于 [Giscus](https://giscus.app/zh-CN) + GitHub Discussions，不需要数据库或后端服务。首页、分类页、标签页不会加载评论。

### 1. 开启 GitHub Discussions 并安装 Giscus

1. 在 GitHub 仓库 **Settings → General → Features** 中勾选 **Discussions**。
2. 打开 [github.com/apps/giscus](https://github.com/apps/giscus)，安装并授权给本仓库。
3. 打开 [giscus.app/zh-CN](https://giscus.app/zh-CN)，填入仓库 `owner/repo`，选择 Discussion 分类（例如新建一个 `Comments` 分类，或使用 `Announcements`），映射方式选择 **pathname**，输入框位置选择 **评论列表下方**（主题选择不影响配置值，站点使用自定义主题）。
4. 从页面生成的嵌入代码中复制以下四项：

   | 配置项               | 环境变量                  | 说明                          |
   | -------------------- | ------------------------- | ----------------------------- |
   | `GISCUS_REPO`        | `VITE_GISCUS_REPO`        | 仓库，格式 `owner/repo`       |
   | `GISCUS_REPO_ID`     | `VITE_GISCUS_REPO_ID`     | 仓库 ID（`data-repo-id`）     |
   | `GISCUS_CATEGORY`    | `VITE_GISCUS_CATEGORY`    | Discussion 分类名称           |
   | `GISCUS_CATEGORY_ID` | `VITE_GISCUS_CATEGORY_ID` | 分类 ID（`data-category-id`） |

> Vite 只会把 `VITE_` 前缀的环境变量暴露给客户端，因此环境变量名带有 `VITE_` 前缀。
> 这些值都是公开配置，不需要也不能填写 GitHub Token 或 OAuth Secret。

### 2. 本地开发

在 `.env` 中填写四项配置（参考 `.env.example`；`.env` 已被 `.gitignore` 忽略，不会提交），重启 `pnpm dev` 即可。未配置时文章详情页不会加载 Giscus，而是显示配置提示。

### 3. GitHub Pages 部署

本地 `.env` 不会进入仓库，线上构建需要通过 Actions Variables 提供配置。在 GitHub 仓库 **Settings → Secrets and variables → Actions → Variables** 中新建四个同名变量（`VITE_GISCUS_REPO`、`VITE_GISCUS_REPO_ID`、`VITE_GISCUS_CATEGORY`、`VITE_GISCUS_CATEGORY_ID`），`.github/workflows/deploy.yml` 已将它们映射到构建环境，重新运行部署工作流即可。

### 4. 行为说明

- 评论按文章 `pathname` 关联，每篇文章对应独立的 Discussion；修改部署路径（例如去掉 `/vue_blog` 前缀）或文章 slug 会关联到新的讨论。
- 评论主题使用 `public/giscus/light.css` 与 `public/giscus/dark.css` 自定义主题（与博客设计令牌一致），通过 Giscus 官方自定义主题 URL 加载；切换站点主题时通过 `postMessage` 的 `setConfig.theme` 动态切换，不重建 iframe 与 Discussion。
- 主题 CSS 由 Giscus iframe（`https://giscus.app`）跨域加载，需要 `Access-Control-Allow-Origin: *`：GitHub Pages 默认返回该响应头；本地 `pnpm dev` / `pnpm preview` 由 `plugins/giscus-theme-cors.ts` 补充。
- 评论区采用懒加载（接近视口时才注入 Giscus 脚本，iframe 使用 `loading="lazy"`），通过 Giscus metadata 在外层标题旁展示评论数量。
- 评论加载失败时页面会给出重试提示；组件卸载时会清理 iframe 与事件监听。
- 管理员直接在 GitHub Discussions 中管理评论；回复、表情互动、Markdown 渲染与 GitHub 登录均由 Giscus 提供。

## 构建流程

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

`pnpm build` 依次执行三步：

1. `vite build`：客户端 bundle，页面与文章正文按需分包。
2. `vite build --ssr src/entry-server.ts`：服务端 bundle（仅用于预渲染）。
3. `tsx scripts/generate-static.ts`：逐个路由渲染并写入 HTML，同时生成 `404.html`、`sitemap.xml`、`rss.xml`、`robots.txt`、`search-index.json`。

Markdown 在构建期渲染为 HTML，浏览器端只负责展示。

### 构建产物

```text
dist/
├── index.html                    # 首页
├── posts.html                    # 文章列表
├── categories.html / tags.html / about.html
├── posts/<slug>.html             # 每篇文章一个独立 HTML
├── 404.html                      # 404 页面
├── sitemap.xml / rss.xml / robots.txt
├── search-index.json             # 全文搜索索引
├── favicon.svg / favicon.ico
├── images/                       # 静态图片
└── assets/                       # 带哈希的 JS / CSS / 字体（可长期缓存）
```

## 部署

### GitHub Pages（默认）

仓库默认部署到 GitHub Pages 项目站点：`vite.config.ts` 中的部署前缀默认为 `/vue_blog/`。

1. 在 GitHub 仓库的 **Settings → Pages** 中，把 **Source** 设为 **GitHub Actions**。
2. 推送到 `master` 分支后，`.github/workflows/deploy.yml` 会自动执行 `pnpm build` 并发布 `dist/`；也可以在 Actions 页面手动触发。
3. 工作流构建时通过环境变量 `VITE_SITE_URL` 传入站点地址（当前为 `https://violet-evergarden.github.io/vue_blog`）。如果用户名、仓库名或部署路径不同，同时修改 `deploy.yml` 中的 `VITE_SITE_URL`，以及 `vite.config.ts` 中的默认 `base`（或在工作流中设置 `VITE_BASE`）。
4. `.github/workflows/ci.yml` 会在 Pull Request 以及 push 到 `master` 时执行类型检查、代码规范、格式检查与构建。

> 部署到 GitHub Pages 时，`VITE_SITE_URL` 必须包含 `/vue_blog` 子路径，否则 canonical、sitemap 与 RSS 中的链接会缺失前缀。

### Vercel（可选）

如果改用 Vercel 根路径部署：

1. 在 Vercel 项目的 **Settings → Environment Variables** 中添加（Production、Preview、Development）：

   | 名称            | 值                                            |
   | --------------- | --------------------------------------------- |
   | `VITE_SITE_URL` | 你的正式域名，例如 `https://blog.example.com` |
   | `VITE_BASE`     | `/`                                           |

2. 导入仓库；`vercel.json` 已经指定构建命令 `pnpm build`、输出目录 `dist` 和框架预设，无需修改。
3. 推送到 `master` 自动部署生产环境，其他分支或 Pull Request 会生成 Preview Deployment。
4. 绑定自定义域名时，按 Vercel 提示配置 DNS：
   - 根域名（`example.com`）：A 记录指向 `76.76.21.21`。
   - 子域名（`blog.example.com`）：CNAME 记录指向 `cname.vercel-dns.com`。
   - DNS 生效后 Vercel 会自动签发 HTTPS 证书，再把 `VITE_SITE_URL` 更新为该域名并重新部署。

### vercel.json 说明

| 配置                                             | 作用                                                                                      |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `buildCommand` / `outputDirectory` / `framework` | 构建命令、产物目录、框架预设                                                              |
| `cleanUrls`                                      | `/posts/slug` 映射到 `posts/slug.html`，并把带尾斜杠或 `.html` 后缀的地址重定向到规范地址 |
| `headers`                                        | `/assets/*` 长期缓存（文件名带哈希）；全站添加基础安全响应头                              |

没有配置任何重写到 `index.html` 的规则：每个页面都是真实存在的 HTML 文件，不存在的地址由根目录下的 `404.html` 以 404 状态码返回。

### 其他静态服务器

`dist/` 是完全静态的文件，可以部署到 Nginx 等任意静态服务器：需要把 `posts/slug` 映射到 `posts/slug.html`，把 `404.html` 配置为错误页面，并在构建时把 `VITE_BASE` 设为实际部署路径（根路径为 `/`）。

## 常见问题

**构建时提示 `lucide-vue-next` 已弃用？**
这是该包自身的弃用提示（官方建议迁移到 `@lucide/vue`），不影响安装和使用。

**Vercel 提示 pnpm 版本不可用？**
`package.json` 中的 `packageManager` 固定了本地使用的 pnpm 版本。如果 Vercel 不支持该版本，删除该字段或改为 Vercel 支持的版本后重新部署。

**安装依赖时提示 `Ignored build scripts`？**
`pnpm-workspace.yaml` 中已允许 `esbuild` 执行安装脚本（仅用于校验本机二进制）。

**可以直接用 Nginx 等静态服务器托管吗？**
可以，`dist/` 是完全静态的文件。部署说明见上文"其他静态服务器"。
