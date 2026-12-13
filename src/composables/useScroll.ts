import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** 响应式的 window.scrollY（通过 requestAnimationFrame 节流） */
export function useScrollY(): Ref<number> {
  const y = ref(0)
  let ticking = false

  const update = () => {
    y.value = window.scrollY
    ticking = false
  }

  const onScroll = () => {
    if (ticking) return
    ticking = true
    window.requestAnimationFrame(update)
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

/** 滚动到页面顶部 */
export function scrollToTop(): void {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
}

/** 吸顶导航高度 + 留白：标题锚点定位时保留的距离 */
export const HEADING_OFFSET = 96

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 平滑滚动到指定标题 */
export function scrollToHeading(id: string): void {
  const element = document.getElementById(id)
  if (!element) return
  const top = element.getBoundingClientRect().top + window.scrollY - HEADING_OFFSET
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}
