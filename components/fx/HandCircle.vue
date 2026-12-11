<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { TAU, clamp, mix, hash, prefersReduced } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

export type HandCircleShape = 'circle' | 'underline' | 'bracket' | 'squiggle'
export type HandCircleTrigger = 'view' | 'hover' | 'manual'

const props = withDefaults(defineProps<{
  shape?: HandCircleShape
  color?: string
  delay?: number
  duration?: number
  seed?: number
  trigger?: HandCircleTrigger
}>(), {
  shape: 'circle',
  color: 'var(--red)',
  delay: 0,
  duration: undefined,
  seed: 1,
  trigger: 'view'
})

const wrapRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

// #1-183 精确运动规格常量
const ERASE_DUR = 0.26      // 旧标注倒着擦掉 0.26s
const PASS_DELAY = 0.13     // 副笔晚于主笔 0.13s
const BASE_DUR = 0.25       // 单笔基础时长 0.25s
const LEN_FACTOR = 0.0009   // + 路径长 × 0.9ms
const PAD_X = 18
const PAD_Y = 14

// 精确实现 cubic-bezier(0.55, 0.1, 0.35, 1)（与 UXA_bz(.55, .1, .35, 1) 一致）
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const sampleX = (t: number) => ((3 * x1 - 3 * x2 + 1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t
  const sampleY = (t: number) => ((3 * y1 - 3 * y2 + 1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t
  const sampleDX = (t: number) => (3 * (3 * x1 - 3 * x2 + 1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x
      if (Math.abs(err) < 1e-5) break
      const d = sampleDX(t)
      if (Math.abs(d) < 1e-6) break
      t = clamp(t - err / d)
    }
    return sampleY(t)
  }
}
const easeMark = cubicBezier(0.55, 0.1, 0.35, 1)

interface StrokePath {
  pts: [number, number][]
  L: number[]
  len: number
}
// 每个 shape 的每一遍（pass 0 主笔 / pass 1 副笔）可以包含 1 条或多条子笔画（如 bracket 左右各一笔）
type PassStrokes = [StrokePath[], StrokePath[]]

const SHAPE_INDEX: Record<HandCircleShape, number> = {
  underline: 0,
  circle: 1,
  bracket: 2,
  squiggle: 3
}

function buildPassStrokes(shape: HandCircleShape, w: number, h: number, seedBase: number): PassStrokes {
  const typeIdx = SHAPE_INDEX[shape] ?? 1
  const x = PAD_X
  const y = PAD_Y

  const makePass = (pass: 0 | 1): StrokePath[] => {
    let sd = seedBase * 997 + typeIdx * 1000 + pass * 50
    const j = (n: number) => (hash(++sd) - 0.5) * 2 * n
    const s = pass ? 1.6 : 1
    const strokes: StrokePath[] = []

    const pushPts = (pts: [number, number][]) => {
      if (pts.length < 2) return
      const L = [0]
      for (let i = 1; i < pts.length; i++) {
        L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
      }
      strokes.push({ pts, L, len: L[L.length - 1] })
    }

    const quad = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => {
      const pts: [number, number][] = []
      for (let i = 0; i <= 16; i++) {
        const t = i / 16
        pts.push([
          (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1,
          (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * cy + t * t * y1
        ])
      }
      pushPts(pts)
    }

    if (shape === 'underline') {
      // 规格 type 0：二次贝塞尔手绘下划线
      quad(x - 2, y + h - 1 + j(1.5), x + w / 2, y + h + 3 * s + j(2), x + w + 3, y + h - 2 + j(1.5))
    } else if (shape === 'circle') {
      // 规格 type 1：26 段手绘椭圆圈出（多绕 0.6 rad 自然收口）
      const cx = x + w / 2
      const cy = y + h / 2
      const rx = w / 2 + 9
      const ry = h / 2 + 5
      const a0 = -2.2 + j(0.3)
      const pts: [number, number][] = []
      for (let i = 0; i <= 26; i++) {
        const a = a0 + (i / 26) * (TAU + 0.6)
        const kk = 1 + j(0.05) + i * 0.004 * s
        pts.push([cx + Math.cos(a) * rx * kk, cy + Math.sin(a) * ry * kk])
      }
      pushPts(pts)
    } else if (shape === 'bracket') {
      // 手账批注左右方括号（沿用规格 type 2 的手绘折角抖动 j(1.5)）
      const pad = 6 + (pass ? 1.2 : 0)
      const arm = Math.min(10, Math.max(6, w * 0.14))
      pushPts([
        [x - pad + arm + j(1.2), y - 2 + j(1.5)],
        [x - pad + j(1.5), y - 1 + j(1.5)],
        [x - pad - 0.5 + j(1.5), y + h + 1 + j(1.5)],
        [x - pad + arm + j(1.2), y + h + 2 + j(1.5)]
      ])
      pushPts([
        [x + w + pad - arm + j(1.2), y - 2 + j(1.5)],
        [x + w + pad + j(1.5), y - 1 + j(1.5)],
        [x + w + pad + 0.5 + j(1.5), y + h + 1 + j(1.5)],
        [x + w + pad - arm + j(1.2), y + h + 2 + j(1.5)]
      ])
    } else if (shape === 'squiggle') {
      // 手绘波浪下划线（沿用规格副笔偏移 s 与 j 抖动）
      const pts: [number, number][] = []
      const x0 = x - 2
      const x1 = x + w + 3
      const span = Math.max(12, x1 - x0)
      const steps = Math.max(18, Math.round(span / 4))
      const waves = Math.max(2, Math.round(span / 16))
      const baseY = y + h + 2.5 * s
      const amp = 2.4 + (pass ? 0.6 : 0)
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const px = mix(x0, x1, t)
        const py = baseY + Math.sin(t * waves * TAU + (pass ? 0.45 : 0)) * amp + j(0.9)
        pts.push([px, py])
      }
      pushPts(pts)
    }

    return strokes
  }

  return [makePass(0), makePass(1)]
}

function strokePartial(ctx: CanvasRenderingContext2D, sh: StrokePath, f: number) {
  if (f <= 0 || sh.pts.length < 2) return
  const lim = sh.len * Math.min(1, f)
  ctx.beginPath()
  ctx.moveTo(sh.pts[0][0], sh.pts[0][1])
  for (let i = 1; i < sh.pts.length; i++) {
    if (sh.L[i] <= lim) {
      ctx.lineTo(sh.pts[i][0], sh.pts[i][1])
      continue
    }
    const segLen = sh.L[i] - sh.L[i - 1]
    const t = segLen > 0 ? (lim - sh.L[i - 1]) / segLen : 0
    ctx.lineTo(mix(sh.pts[i - 1][0], sh.pts[i][0], t), mix(sh.pts[i - 1][1], sh.pts[i][1], t))
    break
  }
  ctx.stroke()
}

// 状态机：idle -> erasing (0.26s) -> drawing -> done
let mode: 'idle' | 'erasing' | 'drawing' | 'done' = 'idle'
let elapsed = 0
let boxW = 0
let boxH = 0
let dpr = 1
let currentStrokes: PassStrokes | null = null
let prevStrokes: PassStrokes | null = null
let resolvedColor = '#c7452a'
let hasDrawnOnce = false
let ro: ResizeObserver | null = null
let io: IntersectionObserver | null = null
let mo: MutationObserver | null = null

function resolveStrokeColor() {
  if (typeof window === 'undefined' || !wrapRef.value) return
  const raw = props.color || 'var(--red)'
  const match = raw.match(/^var\((--[^,)]+)/)
  if (match) {
    const val = getComputedStyle(wrapRef.value).getPropertyValue(match[1]).trim()
    if (val) {
      resolvedColor = val
      return
    }
  }
  resolvedColor = raw
}

function resizeCanvas() {
  const wrap = wrapRef.value
  const cv = canvasRef.value
  if (!wrap || !cv) return
  const rect = wrap.getBoundingClientRect()
  const w = Math.max(12, Math.round(rect.width))
  const h = Math.max(12, Math.round(rect.height))
  if (w === boxW && h === boxH && currentStrokes) return
  boxW = w
  boxH = h
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cw = w + PAD_X * 2
  const ch = h + PAD_Y * 2
  cv.width = Math.round(cw * dpr)
  cv.height = Math.round(ch * dpr)
  cv.style.width = `${cw}px`
  cv.style.height = `${ch}px`
  currentStrokes = buildPassStrokes(props.shape, boxW, boxH, props.seed)
  if (mode === 'done') renderStaticDone()
}

function renderPassSet(ctx: CanvasRenderingContext2D, passes: PassStrokes, progressFn: (sh: StrokePath, pass: 0 | 1, idx: number) => number) {
  ctx.strokeStyle = resolvedColor
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (let p = 0; p < 2; p++) {
    const pass = p as 0 | 1
    ctx.lineWidth = pass ? 1.6 : 2.4
    ctx.globalAlpha = pass ? 0.7 : 1
    const list = passes[pass]
    for (let i = 0; i < list.length; i++) {
      strokePartial(ctx, list[i], progressFn(list[i], pass, i))
    }
  }
  ctx.globalAlpha = 1
}

function renderStaticDone() {
  const cv = canvasRef.value
  if (!cv || !currentStrokes) return
  const ctx = cv.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cv.width / dpr, cv.height / dpr)
  renderPassSet(ctx, currentStrokes, () => 1)
}

function clearCanvas() {
  const cv = canvasRef.value
  if (!cv) return
  const ctx = cv.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cv.width / dpr, cv.height / dpr)
}

function draw(withErase = hasDrawnOnce) {
  resolveStrokeColor()
  if (!currentStrokes) resizeCanvas()
  if (!currentStrokes) return
  if (prefersReduced()) {
    hasDrawnOnce = true
    mode = 'done'
    renderStaticDone()
    return
  }
  if (withErase && (mode === 'done' || mode === 'drawing')) {
    prevStrokes = currentStrokes
    currentStrokes = buildPassStrokes(props.shape, boxW, boxH, props.seed)
    mode = 'erasing'
    elapsed = 0
  } else {
    prevStrokes = null
    currentStrokes = buildPassStrokes(props.shape, boxW, boxH, props.seed)
    mode = 'drawing'
    elapsed = 0
  }
  hasDrawnOnce = true
  kick()
}

const { kick } = useRaf((dt) => {
  if (mode === 'idle' || mode === 'done') return
  const cv = canvasRef.value
  if (!cv || !currentStrokes) return
  const ctx = cv.getContext('2d')
  if (!ctx) return

  elapsed += dt
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, cv.width / dpr, cv.height / dpr)

  if (mode === 'erasing') {
    const k = clamp(elapsed / ERASE_DUR)
    if (prevStrokes) {
      renderPassSet(ctx, prevStrokes, () => 1 - easeMark(k))
    }
    if (elapsed >= ERASE_DUR) {
      mode = 'drawing'
      elapsed = 0
      prevStrokes = null
    }
    return
  }

  if (mode === 'drawing') {
    let allDone = true
    renderPassSet(ctx, currentStrokes, (sh, pass, idx) => {
      const strokeDur = props.duration !== undefined ? Math.max(0.08, props.duration) : BASE_DUR + sh.len * LEN_FACTOR
      const start = (props.delay || 0) + idx * 0.12 + pass * PASS_DELAY
      const p = clamp((elapsed - start) / strokeDur)
      if (p < 1) allDone = false
      return easeMark(p)
    })
    if (allDone) {
      mode = 'done'
    }
  }
}, { el: wrapRef })

function onPointerEnter() {
  if (props.trigger === 'manual') return
  draw(hasDrawnOnce)
}

watch(() => [props.shape, props.seed] as const, () => {
  if (typeof window === 'undefined') return
  if (hasDrawnOnce) {
    draw(true)
  } else if (boxW > 0) {
    currentStrokes = buildPassStrokes(props.shape, boxW, boxH, props.seed)
  }
})

watch(() => props.color, () => {
  resolveStrokeColor()
  if (mode === 'done') renderStaticDone()
})

onMounted(() => {
  resolveStrokeColor()
  resizeCanvas()
  if ('ResizeObserver' in window && wrapRef.value) {
    ro = new ResizeObserver(() => resizeCanvas())
    ro.observe(wrapRef.value)
  }
  // 监听根节点 data-theme 切换（日/夜档）
  if ('MutationObserver' in window) {
    mo = new MutationObserver(() => {
      resolveStrokeColor()
      if (mode === 'done') renderStaticDone()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  }
  if (props.trigger === 'view') {
    if ('IntersectionObserver' in window && wrapRef.value) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting) && !hasDrawnOnce) {
          draw(false)
          io?.disconnect()
          io = null
        }
      }, { threshold: 0.2 })
      io.observe(wrapRef.value)
    } else {
      draw(false)
    }
  } else {
    clearCanvas()
  }
})

onBeforeUnmount(() => {
  ro?.disconnect()
  io?.disconnect()
  mo?.disconnect()
})

defineExpose({ draw })
</script>

<template>
  <span
    ref="wrapRef"
    class="hc-wrap"
    @pointerenter="onPointerEnter"
  >
    <span class="hc-text"><slot /></span>
    <canvas ref="canvasRef" class="hc-canvas" aria-hidden="true" />
  </span>
</template>

<style scoped>
.hc-wrap {
  position: relative;
  display: inline-block;
  line-height: 1.25;
  vertical-align: baseline;
}
.hc-text {
  position: relative;
  z-index: 1;
}
.hc-canvas {
  position: absolute;
  left: -18px;
  top: -14px;
  z-index: 2;
  pointer-events: none;
}
</style>
