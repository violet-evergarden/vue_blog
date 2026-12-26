<script setup lang="ts">
import { ArrowUpRight, Github, Mail, Rss } from 'lucide-vue-next'
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { siteConfig } from '@/config/site'
import { withBase } from '@/utils/format'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const ui = useUiStore()

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && ui.isMobileMenuOpen) ui.closeMobileMenu()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})

// 路由变化后自动收起菜单
watch(
  () => route.fullPath,
  () => ui.closeMobileMenu(),
)

function isActive(to: string): boolean {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}
</script>

<template>
  <Transition name="menu">
    <nav
      v-if="ui.isMobileMenuOpen"
      id="mobile-menu"
      class="absolute inset-x-0 top-full border-b border-line bg-bg shadow-pop md:hidden"
      aria-label="移动端导航"
    >
      <div class="container-page py-4">
        <RouterLink
          v-for="item in siteConfig.nav"
          :key="item.to"
          :to="item.to"
          class="mobile-nav-link"
          :class="{ 'is-active': isActive(item.to) }"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          <span>{{ item.label }}</span>
          <ArrowUpRight class="size-4 text-subtle" />
        </RouterLink>

        <div class="mt-3 flex items-center gap-5 border-t border-line px-3 pt-4 text-sm text-muted">
          <a
            :href="siteConfig.author.github"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
          >
            <Github class="size-4" />
            GitHub
          </a>
          <a
            :href="`mailto:${siteConfig.author.email}`"
            class="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
          >
            <Mail class="size-4" />
            邮箱
          </a>
          <a
            :href="withBase('/rss.xml')"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
          >
            <Rss class="size-4" />
            RSS
          </a>
        </div>
      </div>
    </nav>
  </Transition>
</template>
