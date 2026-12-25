import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'
import { blogContent } from './plugins/blog-content.ts'
import { fontPreload } from './plugins/font-preload.ts'
import { giscusThemeCors } from './plugins/giscus-theme-cors.ts'
import { preview404 } from './plugins/preview-404.ts'

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    // 默认部署在 GitHub Pages 项目站点 /vue_blog/ 子路径下；
    // 根路径部署（如 Vercel）时设置环境变量 VITE_BASE=/ 覆盖。
    base: env.VITE_BASE || '/vue_blog/',

    plugins: [blogContent(), vue(), tailwindcss(), fontPreload(), giscusThemeCors(), preview404()],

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
  }
})
