<script setup lang="ts">
import { ArrowLeft, ArrowRight } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import type { PostMeta } from '@/types/post'
import { postPath } from '@/utils/format'

defineProps<{ previous?: PostMeta; next?: PostMeta }>()
</script>

<template>
  <nav class="grid gap-4 sm:grid-cols-2" aria-label="上下篇文章">
    <RouterLink
      v-if="previous"
      :to="postPath(previous.slug)"
      class="card group p-5 transition-colors hover:border-line-strong"
    >
      <span class="inline-flex items-center gap-1.5 text-xs text-subtle">
        <ArrowLeft class="size-3.5 transition-transform group-hover:-translate-x-0.5" />
        上一篇
      </span>
      <p class="mt-2 font-medium transition-colors group-hover:text-accent">
        {{ previous.title }}
      </p>
    </RouterLink>

    <RouterLink
      v-if="next"
      :to="postPath(next.slug)"
      class="card group p-5 transition-colors hover:border-line-strong sm:col-start-2 sm:text-right"
    >
      <span class="inline-flex items-center gap-1.5 text-xs text-subtle">
        下一篇
        <ArrowRight class="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
      <p class="mt-2 font-medium transition-colors group-hover:text-accent">{{ next.title }}</p>
    </RouterLink>
  </nav>
</template>
