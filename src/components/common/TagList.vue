<script setup lang="ts">
import { RouterLink } from 'vue-router'

withDefaults(defineProps<{ tags: readonly string[]; active?: string; size?: 'sm' | 'md' }>(), {
  active: '',
  size: 'sm',
})
</script>

<template>
  <ul v-if="tags.length > 0" class="flex flex-wrap gap-1.5">
    <li v-for="tag in tags" :key="tag">
      <!-- relative z-10：保证在可点击的卡片中，标签链接位于整卡链接之上 -->
      <RouterLink
        :to="{ path: '/posts', query: { tag } }"
        class="tag-chip relative z-10"
        :class="{ 'tag-chip--md': size === 'md', 'is-active': tag === active }"
      >
        # {{ tag }}
      </RouterLink>
    </li>
  </ul>
</template>
