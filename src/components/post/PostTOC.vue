<script setup lang="ts">
import type { TocItem } from '@/types/post'

defineProps<{ items: TocItem[]; activeId: string }>()

const emit = defineEmits<{ navigate: [id: string] }>()

/** 最小层级，用于计算缩进（目录只包含 2 ~ 4 级标题） */
function indent(item: TocItem, items: TocItem[]): number {
  const minLevel = items.reduce((min, current) => Math.min(min, current.level), item.level)
  return item.level - minLevel
}
</script>

<template>
  <nav aria-label="文章目录">
    <p class="eyebrow mb-3">目录</p>
    <ul class="border-l border-line">
      <li
        v-for="item in items"
        :key="item.id"
        :style="{ paddingLeft: `${indent(item, items) * 0.875 + 0.875}rem` }"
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
