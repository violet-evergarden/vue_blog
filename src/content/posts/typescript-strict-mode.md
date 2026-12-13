---
title: 'TypeScript 严格模式下的类型设计'
slug: 'typescript-strict-mode'
description: '开启严格模式只是起点。这篇文章分享我在项目中真正用得上的类型设计技巧：收窄未知类型、可辨识联合、satisfies 与索引访问检查。'
date: '2026-10-22'
category: '前端开发'
tags:
  - TypeScript
  - 类型系统
  - 前端
cover: '/images/covers/typescript-strict-mode.svg'
featured: false
draft: false
---

# TypeScript 严格模式下的类型设计

很多项目在 `tsconfig.json` 里打开了 `strict: true`，然后就以为类型安全已经到位了。实际上严格模式只是把最明显的一批错误拦了下来，真正让代码"好维护"的，是类型本身的设计。

这篇文章记录几个我在日常开发中反复使用的技巧。

## 开启比 strict 更严格的检查

`strict` 是一组选项的集合。在它之上，还有两个选项值得单独开启：

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true
  }
}
```

`noUncheckedIndexedAccess` 会让数组和对象的索引访问结果带上 `undefined`：

```typescript
const items = ['a', 'b', 'c']
const first = items[0] // string | undefined，而不是 string
```

一开始这会带来不少"烦人的"报错，但它能拦住一类非常真实的 bug：访问了不存在的下标、解析了空数组、取到了缺失的配置项。**在编译期多写一行判空，好过在生产环境排查一个 `undefined is not a function`。**

## 用 unknown 代替 any

`any` 会关闭类型检查，而 `unknown` 要求你在使用前先收窄类型。两者在"不需要知道具体类型"的场景下看起来相似，安全性却完全不同。

```typescript
function parseJson(input: string): unknown {
  return JSON.parse(input)
}

const data = parseJson('{"name": "vue"}')

// 错误：不能直接访问属性
// data.name

// 正确：先收窄
if (typeof data === 'object' && data !== null && 'name' in data) {
  console.log(data.name)
}
```

处理接口返回、读取 `localStorage`、解析第三方数据时，`unknown` 应当是默认选择。

## 可辨识联合：让非法状态无法表示

这是我认为收益最高的类型技巧。来看一个常见的"加载状态"写法：

```typescript
// 不推荐：状态与数据之间没有约束
interface State {
  status: 'idle' | 'loading' | 'success' | 'error'
  data?: Post[]
  error?: string
}
```

这种类型允许 `status === 'success'` 但 `data` 为空的情况，组件里不得不写大量非空断言。改成可辨识联合之后：

```typescript
type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: Post[] }
  | { status: 'error'; error: string }
```

现在使用方只需要一个 `switch`：

```typescript
function render(state: State): string {
  switch (state.status) {
    case 'idle':
      return '准备就绪'
    case 'loading':
      return '加载中…'
    case 'success':
      // 这里自动知道 data 一定存在
      return `共 ${state.data.length} 篇文章`
    case 'error':
      return `出错了：${state.error}`
  }
}
```

> 好的类型设计的目标不是"描述数据长什么样"，而是"让错误的用法写不出来"。

## satisfies：校验而不丢失推导

`satisfies` 解决了一个长期存在的矛盾：既要校验对象符合某个类型，又想保留字面量类型的精确推导。

```typescript
type Route = { path: string; component: () => Promise<unknown> }

const routes = {
  home: { path: '/', component: () => import('@/pages/Home.vue') },
  posts: { path: '/posts', component: () => import('@/pages/Posts.vue') },
} satisfies Record<string, Route>

// routes.home.path 的类型是 '/'，而不是 string
type HomePath = typeof routes.home.path
```

如果用类型注解 `: Record<string, Route>`，推导出的 `path` 会被放宽成 `string`；用 `satisfies` 则两者兼得。

## 组件 Props：区分必填与可选

在 Vue 中，Props 的类型设计直接影响组件的易用性：

```typescript
const props = withDefaults(
  defineProps<{
    post: PostMeta
    variant?: 'grid' | 'row'
    showCategory?: boolean
  }>(),
  {
    variant: 'grid',
    showCategory: false,
  },
)
```

几个原则：

1. **用字面量联合代替 `boolean` 开关**：`variant: 'grid' | 'row'` 比 `isRow: boolean` 更清晰，也更容易扩展。
2. **为可选 Props 提供默认值**：让调用方少写代码，减少"忘记传值"的情况。
3. **对象类型的 Props 保持稳定**：如果父组件每次渲染都创建新对象，会导致子组件不必要的更新。

## 什么时候该写泛型

泛型不是越多越好。我的判断标准是：**只有当"类型之间的关系"需要表达时才使用泛型**。

```typescript
// 有意义：返回值类型与输入类型相关
function first<T>(items: readonly T[]): T | undefined {
  return items[0]
}

// 没必要：T 只出现一次，用 unknown 更简单
function log<T>(value: T): void {
  console.log(value)
}
```

如果泛型参数只出现一次，它通常可以被 `unknown` 或具体类型替代。

## 写在最后

类型系统的价值不在于"消灭所有运行时错误"，而在于：

- 让重构变得安全——改了一处，编译器会告诉你还有哪些地方受影响；
- 让代码自带文档——读类型签名就能理解函数的使用方式；
- 把一部分测试前移到编译期——非法状态根本写不出来。

开启严格模式是第一步，持续打磨类型设计才是长期工作。
