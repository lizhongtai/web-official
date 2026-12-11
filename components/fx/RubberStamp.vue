<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { clamp, lerp, out3, seg, prefersReduced } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

interface Props {
  /** 印章主文案 */
  text?: string
  /** 印章副文案（可选） */
  sub?: string
  /** 印泥颜色（支持 CSS 变量，默认 var(--red)） */
  color?: string
  /** 印章基准宽度（px），高度按规格 170:100 等比计算 */
  size?: number
  /** 最终倾角（deg），规格参考 -9° / 7° */
  rotate?: number
  /** 进入视口时是否自动盖章一次 */
  playOnView?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  text: '已签到',
  sub: '',
  color: 'var(--red)',
  size: 170,
  rotate: -9,
  playOnView: false,
})

const emit = defineEmits<{
  /** 印章砸到纸面（0.24s 达到 0.93x 瞬间）触发 */
  (e: 'impact'): void
  /** 回弹与印痕扩散完全结束（0.60s）触发 */
  (e: 'done'): void
}>()

// 规格基准尺寸（#2-045：170×100 px）
const BASE_W = 170
const BASE_H = 100
// 外扩画布留白倍数：需容纳 2.4x 初始缩放与 1.3x 印痕框 + 旋转
const PAD_SCALE = 2.8

// #2-045 运动规格常数
const T_SLAM = 0.24       // 2.4x -> 0.93x 下砸时长（三次缓入）
const T_SETTLE = 0.36     // 0.93x -> 1.0x 回弹结束时刻（耗时 0.12s）
const T_RING_END = 0.60   // 印痕扩散结束时刻（持续 0.36s）
const T_SHAKE_DUR = 0.25  // 震动持续时间
const SCALE_FROM = 2.4
const SCALE_MIN = 0.93
const RING_EXPAND = 0.3   // 外扩到 1.3 倍
const FINAL_ALPHA = 0.92

const rootRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const boxHeight = computed(() => Math.round((props.size * BASE_H) / BASE_W))
const canvasCssW = computed(() => Math.ceil(props.size * PAD_SCALE))
const canvasCssH = computed(() => Math.ceil(boxHeight.value * PAD_SCALE))

// 动画状态
type Phase = 'idle' | 'playing' | 'landed'
let phase: Phase = 'idle'
let elapsed = 0
let impactFired = false
let doneFired = false
let stampOffscreen: HTMLCanvasElement | null = null
let resolvedColor = '#c7452a'
let resolvedFont = 'serif'
let dpr = 1
let needsDraw = false
let viewObserver: IntersectionObserver | null = null
let themeObserver: MutationObserver | null = null
let hasPlayedOnView = false

/** 确定性 LCG 伪随机，保证斑驳纹理稳定且无 SSR 差异 */
function makeRand(seedStr: string) {
  let s = 4343
  for (let i = 0; i < seedStr.length; i++) {
    s = (s * 131 + seedStr.charCodeAt(i)) >>> 0
  }
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** 三次缓入（#2-045 规格：eIn） */
const eIn3 = (t: number) => {
  const c = clamp(t)
  return c * c * c
}

/** 解析 CSS 变量颜色与手账楷体栈 */
function resolveTokens() {
  if (typeof window === 'undefined' || !rootRef.value) return
  const cs = getComputedStyle(rootRef.value)
  const raw = props.color.trim()
  if (raw.startsWith('var(')) {
    const varName = raw.slice(4, -1).split(',')[0].trim()
    const val = cs.getPropertyValue(varName).trim()
    resolvedColor = val || '#c7452a'
  } else {
    resolvedColor = raw || '#c7452a'
  }
  const kai = cs.getPropertyValue('--kai').trim()
  const sans = cs.getPropertyValue('--sans').trim()
  resolvedFont = kai || sans || 'serif'
}

/** 绘制圆角矩形路径 */
function drawRoundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2)
  g.beginPath()
  g.moveTo(x + rr, y)
  g.arcTo(x + w, y, x + w, y + h, rr)
  g.arcTo(x + w, y + h, x, y + h, rr)
  g.arcTo(x, y + h, x, y, rr)
  g.arcTo(x, y, x + w, y, rr)
  g.closePath()
}

