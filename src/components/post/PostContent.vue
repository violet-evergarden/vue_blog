<!--
  正文内容来自本地 Markdown 文件，在构建期渲染为 HTML，不包含任何用户输入，
  因此这里可以安全地使用 v-html。
-->
<!-- eslint-disable vue/no-v-html -->
<script setup lang="ts">
import { ref } from 'vue'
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
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    textarea.remove()
    return copied
  }
}

async function copyCode(button: HTMLButtonElement): Promise<void> {
  const code = button.closest('.code-block')?.querySelector('pre code')?.textContent ?? ''
  if (!(await copyText(code))) return

  const label = button.querySelector('.code-copy__text')
  button.classList.add('is-copied')
  if (label) label.textContent = '已复制'
  window.setTimeout(() => {
    button.classList.remove('is-copied')
    if (label) label.textContent = '复制'
  }, 2000)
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
  <div ref="root" class="prose" @click="onClick" v-html="html" />
</template>
