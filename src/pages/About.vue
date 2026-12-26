<!-- 关于页面正文来自 src/content/about.md，在构建期渲染为 HTML -->
<!-- eslint-disable vue/no-v-html -->
<script setup lang="ts">
import { ArrowUpRight, Github, Mail, MapPin, Rss } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import about from '@/content/about.md'
import { useSeo } from '@/composables/useSeo'
import { siteConfig } from '@/config/site'
import { withBase } from '@/utils/format'

useSeo({
  title: about.meta.title,
  description: about.meta.description || siteConfig.author.bio,
  path: '/about',
})
</script>

<template>
  <div class="container-page py-12 sm:py-16">
    <div class="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
      <aside class="lg:sticky lg:top-24 lg:self-start">
        <div class="card p-6">
          <img
            :src="siteConfig.author.avatar"
            :alt="siteConfig.author.name"
            width="88"
            height="88"
            class="size-22 rounded-full border border-line object-cover"
            decoding="async"
          />
          <p class="mt-4 text-lg font-semibold">{{ siteConfig.author.name }}</p>
          <p class="mt-1 inline-flex items-center gap-1 text-xs text-subtle">
            <MapPin class="size-3" />
            {{ siteConfig.author.location }}
          </p>

          <ul class="mt-5 space-y-2.5 border-t border-line pt-5 text-sm text-muted">
            <li>
              <RouterLink
                to="/projects"
                class="inline-flex items-center gap-2 transition-colors hover:text-fg"
              >
                <ArrowUpRight class="size-4" />
                项目
              </RouterLink>
            </li>
            <li>
              <a
                :href="siteConfig.author.github"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 transition-colors hover:text-fg"
              >
                <Github class="size-4" />
                GitHub
              </a>
            </li>
            <li>
              <a
                :href="`mailto:${siteConfig.author.email}`"
                class="inline-flex items-center gap-2 transition-colors hover:text-fg"
              >
                <Mail class="size-4" />
                {{ siteConfig.author.email }}
              </a>
            </li>
            <li>
              <a
                :href="withBase('/rss.xml')"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 transition-colors hover:text-fg"
              >
                <Rss class="size-4" />
                RSS 订阅
              </a>
            </li>
          </ul>
        </div>
      </aside>

      <div class="min-w-0">
        <p class="eyebrow">About</p>
        <h1 class="page-title">{{ about.meta.title }}</h1>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="prose mt-8" v-html="about.html" />
      </div>
    </div>
  </div>
</template>
