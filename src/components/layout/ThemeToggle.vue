<script setup lang="ts">
import { Moon, Sun } from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
</script>

<template>
  <button
    type="button"
    class="icon-btn"
    :aria-label="theme.isDark ? '切换到浅色模式' : '切换到深色模式'"
    :title="theme.isDark ? '切换到浅色模式' : '切换到深色模式'"
    @click="theme.toggle()"
  >
    <!-- 两个图标都渲染，由 CSS 决定显示哪一个，主题切换不会引起水合不一致 -->
    <Sun class="hidden size-4 dark:block" />
    <Moon class="block size-4 dark:hidden" />
  </button>
</template>
