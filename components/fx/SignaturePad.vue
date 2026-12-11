<template>
  <div
    ref="rootRef"
    class="sp-root"
    :class="{ 'is-drawing': isDrawing, 'has-ink': hasInk }"
  >
    <!-- 手账纸卡外壳：墨线 + 微旋外框 + 顶角胶带 -->
    <div class="sp-card">
      <span class="sp-tape" aria-hidden="true" />
      <span class="sp-badge" aria-hidden="true">签收栏</span>

      <!-- 画布交互区 -->
      <canvas
        ref="canvasRef"
        class="sp-canvas"
        tabindex="0"
        role="img"
        :aria-label="`${placeholder}，按 Enter 或空格键可示范签名`"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @keydown="onKeyDown"
      />

      <!-- 签名线下方提示（220ms 淡出/淡回） -->
      <div
        class="sp-hint"
        :style="{ top: `${(LINE_RATIO * 100 + 4.5).toFixed(2)}%` }"
        :class="{ 'is-hidden': !showHint }"
        aria-hidden="true"
      >
        {{ placeholder }}
      </div>

      <!-- 右上角清除按钮（淡入 160ms + 0.9→1 弹跳 220ms） -->
      <button
        type="button"
        class="sp-clear"
        :class="{ 'is-visible': showClear, 'is-rewinding': isRewinding }"
        :disabled="!showClear || isRewinding"
        :tabindex="showClear ? 0 : -1"
        aria-label="清除签名"
        @click="clear"
      >
        清除
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { TAU, clamp, mix, prefersReduced } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

export interface StrokePoint {
  x: number
  y: number
  w: number
  t: number
}

const props = withDefaults(defineProps<{
  placeholder?: string
  lineColor?: string
}>(), {
  placeholder: '在此手写签名',
  lineColor: '',
})

const emit = defineEmits<{
  (e: 'signed', payload: { dataUrl: string; strokes: StrokePoint[][] }): void
  (e: 'cleared'): void
}>()

// ── 严格对照 #1-240 规格常量 ──────────────────────────────────
const DESIGN_W = 300
const DESIGN_H = 180
const LINE_RATIO = 128 / DESIGN_H         // 签名线距顶部 128/180
const INSET_RATIO = 28 / DESIGN_W         // 左右缩进 28/300

const SG_PEN = 40
const SG_THIN = 0.8 + (SG_PEN / 100) * 2  // 1.6 px
const SG_THICK = 2.2 + (SG_PEN / 100) * 5 // 4.2 px
const SG_W0 = (SG_THIN + SG_THICK) / 2    // 2.9 px
const SG_K = 1 - (50 / 100) * 0.75        // 0.625 追手平滑系数
const SG_MIN_DIST = 0.8                   // < 0.8 px 忽略
const SG_V_MAX = 1.6                      // 速度上限 1.6 px/ms
const SG_W_LERP = 0.35                    // 线宽每点向目标靠近 0.35
const SG_PER_MS = 2 + ((100 - 50) / 100) * 8 // 6 ms / 点
const SG_REWIND_MIN = 350                 // 最小倒退时长 350 ms
const SG_REWIND_MAX = 2400                // 最大倒退时长 2400 ms

// ── DOM 与尺寸缓存 ────────────────────────────────────────────
const rootRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let ro: ResizeObserver | null = null
let themeMo: MutationObserver | null = null

let cw = DESIGN_W
let ch = DESIGN_H
let dpr = 1
let cachedRect: DOMRect | null = null

// 主题色缓存（仅在挂载/主题变化/prop变化时读取）
let resolvedInk = '#3a342c'
let resolvedLine = 'rgba(58, 52, 44, 0.28)'
let resolvedGhost = 'rgba(58, 52, 44, 0.16)'

// ── 书写与倒退状态 ────────────────────────────────────────────
const strokes: StrokePoint[][] = []
let activeStroke: StrokePoint[] | null = null
let activePointerId: number | null = null

const isDrawing = ref(false)
const hasInk = ref(false)
const isRewinding = ref(false)

const showHint = computed(() => !hasInk.value && !isRewinding.value)
const showClear = computed(() => hasInk.value && !isRewinding.value)

