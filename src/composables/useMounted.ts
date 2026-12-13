import { onMounted, ref, type Ref } from 'vue'

/**
 * 是否已在客户端完成挂载（服务端渲染与水合期间为 false）。
 *
 * 用于只在客户端渲染的内容，例如 Teleport 到 body 的弹窗：
 * 预渲染时弹窗始终是关闭的，不需要输出 Teleport 锚点；
 * 这样也避免了 body 上出现水合不一致。
 */
export function useMounted(): Ref<boolean> {
  const isMounted = ref(false)
  onMounted(() => {
    isMounted.value = true
  })
  return isMounted
}
