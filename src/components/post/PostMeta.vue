<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { PostMeta } from '@/types/post'
import { formatDotDate } from '@/utils/format'

withDefaults(defineProps<{ post: PostMeta; showCategory?: boolean; showUpdated?: boolean }>(), {
  showCategory: false,
  showUpdated: false,
})
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-subtle">
    <time :datetime="post.date">{{ formatDotDate(post.date) }}</time>

    <template v-if="showCategory">
      <span aria-hidden="true">/</span>
      <RouterLink
        :to="{ path: '/posts', query: { category: post.category } }"
        class="relative z-10 transition-colors hover:text-fg"
      >
        {{ post.category }}
      </RouterLink>
    </template>

    <span aria-hidden="true">/</span>
    <span>{{ post.readingTime }} 分钟阅读</span>

    <template v-if="showUpdated && post.updated && post.updated !== post.date">
      <span aria-hidden="true">/</span>
      <span>更新于 {{ formatDotDate(post.updated) }}</span>
    </template>

    <span v-if="post.draft" class="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">
      草稿
    </span>
  </div>
</template>