let rewindTotal = 0
let rewindDur = 0.67
let rewindElapsed = 0

// 幽灵示范淡出透明度（用户落笔后 220ms 淡出，清空后 220ms 淡回）
let ghostAlpha = 1
let ghostTime = 0
let dirty = true

// ── 幽灵示范笔迹：「课代表」（Catmull-Rom + 规格线宽模拟） ────
type Pt2 = [number, number]

function catmullRom(P: Pt2[]) {
  return (s: number): Pt2 => {
    const n = P.length - 1
    const f = clamp(s, 0, 1) * n
    const i = Math.min(n - 1, Math.floor(f))
    const t = f - i
    const p0 = P[Math.max(0, i - 1)]
    const p1 = P[i]
    const p2 = P[i + 1]
    const p3 = P[Math.min(n, i + 2)]
    const c = (a: number, b: number, c2: number, d: number) =>
      0.5 * (2 * b + (c2 - a) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (3 * b - a - 3 * c2 + d) * t * t * t)
    return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]
  }
}

// 300×180 逻辑坐标系下的手写连笔「课代表」
const GHOST_RAW: Array<[number, number, Pt2[]]> = [
  // 「课」左讠
  [0.25, 0.42, [[50, 56], [56, 62]]],
  [0.46, 0.85, [[44, 74], [58, 72], [53, 94], [52, 108], [63, 97]]],
  // 「课」右果（日 + 竖横撇捺连笔）
  [0.92, 1.32, [[71, 56], [71, 78], [96, 76], [96, 56], [71, 57]]],
  [1.36, 1.50, [[73, 66], [94, 65]]],
  [1.55, 1.98, [[67, 86], [102, 84], [84, 57], [84, 114]]],
  [2.02, 2.30, [[83, 86], [68, 106], [85, 90], [104, 108]]],
  // 「代」左亻 + 右弋
  [2.44, 2.74, [[132, 54], [122, 74], [116, 86]]],
  [2.78, 3.00, [[125, 74], [125, 112]]],
  [3.06, 3.24, [[136, 74], [166, 68]]],
  [3.28, 3.74, [[147, 52], [151, 78], [158, 102], [168, 112], [172, 100]]],
  [3.78, 3.90, [[160, 54], [167, 60]]],
  // 「表」三横一竖 + 下部连笔
  [4.04, 4.24, [[198, 60], [238, 57]]],
  [4.28, 4.44, [[203, 71], [233, 69]]],
  [4.48, 4.72, [[218, 50], [218, 82], [193, 83], [244, 80]]],
  [4.76, 5.38, [[216, 83], [196, 102], [208, 92], [208, 112], [224, 103], [220, 86], [244, 110]]],
]
const GHOST_CYCLE = 7.2
const GHOST_END = 5.45

interface GhostSimStroke {
  pts: StrokePoint[]
}

const ghostSim: GhostSimStroke[] = (() => {
  const ev = 1 / 60
  const out: GhostSimStroke[] = []
  for (const [a, b, rawPts] of GHOST_RAW) {
    const fn = catmullRom(rawPts)
    const p0 = fn(0)
    const s: StrokePoint[] = [{ x: p0[0], y: p0[1], w: SG_W0, t: a }]
    let last = { x: p0[0], y: p0[1], t: a * 1000, w: SG_W0 }
    for (let t = a + ev; t <= b + 1e-6; t += ev) {
      const u = clamp((t - a) / Math.max(0.001, b - a), 0, 1)
      const warp = u - 0.6 * Math.sin(TAU * u) / TAU
      const raw = fn(warp)
      const x = last.x + (raw[0] - last.x) * SG_K
      const y = last.y + (raw[1] - last.y) * SG_K
      const d = Math.hypot(x - last.x, y - last.y)
      if (d < SG_MIN_DIST) continue
      const v = d / Math.max(1, t * 1000 - last.t)
      const target = SG_THICK - (SG_THICK - SG_THIN) * clamp(v / SG_V_MAX, 0, 1)
      const w = last.w + (target - last.w) * SG_W_LERP
      last = { x, y, t: t * 1000, w }
      s.push({ x, y, w, t })
    }
    out.push({ pts: s })
  }
  return out
})()

