<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { PostMeta } from '@/types/post'
import { withBase } from '@/utils/format'

const props = withDefaults(
  defineProps<{ post: PostMeta; eager?: boolean; rounded?: boolean; fill?: boolean }>(),
  {
    eager: false,
    rounded: false,
    fill: false,
  },
)

/** 没有封面或封面加载失败时使用按 slug 决定的渐变底色，保证同类文章风格稳定 */
const variant = computed(() => {
  let hash = 0
  for (const char of props.post.slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % 4
})

const imageFailed = ref(false)
watch(
  () => props.post.cover,
  () => {
    imageFailed.value = false
  },
)
</script>

<template>
  <div
    class="post-card__cover"
    :class="{
      'post-card__cover--fill': fill,
      'rounded-[12px] border border-line': rounded,
    }"
  >
    <img
      v-if="post.cover && !imageFailed"
      :src="withBase(post.cover)"
      :alt="post.title"
      width="1200"
      height="750"
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="eager ? 'high' : undefined"
      decoding="async"
      @error="imageFailed = true"
    />
    <div
      v-else
      class="cover-fallback grid size-full place-items-center"
      :class="`cover-fallback--${variant}`"
    >
      <span class="font-mono text-xs uppercase tracking-[0.2em] opacity-45">
        {{ post.category }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.cover-fallback--0 {
  background: linear-gradient(135deg, var(--cover-a, #efe9df), var(--cover-b, #dcc9b6));
}

.cover-fallback--1 {
  background: linear-gradient(135deg, var(--cover-a, #e2e7ea), var(--cover-b, #c4cfd7));
}

.cover-fallback--2 {
  background: linear-gradient(135deg, var(--cover-a, #e6e3d3), var(--cover-b, #cbc5a6));
}

.cover-fallback--3 {
  background: linear-gradient(135deg, var(--cover-a, #e8ded9), var(--cover-b, #d5bfb5));
}

:global(.dark) .cover-fallback--0 {
  background: linear-gradient(135deg, #25221e, #322a23);
}

:global(.dark) .cover-fallback--1 {
  background: linear-gradient(135deg, #1e2327, #28323a);
}

:global(.dark) .cover-fallback--2 {
  background: linear-gradient(135deg, #24241d, #303024);
}

:global(.dark) .cover-fallback--3 {
  background: linear-gradient(135deg, #27201e, #35292a);
}
</style>
