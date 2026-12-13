import { createPinia } from 'pinia'
import { createApp, createSSRApp } from 'vue'
import App from './App.vue'
import { createAppRouter } from './router'
import './assets/styles/main.css'

const container = document.getElementById('app')
const hasPrerenderedContent = container !== null && container.hasChildNodes()

// 正式构建的 HTML 已经包含预渲染内容：用 createSSRApp 以水合方式接管，避免重新渲染。
// 开发环境没有预渲染内容（容器为空）：用普通的 createApp 完整挂载。
const app = hasPrerenderedContent ? createSSRApp(App) : createApp(App)
const router = createAppRouter()

app.use(createPinia())
app.use(router)

// 首次导航需要加载页面组件与文章正文。必须等它完成后再挂载，
// 否则水合时 RouterView 还是空的，会与预渲染的 HTML 不一致。
void router.isReady().then(() => {
  app.mount('#app')
})
