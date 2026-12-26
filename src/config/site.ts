/**
 * 站点全局配置。
 *
 * 个人信息、导航、社交链接只需要在这里修改一次，
 * 页面与 SEO 文件都会自动使用最新配置。
 */
export const siteConfig = {
  /** 站点名称，用于导航栏、标题后缀 */
  name: 'BLOG',
  /** 首页标题（完整标题，不再追加站点名） */
  title: '记录技术、创造与思考',
  /** 站点简介，用于首页 SEO description */
  description: '分享技术实践、独立开发、AI、编程以及日常思考。',
  /** 站点正式域名，由环境变量 VITE_SITE_URL 提供 */
  url: (import.meta.env.VITE_SITE_URL || 'https://example.com').replace(/\/+$/, ''),
  language: 'zh-CN',
  /** 默认社交分享图（1200×630 PNG）；文章没有位图分享图时使用 */
  shareImage: '/images/og-cover.png',

  author: {
    name: 'Jax',
    /** 身份定位，用于首页个人卡片与关于页 */
    role: '前端工程师 · 独立开发者',
    /** 头像图片（放在 public 目录下；带上部署前缀，适配 GitHub Pages 子路径） */
    avatar: `${import.meta.env.BASE_URL}images/avatar.svg`,
    /** 首页 Hero 主标题 */
    headline: '记录技术、创造与思考',
    /** 首页 Hero 简介 */
    bio: '分享技术实践、独立开发、AI、编程以及日常思考。',
    /** 技术方向，用于首页 Hero 展示 */
    focus: ['前端工程', '静态站点', '独立开发', 'AI 应用'],
    location: '中国',
    github: 'https://github.com/violet-evergarden',
    email: 'hello@example.com',
  },

  /** 顶部导航 */
  nav: [
    { label: '首页', to: '/' },
    { label: '文章', to: '/posts' },
    { label: '分类', to: '/categories' },
    { label: '标签', to: '/tags' },
    { label: '项目', to: '/projects' },
    { label: '关于', to: '/about' },
  ],

  /** ICP 备案号（可选），例如 "京ICP备12345678号-1"；留空则不显示 */
  icp: '',

  /** 版权起始年份 */
  since: 2026,

  /** 文章列表每页显示的文章数 */
  postsPerPage: 6,
} as const
