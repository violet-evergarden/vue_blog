---
title: 'Vue 3 开发实践'
slug: 'vue-development'
description: '记录 Vue 3 项目开发中的一些经验：组合式 API 的取舍、响应式陷阱、组件边界与性能优化。'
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

用了几年 Vue 3 之后，我越来越确定一件事：**组合式 API 本身不是目的，它只是让"按关注点组织代码"变得顺手。** 这篇文章记录我在实际项目中总结出的一些经验，包括什么时候用组合式函数、哪些响应式陷阱最容易踩、组件边界该怎么划。

## 组合式 API 的取舍

Options API 和 Composition API 都能写出好代码。区别在于代码的组织方式：

| 维度     | Options API                           | Composition API                |
| -------- | ------------------------------------- | ------------------------------ |
| 组织方式 | 按选项类型（data、methods、computed） | 按功能关注点                   |
| 复用逻辑 | mixin（来源不透明、命名冲突）         | 组合式函数（显式导入、可组合） |
| 类型推导 | 需要额外标注                          | 天然友好                       |
| 上手成本 | 低，结构固定                          | 需要理解响应式模型             |

我的建议是：**新项目统一使用 `<script setup lang="ts">`，老项目按模块逐步迁移，不必强求一致。**

### 一个组合式函数应该长什么样

好的组合式函数有三个特征：输入输出明确、内部状态不泄漏、生命周期自动清理。

```typescript
// composables/useScrollY.ts
import { onBeforeUnmount, onMounted, ref } from 'vue'

export function useScrollY() {
  const y = ref(0)
  let ticking = false

  const update = () => {
    y.value = window.scrollY
    ticking = false
  }

  const onScroll = () => {
    if (ticking) return
    ticking = true
    requestAnimationFrame(update)
  }

  onMounted(() => {
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
  })

  return y
}
```

注意最后两行：**注册的事件必须在卸载时移除**。组合式函数最容易被人忽略的就是清理工作，忘记清理会导致内存泄漏和"幽灵回调"。

## 响应式的三个常见陷阱

### 1. 解构会丢失响应性

```typescript
import { reactive, watch } from 'vue'

const state = reactive({ count: 0, name: 'vue' })

// 错误：解构后 count 只是一个普通数字
const { count } = state
watch(count, () => console.log('永远不会触发'))

// 正确：使用 toRefs 保持响应性
import { toRefs } from 'vue'
const { count: countRef } = toRefs(state)
```

`reactive` 的响应性来自 Proxy 对属性访问的拦截，解构相当于把值取出来，拦截就失效了。**经验法则：优先用 `ref`，只有在处理一组强关联的表单字段时才用 `reactive`。**

### 2. computed 不应该产生副作用

```typescript
import { computed, ref } from 'vue'

const items = ref<string[]>([])

// 错误：computed 中修改了其他状态
const total = computed(() => {
  if (items.value.length === 0) {
    empty.value = true // 副作用！
  }
  return items.value.length
})

// 正确：派生状态全部由 computed 表达
const isEmpty = computed(() => items.value.length === 0)
const total = computed(() => items.value.length)
```

`computed` 应当是纯函数：有缓存、可预测、可以被其他计算属性继续组合。一旦在里面写副作用，缓存机制就会让执行时机变得不可控。

### 3. watch 的粒度不要太粗

```typescript
// 不推荐：监听整个对象，任何字段变化都会触发
watch(post, () => save(post.value))

// 推荐：只监听真正关心的字段
watch(
  () => post.value.title,
  (title) => saveTitle(title),
)
```

监听范围越精确，意外触发就越少。`watch` 的第一个参数是 getter 时，依赖收集是精确的；而直接监听一个 `reactive` 对象时，任何嵌套字段变化都会触发。

## 组件边界：什么时候该拆分

> 组件不是越小越好。拆分的成本是：多一层 props 传递、多一个文件、读者需要跳来跳去才能理解一个功能。

我通常在以下情况拆分组件：

1. **出现明确的复用场景**：同样的结构在两个以上的地方出现。
2. **逻辑密度过高**：一个文件同时处理数据请求、复杂交互和大量排版。
3. **有独立的交互状态**：例如弹窗、搜索面板、图片预览这类自成一体的模块。

反过来，如果只是"模板太长"，用 `v-for` 和计算属性往往比拆组件更有效。

## 性能优化清单

按收益排序，我在项目中实际验证过的优化手段：

1. **路由懒加载**：每个页面一个 chunk，首屏只下载当前页面需要的代码。

   ```typescript
   const routes = [
     { path: '/posts', component: () => import('@/pages/Posts.vue') },
     { path: '/about', component: () => import('@/pages/About.vue') },
   ]
   ```

2. **大列表使用 `shallowRef`**：如果数据量大且不需要深层响应，用 `shallowRef` 避免 Proxy 代理整个对象树。

3. **构建期处理重计算**：Markdown 渲染、语法高亮这类工作尽量放到构建期，浏览器只负责展示结果。

4. **图片懒加载**：首屏外的图片统一添加 `loading="lazy"`。

## 写在最后

Vue 3 的组合式 API 给了开发者很大的自由度，而自由往往意味着需要更强的自律。我的做法是：

- 保持组合式函数小而专注，一个函数只做一件事。
- 优先使用 `ref` 和 `computed`，谨慎使用 `watch`。
- 让组件的职责单一，但不要为了拆分而拆分。

工具会不断变化，这些原则却很少过时。
