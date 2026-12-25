<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { giscusConfig, isGiscusConfigured, missingGiscusFields } from '@/config/giscus'
import { useThemeStore } from '@/stores/theme'
import { withBase } from '@/utils/format'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface GiscusDiscussionMeta {
  totalCommentCount?: unknown
  url?: unknown
}

interface GiscusPayload {
  discussion?: GiscusDiscussionMeta
}

const GISCUS_SCRIPT_SRC = 'https://giscus.app/client.js'
const GISCUS_ORIGIN = 'https://giscus.app'
const LOAD_TIMEOUT = 20_000
/**
 * 自定义主题版本号：修改 public/giscus/*.css 后递增。
 * GitHub Pages 对静态资源返回 cache-control: max-age=600，
 * 通过查询参数变化绕开浏览器/iframe 里的旧主题缓存。
 */
const GISCUS_THEME_REVISION = '3'

const theme = useThemeStore()
const route = useRoute()

const sectionEl = ref<HTMLElement | null>(null)
const container = ref<HTMLDivElement | null>(null)
const status = ref<Status>(isGiscusConfigured ? 'loading' : 'idle')
/** 通过 Giscus metadata 消息安全获取的评论数（未收到前为 null） */
const commentCount = ref<number | null>(null)
const discussionUrl = ref<string | null>(null)

let scriptEl: HTMLScriptElement | null = null
let iframeEl: HTMLIFrameElement | null = null
let observer: MutationObserver | null = null
let revealObserver: IntersectionObserver | null = null
let timeoutId: number | undefined
let mounted = false
let destroyed = false

function clearTimer(): void {
  if (timeoutId !== undefined) {
    window.clearTimeout(timeoutId)
    timeoutId = undefined
  }
}

/** 首屏 html.dark 由 index.html 内联脚本应用，优先按页面实际状态判断主题 */
function currentIsDark(): boolean {
  return theme.isDark || document.documentElement.classList.contains('dark')
}

/** 自定义主题 CSS 的绝对地址（Giscus iframe 位于 https://giscus.app，需跨域加载） */
function giscusThemeUrl(isDark: boolean): string {
  const file = isDark ? 'dark.css' : 'light.css'
  const url = new URL(withBase(`/giscus/${file}`), window.location.origin)
  url.searchParams.set('v', GISCUS_THEME_REVISION)
  return url.href
}

/** 把站点当前主题同步给 Giscus iframe（官方 setConfig.postMessage） */
function syncTheme(): void {
  const iframe = iframeEl
  if (!iframe?.contentWindow) return
  iframe.contentWindow.postMessage(
    { giscus: { setConfig: { theme: giscusThemeUrl(currentIsDark()) } } },
    GISCUS_ORIGIN,
  )
}

function onIframeLoad(): void {
  if (destroyed) return
  clearTimer()
  status.value = 'ready'
  // 加载完成时再同步一次，覆盖脚本创建后到加载完成之间的主题切换
  syncTheme()
}

function onIframeError(): void {
  fail()
}

function onScriptError(): void {
  fail()
}

function onGiscusMessage(event: MessageEvent): void {
  if (event.origin !== GISCUS_ORIGIN) return
  const payload = event.data as { giscus?: unknown } | null
  if (!payload || typeof payload !== 'object' || typeof payload.giscus !== 'object') return
  if (!payload.giscus) return

  const giscus = payload.giscus as GiscusPayload

  // emitMetadata 开启后 Giscus 会发送 discussion 元信息；校验类型后再使用
  const discussion = giscus.discussion
  if (discussion && typeof discussion === 'object') {
    const count = discussion.totalCommentCount
    if (typeof count === 'number' && Number.isFinite(count) && count >= 0) {
      commentCount.value = Math.floor(count)
    }
    const url = discussion.url
    if (typeof url === 'string' && /^https:\/\/github\.com\//.test(url)) {
      discussionUrl.value = url
    }
  }

  // giscus 在完成首屏渲染后会发送 resizeHeight 等消息；
  // 部分浏览器上 iframe load 可能早于或晚于监听绑定，这里作为就绪兜底
  if (status.value === 'loading') {
    clearTimer()
    status.value = 'ready'
    syncTheme()
  }
}

