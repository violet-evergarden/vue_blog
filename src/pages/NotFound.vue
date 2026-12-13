<script setup lang="ts">
import { useRoute } from 'vue-router'
import BaseButton from '@/components/common/BaseButton.vue'
import { useSeo } from '@/composables/useSeo'

const route = useRoute()

useSeo({
  title: '页面不存在',
  description: '你访问的页面不存在或已被移动。',
  path: route.path,
  noindex: true,
})
</script>

<template>
  <div
    class="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center"
  >
    <p class="font-mono text-7xl font-bold tracking-tight text-accent sm:text-8xl">404</p>
    <h1 class="mt-6 text-2xl font-semibold tracking-tight">页面不存在</h1>
    <p class="mt-3 max-w-md text-muted">你访问的页面可能已被移动或删除。</p>

    <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
      <BaseButton to="/">回到首页</BaseButton>
      <BaseButton to="/posts" variant="secondary">浏览文章</BaseButton>
    </div>
  </div>
</template>
