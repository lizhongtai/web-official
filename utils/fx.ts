/* 动效共用数学/工具（与 Motion Prompt kit 的同名函数语义一致，便于 1:1 移植参考实现） */
export const TAU = Math.PI * 2
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const lerp = mix
export const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a))
export const inOut3 = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const out3 = (t: number) => 1 - Math.pow(1 - t, 3)
export const outBack = (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2) }
export const smoothstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
/** 确定性“随机”：同一下标永远得到同一个 0..1 的值 */
export const hash = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x) }
export const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** 圆角矩形路径（Canvas 2D） */
export function rr(k: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2)
  k.beginPath(); k.moveTo(x + r, y); k.arcTo(x + w, y, x + w, y + h, r); k.arcTo(x + w, y + h, x, y + h, r)
  k.arcTo(x, y + h, x, y, r); k.arcTo(x, y, x + w, y, r); k.closePath()
}
/** 帧间隔，限制在 1ms~50ms，避免切后台回来的巨大 dt */
export const safeDt = (now: number, last: number) => clamp((now - last) / 1000, 0.001, 0.05)
export const prefersReduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const isFinePointer = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches
