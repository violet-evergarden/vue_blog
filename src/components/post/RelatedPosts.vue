<script setup lang="ts">
import type { PostMeta } from '@/types/post'
import PostCard from './PostCard.vue'

defineProps<{ posts: PostMeta[] }>()
</script>

<template>
  <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
    <PostCard v-for="post in posts" :key="post.slug" :post="post" />
  </div>
</template>
