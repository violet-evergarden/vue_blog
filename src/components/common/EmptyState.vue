<script setup lang="ts">
import { SearchX } from 'lucide-vue-next'

withDefaults(defineProps<{ title: string; description?: string }>(), { description: '' })
</script>

<template>
  <div
    class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong px-6 py-16 text-center"
  >
    <div class="grid size-11 place-items-center rounded-full bg-raised text-subtle">
      <slot name="icon">
        <SearchX class="size-5" />
      </slot>
    </div>
    <p class="mt-4 text-base font-medium">{{ title }}</p>
    <p v-if="description" class="mt-1.5 max-w-sm text-sm text-muted">{{ description }}</p>
    <div class="mt-6 empty:hidden">
      <slot />
    </div>
  </div>
</template>
