<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useMounted } from '@/composables/useMounted'

const props = defineProps<{ src: string | null; alt?: string }>()

const emit = defineEmits<{ close: [] }>()

const isMounted = useMounted()
const closeButton = ref<HTMLButtonElement | null>(null)
const imageFailed = ref(false)

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('close')
}

watch(
  () => props.src,
  async (src) => {
    imageFailed.value = false
    if (src) {
      // 打开时锁定页面滚动，并把焦点移到关闭按钮
      document.body.style.overflow = 'hidden'
      await nextTick()
      closeButton.value?.focus()
    } else {
      document.body.style.overflow = ''
    }
  },
)

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport v-if="isMounted" to="body">
    <Transition name="zoom">
      <div
        v-if="src"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs sm:p-10"
        role="dialog"
        aria-modal="true"
        :aria-label="alt || '图片预览'"
        @click.self="emit('close')"
      >
        <button
          ref="closeButton"
          type="button"
          class="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          aria-label="关闭预览"
          @click="emit('close')"
        >
          <X class="size-5" />
        </button>

        <img
          v-if="!imageFailed"
          :src="src"
          :alt="alt"
          class="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
          @click.stop
          @error="imageFailed = true"
        />
        <p v-else class="rounded-xl bg-white/10 px-5 py-4 text-sm text-white/80">图片加载失败</p>
      </div>
    </Transition>
  </Teleport>
</template>
