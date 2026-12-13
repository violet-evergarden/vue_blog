<script setup lang="ts">
import { RouterLink } from 'vue-router'
import TagList from '@/components/common/TagList.vue'
import type { PostMeta as PostMetaType } from '@/types/post'
import { postPath } from '@/utils/format'
import PostCover from './PostCover.vue'
import PostMeta from './PostMeta.vue'

withDefaults(defineProps<{ post: PostMetaType; variant?: 'grid' | 'row' }>(), { variant: 'grid' })
</script>

<template>
  <!-- 横向卡片：封面在左，文字在右 -->
  <article v-if="variant === 'row'" class="post-card group sm:flex sm:items-stretch">
    <div class="post-card__cover sm:aspect-auto sm:w-56">
      <PostCover :post="post" />
    </div>
    <div class="flex min-w-0 flex-1 flex-col p-5">
      <PostMeta :post="post" show-category />
      <h3 class="post-card__title mt-2.5">
        <RouterLink :to="postPath(post.slug)" class="post-card__link">{{ post.title }}</RouterLink>
      </h3>
      <p class="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{{ post.description }}</p>
      <TagList :tags="post.tags.slice(0, 3)" class="mt-4" />
    </div>
  </article>

  <!-- 纵向卡片：封面在上，文字在下 -->
  <article v-else class="post-card group">
    <PostCover :post="post" />
    <div class="flex flex-1 flex-col p-5">
      <PostMeta :post="post" show-category />
      <h3 class="post-card__title mt-2.5">
        <RouterLink :to="postPath(post.slug)" class="post-card__link">{{ post.title }}</RouterLink>
      </h3>
      <p class="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{{ post.description }}</p>
      <TagList :tags="post.tags.slice(0, 3)" class="mt-4" />
    </div>
  </article>
</template>
