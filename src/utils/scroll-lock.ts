/**
 * 共享的页面滚动锁。
 *
 * 搜索弹窗与图片预览可能同时打开，使用引用计数避免先关闭的一方
 * 提前解除另一方的滚动锁定。
 */
let activeLocks = 0

export function lockBodyScroll(): void {
  if (typeof document === 'undefined') return
  activeLocks += 1
  if (activeLocks === 1) document.body.style.overflow = 'hidden'
}

export function unlockBodyScroll(): void {
  if (typeof document === 'undefined' || activeLocks === 0) return
  activeLocks -= 1
  if (activeLocks === 0) document.body.style.overflow = ''
}
