import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import type { TocItem } from '@/types/post'
import { HEADING_OFFSET } from './useScroll'

/** 判断标题是否到达"当前阅读位置"时使用的偏移量（吸顶导航高度 + 留白） */
const ACTIVE_OFFSET = HEADING_OFFSET + 16

/**
 * 目录滚动高亮：根据滚动位置计算当前正在阅读的标题。
 * 标题按文档顺序排列，选取最后一个已越过偏移线的标题。
 */
export function useTocActive(items: Ref<TocItem[]>): Ref<string> {
  const activeId = ref('')
  let ticking = false

  const update = () => {
    ticking = false
    const list = items.value
    const first = list[0]
    if (!first) {
      activeId.value = ''
      return
    }

    let current = first.id
    for (const item of list) {
      const element = document.getElementById(item.id)
      if (!element) continue
      if (element.getBoundingClientRect().top <= ACTIVE_OFFSET) {
        current = item.id
      } else {
        break
      }
    }

    // 滚动到底部时，最后一个标题通常无法越过偏移线，单独处理
    const reachedBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8
    if (reachedBottom) {
      current = list[list.length - 1]?.id ?? current
    }

    activeId.value = current
  }

  const onScroll = () => {
    if (ticking) return
    ticking = true
    window.requestAnimationFrame(update)
  }

  watch(items, update)

  onMounted(() => {
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
  })

  return activeId
}
