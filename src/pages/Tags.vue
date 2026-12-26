<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EmptyState from '@/components/common/EmptyState.vue'
import PostList from '@/components/post/PostList.vue'
import { useSeo } from '@/composables/useSeo'
import { getPostsByTag, posts, tags } from '@/utils/posts'

useSeo({
  title: '标签',
  description: `全部文章标签，共 ${tags.length} 个标签、${posts.length} 篇文章。`,
  path: '/tags',
})

const route = useRoute()
const router = useRouter()

const selected = computed(() => (typeof route.query.tag === 'string' ? route.query.tag : ''))
const selectedTag = computed(() => tags.find((tag) => tag.name === selected.value))
const selectedPosts = computed(() => (selected.value ? getPostsByTag(selected.value) : []))

/** 文章数量越多的标签字号越大 */
function tagSize(count: number): string {
  return `${(0.82 + Math.min(count, 6) * 0.05).toFixed(2)}rem`
}

function toggle(name: string): void {
  void router.replace({ query: selected.value === name ? {} : { tag: name } })
}
</script>

<template>
  <div class="container-page py-12 sm:py-16">
    <header class="max-w-2xl">
      <p class="eyebrow">Tags</p>
      <h1 class="page-title">标签</h1>
      <p class="mt-3 text-muted">共 {{ tags.length }} 个标签，点击标签查看对应的文章。</p>
    </header>

    <div class="mt-10 flex flex-wrap items-baseline gap-2.5" role="group" aria-label="标签云">
      <button
        v-for="tag in tags"
        :key="tag.name"
        type="button"
        class="tag-chip tag-chip--md gap-1.5"
        :class="{ 'is-active': tag.name === selected }"
        :aria-pressed="tag.name === selected"
        @click="toggle(tag.name)"
      >
        <span :style="{ fontSize: tagSize(tag.count) }"># {{ tag.name }}</span>
        <span class="font-mono text-[11px] opacity-60">{{ tag.count }}</span>
      </button>
    </div>

    <section v-if="selectedTag" class="mt-14">
      <div class="section-head">
        <div>
          <p class="eyebrow">Tag</p>
          <h2 class="section-title">
            # {{ selectedTag.name }}
            <span class="ml-2 font-mono text-base font-normal text-subtle">
              {{ selectedTag.count }}
            </span>
          </h2>
        </div>
        <button type="button" class="section-more" @click="router.replace({ query: {} })">
          收起
        </button>
      </div>
      <PostList :posts="selectedPosts" class="mt-8" />
    </section>

    <EmptyState
      v-else-if="selected"
      class="mt-14"
      title="标签不存在"
      :description="`没有找到 # ${selected} 标签对应的文章。`"
    >
      <button
        type="button"
        class="btn btn--secondary btn--sm"
        @click="router.replace({ query: {} })"
      >
        查看全部标签
      </button>
    </EmptyState>
  </div>
</template>