// ── 工具：二次贝塞尔中点插值绘制（完全遵循 SG_pieces） ───────
function drawPieces(
  k: CanvasRenderingContext2D,
  s: StrokePoint[],
  upto: number,
  sx = 1,
  sy = 1,
  widthScale = 1,
) {
  const n = Math.min(s.length, upto)
  if (n <= 0) return
  if (n === 1 || s.length === 1) {
    k.beginPath()
    k.arc(s[0].x * sx, s[0].y * sy, (s[0].w * widthScale) / 2, 0, TAU)
    k.fill()
    return
  }
  for (let i = 1; i < n; i++) {
    const a = s[i - 1]
    const b = s[i]
    const st = i === 1
      ? { x: a.x * sx, y: a.y * sy }
      : { x: ((s[i - 2].x + a.x) / 2) * sx, y: ((s[i - 2].y + a.y) / 2) * sy }
    const en = i === s.length - 1
      ? { x: b.x * sx, y: b.y * sy }
      : { x: ((a.x + b.x) / 2) * sx, y: ((a.y + b.y) / 2) * sy }
    k.lineWidth = ((a.w + b.w) / 2) * widthScale
    k.beginPath()
    k.moveTo(st.x, st.y)
    k.quadraticCurveTo(a.x * sx, a.y * sy, en.x, en.y)
    k.stroke()
  }
}

// ── 主题色解析 ────────────────────────────────────────────────
function resolveColor(val: string, fallback: string): string {
  if (!val) return fallback
  const trimmed = val.trim()
  if (trimmed.startsWith('var(') && typeof window !== 'undefined') {
    const m = trimmed.match(/var\(\s*(--[^,\s)]+)/)
    if (m) {
      const v = getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim()
      if (v) return v
    }
  }
  return trimmed
}

function refreshColors() {
  if (typeof window === 'undefined') return
  const cs = getComputedStyle(document.documentElement)
  const ink = cs.getPropertyValue('--ink').trim() || '#3a342c'
  const line = cs.getPropertyValue('--sk-line').trim() || 'rgba(58, 52, 44, 0.26)'
  resolvedInk = resolveColor(props.lineColor, ink)
  resolvedLine = line
  // 幽灵示范用极淡墨色
  const isNight = document.documentElement.getAttribute('data-theme') === 'night'
  resolvedGhost = isNight ? 'rgba(232, 224, 210, 0.16)' : 'rgba(58, 52, 44, 0.14)'
  dirty = true
}

watch(() => props.lineColor, () => {
  refreshColors()
})

// ── 尺寸同步与缩放 ────────────────────────────────────────────
function syncSize() {
  const el = canvasRef.value
  if (!el || typeof window === 'undefined') return
  const rect = el.getBoundingClientRect()
  const nextW = Math.max(120, Math.round(rect.width))
  const nextH = Math.max(80, Math.round(rect.height))
  const nextDpr = Math.min(window.devicePixelRatio || 1, 2)

  // 若已有笔迹且尺寸变化，按比例缩放已存点坐标
  if (strokes.length > 0 && cw > 0 && ch > 0 && (nextW !== cw || nextH !== ch)) {
    const rx = nextW / cw
    const ry = nextH / ch
    for (const st of strokes) {
      for (const p of st) {
        p.x *= rx
        p.y *= ry
      }
    }
  }

  cw = nextW
  ch = nextH
  dpr = nextDpr
  cachedRect = rect
  el.width = Math.round(cw * dpr)
  el.height = Math.round(ch * dpr)
  ctx = el.getContext('2d')
  dirty = true
}

