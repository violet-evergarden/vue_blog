import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { blogContent } from './plugins/blog-content.ts'
import { fontPreload } from './plugins/font-preload.ts'
import { preview404 } from './plugins/preview-404.ts'

export default defineConfig(({ isSsrBuild }) => ({
  // GitHub Pages 项目站点部署在 /vue_blog/ 子路径下。
  // 如果改为根域名部署（例如 Vercel），把这里改回 '/' 即可。
  base: '/vue_blog/',

  plugins: [blogContent(), vue(), tailwindcss(), fontPreload(), preview404()],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  build: {
    // 单个 chunk 超过该体积时给出警告提示
    chunkSizeWarningLimit: 600,
    rollupOptions: isSsrBuild
      ? // 预渲染只需要一个 SSR 入口文件，避免在 Node.js 中解析动态导入的分包
        { output: { codeSplitting: false } }
      : undefined,
  },
}))
