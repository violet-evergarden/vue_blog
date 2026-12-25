/**
 * 结构化数据（JSON-LD），帮助搜索引擎理解页面内容。
 */
import { siteConfig } from '@/config/site'
import type { PostMeta } from '@/types/post'
import { absoluteUrl, getShareImage, postPath } from './format'

type JsonLd = Record<string, unknown>

/** 首页：网站 + 作者 */
export function buildHomeJsonLd(): JsonLd[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteConfig.title,
      description: siteConfig.description,
      url: `${siteConfig.url}/`,
      inLanguage: siteConfig.language,
      author: {
        '@type': 'Person',
        name: siteConfig.author.name,
        url: `${siteConfig.url}/about`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: siteConfig.author.name,
      description: siteConfig.author.bio,
      image: absoluteUrl(siteConfig.author.avatar),
      url: `${siteConfig.url}/about`,
      sameAs: [siteConfig.author.github],
    },
  ]
}

/** 文章详情页：BlogPosting + 面包屑 */
export function buildPostJsonLd(post: PostMeta): JsonLd[] {
  const url = absoluteUrl(postPath(post.slug))
  const shareImage = getShareImage(post) ?? siteConfig.shareImage

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.updated ?? post.date,
      inLanguage: siteConfig.language,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      url,
      image: absoluteUrl(shareImage),
      keywords: post.tags.join(', '),
      articleSection: post.category,
      author: {
        '@type': 'Person',
        name: siteConfig.author.name,
        url: `${siteConfig.url}/about`,
      },
      publisher: {
        '@type': 'Person',
        name: siteConfig.author.name,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: `${siteConfig.url}/` },
        { '@type': 'ListItem', position: 2, name: '文章', item: `${siteConfig.url}/posts` },
        { '@type': 'ListItem', position: 3, name: post.title, item: url },
      ],
    },
  ]
}
