/**
 * SSR 入口：仅在构建期由 scripts/generate-static.ts 调用，
 * 不属于浏览器端 bundle。
 */
import { createPinia } from 'pinia'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
import { siteConfig } from './config/site'
import { takeSsrHead } from './composables/useSeo'
import { createAppRouter } from './router'

/** 站点配置，供预渲染脚本生成 sitemap、RSS 等文件 */
export const site = siteConfig

export interface RenderResult {
  /** 页面主体 HTML */
  appHtml: string
  /** <head> 中的 SEO 标签 */
  head: string
  /** HTTP 状态码：200 或 404 */
  status: number
}

export async function render(url: string): Promise<RenderResult> {
  const app = createSSRApp(App)
  const router = createAppRouter(true)

  app.use(createPinia())
  app.use(router)

  await router.push(url)
  await router.isReady()

  const appHtml = await renderToString(app)
  const head = takeSsrHead()
  if (!head) {
    throw new Error(`路由 ${url} 的页面没有调用 useSeo，无法生成 <head> 标签`)
  }

  return {
    appHtml,
    head,
    status: router.currentRoute.value.name === 'not-found' ? 404 : 200,
  }
}
