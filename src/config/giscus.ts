/**
 * Giscus 评论系统配置。
 *
 * 四项配置来自环境变量（Vite 只把 VITE_ 前缀的变量暴露给客户端）：
 * 本地写在 .env（已被 .gitignore 忽略），线上通过 GitHub Actions Variables 注入。
 * 可在 https://giscus.app/zh-CN 选择仓库与 Discussion 分类后获取。
 * 任一项为空时不会加载 Giscus，页面会显示配置提示。
 */
export interface GiscusConfig {
  /** GitHub 仓库，格式 owner/repo */
  repo: string
  /** 仓库 ID（data-repo-id） */
  repoId: string
  /** Discussion 分类名称（data-category） */
  category: string
  /** Discussion 分类 ID（data-category-id） */
  categoryId: string
}

function readEnv(value: string | undefined): string {
  return value?.trim() ?? ''
}

export const giscusConfig: GiscusConfig = {
  repo: readEnv(import.meta.env.VITE_GISCUS_REPO),
  repoId: readEnv(import.meta.env.VITE_GISCUS_REPO_ID),
  category: readEnv(import.meta.env.VITE_GISCUS_CATEGORY),
  categoryId: readEnv(import.meta.env.VITE_GISCUS_CATEGORY_ID),
}

export interface GiscusConfigField {
  key: keyof GiscusConfig
  env: string
  label: string
}

export const giscusConfigFields: GiscusConfigField[] = [
  { key: 'repo', env: 'VITE_GISCUS_REPO', label: '仓库（owner/repo）' },
  { key: 'repoId', env: 'VITE_GISCUS_REPO_ID', label: '仓库 ID' },
  { key: 'category', env: 'VITE_GISCUS_CATEGORY', label: 'Discussion 分类名称' },
  { key: 'categoryId', env: 'VITE_GISCUS_CATEGORY_ID', label: 'Discussion 分类 ID' },
]

export const missingGiscusFields = giscusConfigFields.filter(
  (field) => giscusConfig[field.key] === '',
)

export const isGiscusConfigured = missingGiscusFields.length === 0

/** Giscus 内置主题中与站点浅色 / 深色模式对应的主题 */
export function giscusTheme(isDark: boolean): 'dark' | 'light' {
  return isDark ? 'dark' : 'light'
}
