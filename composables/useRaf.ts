import { onMounted, onBeforeUnmount, type Ref } from 'vue'
import { safeDt } from '~/utils/fx'

/**
 * 单管线 rAF：组件挂载后启动；离开视口 / 页面隐藏时自动暂停。
 * cb(dt, t)：dt 为已钳制的秒级帧间隔，t 为累计秒。
 * el 可选：传入后用 IntersectionObserver 在不可见时暂停（省电 + 保证主线程丝滑）。
 */
export function useRaf(cb: (dt: number, t: number) => void, opts: { el?: Ref<HTMLElement | null | undefined>, rootMargin?: string } = {}) {
  let raf = 0, last = 0, t = 0, visible = true, running = false, io: IntersectionObserver | null = null
  const loop = (now: number) => {
    raf = 0
    if (!running) return
    const dt = last ? safeDt(now, last) : 0.016
    last = now; t += dt
    cb(dt, t)
    if (running && visible && !document.hidden) raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (running && visible && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(loop) } }
  const onVis = () => kick()
  onMounted(() => {
    running = true
    document.addEventListener('visibilitychange', onVis)
    if (opts.el?.value && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) kick() }, { rootMargin: opts.rootMargin ?? '120px' })
      io.observe(opts.el.value)
    }
    kick()
  })
  onBeforeUnmount(() => {
    running = false
    if (raf) cancelAnimationFrame(raf)
    io?.disconnect()
    document.removeEventListener('visibilitychange', onVis)
  })
  return { kick }
}
