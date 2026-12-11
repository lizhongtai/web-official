<template>
  <div
    ref="rootEl"
    class="sp-root"
    :class="{ 'is-dragging': isDragging, 'is-peeled': isPeeled }"
    :style="rootStyle"
    role="button"
    tabindex="0"
    :aria-label="`可撕贴纸，捏住边角拖拽可翻起背面，按回车可演示撕起效果`"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown.enter.prevent="peelDemo()"
    @keydown.space.prevent="peelDemo()"
  >
    <!-- 贴纸撕开后露出的底纸压痕（虚线模切轮廓） -->
    <div class="sp-underlay" aria-hidden="true">
      <span class="sp-underlay__mark">PEEL</span>
    </div>

    <!-- 贴着的部分（正面 slot + 白边模切，按折线裁切 side = -1） -->
    <div ref="frontWrapEl" class="sp-front-wrap">
      <div class="sp-face">
        <div class="sp-face__inner">
          <slot>
            <div class="sp-default">
              <span class="sp-default__hi">嗨！</span>
              <span class="sp-default__sub">捏角撕我</span>
            </div>
          </slot>
        </div>
      </div>
    </div>

    <!-- 翻起的部分（按折线裁切 side = +1 并镜像反射，带 14px 模糊投影） -->
    <div ref="backShadowEl" class="sp-back-shadow" aria-hidden="true">
      <div ref="backFlapEl" class="sp-back-flap">
        <div class="sp-back-paper">
          <div class="sp-back-glue" />
          <div v-if="backText" class="sp-back-text">{{ backText }}</div>
          <div ref="backLightEl" class="sp-back-light" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { clamp, mix, seg, inOut3, prefersReduced } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

type Corner = 'br' | 'tr' | 'bl' | 'tl'

interface Props {
  size?: number
  rotate?: number
  corner?: Corner
  backText?: string
}

const props = withDefaults(defineProps<Props>(), {
  size: 136,
  rotate: -4,
  corner: 'br',
  backText: 'G课代表 · 手账贴纸',
})

const emit = defineEmits<{
  (e: 'peel-start'): void
  (e: 'peel-end'): void
}>()

// 规格常量（Motion Prompt #1-201）
const REBOUND_DAMP = 4.5
const REBOUND_W = 8.0

const rootEl = ref<HTMLElement | null>(null)
const frontWrapEl = ref<HTMLElement | null>(null)
const backShadowEl = ref<HTMLElement | null>(null)
const backFlapEl = ref<HTMLElement | null>(null)
const backLightEl = ref<HTMLElement | null>(null)

const isDragging = ref(false)
const isPeeled = ref(false)
const reducedMotion = ref(false)

// 模切圆角与白边按基准 160×140、圆角 22、白边 8 等比缩放
const rad = computed(() => Math.round((props.size * 22) / 150))
const borderPad = computed(() => Math.max(5, Math.round((props.size * 8) / 150)))

const rootStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  transform: `rotate(${props.rotate}deg)`,
  '--sp-rad': `${rad.value}px`,
  '--sp-pad': `${borderPad.value}px`,
  '--sp-inner-rad': `${Math.max(4, rad.value - borderPad.value + 1)}px`,
}) as Record<string, string>)

// 几何状态（非响应式，rAF 批量写 DOM）
let rect: DOMRect | null = null
let ro: ResizeObserver | null = null
let activePointerId: number | null = null

let mode: 'flat' | 'hover' | 'drag' | 'rebound' | 'demo' = 'flat'
let nowT = 0
let hovering = false

// 当前拖点 P（贴纸局部坐标 [0..size]）
let curPx = 0
let curPy = 0
// 松手瞬间的拖点 P_rel
let relPx = 0
let relPy = 0
let relT = 0
// 演示状态
let demoStartT = 0

function cornerPoint() {
  const s = props.size
  switch (props.corner) {
    case 'tr':
      return { cx: s, cy: 0, sx: 1, sy: -1 }
    case 'bl':
      return { cx: 0, cy: s, sx: -1, sy: 1 }
    case 'tl':
      return { cx: 0, cy: 0, sx: -1, sy: -1 }
    case 'br':
    default:
      return { cx: s, cy: s, sx: 1, sy: 1 }
  }
}

