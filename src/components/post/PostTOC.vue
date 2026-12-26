<script setup lang="ts">
import { computed } from 'vue'
import type { TocItem } from '@/types/post'

const props = defineProps<{ items: TocItem[]; activeId: string }>()

const emit = defineEmits<{ navigate: [id: string] }>()

/** 目录只包含 2 ~ 4 级标题，取最小层级做缩进基准 */
const minLevel = computed(() => {
  const first = props.items[0]
  if (!first) return 0
  return props.items.reduce((min, current) => Math.min(min, current.level), first.level)
})

function indent(item: TocItem): number {
  return item.level - minLevel.value
}
</script>

<template>
  <nav aria-label="文章目录">
    <p class="eyebrow mb-3">目录</p>
    <ul class="border-l border-line">
      <li
        v-for="item in items"
        :key="item.id"
        :style="{ paddingLeft: `${indent(item) * 0.875 + 0.875}rem` }"
      >
        <a
          :href="`#${encodeURIComponent(item.id)}`"
          class="toc-link"
          :class="{ 'is-active': item.id === activeId }"
          :aria-current="item.id === activeId ? 'location' : undefined"
          @click.prevent="emit('navigate', item.id)"
        >
          {{ item.text }}
        </a>
      </li>
    </ul>
  </nav>
</template>
