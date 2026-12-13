import { defineStore } from 'pinia'
import { ref } from 'vue'

/** 全局界面状态：搜索弹窗、移动端菜单 */
export const useUiStore = defineStore('ui', () => {
  const isSearchOpen = ref(false)
  const isMobileMenuOpen = ref(false)

  function openSearch(): void {
    isMobileMenuOpen.value = false
    isSearchOpen.value = true
  }

  function closeSearch(): void {
    isSearchOpen.value = false
  }

  function toggleMobileMenu(): void {
    isMobileMenuOpen.value = !isMobileMenuOpen.value
  }

  function closeMobileMenu(): void {
    isMobileMenuOpen.value = false
  }

  return {
    isSearchOpen,
    isMobileMenuOpen,
    openSearch,
    closeSearch,
    toggleMobileMenu,
    closeMobileMenu,
  }
})
