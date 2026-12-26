<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useMounted } from '@/composables/useMounted'
import { lockBodyScroll, unlockBodyScroll } from '@/utils/scroll-lock'

const props = defineProps<{ src: string | null; alt?: string }>()

const emit = defineEmits<{ close: [] }>()

const isMounted = useMounted()
const dialog = ref<HTMLElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const imageFailed = ref(false)

let isOpen = false
let previousFocus: HTMLElement | null = null
let scrollLocked = false

function lockScroll(): void {
  if (scrollLocked) return
  scrollLocked = true
  lockBodyScroll()
}

function unlockScroll(): void {
  if (!scrollLocked) return
  scrollLocked = false
  unlockBodyScroll()
}

function onKeydown(event: KeyboardEvent): void {
  if (!props.src) return

  if (event.key === 'Escape') {
    emit('close')
    return
  }

  if (event.key === 'Tab') {
    const focusable = dialog.value?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable?.[0]
    const last = focusable && focusable.length > 0 ? focusable[focusable.length - 1] : undefined
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
}

watch(
  () => props.src,
  async (src) => {
    imageFailed.value = false
    if (src) {
      if (!isOpen) {
        isOpen = true
        previousFocus =
          document.activeElement instanceof HTMLElement ? document.activeElement : null
        lockScroll()
      }
      await nextTick()
      closeButton.value?.focus()
    } else if (isOpen) {
      isOpen = false
      unlockScroll()
      previousFocus?.focus()
      previousFocus = null
    }
  },
)

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  unlockScroll()
})
</script>

<template>
  <Teleport v-if="isMounted" to="body">
    <Transition name="zoom">
      <div
        v-if="src"
        ref="dialog"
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