// ── Pointer 交互 ──────────────────────────────────────────────
function getLocalPoint(e: PointerEvent): { x: number; y: number } {
  const rect = cachedRect || canvasRef.value?.getBoundingClientRect()
  if (!rect) return { x: 0, y: 0 }
  return {
    x: clamp(e.clientX - rect.left, 0, cw),
    y: clamp(e.clientY - rect.top, 0, ch),
  }
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  if (isRewinding.value) return
  const el = canvasRef.value
  if (!el) return

  cachedRect = el.getBoundingClientRect()
  el.setPointerCapture?.(e.pointerId)
  activePointerId = e.pointerId
  isDrawing.value = true

  const { x, y } = getLocalPoint(e)
  const now = performance.now()
  activeStroke = [{ x, y, w: SG_W0, t: now }]
  strokes.push(activeStroke)
  hasInk.value = true
  dirty = true
}

function onPointerMove(e: PointerEvent) {
  if (!isDrawing.value || !activeStroke || e.pointerId !== activePointerId) return
  const raw = getLocalPoint(e)
  const last = activeStroke[activeStroke.length - 1]
  // 规格：SG_K = 0.625 追手平滑
  const x = last.x + (raw.x - last.x) * SG_K
  const y = last.y + (raw.y - last.y) * SG_K
  const d = Math.hypot(x - last.x, y - last.y)
  if (d < SG_MIN_DIST) return

  const now = performance.now()
  const v = d / Math.max(1, now - last.t)
  // 规格：笔速越快越细，线宽向目标值靠近 0.35
  const target = SG_THICK - (SG_THICK - SG_THIN) * clamp(v / SG_V_MAX, 0, 1)
  const w = last.w + (target - last.w) * SG_W_LERP
  activeStroke.push({ x, y, w, t: now })
  dirty = true
}

function onPointerUp(e: PointerEvent) {
  if (!isDrawing.value || e.pointerId !== activePointerId) return
  const el = canvasRef.value
  if (el?.hasPointerCapture?.(e.pointerId)) {
    el.releasePointerCapture(e.pointerId)
  }
  isDrawing.value = false
  activePointerId = null
  activeStroke = null
  dirty = true

  if (strokes.length > 0) {
    emit('signed', {
      dataUrl: toDataURL(),
      strokes: strokes.map(s => s.map(p => ({ ...p }))),
    })
  }
}

// 键盘无障碍：Enter / Space 自动落笔写下「课代表」示范签名
function onKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Enter' && e.key !== ' ') return
  e.preventDefault()
  if (isRewinding.value) return
  const sx = cw / DESIGN_W
  const sy = ch / DESIGN_H
  const now = performance.now()
  strokes.length = 0
  for (const gs of ghostSim) {
    strokes.push(gs.pts.map((p, idx) => ({
      x: p.x * sx,
      y: p.y * sy,
      w: p.w,
      t: now + idx * 16,
    })))
  }
  hasInk.value = true
  dirty = true
  emit('signed', {
    dataUrl: toDataURL(),
    strokes: strokes.map(s => s.map(p => ({ ...p }))),
  })
}

// ── 暴露方法 ──────────────────────────────────────────────────
function totalPointCount(): number {
  let n = 0
  for (const s of strokes) n += s.length
  return n
}

function clear() {
  const n = totalPointCount()
  if (n === 0 && !hasInk.value) return
  if (isRewinding.value) return

  isDrawing.value = false
  activeStroke = null
  activePointerId = null

  if (prefersReduced() || n === 0) {
    strokes.length = 0
    hasInk.value = false
    isRewinding.value = false
    ghostTime = 0
    dirty = true
    emit('cleared')
    return
  }

  // 规格：每点 6 ms，钳制在 350~2400 ms
  rewindTotal = n
  rewindDur = clamp(n * SG_PER_MS, SG_REWIND_MIN, SG_REWIND_MAX) / 1000
  rewindElapsed = 0
  isRewinding.value = true
  dirty = true
}

function isEmpty(): boolean {
  return !hasInk.value || totalPointCount() === 0
}

function toDataURL(type = 'image/png', quality?: number): string {
  if (typeof document === 'undefined') return ''
  // 导出仅含用户墨迹的透明底图
  const off = document.createElement('canvas')
  off.width = Math.round(cw * dpr)
  off.height = Math.round(ch * dpr)
  const octx = off.getContext('2d')
  if (!octx) return ''
  octx.scale(dpr, dpr)
  octx.strokeStyle = resolvedInk
  octx.fillStyle = resolvedInk
  octx.lineCap = 'round'
  octx.lineJoin = 'round'
  for (const s of strokes) {
    drawPieces(octx, s, s.length)
  }
  return off.toDataURL(type, quality)
}