/** 离屏预渲染斑驳印面（2×DPR 分辨率，160 镂空点 + 6 道细划痕） */
function buildStampCache() {
  if (typeof document === 'undefined') return
  resolveTokens()
  const scale = Math.min(window.devicePixelRatio || 1, 2) * 2
  const c = document.createElement('canvas')
  c.width = Math.ceil(BASE_W * scale)
  c.height = Math.ceil(BASE_H * scale)
  const g = c.getContext('2d')
  if (!g) return

  g.scale(scale, scale)
  g.strokeStyle = resolvedColor
  g.fillStyle = resolvedColor

  // 外框（lineWidth = 6, roundRect(8, 8, 154, 84, 10)）
  g.lineWidth = 6
  drawRoundRect(g, 8, 8, 154, 84, 10)
  g.stroke()

  // 内框（lineWidth = 1.5, roundRect(15, 15, 140, 70, 6)）
  g.lineWidth = 1.5
  drawRoundRect(g, 15, 15, 140, 70, 6)
  g.stroke()

  // 主文案 + 可选副文案
  const mainText = props.text || '已签到'
  const subText = (props.sub || '').trim()
  const charCount = Array.from(mainText).length
  g.textAlign = 'center'
  g.textBaseline = 'middle'

  if (subText) {
    const mainSize = charCount <= 2 ? 38 : charCount <= 3 ? 32 : charCount <= 4 ? 26 : 22
    g.font = `900 ${mainSize}px ${resolvedFont}`
    g.fillText(mainText, BASE_W / 2, 43, 130)

    g.font = `700 11px ui-monospace, 'SF Mono', Menlo, Consolas, monospace`
    g.fillText(subText, BASE_W / 2, 71, 128)
  } else {
    const mainSize = charCount <= 2 ? 50 : charCount <= 3 ? 38 : charCount <= 4 ? 30 : 24
    g.font = `900 ${mainSize}px ${resolvedFont}`
    g.fillText(mainText, BASE_W / 2, 52, 132)
  }

  // 斑驳感：160 个镂空点 + 6 道细划痕（严格对照 #2-045）
  const r = makeRand(`${mainText}|${subText}`)
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 160; i++) {
    g.globalAlpha = 0.4 + r() * 0.6
    g.beginPath()
    g.arc(r() * BASE_W, r() * BASE_H, 0.5 + r() * 1.8, 0, Math.PI * 2)
    g.fill()
  }
  g.globalAlpha = 0.5
  g.lineWidth = 1
  for (let i = 0; i < 6; i++) {
    const x = r() * BASE_W
    const y = r() * BASE_H
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + 10 + r() * 30, y + (r() - 0.5) * 6)
    g.stroke()
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-over'

  stampOffscreen = c
  needsDraw = true
}

function resizeCanvas() {
  const cv = canvasRef.value
  if (!cv || typeof window === 'undefined') return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = canvasCssW.value
  const h = canvasCssH.value
  if (cv.width !== Math.ceil(w * dpr) || cv.height !== Math.ceil(h * dpr)) {
    cv.width = Math.ceil(w * dpr)
    cv.height = Math.ceil(h * dpr)
  }
  needsDraw = true
}

function renderFrame() {
  const cv = canvasRef.value
  if (!cv) return
  const k = cv.getContext('2d')
  if (!k) return

  const cw = canvasCssW.value
  const ch = canvasCssH.value
  k.setTransform(dpr, 0, 0, dpr, 0, 0)
  k.clearRect(0, 0, cw, ch)

  if (phase === 'idle' || !stampOffscreen) return

  const ratio = props.size / BASE_W
  const t = elapsed
  let sc = 1
  let op = 1

  if (phase === 'playing') {
    if (t < T_SLAM) {
      const q = eIn3(t / T_SLAM)
      sc = lerp(SCALE_FROM, SCALE_MIN, q)
      op = q
    } else {
      sc = lerp(SCALE_MIN, 1, out3(seg(t, T_SLAM, T_SETTLE)))
      op = 1
    }
  }

  // 落下微震：2.5 px · e^(-14t) · sin(50t)
  let jy = 0
  if (phase === 'playing') {
    const st = t - T_SLAM
    if (st > 0 && st < T_SHAKE_DUR) {
      jy = 2.5 * Math.exp(-14 * st) * Math.sin(50 * st) * ratio
    }
  }

  const cx = cw / 2
  const cy = ch / 2 + jy
  const rad = (props.rotate * Math.PI) / 180

  k.save()
  k.translate(cx, cy)
  k.rotate(rad)

  // 外扩印痕框（0.24s -> 0.60s，外扩到 1.3 倍，透明度 0.4 * (1 - rg)）
  if (phase === 'playing') {
    const rg = seg(t, T_SLAM, T_RING_END)
    if (rg > 0 && rg < 1) {
      const e = 1 + RING_EXPAND * out3(rg)
      const rw = BASE_W * ratio * e
      const rh = BASE_H * ratio * e
      k.save()
      k.globalAlpha = 0.4 * (1 - rg)
      k.strokeStyle = resolvedColor
      k.lineWidth = 2 * ratio
      drawRoundRect(k, -rw / 2, -rh / 2, rw, rh, 12 * ratio)
      k.stroke()
      k.restore()
    }
  }

  // 印章本体
  k.globalAlpha = op * FINAL_ALPHA
  k.scale(sc, sc)
  const dw = BASE_W * ratio
  const dh = BASE_H * ratio
  k.drawImage(stampOffscreen, -dw / 2, -dh / 2, dw, dh)
  k.restore()
}

