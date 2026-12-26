import {
  createMemoryHistory,
  createRouter,
  createWebHistory,
  START_LOCATION,
  type RouteRecordRaw,
  type RouterScrollBehavior,
} from 'vue-router'
import { HEADING_OFFSET } from '@/composables/useScroll'
import { waitForPageTransition } from '@/utils/page-transition'
import { loadPostContent } from '@/utils/posts'

/**
 * 所有页面组件都按路由懒加载。
 * 每个页面对应一个独立 chunk，首屏只需要下载当前页面所需的代码。
 */
export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: () => import('@/pages/Home.vue') },
  { path: '/posts', name: 'posts', component: () => import('@/pages/Posts.vue') },
  {
    path: '/posts/:slug',
    name: 'post',
    component: () => import('@/pages/PostDetail.vue'),
    props: true,
  },
  {
    path: '/categories',
    name: 'categories',
    component: () => import('@/pages/Categories.vue'),
  },
  { path: '/tags', name: 'tags', component: () => import('@/pages/Tags.vue') },
  { path: '/projects', name: 'projects', component: () => import('@/pages/Projects.vue') },
  { path: '/about', name: 'about', component: () => import('@/pages/About.vue') },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/NotFound.vue'),
  },
]

const scrollBehavior: RouterScrollBehavior = (to, from, savedPosition) => {
  // 首次加载（含刷新）时保持浏览器原生的滚动位置
  if (from === START_LOCATION) return false

  // 同一页面内的锚点跳转不需要等待页面过渡
  const ready = to.path === from.path ? Promise.resolve() : waitForPageTransition()

  return ready.then(() => {
    if (to.hash) {
      const element = document.getElementById(decodeURIComponent(to.hash.slice(1)))
      if (element) return { el: element, top: HEADING_OFFSET, behavior: 'smooth' as const }
    }
    if (savedPosition) return savedPosition
    // 仅查询参数变化（筛选、分页）时保持滚动位置
    return to.path === from.path ? false : { top: 0 }
  })
}

export function createAppRouter(ssr = false) {
  const router = createRouter({
    // base 来自 Vite 配置（GitHub Pages 子路径为 /vue_blog/）。
    // 预渲染使用的 memory history 同样要传入 base，否则 SSR 输出的链接不带部署前缀。
    history: ssr
      ? createMemoryHistory(import.meta.env.BASE_URL)
      : createWebHistory(import.meta.env.BASE_URL),
    routes,
    scrollBehavior,
  })

  // 进入详情页前先加载正文：组件渲染时即可同步读取，避免闪烁与水合不一致
  router.beforeResolve(async (to) => {
    if (to.name !== 'post') return
    const content = await loadPostContent(String(to.params.slug))
    if (content) return undefined

    // 文章不存在或未发布：交给通配路由渲染 404 页面，URL 保持不变。
    // 必须按名称跳转并传入 pathMatch；若返回 { path: to.path }，该路径会再次
    // 匹配到 /posts/:slug，造成无限重定向。
    return {
      name: 'not-found',
      params: { pathMatch: to.path.slice(1).split('/') },
      replace: true,
    }
  })

  return router
}
