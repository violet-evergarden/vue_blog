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
  <!-- 横向卡片：桌面端左图右文（md 起），移动端上图下文 -->
  <article v-if="variant === 'row'" class="post-card post-card--row group">
    <div class="post-card__media">
      <PostCover :post="post" fill />
    </div>
    <div class="post-card__body">
      <PostMeta :post="post" show-category />
      <h3 class="post-card__title post-card__title--row mt-2.5">
        <RouterLink :to="postPath(post.slug)" class="post-card__link">{{ post.title }}</RouterLink>
      </h3>
      <p class="post-card__excerpt mt-2">{{ post.description }}</p>
      <TagList :tags="post.tags.slice(0, 3)" class="mt-auto pt-4" />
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
