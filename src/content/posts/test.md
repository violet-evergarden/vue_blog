---
title: '纯静态博客架构设计'
description: '介绍 Vue 3 + Markdown 构建纯静态个人博客的技术架构、内容管理和部署方式。'
date: '2026-12-14'
category: '前端开发'
tags:
  - Vue 3
  - Markdown
  - Vite
  - GitHub Pages
cover: '/images/covers/static-blog-architecture.svg'
draft: true
---

# 纯静态博客架构设计

纯静态博客不需要数据库，也不需要后端服务。通过 Vue 3、Markdown 和 Vite，就可以构建一个轻量、高性能且易于维护的个人博客。

![纯静态博客架构图](/images/covers/static-blog-architecture.svg)

_图：Vue 3 纯静态博客整体架构_

## 一、技术架构

博客采用前后端分离的静态站点架构，所有文章以 Markdown 文件形式存储，通过构建工具生成最终网页。

## 二、文章内容管理

每篇文章对应一个 Markdown 文件：

```text
src/
└── content/
    └── posts/
        ├── static-blog-architecture.md
        ├── vue-development.md
        └── typescript-guide.md
```

## 三、图片资源管理

图片统一存放在 public/images 目录中：

```text
public/
└── images/
    ├── covers/
    │   └── static-blog-architecture.svg
    └── posts/
        └── static-blog-architecture/
            ├── architecture.png
            └── workflow.png
```

在 Markdown 中通过图片路径引用：

```markdown
![架构图](/images/covers/static-blog-architecture.svg)
```

## 四、构建与部署

本地开发：

```bash
pnpm dev
```

生产构建：

```bash
pnpm build
```

构建完成后，可以部署到 GitHub Pages 或 Vercel。

## 五、总结

Vue 3 + Markdown + Vite 是构建个人技术博客的一种轻量方案。

它不需要数据库和后端服务器，文章可以直接通过 Git 管理，部署简单，维护成本低。
