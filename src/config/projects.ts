/**
 * 项目数据。
 *
 * 仅维护真实项目；新增项目时补充截图（public/images/projects/）与链接。
 */
export type ProjectStatus = 'active' | 'maintained' | 'archived'

export interface ProjectLink {
  label: string
  href: string
  kind: 'github' | 'demo'
}

export interface Project {
  name: string
  tagline: string
  description: string
  cover?: string
  coverWidth?: number
  coverHeight?: number
  tech: string[]
  links: ProjectLink[]
  status: ProjectStatus
  year?: string
}

export const projectStatusLabels: Record<ProjectStatus, string> = {
  active: '持续维护',
  maintained: '稳定运行',
  archived: '已归档',
}

export const projects: Project[] = [
  {
    name: '个人博客 vue_blog',
    tagline: '纯静态、无后端的个人技术博客',
    description:
      '基于 Vue 3、TypeScript、Vite 与 Tailwind CSS 的静态博客。Markdown 文章在构建期完成渲染，支持全文搜索、文章目录、深色模式、Giscus 评论与 RSS 订阅，通过 GitHub Actions 部署到 GitHub Pages。',
    cover: '/images/projects/vue-blog.png',
    coverWidth: 1200,
    coverHeight: 750,
    tech: ['Vue 3', 'TypeScript', 'Vite', 'Tailwind CSS', 'Giscus', 'GitHub Pages'],
    links: [
      { label: 'GitHub', href: 'https://github.com/violet-evergarden/vue_blog', kind: 'github' },
      { label: '在线演示', href: 'https://violet-evergarden.github.io/vue_blog/', kind: 'demo' },
    ],
    status: 'active',
    year: '2026',
  },
]
