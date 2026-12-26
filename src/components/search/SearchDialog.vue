<script setup lang="ts">
import { ArrowDown, ArrowUp, CornerDownLeft, LoaderCircle, Search, SearchX } from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useMounted } from '@/composables/useMounted'
import { useUiStore } from '@/stores/ui'
import type { SearchDocument, SearchResult } from '@/types/search'
import { formatDotDate, postPath, withBase } from '@/utils/format'
import { lockBodyScroll, unlockBodyScroll } from '@/utils/scroll-lock'
import { searchPosts, splitKeywords } from '@/utils/search'
import HighlightText from './HighlightText.vue'

const ui = useUiStore()
const router = useRouter()
const isMounted = useMounted()

const panel = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const list = ref<HTMLElement | null>(null)

const query = ref('')
const documents = ref<SearchDocument[]>([])
const status = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const activeIndex = ref(0)
const history = ref<string[]>([])

const HISTORY_KEY = 'blog-search-history'
const HISTORY_LIMIT = 5

const keywords = computed(() => splitKeywords(query.value))
const hasQuery = computed(() => keywords.value.length > 0)
const results = computed(() => searchPosts(documents.value, query.value, 12))

/** 未输入关键词时展示最新文章，避免弹窗出现空白 */
const suggestions = computed<SearchResult[]>(() =>
  documents.value.slice(0, 5).map((doc) => ({
    doc,
    score: 0,
    snippet: doc.description,
    matchedIn: [],
  })),
)

const items = computed(() => (hasQuery.value ? results.value : suggestions.value))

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

/** 搜索索引是独立文件，首次打开弹窗时才加载 */
async function loadIndex(): Promise<void> {
  if (status.value === 'loading' || status.value === 'ready') return
  status.value = 'loading'
  try {
    const response = await fetch(withBase('/search-index.json'))
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    documents.value = (await response.json()) as SearchDocument[]
    status.value = 'ready'
  } catch {
    status.value = 'error'
  }
}

function loadHistory(): void {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (Array.isArray(parsed)) {
      history.value = parsed
        .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
        .slice(0, HISTORY_LIMIT)
    }
  } catch {
    history.value = []
  }
}

function persistHistory(): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value))
  } catch {
    // 隐私模式或存储不可用时忽略
  }
}

function rememberQuery(raw: string): void {
  const value = raw.trim()
  if (!value) return
  history.value = [value, ...history.value.filter((item) => item !== value)].slice(0, HISTORY_LIMIT)
  persistHistory()
}

function applyHistory(value: string): void {
  query.value = value
  void nextTick(() => input.value?.focus())
}

function clearHistory(): void {
  history.value = []
  try {
    localStorage.removeItem(HISTORY_KEY)
  } catch {
    // 忽略
  }
}

function onResultClick(): void {
  rememberQuery(query.value)
  ui.closeSearch()
}

function openResult(slug: string): void {
  rememberQuery(query.value)
  ui.closeSearch()
  void router.push(postPath(slug))
}

function scrollActiveIntoView(): void {
  void nextTick(() => {
    list.value
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex.value}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  })
}

/** 将 Tab 焦点限制在弹窗内部 */
function trapFocus(event: KeyboardEvent): void {
  const container = panel.value
  if (!container) return
  const focusable = container.querySelectorAll<HTMLElement>('a[href], button, input')
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (!first || !last) return

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function onKeydown(event: KeyboardEvent): void {
  const count = items.value.length

  switch (event.key) {
    case 'Escape':
      event.preventDefault()
      ui.closeSearch()
      break
    case 'ArrowDown':
      event.preventDefault()
      if (count === 0) break
      activeIndex.value = (activeIndex.value + 1) % count
      scrollActiveIntoView()
      break
    case 'ArrowUp':
      event.preventDefault()
      if (count === 0) break
      activeIndex.value = (activeIndex.value - 1 + count) % count
      scrollActiveIntoView()
      break
    case 'Enter':
      // 中文输入法组字过程中的回车不应触发跳转
      if (event.isComposing || event.target !== input.value) break
      event.preventDefault()
      if (event.metaKey || event.ctrlKey) break
      {
        const item = items.value[activeIndex.value]
        if (item) openResult(item.doc.slug)
      }
      break
    case 'Tab':
      trapFocus(event)
      break
  }
}

watch(
  () => ui.isSearchOpen,
  async (open) => {
    if (open) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
      loadHistory()
      lockScroll()
      window.addEventListener('keydown', onKeydown)
      void loadIndex()
      await nextTick()
      input.value?.focus()
    } else {
      unlockScroll()
      window.removeEventListener('keydown', onKeydown)
      query.value = ''
      activeIndex.value = 0
      previousFocus?.focus()
      previousFocus = null
    }
  },
)

