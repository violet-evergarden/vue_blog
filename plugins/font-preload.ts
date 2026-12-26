/**
 * Vite 插件：为构建产物中的字体文件注入 preload 链接。
 *
 * 字体通过 CSS 引用，浏览器要等到样式解析后才会开始下载；
 * 提前 preload 可以减少首屏字体闪烁（FOUT），改善 LCP。
 */
import type { Plugin } from 'vite'

export function fontPreload(): Plugin {
  let base = '/'

  return {
    name: 'font-preload',
    apply: 'build',
    enforce: 'post',

    configResolved(config) {
      base = config.base
    },

    generateBundle(_options, bundle) {
      // 只预加载首屏正文使用的无衬线字体；等宽字体由 font-display: swap 按需加载，
      // 避免两个字体文件在首屏竞争带宽影响 LCP。
      const fonts = Object.keys(bundle).filter(
        (fileName) => fileName.endsWith('.woff2') && !/mono/i.test(fileName),
      )
      if (fonts.length === 0) return

      const links = fonts
        .map(
          (fileName) =>
            `<link rel="preload" href="${base}${fileName}" as="font" type="font/woff2" crossorigin>`,
        )
        .join('')

      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (!fileName.endsWith('.html') || chunk.type !== 'asset') continue
        const source =
          typeof chunk.source === 'string' ? chunk.source : new TextDecoder().decode(chunk.source)
        chunk.source = source.replace('<!--head-tags-->', () => `${links}<!--head-tags-->`)
      }
    },
  }
}