function refreshRect() {
  if (!rootEl.value) return
  rect = rootEl.value.getBoundingClientRect()
}

// 视口坐标反变换到贴纸局部坐标（抵消 rotate）
function clientToLocal(clientX: number, clientY: number) {
  if (!rect) refreshRect()
  const s = props.size
  if (!rect) return { x: s * 0.5, y: s * 0.5 }
  const centerX = rect.left + rect.width * 0.5
  const centerY = rect.top + rect.height * 0.5
  const rx = clientX - centerX
  const ry = clientY - centerY
  const a = (-props.rotate * Math.PI) / 180
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  return {
    x: rx * cos - ry * sin + s * 0.5,
    y: rx * sin + ry * cos + s * 0.5,
  }
}

// 约束拖点：确保从目标角向贴纸内侧掀开，最大拉距不超出对角线 88%
function clampDragPoint(rawX: number, rawY: number) {
  const s = props.size
  const { cx, cy, sx, sy } = cornerPoint()
  let dx = (cx - rawX) * sx
  let dy = (cy - rawY) * sy
  dx = clamp(dx, 0, s * 1.38)
  dy = clamp(dy, 0, s * 1.38)
  const maxL = Math.hypot(s, s) * 0.88
  const L = Math.hypot(dx, dy)
  if (L > maxL && L > 0) {
    const k = maxL / L
    dx *= k
    dy *= k
  }
  return {
    x: cx - dx * sx,
    y: cy - dy * sy,
  }
}

function hoverTargetPoint() {
  const s = props.size
  const { cx, cy, sx, sy } = cornerPoint()
  const lift = s * 0.14
  return {
    x: cx - lift * sx,
    y: cy - lift * sy,
  }
}

function onPointerEnter() {
  hovering = true
  if (mode === 'flat' && !reducedMotion.value) {
    mode = 'hover'
  }
}

function onPointerLeave() {
  hovering = false
  if (mode === 'hover') {
    relPx = curPx
    relPy = curPy
    relT = nowT
    mode = 'rebound'
  }
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  refreshRect()
  activePointerId = e.pointerId
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
  const local = clientToLocal(e.clientX, e.clientY)
  const p = clampDragPoint(local.x, local.y)
  // 如果点在角点附近轻微抬起，给一个立即可见的起手撕角
  const { cx, cy, sx, sy } = cornerPoint()
  const dist = Math.hypot(cx - p.x, cy - p.y)
  if (dist < props.size * 0.16) {
    const kick = props.size * 0.16
    curPx = cx - kick * sx
    curPy = cy - kick * sy
  } else {
    curPx = p.x
    curPy = p.y
  }
  mode = 'drag'
  isDragging.value = true
  emit('peel-start')
}

function onPointerMove(e: PointerEvent) {
  if (mode !== 'drag' || e.pointerId !== activePointerId) return
  const local = clientToLocal(e.clientX, e.clientY)
  const p = clampDragPoint(local.x, local.y)
  curPx = p.x
  curPy = p.y
}

function onPointerUp(e: PointerEvent) {
  if (e.pointerId !== activePointerId) return
  ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  activePointerId = null
  isDragging.value = false
  if (mode === 'drag') {
    relPx = curPx
    relPy = curPy
    relT = nowT
    mode = 'rebound'
    emit('peel-end')
  }
}

function peelDemo() {
  if (reducedMotion.value) return
  demoStartT = nowT
  mode = 'demo'
  emit('peel-start')
}

function reset() {
  const { cx, cy } = cornerPoint()
  curPx = cx
  curPy = cy
  mode = 'flat'
  isDragging.value = false
  applyGeometry(cx, cy)
}

defineExpose({ peelDemo, reset })