watch(query, () => {
  activeIndex.value = 0
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  unlockScroll()
})
</script>

<template>
  <Teleport v-if="isMounted" to="body">
    <Transition name="dialog">
      <div
        v-if="ui.isSearchOpen"
        class="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[8vh] sm:px-6 sm:pt-[14vh]"
      >
        <div
          class="fixed inset-0 bg-black/40 backdrop-blur-xs"
          aria-hidden="true"
          @click="ui.closeSearch()"
        />

        <div ref="panel" class="search-panel" role="dialog" aria-modal="true" aria-label="搜索文章">
          <div class="flex items-center gap-3 border-b border-line px-4">
            <Search class="size-4 shrink-0 text-subtle" />
            <input
              ref="input"
              v-model="query"
              type="search"
              class="h-13 w-full bg-transparent text-base outline-none placeholder:text-subtle focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
              placeholder="搜索文章标题、摘要、正文、标签…"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              role="combobox"
              aria-label="搜索文章"
              aria-haspopup="listbox"
              aria-expanded="true"
              aria-controls="search-results"
              :aria-activedescendant="items.length > 0 ? `search-result-${activeIndex}` : undefined"
            />
            <button
              type="button"
              class="shrink-0 rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-subtle transition-colors hover:text-fg"
              aria-label="关闭搜索"
              @click="ui.closeSearch()"
            >
              ESC
            </button>
          </div>

          <div
            v-if="!hasQuery && history.length > 0"
            class="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5"
          >
            <span class="font-mono text-[10px] tracking-[0.14em] text-subtle uppercase">
              最近搜索
            </span>
            <button
              v-for="item in history"
              :key="item"
              type="button"
              class="tag-chip"
              @click="applyHistory(item)"
            >
              {{ item }}
            </button>
            <button
              type="button"
              class="ml-auto text-xs text-subtle transition-colors hover:text-fg"
              @click="clearHistory"
            >
              清除
            </button>
          </div>

          <div
            id="search-results"
            ref="list"
            class="max-h-[min(60vh,28rem)] overflow-y-auto p-2"
            role="listbox"
            aria-label="搜索结果"
          >
            <p
              v-if="status === 'loading'"
              class="flex items-center justify-center gap-2 py-10 text-sm text-muted"
            >
              <LoaderCircle class="size-4 animate-spin" />
              正在加载搜索索引…
            </p>

            <p v-else-if="status === 'error'" class="py-10 text-center text-sm text-muted">
              搜索索引加载失败，请稍后重试。
            </p>

            <template v-else-if="items.length > 0">
              <p class="eyebrow px-3.5 py-2">
                {{ hasQuery ? `找到 ${results.length} 篇相关文章` : '最新文章' }}
              </p>
              <RouterLink
                v-for="(item, index) in items"
                :id="`search-result-${index}`"
                :key="item.doc.slug"
                :to="postPath(item.doc.slug)"
                :data-index="index"
                role="option"
                :aria-selected="index === activeIndex"
                class="search-item"
                :class="{ 'is-active': index === activeIndex }"
                @click="onResultClick"
                @mousemove="activeIndex = index"
              >
                <div class="flex items-center gap-2 font-mono text-xs text-subtle">
                  <span>{{ item.doc.category }}</span>
                  <span aria-hidden="true">/</span>
                  <span>{{ formatDotDate(item.doc.date) }}</span>
                </div>
                <p class="mt-1 font-medium">
                  <HighlightText :text="item.doc.title" :keywords="keywords" />
                </p>
                <p class="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">
                  <HighlightText :text="item.snippet" :keywords="keywords" />
                </p>
              </RouterLink>
            </template>

            <div v-else class="flex flex-col items-center py-12 text-center">
              <SearchX class="size-6 text-subtle" />
              <p class="mt-3 text-sm text-muted">没有找到与「{{ query.trim() }}」相关的文章</p>
            </div>
          </div>

          <div
            class="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-xs text-subtle sm:flex"
          >
            <span class="inline-flex items-center gap-1.5">
              <kbd class="inline-flex items-center rounded border border-line px-1 py-0.5">
                <ArrowUp class="size-3" />
                <ArrowDown class="size-3" />
              </kbd>
              选择
            </span>
            <span class="inline-flex items-center gap-1.5">
              <kbd class="inline-flex items-center rounded border border-line px-1 py-0.5">
                <CornerDownLeft class="size-3" />
              </kbd>
              打开
            </span>
            <span class="inline-flex items-center gap-1.5">
              <kbd class="rounded border border-line px-1 py-0.5 font-mono text-[10px]">ESC</kbd>
              关闭
            </span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