/** 监听容器变化，拿到 Giscus 客户端脚本插入的 iframe */
function onMutations(): void {
  const iframe = container.value?.querySelector<HTMLIFrameElement>('iframe.giscus-frame')
  if (!iframe || iframe === iframeEl) return
  iframeEl = iframe
  iframe.addEventListener('load', onIframeLoad)
  iframe.addEventListener('error', onIframeError)
}

/** 移除当前 Giscus 实例相关的 DOM、监听与定时器 */
function removeWidget(): void {
  window.removeEventListener('message', onGiscusMessage)
  observer?.disconnect()
  observer = null
  clearTimer()

  if (iframeEl) {
    iframeEl.removeEventListener('load', onIframeLoad)
    iframeEl.removeEventListener('error', onIframeError)
    iframeEl.remove()
    iframeEl = null
  }

  if (scriptEl) {
    scriptEl.removeEventListener('error', onScriptError)
    scriptEl.remove()
    scriptEl = null
  }

  container.value?.replaceChildren()
  // Giscus 客户端会把默认样式表插入 head，卸载时一并清理
  document.getElementById('giscus-css')?.remove()

  commentCount.value = null
  discussionUrl.value = null
}

function stopRevealObserver(): void {
  revealObserver?.disconnect()
  revealObserver = null
}

/** 评论区接近视口时再加载 Giscus，避免文章首屏加载第三方脚本 */
function scheduleStart(): void {
  if (!isGiscusConfigured) return
  const target = sectionEl.value
  if (!target || typeof IntersectionObserver === 'undefined') {
    start()
    return
  }

  stopRevealObserver()
  revealObserver = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      stopRevealObserver()
      start()
    },
    { rootMargin: '200px 0px' },
  )
  revealObserver.observe(target)
}

function fail(): void {
  if (destroyed) return
  clearTimer()
  status.value = 'error'
  removeWidget()
}

function start(): void {
  const target = container.value
  if (!mounted || destroyed || !target || !isGiscusConfigured) return

  stopRevealObserver()
  removeWidget()
  status.value = 'loading'
  target.replaceChildren()

  const script = document.createElement('script')
  script.src = GISCUS_SCRIPT_SRC
  script.async = true
  script.crossOrigin = 'anonymous'
  script.setAttribute('data-repo', giscusConfig.repo)
  script.setAttribute('data-repo-id', giscusConfig.repoId)
  script.setAttribute('data-category', giscusConfig.category)
  script.setAttribute('data-category-id', giscusConfig.categoryId)
  script.setAttribute('data-mapping', 'pathname')
  script.setAttribute('data-strict', '0')
  script.setAttribute('data-reactions-enabled', '1')
  // 开启元信息消息，用于在评论区标题旁展示评论数量
  script.setAttribute('data-emit-metadata', '1')
  script.setAttribute('data-input-position', 'bottom')
  script.setAttribute('data-theme', giscusThemeUrl(currentIsDark()))
  script.setAttribute('data-lang', 'zh-CN')
  script.setAttribute('data-loading', 'lazy')
  script.addEventListener('error', onScriptError)
  scriptEl = script

  // Giscus 会找到页面中的 .giscus 容器，清空它并插入 iframe
  observer = new MutationObserver(onMutations)
  observer.observe(target, { childList: true })
  window.addEventListener('message', onGiscusMessage)

  timeoutId = window.setTimeout(() => {
    if (status.value !== 'ready') fail()
  }, LOAD_TIMEOUT)

  target.appendChild(script)
}

function retry(): void {
  destroyed = false
  start()
}

// 站点主题切换时同步 iframe 主题；不重新创建 iframe 与 Discussion
watch(
  () => theme.isDark,
  () => {
    if (mounted && !destroyed) syncTheme()
  },
)

// 若组件未随路由重建（例如路由复用），按新的 pathname 重新挂载评论
watch(
  () => route.path,
  () => {
    if (!mounted || destroyed || !isGiscusConfigured) return
    removeWidget()
    status.value = 'loading'
    void nextTick(() => {
      if (mounted && !destroyed) scheduleStart()
    })
  },
)