defineExpose({ clear, isEmpty, toDataURL })

// ── 绘制与单管线 rAF ──────────────────────────────────────────
function render(leftOverride?: number) {
  if (!ctx) return
  const k = ctx
  k.save()
  k.setTransform(dpr, 0, 0, dpr, 0, 0)
  k.clearRect(0, 0, cw, ch)

  // 1. 签名线（距顶部 128/180，左右缩进 28/300）
  const lineY = Math.round(ch * LINE_RATIO) + 0.5
  const inset = Math.round(cw * INSET_RATIO)
  k.save()
  k.strokeStyle = resolvedLine
  k.lineWidth = 1.25
  k.setLineDash([4, 4])
  k.beginPath()
  k.moveTo(inset, lineY)
  k.lineTo(cw - inset, lineY)
  k.stroke()
  k.restore()

  // 2. 空状态幽灵示范笔迹（「课代表」）
  if (ghostAlpha > 0.004) {
    const sx = cw / DESIGN_W
    const sy = ch / DESIGN_H
    const wScale = clamp(Math.min(sx, sy), 0.75, 1.35)
    const reduced = prefersReduced()
    const u = reduced ? GHOST_END : ghostTime
    // 书写完毕停顿后轻柔淡出再循环
    let cycleFade = 1
    if (!reduced) {
      if (u > 6.1 && u < 6.8) cycleFade = 1 - (u - 6.1) / 0.7
      else if (u >= 6.8) cycleFade = 0
    }
    const alpha = ghostAlpha * cycleFade
    if (alpha > 0.004) {
      k.save()
      k.globalAlpha = alpha
      k.strokeStyle = resolvedGhost
      k.fillStyle = resolvedGhost
      k.lineCap = 'round'
      k.lineJoin = 'round'
      for (const gs of ghostSim) {
        if (gs.pts[0].t > u) break
        const pts = gs.pts[gs.pts.length - 1].t <= u
          ? gs.pts
          : gs.pts.filter(p => p.t <= u)
        drawPieces(k, pts, pts.length, sx, sy, wScale)
      }
      k.restore()
    }
  }

  // 3. 用户真实墨迹（或倒退擦除截断）
  if (strokes.length > 0) {
    let left = leftOverride ?? Infinity
    k.save()
    k.strokeStyle = resolvedInk
    k.fillStyle = resolvedInk
    k.lineCap = 'round'
    k.lineJoin = 'round'
    for (const s of strokes) {
      if (left <= 0) break
      drawPieces(k, s, left)
      left -= s.length
    }
    k.restore()
  }

  k.restore()
}

useRaf((dt) => {
  // 1. 幽灵示范淡入/淡出（220 ms）
  const targetGhost = (!hasInk.value && !isRewinding.value) ? 1 : 0
  if (Math.abs(ghostAlpha - targetGhost) > 0.002) {
    const step = dt / 0.22
    ghostAlpha = targetGhost > ghostAlpha
      ? Math.min(1, ghostAlpha + step)
      : Math.max(0, ghostAlpha - step)
    dirty = true
  }

  // 2. 空状态幽灵循环推进
  if (ghostAlpha > 0.004 && !prefersReduced()) {
    ghostTime = (ghostTime + dt) % GHOST_CYCLE
    dirty = true
  }

  // 3. 倒退擦除动画（规格：quad in-out，每点 6ms）
  if (isRewinding.value) {
    rewindElapsed += dt
    const q = clamp(rewindElapsed / rewindDur, 0, 1)
    const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2
    const left = q >= 1 ? 0 : Math.round(rewindTotal * (1 - e))
    render(left)
    if (q >= 1) {
      strokes.length = 0
      hasInk.value = false
      isRewinding.value = false
      ghostTime = 0
      dirty = true
      emit('cleared')
    }
    return
  }

  if (dirty) {
    dirty = false
    render()
  }
}, { el: rootRef })

