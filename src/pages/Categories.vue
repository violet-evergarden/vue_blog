<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EmptyState from '@/components/common/EmptyState.vue'
import PostList from '@/components/post/PostList.vue'
import { useSeo } from '@/composables/useSeo'
import { categories, posts } from '@/utils/posts'

useSeo({
  title: '分类',
  description: `全部文章分类，共 ${categories.length} 个分类、${posts.length} 篇文章。`,
  path: '/categories',
})

const route = useRoute()
const router = useRouter()

/** 选中的分类保存在 URL 查询参数中，刷新或分享后仍然有效 */
const selected = computed(() =>
  typeof route.query.category === 'string' ? route.query.category : '',
)
const selectedCategory = computed(() =>
  categories.find((category) => category.name === selected.value),
)

function toggle(name: string): void {
  void router.replace({ query: selected.value === name ? {} : { category: name } })
}
</script>

<template>
  <div class="container-page py-12 sm:py-16">
    <header class="max-w-2xl">
      <p class="eyebrow">Categories</p>
      <h1 class="page-title">分类</h1>
      <p class="mt-3 text-muted">共 {{ categories.length }} 个分类，{{ posts.length }} 篇文章。</p>
    </header>

    <div class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <button
        v-for="category in categories"
        :key="category.name"
        type="button"
        class="card p-5 text-left transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-line-strong"
        :class="{ 'border-accent/40 ring-1 ring-accent/20': category.name === selected }"
        :aria-pressed="category.name === selected"
        @click="toggle(category.name)"
      >
        <span class="flex items-baseline justify-between gap-4">
          <span class="text-lg font-semibold">{{ category.name }}</span>
          <span class="font-mono text-sm text-subtle">{{ category.count }} 篇</span>
        </span>
        <span class="mt-4 block space-y-2 text-sm text-muted">
          <span v-for="post in category.posts.slice(0, 3)" :key="post.slug" class="block truncate">
            {{ post.title }}
          </span>
        </span>
      </button>
    </div>

    <section v-if="selectedCategory" class="mt-14">
      <div class="section-head">
        <div>
          <p class="eyebrow">Category</p>
          <h2 class="section-title">
            {{ selectedCategory.name }}
            <span class="ml-2 font-mono text-base font-normal text-subtle">
              {{ selectedCategory.count }}
            </span>
          </h2>
        </div>
        <button type="button" class="section-more" @click="router.replace({ query: {} })">
          收起
        </button>
      </div>
      <PostList :posts="selectedCategory.posts" class="mt-8" />
    </section>

    <EmptyState
      v-else-if="selected"
      class="mt-14"
      title="分类不存在"
      :description="`没有找到「${selected}」分类对应的文章。`"
    >
      <button
        type="button"
        class="btn btn--secondary btn--sm"
        @click="router.replace({ query: {} })"
      >
        查看全部分类
      </button>
    </EmptyState>
  </div>
</template>
