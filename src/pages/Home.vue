<script setup lang="ts">
import { ArrowRight, Github, MapPin, Rss } from 'lucide-vue-next'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import BaseButton from '@/components/common/BaseButton.vue'
import TagList from '@/components/common/TagList.vue'
import PostCard from '@/components/post/PostCard.vue'
import PostList from '@/components/post/PostList.vue'
import { useSeo } from '@/composables/useSeo'
import { siteConfig } from '@/config/site'
import { withBase } from '@/utils/format'
import { categories, getFeaturedPosts, posts, tags } from '@/utils/posts'
import { buildHomeJsonLd } from '@/utils/structured-data'

useSeo({
  title: siteConfig.title,
  description: siteConfig.description,
  path: '/',
  jsonLd: buildHomeJsonLd(),
})

const featured = computed(() => getFeaturedPosts().slice(0, 3))

/** 最新文章优先展示非精选文章，避免与上方精选区域重复 */
const latest = computed(() => {
  const rest = posts.filter((post) => !post.featured)
  return (rest.length >= 4 ? rest : posts).slice(0, 5)
})

const tagNames = computed(() => tags.map((tag) => tag.name))
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="relative overflow-hidden border-b border-line">
      <div class="hero-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />

      <div class="container-page relative py-14 sm:py-20 lg:py-24">
        <div class="grid items-center gap-12 lg:grid-cols-12">
          <div class="lg:col-span-7">
            <p class="eyebrow">Personal Blog · Since {{ siteConfig.since }}</p>
            <h1
              class="mt-5 text-4xl leading-[1.14] font-semibold tracking-tight sm:text-5xl lg:text-[3.5rem]"
            >
              {{ siteConfig.author.headline }}
            </h1>
            <p class="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              {{ siteConfig.author.bio }}
            </p>

            <ul
              class="mt-6 flex max-w-xl flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted"
              aria-label="技术方向"
            >
              <li
                v-for="item in siteConfig.author.focus"
                :key="item"
                class="inline-flex items-center gap-2"
              >
                <span class="size-1 rounded-full bg-accent" aria-hidden="true" />
                {{ item }}
              </li>
            </ul>

            <div class="mt-8 flex flex-wrap items-center gap-3">
              <BaseButton to="/posts" size="lg">
                浏览文章
                <ArrowRight class="size-4" />
              </BaseButton>
              <BaseButton :href="siteConfig.author.github" variant="secondary" size="lg">
                <Github class="size-4" />
                GitHub
              </BaseButton>
              <RouterLink
                to="/about"
                class="inline-flex items-center gap-1 px-2 text-sm text-muted transition-colors hover:text-fg"
              >
                关于我
                <ArrowRight class="size-3.5" />
              </RouterLink>
            </div>
          </div>

          <div class="lg:col-span-5 lg:justify-self-end">
            <div class="card w-full max-w-sm p-6">
              <div class="flex items-center gap-4">
                <img
                  :src="siteConfig.author.avatar"
                  :alt="siteConfig.author.name"
                  width="72"
                  height="72"
                  class="size-18 rounded-full border border-line object-cover"
                  fetchpriority="high"
                  decoding="async"
                />
                <div class="min-w-0">
                  <p class="text-lg font-semibold">{{ siteConfig.author.name }}</p>
                  <p class="mt-0.5 text-sm text-muted">{{ siteConfig.author.role }}</p>
                  <p class="mt-1 inline-flex items-center gap-1 text-xs text-subtle">
                    <MapPin class="size-3" />
                    {{ siteConfig.author.location }}
                  </p>
                </div>
              </div>

              <div
                class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-sm"
              >
                <a
                  :href="siteConfig.author.github"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-fg"
                >
                  <Github class="size-4" />
                  GitHub
                </a>
                <RouterLink
                  to="/projects"
                  class="inline-flex items-center gap-1 text-muted transition-colors hover:text-fg"
                >
                  项目
                  <ArrowRight class="size-3.5" />
                </RouterLink>
                <a
                  :href="withBase('/rss.xml')"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-fg"
                >
                  <Rss class="size-4" />
                  RSS
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 精选文章 -->
    <section v-if="featured.length > 0" class="container-page pt-16 sm:pt-20">
      <div class="section-head">
        <div>
          <p class="eyebrow">01 / Featured</p>
          <h2 class="section-title">精选文章</h2>
        </div>
        <RouterLink to="/posts" class="section-more">
          全部文章
          <ArrowRight class="size-4" />
        </RouterLink>
      </div>

      <div class="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <PostCard v-for="post in featured" :key="post.slug" :post="post" />
      </div>
    </section>

    <!-- 最新文章 + 分类 / 标签 -->
    <section class="container-page pt-16 sm:pt-20">
      <div class="grid gap-12 lg:grid-cols-12">
        <div class="lg:col-span-8">
          <div class="section-head">
            <div>
              <p class="eyebrow">02 / Latest</p>
              <h2 class="section-title">最新文章</h2>
            </div>
            <RouterLink to="/posts" class="section-more">
              查看更多
              <ArrowRight class="size-4" />
            </RouterLink>
          </div>

          <PostList :posts="latest" variant="row" class="mt-6 sm:mt-7" />
        </div>

        <aside class="space-y-10 lg:col-span-4">
          <div>
            <p class="eyebrow">分类</p>
            <ul class="mt-4 divide-y divide-line border-y border-line">
              <li v-for="category in categories" :key="category.name">
                <RouterLink
                  :to="{ path: '/posts', query: { category: category.name } }"
                  class="flex items-center justify-between py-3 text-sm transition-colors hover:text-accent"
                >
                  <span>{{ category.name }}</span>
                  <span class="font-mono text-xs text-subtle">{{ category.count }}</span>
                </RouterLink>
              </li>
            </ul>
          </div>

          <div>
            <p class="eyebrow">标签</p>
            <TagList :tags="tagNames" class="mt-4" />
          </div>

          <div class="card p-5">
            <p class="text-sm font-medium">订阅更新</p>
            <p class="mt-1.5 text-sm leading-relaxed text-muted">
              通过 RSS 阅读器订阅，第一时间获取新文章。
            </p>
            <BaseButton :href="withBase('/rss.xml')" variant="secondary" size="sm" class="mt-4">
              <Rss class="size-3.5" />
              RSS 订阅
            </BaseButton>
          </div>
        </aside>
      </div>
    </section>
  </div>
</template>
