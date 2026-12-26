<script setup lang="ts">
import { ArrowLeft, Check, ChevronDown, Link2 } from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/common/BaseButton.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import TagList from '@/components/common/TagList.vue'
import GiscusComments from '@/components/comments/GiscusComments.vue'
import ImagePreview from '@/components/post/ImagePreview.vue'
import PostContent from '@/components/post/PostContent.vue'
import PostCover from '@/components/post/PostCover.vue'
import PostMeta from '@/components/post/PostMeta.vue'
import PostNav from '@/components/post/PostNav.vue'
import PostSummary from '@/components/post/PostSummary.vue'
import PostTOC from '@/components/post/PostTOC.vue'
import RelatedPosts from '@/components/post/RelatedPosts.vue'
import { scrollToHeading, useScrollY } from '@/composables/useScroll'
import { useSeo } from '@/composables/useSeo'
import { useTocActive } from '@/composables/useTocActive'
import type { PostContent as PostContentData } from '@/types/post'
import { getShareImage, postPath } from '@/utils/format'
import {
  getAdjacentPosts,
  getLoadedPostContent,
  getPostBySlug,
  getRelatedPosts,
} from '@/utils/posts'
import { buildPostJsonLd } from '@/utils/structured-data'

const props = defineProps<{ slug: string }>()

const route = useRoute()
const router = useRouter()

// 路由守卫已经加载过正文，这里可以同步读取
const post = getPostBySlug(props.slug)
const content = ref<PostContentData | null>(getLoadedPostContent(props.slug))

if (post) {
  useSeo({
    title: post.title,
    description: post.description,
    path: postPath(post.slug),
    type: 'article',
    image: getShareImage(post),
    publishedTime: post.date,
    modifiedTime: post.updated ?? post.date,
    jsonLd: buildPostJsonLd(post),
  })
} else {
  useSeo({
    title: '文章不存在',
    description: '你访问的文章不存在或尚未发布。',
    path: route.path,
    noindex: true,
  })
}

const toc = computed(() => content.value?.toc ?? [])
const activeId = useTocActive(toc)
const related = computed(() => (post ? getRelatedPosts(post) : []))
const adjacent = computed(() => (post ? getAdjacentPosts(post.slug) : {}))

const isTocOpen = ref(false)
const preview = ref<{ src: string; alt: string } | null>(null)
const copied = ref(false)

/** 阅读进度：已滚动距离占全文可滚动高度的比例 */
const scrollY = useScrollY()
const progress = ref(0)

function updateProgress(): void {
  const max = document.documentElement.scrollHeight - window.innerHeight
  progress.value = max > 0 ? Math.min(1, Math.max(0, scrollY.value / max)) : 0
}

watch(scrollY, updateProgress)
onMounted(updateProgress)

function navigateToHeading(id: string): void {
  isTocOpen.value = false
  // 已经在该锚点时路由不会重复导航，手动滚动即可
  // 路由会对 hash 做编码，因此比较前先解码
  if (decodeURIComponent(route.hash.slice(1)) === id) {
    scrollToHeading(id)
  } else {
    // 传入原始 id，由路由负责编码（手动编码会导致 hash 被双重编码）
    void router.push({ hash: `#${id}` })
  }
}

async function copyLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    window.setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    // 浏览器不支持或未授权时忽略
  }
}
</script>

