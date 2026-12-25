<script setup lang="ts">
import EmptyState from '@/components/common/EmptyState.vue'
import type { PostMeta } from '@/types/post'
import PostCard from './PostCard.vue'

withDefaults(
  defineProps<{
    posts: PostMeta[]
    variant?: 'grid' | 'row'
    emptyTitle?: string
    emptyDescription?: string
  }>(),
  {
    variant: 'grid',
    emptyTitle: '没有找到文章',
    emptyDescription: '换个筛选条件或关键词试试。',
  },
)
</script>

<template>
  <div
    v-if="posts.length > 0"
    :class="
      variant === 'row' ? 'space-y-5 md:space-y-6' : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'
    "
  >
    <PostCard v-for="post in posts" :key="post.slug" :post="post" :variant="variant" />
  </div>
  <EmptyState v-else :title="emptyTitle" :description="emptyDescription">
    <slot name="empty-action" />
  </EmptyState>
</template>
