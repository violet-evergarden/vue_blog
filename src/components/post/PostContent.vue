<!--
  正文内容来自本地 Markdown 文件，在构建期渲染为 HTML，不包含任何用户输入，
  因此这里可以安全地使用 v-html。
-->
<!-- eslint-disable vue/no-v-html -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { stripBase } from '@/utils/format'

defineProps<{ html: string }>()

const emit = defineEmits<{ preview: [image: { src: string; alt: string }] }>()

const router = useRouter()
const root = ref<HTMLElement | null>(null)

/** 复制文本：优先使用 Clipboard API，非安全上下文下退回到 execCommand */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Clipboard API 不可用（非 HTTPS、权限被拒）或写入失败时退回旧接口
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    try {
      textarea.select()
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      textarea.remove()
    }
  }
}

/** 每个复制按钮的提示复位定时器，避免连续点击时状态错乱 */
const copyTimers = new WeakMap<HTMLButtonElement, number>()

function showCopyState(button: HTMLButtonElement, state: 'copied' | 'error'): void {
  const label = button.querySelector<HTMLElement>('.code-copy__text')
  const resetTimer = copyTimers.get(button)
  if (resetTimer !== undefined) window.clearTimeout(resetTimer)

  button.classList.toggle('is-copied', state === 'copied')
  button.classList.toggle('is-error', state === 'error')
  if (label) label.textContent = state === 'copied' ? '已复制' : '复制失败'

  copyTimers.set(
    button,
    window.setTimeout(() => {
      button.classList.remove('is-copied', 'is-error')
      if (label) label.textContent = '复制'
      copyTimers.delete(button)
    }, 2000),
  )
}

async function copyCode(button: HTMLButtonElement): Promise<void> {
  // 只取代码正文：语言标签和按钮文案都在 pre 之外
  const code = button.closest('.code-block')?.querySelector('pre code')?.textContent ?? ''
  showCopyState(button, (await copyText(code)) ? 'copied' : 'error')
}

/**
 * 图片加载失败时替换为占位块。
 * 使用捕获阶段监听：error 事件不会冒泡，但会在捕获阶段经过容器。
 */
function applyImageFallback(image: HTMLImageElement): void {
  if (image.dataset.fallbackApplied === 'true') return
  image.dataset.fallbackApplied = 'true'

  const alt = image.alt.trim()
  const fallback = document.createElement('span')
  fallback.className = 'image-fallback'
  fallback.setAttribute('role', 'img')
  fallback.setAttribute('aria-label', alt ? `图片加载失败：${alt}` : '图片加载失败')
  fallback.textContent = alt ? `图片加载失败：${alt}` : '图片加载失败'
  image.replaceWith(fallback)
}

function onImageError(event: Event): void {
  if (event.target instanceof HTMLImageElement) applyImageFallback(event.target)
}

onMounted(() => {
  const element = root.value
  if (!element) return
  element.addEventListener('error', onImageError, true)
  // 水合完成前已经加载失败的图片不会再触发 error 事件，主动检查一次
  for (const image of element.querySelectorAll('img')) {
    if (image.complete && image.naturalWidth === 0) applyImageFallback(image)
  }
})

onBeforeUnmount(() => {
  root.value?.removeEventListener('error', onImageError, true)
})

/** 键盘聚焦图片时，Enter / Space 打开图片预览 */
function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' && event.key !== ' ') return
  const target = event.target
  if (!(target instanceof HTMLImageElement)) return
  if (!root.value?.contains(target)) return
  event.preventDefault()
  emit('preview', { src: target.currentSrc || target.src, alt: target.alt })
}

/**
 * 正文是静态 HTML，内部交互统一通过事件委托处理：
 * 代码复制、图片放大、站内链接走前端路由。
 */
async function onClick(event: MouseEvent): Promise<void> {
  const target = event.target
  if (!(target instanceof Element)) return

  const copyButton = target.closest<HTMLButtonElement>('[data-copy-code]')
  if (copyButton) {
    await copyCode(copyButton)
    return
  }

  const image = target.closest<HTMLImageElement>('img')
  if (image && root.value?.contains(image)) {
    emit('preview', { src: image.currentSrc || image.src, alt: image.alt })
    return
  }

  const link = target.closest<HTMLAnchorElement>('a')
  if (!link || link.target === '_blank') return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

  const href = link.getAttribute('href') ?? ''
  // 站内链接使用前端路由，避免整页刷新；锚点链接保持浏览器默认行为。
  // href 带有部署前缀（如 /vue_blog/posts/xxx），跳转前需要去掉前缀
  if (href.startsWith('/') && !href.startsWith('//')) {
    event.preventDefault()
    await router.push(stripBase(href))
  }
}
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -->
  <div ref="root" class="prose" @click="onClick" @keydown="onKeydown" v-html="html" />
</template>
