<script setup lang="ts">
import { ArrowUp } from 'lucide-vue-next'
import { computed } from 'vue'
import { scrollToTop, useScrollY } from '@/composables/useScroll'

const scrollY = useScrollY()
const visible = computed(() => scrollY.value > 480)
</script>

<template>
  <Transition name="fade">
    <button
      v-if="visible"
      type="button"
      class="fixed right-5 bottom-5 z-30 grid size-10 place-items-center rounded-full border border-line bg-surface text-muted shadow-card transition-colors hover:text-fg sm:right-8 sm:bottom-8"
      aria-label="返回顶部"
      title="返回顶部"
      @click="scrollToTop()"
    >
      <ArrowUp class="size-4" />
    </button>
  </Transition>
</template>
