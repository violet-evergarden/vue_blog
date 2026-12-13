import { defineStore } from 'pinia'
import { ref } from 'vue'

const STORAGE_KEY = 'blog-theme'

/**
 * 主题状态。
 *
 * 初始值固定为浅色：页面渲染结果不依赖主题，避免 SSR 水合不一致；
 * 真正的深色模式由 index.html 中的内联脚本在首屏渲染前应用。
 */
export const useThemeStore = defineStore('theme', () => {
  const isDark = ref(false)

  function apply(dark: boolean): void {
    isDark.value = dark
    document.documentElement.classList.toggle('dark', dark)
  }

  /** 客户端挂载后，将 store 与已保存的主题同步 */
  function init(): void {
    try {
      apply(localStorage.getItem(STORAGE_KEY) === 'dark')
    } catch {
      // 隐私模式下 localStorage 可能不可用
    }
  }

  function toggle(): void {
    const next = !isDark.value
    apply(next)
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light')
    } catch {
      // 忽略写入失败，主题在本次会话中仍然生效
    }
  }

  return { isDark, init, toggle }
})