// 将当前拖点 P 应用到正面裁切 + 背面镜像矩阵 + 动态光照
function applyGeometry(px: number, py: number) {
  const s = props.size
  const { cx, cy } = cornerPoint()
  const dx = cx - px
  const dy = cy - py
  const L = Math.hypot(dx, dy)

  if (L < 0.6) {
    isPeeled.value = false
    if (frontWrapEl.value) frontWrapEl.value.style.clipPath = 'none'
    if (backShadowEl.value) backShadowEl.value.style.opacity = '0'
    return
  }

  isPeeled.value = true
  const nx = dx / L
  const ny = dy / L
  const mx = (cx + px) * 0.5
  const my = (cy + py) * 0.5

  const B = s * 4.5
  const tx = -ny * B
  const ty = nx * B

  // side = -1：远离角点的半平面（贴着的部分）
  const oxNeg = mx - nx * B
  const oyNeg = my - ny * B
  const frontPoly = `polygon(${(mx + tx).toFixed(1)}px ${(my + ty).toFixed(1)}px, ${(mx - tx).toFixed(1)}px ${(my - ty).toFixed(1)}px, ${(oxNeg - tx).toFixed(1)}px ${(oyNeg - ty).toFixed(1)}px, ${(oxNeg + tx).toFixed(1)}px ${(oyNeg + ty).toFixed(1)}px)`

  // side = +1：角点一侧的半平面（翻起的部分）
  const oxPos = mx + nx * B
  const oyPos = my + ny * B
  const backPoly = `polygon(${(mx + tx).toFixed(1)}px ${(my + ty).toFixed(1)}px, ${(mx - tx).toFixed(1)}px ${(my - ty).toFixed(1)}px, ${(oxPos - tx).toFixed(1)}px ${(oyPos - ty).toFixed(1)}px, ${(oxPos + tx).toFixed(1)}px ${(oyPos + ty).toFixed(1)}px)`

  // 严格按规格镜像公式：X' = X - 2((X - M)·n)n
  const d0 = mx * nx + my * ny
  const a = 1 - 2 * nx * nx
  const b = -2 * nx * ny
  const c = -2 * nx * ny
  const d = 1 - 2 * ny * ny
  const e = 2 * d0 * nx
  const f = 2 * d0 * ny

  // 折痕光照渐变角度（指向角点方向）
  const angleDeg = (Math.atan2(ny, nx) * 180) / Math.PI + 90

  if (frontWrapEl.value) {
    frontWrapEl.value.style.clipPath = frontPoly
  }
  if (backShadowEl.value) {
    backShadowEl.value.style.opacity = '1'
  }
  if (backFlapEl.value) {
    backFlapEl.value.style.clipPath = backPoly
    backFlapEl.value.style.transform = `matrix(${a.toFixed(5)}, ${b.toFixed(5)}, ${c.toFixed(5)}, ${d.toFixed(5)}, ${e.toFixed(2)}, ${f.toFixed(2)})`
  }
  if (backLightEl.value) {
    backLightEl.value.style.background = `linear-gradient(${angleDeg.toFixed(1)}deg, rgba(120,110,95,.34) 0%, rgba(255,255,255,.36) 38%, rgba(210,205,196,.22) 100%)`
  }
}

useRaf(
  (dt, t) => {
    nowT = t
    const { cx, cy, sx, sy } = cornerPoint()

    if (reducedMotion.value) {
      applyGeometry(cx, cy)
      return
    }

    if (mode === 'flat') {
      curPx = cx
      curPy = cy
    } else if (mode === 'hover') {
      const target = hoverTargetPoint()
      const k = 1 - Math.exp(-14 * dt)
      curPx += (target.x - curPx) * k
      curPy += (target.y - curPy) * k
    } else if (mode === 'demo') {
      // 模拟规格：0–0.85s 沿对角拉开，0.85–1.1s 停顿，1.1s 松手按规格公式回弹
      const el = nowT - demoStartT
      const targetX = cx - props.size * 0.78 * sx
      const targetY = cy - props.size * 0.74 * sy
      if (el < 1.1) {
        const f = inOut3(seg(el, 0, 0.85))
        curPx = mix(cx, targetX, f)
        curPy = mix(cy, targetY, f)
      } else {
        relPx = targetX
        relPy = targetY
        relT = nowT
        mode = 'rebound'
        emit('peel-end')
      }
    } else if (mode === 'rebound') {
      // 严格按规格：f(t) = max(0, e^(-4.5t) * cos(8t))
      const tau = nowT - relT
      const f = Math.max(0, Math.exp(-REBOUND_DAMP * tau) * Math.cos(REBOUND_W * tau))
      curPx = mix(cx, relPx, f)
      curPy = mix(cy, relPy, f)
      if (tau > 1.45) {
        mode = hovering ? 'hover' : 'flat'
        if (!hovering) {
          curPx = cx
          curPy = cy
        }
      }
    }

    applyGeometry(curPx, curPy)
  },
  { el: rootEl }
)

