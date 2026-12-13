---
title: '前端性能优化清单：从 LCP 到 INP'
slug: 'web-performance-checklist'
description: '一份可以直接照着做的前端性能清单：先测量，再针对 LCP、INP、CLS 逐项优化，并说明每项的收益与代价。'
date: '2026-10-05'
updated: '2026-11-02'
category: '工程化'
tags:
  - 性能
  - 前端
  - Web Vitals
cover: '/images/covers/web-performance-checklist.svg'
featured: false
draft: false
---

# 前端性能优化清单：从 LCP 到 INP

性能优化最容易陷入的误区是"凭感觉优化"：花了一周时间压缩图片、升级框架，最后发现用户感知没有任何变化。正确的做法是**先测量，找到真正的瓶颈，再动手**。

这篇文章是一份可以直接照着执行的清单。

## 先看指标

| 指标 | 含义                               | 良好    | 需要改进 | 差      |
| ---- | ---------------------------------- | ------- | -------- | ------- |
| LCP  | 最大内容绘制，首屏主内容出现的时间 | ≤ 2.5s  | ≤ 4s     | > 4s    |
| INP  | 交互到下一次绘制，页面响应速度     | ≤ 200ms | ≤ 500ms  | > 500ms |
| CLS  | 累积布局偏移，页面是否"跳动"       | ≤ 0.1   | ≤ 0.25   | > 0.25  |

这三个指标覆盖了用户最直观的感受：**内容出来得快不快、点了有没有反应、页面会不会乱跳**。

测量工具：

- Chrome DevTools 的 Lighthouse 面板，适合做本地诊断；
- PageSpeed Insights，可以测试真实线上环境；
- Web Vitals 扩展，浏览网页时实时查看指标。

> 注意区分"实验室数据"和"真实用户数据"。本地测试全绿并不代表线上没问题，网络环境、设备性能、缓存状态都会造成差异。

## LCP：让主内容尽快出现

### 1. 减少首屏资源体积

- **路由懒加载**：页面组件按需加载。

  ```typescript
  { path: '/posts', component: () => import('@/pages/Posts.vue') }
  ```

- **把重计算移到构建期**：Markdown 渲染、语法高亮、数据格式化，能在构建时做完的，就不要留给浏览器。
- **按需引入第三方库**：确认打包工具做了 tree-shaking，避免因为引入一个图标而下载整个图标库。

### 2. 优化图片

- 使用现代格式（WebP、AVIF），在体积和清晰度之间取得平衡；
- 为图片设置明确的 `width` 和 `height`，避免布局偏移；
- 首屏外的图片添加 `loading="lazy"`；
- 首屏主图使用 `fetchpriority="high"` 提升优先级。

### 3. 字体

自托管字体可以避免第三方域名带来的额外连接开销，但字体文件本身也会阻塞文本渲染。两个建议：

- 使用 `font-display: swap`，字体加载期间先用系统字体显示；
- 只包含需要的字符子集，中文站点通常直接使用系统字体。

## INP：让交互保持流畅

INP 衡量的是用户点击、按键之后，页面在多长时间内给出视觉反馈。常见的问题来源是**主线程被长时间任务占用**。

### 1. 避免在事件处理函数中做重计算

```typescript
// 不推荐：每次输入都重新处理全部数据
function onInput(keyword: string) {
  results.value = documents.value.filter((doc) => match(doc, keyword))
}

// 推荐：防抖 + requestAnimationFrame
let timer: number | undefined
function onInput(keyword: string) {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    window.requestAnimationFrame(() => {
      results.value = documents.value.filter((doc) => match(doc, keyword))
    })
  }, 200)
}
```

### 2. 滚动事件使用被动监听

```typescript
window.addEventListener('scroll', onScroll, { passive: true })
```

`passive: true` 告诉浏览器这个监听器不会调用 `preventDefault()`，浏览器可以立即滚动而不用等待回调执行完成。

### 3. 让加载状态可见

对于耗时超过 100ms 的操作，立即给出视觉反馈（加载动画、按钮禁用），让用户知道点击已经生效。

## CLS：让页面保持稳定

布局偏移通常来自三个原因：

1. **图片没有尺寸**：图片加载完成后撑开页面。解决方法是设置 `width` 和 `height` 属性，或用 CSS 的 `aspect-ratio` 预留空间。
2. **字体切换**：字体加载完成后文字尺寸变化。`font-display: swap` 会带来轻微偏移，这是可用性与稳定性的权衡。
3. **动态插入内容**：在已有内容上方插入横幅或广告。尽量预留空间，或使用不占据文档流的浮层。

## 这个博客做了哪些优化

| 优化项     | 做法                                     |
| ---------- | ---------------------------------------- |
| 预渲染     | 每篇文章生成独立 HTML，首屏不需要等待 JS |
| 代码分割   | 页面与文章正文都是独立 chunk             |
| 构建期渲染 | Markdown 与代码高亮在构建时完成          |
| 字体       | 自托管拉丁子集 + 中文系统字体            |
| 图片       | SVG 矢量封面，懒加载 + 明确尺寸          |
| 搜索       | 索引按需加载，匹配在浏览器内完成         |

## 写在最后

性能优化没有银弹，但有一个稳定有效的方法：**测量 → 找到瓶颈 → 优化 → 再测量**。

每次只改一件事，确认它确实带来了改善。长期下来，这些小改进会累积成显著的用户体验提升。