onMounted(() => {
  refreshColors()
  syncSize()
  if (canvasRef.value && 'ResizeObserver' in window) {
    ro = new ResizeObserver(() => syncSize())
    ro.observe(canvasRef.value)
  }
  themeMo = new MutationObserver(() => refreshColors())
  themeMo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
})

onBeforeUnmount(() => {
  ro?.disconnect()
  themeMo?.disconnect()
})
</script>

<style scoped>
.sp-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 160px;
  user-select: none;
  -webkit-user-select: none;
}

.sp-card {
  position: relative;
  width: 100%;
  height: 100%;
  background: var(--card);
  border: 2px solid var(--ink);
  border-radius: 16px;
  box-shadow: var(--sh-card);
  overflow: visible;
  transition:
    background-color .45s var(--ease),
    border-color .45s var(--ease),
    box-shadow .3s var(--ease);
}

/* 手账微旋第二轮廓 */
.sp-card::before {
  content: '';
  position: absolute;
  inset: -4px;
  border: 1.5px solid var(--sk-line-weak);
  border-radius: 19px;
  transform: rotate(-.5deg);
  pointer-events: none;
}

/* 顶角和纸胶带 */
.sp-tape {
  position: absolute;
  top: -10px;
  left: 22px;
  width: 62px;
  height: 20px;
  background: repeating-linear-gradient(
    90deg,
    var(--sk-tape-face) 0 6px,
    var(--sk-tape-face-2) 6px 12px
  );
  border-left: 1px dashed var(--sk-tape-line);
  border-right: 1px dashed var(--sk-tape-line);
  box-shadow: 0 2px 4px var(--sk-tape-shadow);
  transform: rotate(-4deg);
  pointer-events: none;
  z-index: 3;
}

.sp-badge {
  position: absolute;
  top: 10px;
  left: 14px;
  font-family: var(--kai);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .08em;
  color: var(--ink3-text);
  background: var(--sk-warm-3);
  border: 1px solid var(--sk-line-weak);
  border-radius: 4px;
  padding: 1px 7px;
  pointer-events: none;
  z-index: 2;
}

.sp-canvas {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 14px;
  touch-action: none;
  cursor: crosshair;
}

.sp-root.is-drawing .sp-card {
  box-shadow: 2px 2px 0 var(--sk-line);
}

/* 提示文字：220ms cubic-bezier(0.25, 0.1, 0.25, 1) 淡出 */
.sp-hint {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  font-family: var(--kai);
  font-size: 13px;
  letter-spacing: .06em;
  color: var(--ink3-text);
  opacity: .78;
  pointer-events: none;
  white-space: nowrap;
  transition: opacity 220ms cubic-bezier(.25, .1, .25, 1);
}

.sp-hint.is-hidden {
  opacity: 0;
}

/* 清除按钮：规格 160ms 淡入 + 220ms 0.9→1 弹跳 */
.sp-clear {
  position: absolute;
  top: 10px;
  right: 10px;
  min-width: 54px;
  height: 28px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--kai);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: .06em;
  color: var(--sk-red-text);
  background: var(--sk-red-face);
  border: 1.5px solid var(--sk-red-line);
  border-radius: 8px;
  box-shadow: 1.5px 2px 0 var(--sk-line-weak);
  opacity: 0;
  transform: scale(0.9);
  pointer-events: none;
  z-index: 4;
  transition:
    opacity 160ms cubic-bezier(.25, .1, .25, 1),
    transform 220ms cubic-bezier(.24, 1.34, .38, 1),
    background-color 160ms cubic-bezier(.25, .1, .25, 1),
    color 160ms cubic-bezier(.25, .1, .25, 1);
}

.sp-clear.is-visible {
  opacity: 1;
  transform: scale(1);
  pointer-events: auto;
}

.sp-clear.is-visible:hover {
  background: var(--red);
  color: var(--sk-on-red);
  border-color: var(--red);
}

.sp-clear.is-visible:active {
  transform: scale(0.96);
  box-shadow: none;
}

@media (prefers-reduced-motion: reduce) {
  .sp-hint,
  .sp-clear {
    transition-duration: 1ms !important;
  }
}
</style>
