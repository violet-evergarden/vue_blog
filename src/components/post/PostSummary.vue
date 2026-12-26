<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { PostMeta } from '@/types/post'

defineProps<{ post: PostMeta }>()
</script>

<template>
  <section class="mt-12 border-t border-line pt-7" aria-labelledby="post-summary-title">
    <p class="eyebrow">Summary</p>
    <h2 id="post-summary-title" class="mt-2 text-lg font-semibold tracking-tight">文章小结</h2>
    <p class="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
      本文约 {{ post.wordCount }} 字，预计阅读 {{ post.readingTime }} 分钟，收录于
      <RouterLink
        :to="{ path: '/posts', query: { category: post.category } }"
        class="font-medium text-accent underline underline-offset-4 hover:no-underline"
      >
        {{ post.category }}
      </RouterLink>
      分类<template v-if="post.tags.length">，涉及 {{ post.tags.join('、') }} 等主题</template>。
      如果内容有误，或者你有更好的想法，欢迎在评论区补充。
    </p>
  </section>
</template>
