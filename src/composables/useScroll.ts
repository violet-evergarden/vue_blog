import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

type ScrollListener = (scrollY: number) => void

const listeners = new Set<ScrollListener>()
let listening = false
let ticking = false

function notify(): void {
  if (ticking) return
  ticking = true
  window.requestAnimationFrame(() => {
    ticking = false
    const y = window.scrollY
    for (const listener of listeners) listener(y)
  })
}

/** 多个组件共享同一个 passive scroll 监听，避免重复绑定与重复 rAF */
function subscribe(listener: ScrollListener): () => void {
  listeners.add(listener)
  if (!listening) {
    listening = true
    window.addEventListener('scroll', notify, { passive: true })
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && listening) {
      listening = false
      window.removeEventListener('scroll', notify)
    }
  }
}

/** 响应式的 window.scrollY（通过 requestAnimationFrame 节流） */
export function useScrollY(): Ref<number> {
  const y = ref(0)
  let unsubscribe: (() => void) | undefined

  onMounted(() => {
    y.value = window.scrollY
    unsubscribe = subscribe((next) => {
      y.value = next
    })
  })

  onBeforeUnmount(() => {
    unsubscribe?.()
    unsubscribe = undefined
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