<template>
  <div>
    <article v-if="post && content">
      <div
        class="reading-progress"
        :style="{ transform: `scaleX(${progress})` }"
        aria-hidden="true"
      />

      <!--
        文章头部、正文与目录共用同一套网格：
        主内容列固定为 50rem（封面上限不变），宽屏时右侧追加 15rem 目录列。
        这样标题、封面、正文以及正文内的所有元素都使用同一个左对齐基准。
      -->
      <div class="container-page pt-10 sm:pt-14">
        <div
          class="mx-auto grid max-w-[var(--reading-width)] gap-x-12"
          :class="
            toc.length > 0
              ? 'xl:max-w-[var(--reading-width-with-toc)] xl:grid-cols-[minmax(0,var(--reading-width))_15rem]'
              : ''
          "
        >
          <header class="min-w-0 pb-10 sm:pb-12">
            <RouterLink
              to="/posts"
              class="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
            >
              <ArrowLeft class="size-4" />
              返回文章列表
            </RouterLink>

            <PostMeta :post="post" show-category show-updated class="mt-8" />

            <h1
              class="mt-4 text-[1.75rem] leading-[1.25] font-semibold tracking-tight sm:text-[2.375rem]"
            >
              {{ post.title }}
            </h1>
            <p class="mt-3.5 text-base leading-[1.8] text-muted sm:text-[1.0625rem]">
              {{ post.description }}
            </p>

            <TagList :tags="post.tags" class="mt-5" />

            <div v-if="post.cover" class="mt-6 sm:mt-7">
              <PostCover :post="post" eager rounded />
            </div>
          </header>

          <!-- 正文 + 窄屏目录；宽屏时固定在主内容列 -->
          <div class="min-w-0 xl:col-start-1">
            <!-- 窄屏目录：折叠面板 -->
            <div
              v-if="toc.length > 0"
              class="mb-8 rounded-2xl border border-line bg-surface xl:hidden"
            >
              <button
                type="button"
                class="flex w-full items-center justify-between px-5 py-3.5 text-sm font-medium"
                :aria-expanded="isTocOpen"
                aria-controls="mobile-toc"
                @click="isTocOpen = !isTocOpen"
              >
                <span>目录（{{ toc.length }}）</span>
                <ChevronDown
                  class="size-4 text-subtle transition-transform duration-200"
                  :class="{ 'rotate-180': isTocOpen }"
                />
              </button>
              <div v-if="isTocOpen" id="mobile-toc" class="border-t border-line px-5 py-4">
                <PostTOC :items="toc" :active-id="activeId" @navigate="navigateToHeading" />
              </div>
            </div>

            <PostContent :html="content.html" @preview="preview = $event" />

            <PostSummary :post="post" />

            <footer
              class="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6"
            >
              <TagList :tags="post.tags" />

              <button
                type="button"
                class="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
                @click="copyLink"
              >
                <Check v-if="copied" class="size-4 text-accent" />
                <Link2 v-else class="size-4" />
                {{ copied ? '链接已复制' : '复制链接' }}
              </button>
            </footer>

            <PostNav :previous="adjacent.previous" :next="adjacent.next" class="mt-10" />

            <div class="mt-10">
              <BaseButton to="/posts" variant="secondary" size="sm">
                <ArrowLeft class="size-4" />
                返回文章列表
              </BaseButton>
            </div>

            <GiscusComments :key="post.slug" />
          </div>

          <!-- 宽屏目录：吸顶侧栏，从正文顶部开始，与正文保持 3rem 间距 -->
          <aside v-if="toc.length > 0" class="hidden xl:col-start-2 xl:row-start-2 xl:block">
            <div class="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2">
              <PostTOC :items="toc" :active-id="activeId" @navigate="navigateToHeading" />
            </div>
          </aside>
        </div>
      </div>

      <!-- 相关文章 -->
      <section v-if="related.length > 0" class="container-page mt-20">
        <div class="section-head">
          <div>
            <p class="eyebrow">Related</p>
            <h2 class="section-title">相关文章</h2>
          </div>
        </div>
        <RelatedPosts :posts="related" class="mt-8" />
      </section>

      <ImagePreview :src="preview?.src ?? null" :alt="preview?.alt" @close="preview = null" />
    </article>

    <div v-else class="container-page py-20">
      <EmptyState title="文章不存在" description="你访问的文章不存在或尚未发布。">
        <BaseButton to="/posts" variant="secondary" size="sm">返回文章列表</BaseButton>
      </EmptyState>
    </div>
  </div>
</template>
