<script setup lang="ts">
import { Github, Mail, Rss } from 'lucide-vue-next'
import { computed } from 'vue'
import { siteConfig } from '@/config/site'
import { withBase } from '@/utils/format'

const currentYear = new Date().getFullYear()
const copyright = computed(() =>
  currentYear > siteConfig.since ? `${siteConfig.since}–${currentYear}` : `${siteConfig.since}`,
)
</script>

<template>
  <footer class="mt-20 border-t border-line">
    <div class="container-page py-10">
      <div class="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-sm font-semibold">{{ siteConfig.name }}</p>
          <p class="mt-1 text-sm text-muted">{{ siteConfig.author.headline }}</p>
        </div>

        <ul class="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
          <li>
            <a
              :href="siteConfig.author.github"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
            >
              <Github class="size-4" />
              GitHub
            </a>
          </li>
          <li>
            <a
              :href="`mailto:${siteConfig.author.email}`"
              class="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
            >
              <Mail class="size-4" />
              Email
            </a>
          </li>
          <li>
            <a
              :href="withBase('/rss.xml')"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 transition-colors hover:text-fg"
            >
              <Rss class="size-4" />
              RSS
            </a>
          </li>
        </ul>
      </div>

      <div
        class="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-6 text-xs text-subtle"
      >
        <span>© {{ copyright }} {{ siteConfig.name }}. All rights reserved.</span>
        <span v-if="siteConfig.icp">{{ siteConfig.icp }}</span>
      </div>
    </div>
  </footer>
</template>
