<script setup lang="ts">
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import PostList from '@/components/post/PostList.vue'
import { useSeo } from '@/composables/useSeo'
import { siteConfig } from '@/config/site'
import { categories, posts, tags } from '@/utils/posts'

useSeo({
  title: '文章',
  description: `全部文章列表，共 ${posts.length} 篇，涵盖${categories.map((category) => category.name).join('、')}等主题。`,
  path: '/posts',
})

const route = useRoute()
const router = useRouter()
const listTop = ref<HTMLElement | null>(null)

function queryValue(key: string): string {
  const value = route.query[key]
  return typeof value === 'string' ? value : ''
}

// 筛选条件与分页都保存在 URL 中，刷新或分享链接后状态不丢失
const selectedCategory = computed(() => queryValue('category'))
const selectedTag = computed(() => queryValue('tag'))
const page = computed(() => {
  const value = Number(queryValue('page'))
  return Number.isInteger(value) && value > 0 ? value : 1
})

const keyword = ref(queryValue('q'))
watch(
  () => route.query.q,
  (value) => {
    const next = typeof value === 'string' ? value : ''
    if (next !== keyword.value) keyword.value = next
  },
)

function updateQuery(patch: Record<string, string>): void {
  const query: LocationQueryRaw = { ...route.query }
  for (const [key, value] of Object.entries(patch)) {
    if (value === '' || (key === 'page' && value === '1')) {
      delete query[key]
    } else {
      query[key] = value
    }
  }
  void router.replace({ query })
}

let timer: ReturnType<typeof setTimeout> | undefined
watch(keyword, (value) => {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    const trimmed = value.trim()
    if (trimmed !== queryValue('q')) updateQuery({ q: trimmed, page: '1' })
  }, 250)
})

onBeforeUnmount(() => window.clearTimeout(timer))

const filtered = computed(() => {
  const keywordLower = keyword.value.trim().toLowerCase()
  return posts.filter((post) => {
    if (selectedCategory.value && post.category !== selectedCategory.value) return false
    if (selectedTag.value && !post.tags.includes(selectedTag.value)) return false
    if (keywordLower) {
      const haystack = [post.title, post.description, post.category, ...post.tags]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(keywordLower)) return false
    }
    return true
  })
})

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filtered.value.length / siteConfig.postsPerPage)),
)
const currentPage = computed(() => Math.min(page.value, totalPages.value))
const pagePosts = computed(() => {
  const start = (currentPage.value - 1) * siteConfig.postsPerPage
  return filtered.value.slice(start, start + siteConfig.postsPerPage)
})

type PageItem = { key: string; value: number | null }

/** 页数较多时只展示首尾与当前页附近页码，其余用省略号折叠 */
const pageItems = computed<PageItem[]>(() => {
  const total = totalPages.value
  const current = currentPage.value
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => ({
      key: `page-${index + 1}`,
      value: index + 1,
    }))
  }

  const pageEntries: PageItem[] = []
  const pushPage = (value: number) => pageEntries.push({ key: `page-${value}`, value })
  pushPage(1)
  if (current > 3) pageEntries.push({ key: 'ellipsis-start', value: null })
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let value = start; value <= end; value++) pushPage(value)
  if (current < total - 2) pageEntries.push({ key: 'ellipsis-end', value: null })
  pushPage(total)
  return pageEntries
})

function selectPage(value: number | null): void {
  if (value !== null) goToPage(value)
}

const hasFilters = computed(
  () => selectedCategory.value !== '' || selectedTag.value !== '' || keyword.value.trim() !== '',
)

function clearFilters(): void {
  keyword.value = ''
  updateQuery({ category: '', tag: '', q: '', page: '1' })
}

function goToPage(target: number): void {
  if (target < 1 || target > totalPages.value || target === currentPage.value) return
  updateQuery({ page: String(target) })
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  listTop.value?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}
</script>

