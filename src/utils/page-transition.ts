/**
 * 页面切换过渡与滚动定位的协调。
 *
 * 路由的 scrollBehavior 在导航确认时就会执行，但此时旧页面还在淡出、
 * 新页面尚未挂载，直接滚动会出现跳动或找不到锚点目标。
 * 因此滚动会等待页面过渡结束（App.vue 在 after-leave 时调用 notifyPageTransitionDone）。
 */

type Resolver = () => void

let resolver: Resolver | null = null

/** 等待页面过渡完成；设置超时兜底，避免过渡被取消时一直等待 */
export function waitForPageTransition(timeout = 400): Promise<void> {
  return new Promise((resolve) => {
    resolver?.()
    resolver = resolve
    window.setTimeout(resolve, timeout)
  })
}

export function notifyPageTransitionDone(): void {
  const resolve = resolver
  resolver = null
  resolve?.()
}
