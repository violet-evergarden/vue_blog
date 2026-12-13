<!-- to 与 href 互斥，默认值设为 undefined 反而会掩盖误用，因此不提供默认值 -->
<!-- eslint-disable vue/require-default-prop -->
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

const props = withDefaults(
  defineProps<{
    /** 站内跳转（渲染为 RouterLink） */
    to?: RouteLocationRaw
    /** 外部链接或 mailto（渲染为 a） */
    href?: string
    variant?: 'primary' | 'secondary' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    type?: 'button' | 'submit' | 'reset'
  }>(),
  { variant: 'primary', size: 'md', type: 'button' },
)

const component = computed(() => (props.to ? RouterLink : props.href ? 'a' : 'button'))
const isExternal = computed(() => props.href !== undefined && /^https?:\/\//i.test(props.href))
</script>

<template>
  <component
    :is="component"
    :to="to"
    :href="href"
    :type="to || href ? undefined : type"
    :target="isExternal ? '_blank' : undefined"
    :rel="isExternal ? 'noopener noreferrer' : undefined"
    class="btn"
    :class="[`btn--${variant}`, `btn--${size}`]"
  >
    <slot />
  </component>
</template>