<template>
  <div class="container-page py-12 sm:py-16">
    <header class="max-w-2xl">
      <p class="eyebrow">Posts</p>
      <h1 class="page-title">文章</h1>
      <p class="mt-3 text-muted">按发布时间倒序排列，共 {{ posts.length }} 篇。</p>
    </header>

    <!-- 筛选 -->
    <section ref="listTop" class="mt-10 scroll-mt-24 space-y-5" aria-label="文章筛选">
      <div class="relative max-w-md">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle"
        />
        <input
          v-model="keyword"
          type="search"
          class="h-11 w-full rounded-full border border-line bg-surface pr-4 pl-10 text-sm outline-none transition-colors placeholder:text-subtle focus:border-line-strong [&::-webkit-search-cancel-button]:hidden"
          placeholder="搜索标题、摘要或标签…"
          aria-label="搜索文章"
        />
      </div>

      <div class="flex flex-wrap gap-2" role="group" aria-label="按分类筛选">
        <button
          type="button"
          class="tag-chip tag-chip--md"
          :class="{ 'is-active': selectedCategory === '' }"
          :aria-pressed="selectedCategory === ''"
          @click="updateQuery({ category: '', page: '1' })"
        >
          全部分类
        </button>
        <button
          v-for="category in categories"
          :key="category.name"
          type="button"
          class="tag-chip tag-chip--md"
          :class="{ 'is-active': selectedCategory === category.name }"
          :aria-pressed="selectedCategory === category.name"
          @click="updateQuery({ category: category.name, page: '1' })"
        >
          {{ category.name }}
          <span class="ml-1 font-mono text-[11px] opacity-60">{{ category.count }}</span>
        </button>
      </div>

      <div class="flex flex-wrap gap-2" role="group" aria-label="按标签筛选">
        <button
          type="button"
          class="tag-chip"
          :class="{ 'is-active': selectedTag === '' }"
          :aria-pressed="selectedTag === ''"
          @click="updateQuery({ tag: '', page: '1' })"
        >
          全部标签
        </button>
        <button
          v-for="tag in tags"
          :key="tag.name"
          type="button"
          class="tag-chip"
          :class="{ 'is-active': selectedTag === tag.name }"
          :aria-pressed="selectedTag === tag.name"
          @click="updateQuery({ tag: tag.name, page: '1' })"
        >
          # {{ tag.name }}
          <span class="ml-1 font-mono text-[11px] opacity-60">{{ tag.count }}</span>
        </button>
      </div>

      <div class="flex items-center justify-between gap-4 border-t border-line pt-4">
        <p class="text-sm text-muted" aria-live="polite">
          <template v-if="hasFilters">
            筛选出
            <strong class="font-mono font-medium text-fg">{{ filtered.length }}</strong> 篇文章
          </template>
          <template v-else>
            共 <strong class="font-mono font-medium text-fg">{{ posts.length }}</strong> 篇文章
          </template>
        </p>
        <button
          v-if="hasFilters"
          type="button"
          class="inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-accent"
          @click="clearFilters"
        >
          <X class="size-3.5" />
          清除筛选
        </button>
      </div>
    </section>

    <PostList :posts="pagePosts" class="mt-8">
      <template #empty-action>
        <button type="button" class="btn btn--secondary btn--sm" @click="clearFilters">
          清除筛选条件
        </button>
      </template>
    </PostList>

    <!-- 分页 -->
    <nav
      v-if="totalPages > 1"
      class="mt-12 flex items-center justify-center gap-1.5"
      aria-label="分页"
    >
      <button
        type="button"
        class="icon-btn disabled:pointer-events-none disabled:opacity-35"
        :disabled="currentPage <= 1"
        aria-label="上一页"
        @click="goToPage(currentPage - 1)"
      >
        <ChevronLeft class="size-4" />
      </button>

      <template v-for="item in pageItems" :key="item.key">
        <span
          v-if="item.value === null"
          class="grid size-9 place-items-center font-mono text-sm text-subtle"
          aria-hidden="true"
        >
          …
        </span>
        <button
          v-else
          type="button"
          class="grid size-9 place-items-center rounded-full font-mono text-sm text-muted transition-colors hover:bg-raised hover:text-fg"
          :class="{ 'bg-fg text-bg hover:bg-fg hover:text-bg': item.value === currentPage }"
          :aria-current="item.value === currentPage ? 'page' : undefined"
          :aria-label="`第 ${item.value} 页`"
          @click="selectPage(item.value)"
        >
          {{ item.value }}
        </button>
      </template>

      <button
        type="button"
        class="icon-btn disabled:pointer-events-none disabled:opacity-35"
        :disabled="currentPage >= totalPages"
        aria-label="下一页"
        @click="goToPage(currentPage + 1)"
      >
        <ChevronRight class="size-4" />
      </button>
    </nav>
  </div>
</template>
