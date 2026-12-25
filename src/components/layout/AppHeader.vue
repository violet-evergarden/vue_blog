<script setup lang="ts">
import { Menu, Search, X } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useScrollY } from '@/composables/useScroll'
import { siteConfig } from '@/config/site'
import { useUiStore } from '@/stores/ui'
import { withBase } from '@/utils/format'
import MobileMenu from './MobileMenu.vue'
import ThemeToggle from './ThemeToggle.vue'

const route = useRoute()
const ui = useUiStore()
const scrollY = useScrollY()

/** 滚动后导航栏收紧高度并出现分隔线 */
const isScrolled = computed(() => scrollY.value > 12)

/** 快捷键提示：在 macOS 上显示 ⌘K，其他平台显示 Ctrl K */
const shortcut = ref('⌘K')
onMounted(() => {
  shortcut.value = /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'
})

function isActive(to: string): boolean {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}
</script>

<template>
  <header
    class="sticky top-0 z-40 border-b backdrop-blur-md transition-[background-color,border-color] duration-300"
    :class="isScrolled ? 'border-line bg-[var(--header-bg)]' : 'border-transparent bg-transparent'"
  >
    <div
      class="container-page flex items-center justify-between gap-4 transition-[height] duration-300"
      :class="isScrolled ? 'h-14' : 'h-16'"
    >
      <RouterLink to="/" class="group flex items-center gap-2.5" aria-label="回到首页">
        <img
          :src="withBase('/favicon.svg')"
          alt=""
          width="32"
          height="32"
          class="size-8 rounded-lg border border-line transition-transform duration-200 group-hover:-translate-y-0.5"
          decoding="async"
        />
        <span class="text-[15px] font-semibold tracking-tight">{{ siteConfig.name }}</span>
      </RouterLink>

      <nav class="hidden items-center gap-1 md:flex" aria-label="主导航">
        <RouterLink
          v-for="item in siteConfig.nav"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ 'is-active': isActive(item.to) }"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="flex items-center gap-1">
        <button
          type="button"
          class="flex h-9 items-center gap-2 rounded-full px-2.5 text-muted transition-colors hover:bg-raised hover:text-fg sm:px-3"
          aria-label="搜索文章"
          @click="ui.openSearch()"
        >
          <Search class="size-4" />
          <span class="hidden text-sm sm:inline">搜索</span>
          <kbd
            class="hidden rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-subtle lg:inline-block"
          >
            {{ shortcut }}
          </kbd>
        </button>

        <ThemeToggle />

        <button
          type="button"
          class="icon-btn md:hidden"
          :aria-label="ui.isMobileMenuOpen ? '关闭菜单' : '打开菜单'"
          :aria-expanded="ui.isMobileMenuOpen"
          aria-controls="mobile-menu"
          @click="ui.toggleMobileMenu()"
        >
          <X v-if="ui.isMobileMenuOpen" class="size-5" />
          <Menu v-else class="size-5" />
        </button>
      </div>
    </div>

    <MobileMenu />
  </header>
</template>
