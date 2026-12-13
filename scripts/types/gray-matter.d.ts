/**
 * gray-matter 自带的类型文件没有在 package.json 中声明，
 * 这里补充一个最小可用的类型声明。
 */
declare module 'gray-matter' {
  interface GrayMatterFile {
    data: Record<string, unknown>
    content: string
  }

  function matter(input: string): GrayMatterFile

  export = matter
}