onMounted(() => {
  reducedMotion.value = prefersReduced()
  const { cx, cy } = cornerPoint()
  curPx = cx
  curPy = cy
  refreshRect()
  applyGeometry(cx, cy)
  if (rootEl.value && 'ResizeObserver' in window) {
    ro = new ResizeObserver(() => {
      refreshRect()
    })
    ro.observe(rootEl.value)
  }
})

onBeforeUnmount(() => {
  ro?.disconnect()
})
</script>

<style scoped>
.sp-root {
  position: relative;
  display: inline-block;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  outline: none;
  flex-shrink: 0;
}
.sp-root.is-dragging {
  cursor: grabbing;
}
.sp-root:focus-visible .sp-face {
  outline: 2px dashed var(--red);
  outline-offset: 4px;
}

/* 撕开后露出的底纸虚线印记 */
.sp-underlay {
  position: absolute;
  inset: 2px;
  border-radius: var(--sp-rad, 20px);
  border: 1.5px dashed var(--sk-line);
  background: var(--sk-fill-weak);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.18s var(--ease);
  pointer-events: none;
}
.sp-root.is-peeled .sp-underlay {
  opacity: 1;
}
.sp-underlay__mark {
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--ink3);
  opacity: 0.7;
}

/* 正面贴纸层 */
.sp-front-wrap {
  position: absolute;
  inset: 0;
  z-index: 2;
  filter: drop-shadow(0 2px 3px var(--sk-shadow-weak));
  will-change: clip-path;
}
.sp-face {
  width: 100%;
  height: 100%;
  padding: var(--sp-pad, 7px);
  border-radius: var(--sp-rad, 20px);
  background: var(--card);
  border: 2px solid var(--ink);
  box-shadow: inset 0 0 0 1px var(--sk-line-hair);
}
.sp-face__inner {
  width: 100%;
  height: 100%;
  border-radius: var(--sp-inner-rad, 13px);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 默认 slot 样式 */
.sp-default {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, var(--sk-yellow-face) 0%, var(--sk-warm-4) 100%);
  border: 1.5px dashed var(--sk-yellow-line);
  border-radius: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}
.sp-default__hi {
  font-family: var(--kai);
  font-size: 32px;
  font-weight: 700;
  color: var(--red);
  line-height: 1.1;
}
.sp-default__sub {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--ink2);
}

/* 翻起背面层（外层投下 14px 模糊阴影，内层镜像变换） */
.sp-back-shadow {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  opacity: 0;
  filter: drop-shadow(3px 5px 7px var(--sk-shadow-strong));
}
.sp-back-flap {
  position: absolute;
  inset: 0;
  transform-origin: 0 0;
  will-change: transform, clip-path;
}
.sp-back-paper {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: var(--sp-rad, 20px);
  background: var(--sk-warm-5);
  border: 2px solid var(--ink);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
/* 背胶网格+纤维纹理 */
.sp-back-glue {
  position: absolute;
  inset: 0;
  background-image:
    repeating-linear-gradient(
      -45deg,
      var(--sk-line-hair) 0 1px,
      transparent 1px 8px
    ),
    radial-gradient(var(--sk-line-weak) 0.8px, transparent 0.8px);
  background-size: auto, 10px 10px;
  opacity: 0.8;
}
.sp-back-text {
  position: relative;
  z-index: 1;
  padding: 6px 10px;
  font-family: var(--kai);
  font-size: 11px;
  font-weight: 700;
  color: var(--ink2);
  letter-spacing: 0.06em;
  text-align: center;
  border: 1px dashed var(--sk-line);
  border-radius: 6px;
  background: var(--sk-float-mid);
  transform: rotate(-6deg);
  opacity: 0.85;
}
.sp-back-light {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}
</style>
