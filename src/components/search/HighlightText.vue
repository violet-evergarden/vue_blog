<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ text: string; keywords: string[] }>()

interface Segment {
  text: string
  hit: boolean
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 将文本按关键词切分，命中部分使用 <mark> 高亮（不依赖 v-html，避免注入风险） */
const segments = computed<Segment[]>(() => {
  const keywords = props.keywords.filter((keyword) => keyword !== '')
  if (keywords.length === 0) return [{ text: props.text, hit: false }]

  const pattern = keywords.map(escapeRegExp).join('|')
  return props.text
    .split(new RegExp(`(${pattern})`, 'gi'))
    .filter((part) => part !== '')
    .map((part) => ({
      text: part,
      hit: keywords.some((keyword) => keyword.toLowerCase() === part.toLowerCase()),
    }))
})
</script>

<template>
  <template v-for="(segment, index) in segments" :key="index">
    <mark v-if="segment.hit" class="search-hit">{{ segment.text }}</mark>
    <template v-else>{{ segment.text }}</template>
  </template>
</template>