function play() {
  if (!stampOffscreen && typeof document !== 'undefined') {
    buildStampCache()
  }
  resizeCanvas()
  if (prefersReduced()) {
    phase = 'landed'
    elapsed = T_RING_END
    impactFired = true
    doneFired = true
    needsDraw = true
    renderFrame()
    emit('impact')
    emit('done')
    return
  }
  phase = 'playing'
  elapsed = 0
  impactFired = false
  doneFired = false
  needsDraw = true
  kick()
}

function reset() {
  phase = 'idle'
  elapsed = 0
  impactFired = false
  doneFired = false
  needsDraw = true
  renderFrame()
}

const { kick } = useRaf(
  (dt) => {
    if (phase === 'playing') {
      elapsed += dt
      if (!impactFired && elapsed >= T_SLAM) {
        impactFired = true
        emit('impact')
      }
      if (elapsed >= T_RING_END) {
        elapsed = T_RING_END
        phase = 'landed'
        if (!doneFired) {
          doneFired = true
          emit('done')
        }
      }
      needsDraw = true
    }
    if (needsDraw) {
      needsDraw = false
      renderFrame()
    }
  },
  { el: rootRef },
)

watch(
  () => [props.text, props.sub, props.color],
  () => {
    if (typeof document === 'undefined') return
    buildStampCache()
    renderFrame()
  },
)

watch(
  () => [props.size, props.rotate],
  () => {
    if (typeof document === 'undefined') return
    resizeCanvas()
    renderFrame()
  },
)

onMounted(() => {
  resizeCanvas()
  buildStampCache()
  renderFrame()

  // 监听日/夜档主题切换，自动重绘印泥颜色
  if (typeof MutationObserver !== 'undefined') {
    themeObserver = new MutationObserver(() => {
      buildStampCache()
      renderFrame()
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
  }

  // 进入视口自动盖章
  if (props.playOnView && rootRef.value && 'IntersectionObserver' in window) {
    viewObserver = new IntersectionObserver(
      (entries) => {
        if (!hasPlayedOnView && entries.some((e) => e.isIntersecting)) {
          hasPlayedOnView = true
          play()
          viewObserver?.disconnect()
        }
      },
      { threshold: 0.35 },
    )
    viewObserver.observe(rootRef.value)
  }
})

onBeforeUnmount(() => {
  viewObserver?.disconnect()
  themeObserver?.disconnect()
})

defineExpose({ play, reset })
</script>

<template>
  <span
    ref="rootRef"
    class="fx-rubber-stamp"
    :style="{ width: `${props.size}px`, height: `${boxHeight}px` }"
    role="img"
    :aria-label="`${props.text}${props.sub ? ' ' + props.sub : ''}印章`"
  >
    <canvas
      ref="canvasRef"
      class="fx-rubber-stamp__canvas"
      :style="{ width: `${canvasCssW}px`, height: `${canvasCssH}px` }"
    />
  </span>
</template>

<style scoped>
.fx-rubber-stamp {
  position: relative;
  display: inline-block;
  pointer-events: none;
  user-select: none;
  vertical-align: middle;
}

.fx-rubber-stamp__canvas {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: block;
  pointer-events: none;
}
</style>