onMounted(() => {
  mounted = true
  scheduleStart()
})

onBeforeUnmount(() => {
  mounted = false
  destroyed = true
  stopRevealObserver()
  removeWidget()
})
</script>

<template>
  <section
    ref="sectionEl"
    class="mt-14 border-t border-line pt-10"
    aria-labelledby="comments-title"
  >
    <div class="section-head">
      <div>
        <p class="eyebrow">03 / Discussion</p>
        <h2 id="comments-title" class="section-title">文章评论</h2>
      </div>
      <p
        v-if="commentCount !== null"
        class="shrink-0 font-mono text-xs text-subtle"
        aria-live="polite"
      >
        <a
          v-if="discussionUrl"
          :href="discussionUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="transition-colors hover:text-fg"
        >
          {{ commentCount }} 条评论
        </a>
        <span v-else>{{ commentCount }} 条评论</span>
      </p>
    </div>

    <p class="mt-4 text-sm leading-relaxed text-muted">
      欢迎交流想法。使用 GitHub 账号登录后即可评论、回复与添加表情，支持 Markdown。
    </p>

    <!-- 未配置：不加载 Giscus，给出明确的配置提示 -->
    <div
      v-if="!isGiscusConfigured"
      class="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface px-5 py-6 sm:px-6"
    >
      <p class="text-sm font-medium text-fg">评论系统尚未配置</p>
      <p class="mt-2 text-sm leading-relaxed text-muted">
        请在环境变量中提供以下 Giscus 配置后重新构建站点：
      </p>
      <ul class="mt-4 grid gap-2 font-mono text-xs text-muted sm:grid-cols-2">
        <li v-for="field in missingGiscusFields" :key="field.env" class="flex items-center gap-2">
          <span class="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
          <span>{{ field.env }}</span>
          <span class="font-sans text-subtle">（{{ field.label }}）</span>
        </li>
      </ul>
      <p class="mt-4 text-xs leading-relaxed text-subtle">
        配置值可在 giscus.app 获取，具体步骤见 README 的「评论系统」章节。
      </p>
    </div>

    <template v-else>
      <div class="relative mt-6">
        <div
          ref="container"
          class="giscus comments__embed"
          :class="status !== 'ready' ? 'min-h-[15rem]' : ''"
        />

        <!-- 加载占位 -->
        <div
          v-if="status === 'loading'"
          class="absolute inset-0 rounded-2xl border border-line bg-surface p-5 sm:p-6"
          role="status"
          aria-live="polite"
        >
          <span class="sr-only">正在加载评论…</span>
          <div class="animate-pulse space-y-6" aria-hidden="true">
            <div class="flex gap-3.5">
              <div class="size-9 shrink-0 rounded-full bg-raised" />
              <div class="min-w-0 flex-1 space-y-2.5">
                <div class="h-3 w-24 rounded-full bg-raised" />
                <div class="h-3 w-full rounded-full bg-raised" />
                <div class="h-3 w-2/3 rounded-full bg-raised" />
              </div>
            </div>
            <div class="flex gap-3.5">
              <div class="size-9 shrink-0 rounded-full bg-raised" />
              <div class="min-w-0 flex-1 space-y-2.5">
                <div class="h-3 w-32 rounded-full bg-raised" />
                <div class="h-3 w-11/12 rounded-full bg-raised" />
                <div class="h-3 w-1/2 rounded-full bg-raised" />
              </div>
            </div>
          </div>
        </div>

        <!-- 加载失败 -->
        <div
          v-else-if="status === 'error'"
          class="absolute inset-0 flex flex-col items-start justify-center rounded-2xl border border-dashed border-line-strong bg-surface p-5 sm:p-6"
          role="alert"
        >
          <p class="text-sm font-medium text-fg">评论加载失败</p>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            请检查网络连接后重试。如果问题持续存在，请确认 Giscus 配置值是否正确。
          </p>
          <button type="button" class="btn btn--secondary btn--sm mt-4" @click="retry">
            <RefreshCw class="size-3.5" />
            重新加载
          </button>
        </div>
      </div>
    </template>
  </section>
</template>
