<script setup lang="ts">
import { ArrowUpRight, Github } from 'lucide-vue-next'
import BaseButton from '@/components/common/BaseButton.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { useSeo } from '@/composables/useSeo'
import { projectStatusLabels, projects } from '@/config/projects'
import { withBase } from '@/utils/format'

useSeo({
  title: '项目',
  description: `公开项目与作品：${projects.map((project) => project.name).join('、')}。`,
  path: '/projects',
})
</script>

<template>
  <div class="container-page py-12 sm:py-16">
    <header class="max-w-2xl">
      <p class="eyebrow">Projects</p>
      <h1 class="page-title">项目</h1>
      <p class="mt-3 text-muted">正在维护和曾经完成的项目，记录真实的实践与取舍。</p>
    </header>

    <div v-if="projects.length > 0" class="mt-10 space-y-14">
      <article
        v-for="project in projects"
        :key="project.name"
        class="grid gap-8 lg:grid-cols-12 lg:items-center"
      >
        <div v-if="project.cover" class="lg:col-span-6">
          <div class="overflow-hidden rounded-2xl border border-line bg-raised">
            <img
              :src="withBase(project.cover)"
              :alt="`${project.name} 项目截图`"
              :width="project.coverWidth ?? 1200"
              :height="project.coverHeight ?? 750"
              loading="lazy"
              decoding="async"
              class="aspect-[16/10] w-full object-cover"
            />
          </div>
        </div>

        <div class="min-w-0" :class="project.cover ? 'lg:col-span-6' : 'lg:col-span-12'">
          <div
            class="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-[0.18em] text-subtle uppercase"
          >
            <span class="inline-flex items-center gap-1.5 text-fg">
              <span class="size-1.5 rounded-full bg-accent" aria-hidden="true" />
              {{ projectStatusLabels[project.status] }}
            </span>
            <template v-if="project.year">
              <span aria-hidden="true">/</span>
              <span>{{ project.year }}</span>
            </template>
          </div>

          <h2 class="mt-3 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
            {{ project.name }}
          </h2>
          <p class="mt-2 text-muted">{{ project.tagline }}</p>
          <p class="mt-4 leading-relaxed text-muted">{{ project.description }}</p>

          <ul class="mt-5 flex flex-wrap gap-2" aria-label="技术栈">
            <li v-for="tech in project.tech" :key="tech" class="tag-chip">{{ tech }}</li>
          </ul>

          <div class="mt-6 flex flex-wrap items-center gap-3">
            <BaseButton
              v-for="link in project.links"
              :key="link.href"
              :href="link.href"
              :variant="link.kind === 'demo' ? 'primary' : 'secondary'"
              size="sm"
            >
              <Github v-if="link.kind === 'github'" class="size-3.5" />
              {{ link.label }}
              <ArrowUpRight class="size-3.5" />
            </BaseButton>
          </div>
        </div>
      </article>
    </div>

    <EmptyState v-else class="mt-10" title="暂无项目" description="项目内容整理中。" />
  </div>
</template>
