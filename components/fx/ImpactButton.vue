<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { TAU, clamp, mix, out3, hash, prefersReduced } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

export type ImpactTone = 'red' | 'ink' | 'gold'

const props = withDefaults(defineProps<{
  label?: string
  onomatopoeia?: string
  tone?: ImpactTone
}>(), {
  label: '立即体验',
  onomatopoeia: '砰！',
  tone: 'red'
})

const emit = defineEmits<{
  (e: 'impact'): void
}>()

const rootRef = ref<HTMLElement | null>(null)
const btnRef = ref<HTMLButtonElement | null>(null)
const backCanvasRef = ref<HTMLCanvasElement | null>(null)
const frontCanvasRef = ref<HTMLCanvasElement | null>(null)

// 欠阻尼弹簧解析函数：t=0 时为 from，快速过冲并收敛到 to（模拟 sakuga 弹性）
function springVal(t: number, from: number, to: number): number {
  if (t <= 0) return from
  if (t >= 0.9) return to
  const omega = 19.5
  const zeta = 0.36
  const wd = omega * Math.sqrt(1 - zeta * zeta)
  const decay = Math.exp(-zeta * omega * t)
  const osc = decay * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t))
  return to + (from - to) * osc
}

// 确定性伪随机生成器
function makeRng(seed: number) {
  let s = seed * 131 + 17
  return (a: number, b: number) => a + hash(++s) * (b - a)
}

// 读取手账主题实时色板
interface Palette {
  ink: string
  red: string
  card: string
  paper: string
  gold: string
  yellow: string
  warm: string
  redFace: string
  onRed: string
  onInk: string
}
let pal: Palette = {
  ink: '#3a342c',
  red: '#c7452a',
  card: '#fffdf8',
  paper: '#fbf6ea',
  gold: '#f6c65a',
  yellow: '#e8b64c',
  warm: '#fdf1d6',
  redFace: '#fdece5',
  onRed: '#fffdf8',
  onInk: '#fffdf8'
}

function syncPalette() {
  if (typeof window === 'undefined' || !rootRef.value) return
  const cs = getComputedStyle(rootRef.value)
  const get = (v: string, fb: string) => cs.getPropertyValue(v).trim() || fb
  pal = {
    ink: get('--ink', pal.ink),
    red: get('--red', pal.red),
    card: get('--card', pal.card),
    paper: get('--paper', pal.paper),
    gold: get('--sk-gold', pal.gold),
    yellow: get('--yellow', pal.yellow),
    warm: get('--sk-warm-4', pal.warm),
    redFace: get('--sk-red-face', pal.redFace),
    onRed: get('--sk-on-red', pal.onRed),
    onInk: get('--sk-on-ink', pal.onInk)
  }
}

// 规格常量：#1-266
const INV_DUR = 0.19          // 松手反色 0.19s
const T2_OFFSET = 0.2         // 松手 0.2s 后拉高到 1.22 倍 + 颤动弧 + 3 个烟圈
const TD_OFFSET = 1.18        // 对应 2.5 - 1.32 = 1.18s 后长出对勾并闪光
const TO_OFFSET = 2.98        // 对应 4.3 - 1.32 = 2.98s 后对勾弹回消失
const MAX_IMPACT_LIFE = 3.85

const CANVAS_PAD_X = 140
const CANVAS_PAD_Y = 128

// 交互与动画状态
let clock = 0
let isHolding = false
let pressStart = -99
let releaseTime = -99
let impactSeq = 0
let kbReleaseTimer: ReturnType<typeof setTimeout> | null = null

const isInverted = ref(false)
const checkScale = ref(0)
const btnTransform = ref('translate3d(0,0,0) scale(1,1) rotate(0deg)')

let btnW = 150
let btnH = 46
let dpr = 1
let ro: ResizeObserver | null = null
let mo: MutationObserver | null = null

function updateCanvasSize() {
  const btn = btnRef.value
  const bcv = backCanvasRef.value
  const fcv = frontCanvasRef.value
  if (!btn || !bcv || !fcv) return
  const rect = btn.getBoundingClientRect()
  btnW = Math.max(120, Math.round(rect.width))
  btnH = Math.max(42, Math.round(rect.height))
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cw = btnW + CANVAS_PAD_X * 2
  const ch = btnH + CANVAS_PAD_Y * 2
  for (const cv of [bcv, fcv]) {
    cv.width = Math.round(cw * dpr)
    cv.height = Math.round(ch * dpr)
    cv.style.width = `${cw}px`
    cv.style.height = `${ch}px`
  }
}

// === #1-266 特效绘制函数（全部采用手账配色） ===

// 背后冲击星：0.48s 展开到半径 88px，17 个尖角
function drawBurst(k: CanvasRenderingContext2D, t: number, cx: number, cy: number, seed: number) {
  const life = 0.48
  if (t < 0 || t > life) return
  const p = t / life
  const R = makeRng(seed)
  const spikes = 17
  const outer = 88 * out3(clamp(p / 0.42))
  const innerRatio = mix(0.42, 0.72, clamp(p))
  const alpha = p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45
  k.save()
  k.translate(cx, cy)
  k.globalAlpha = clamp(alpha)
  k.beginPath()
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * TAU - Math.PI / 2
    const jitter = i % 2 === 0 ? R(0.84, 1.16) : R(0.88, 1.12)
    const rad = (i % 2 === 0 ? outer : outer * innerRatio) * jitter
    const px = Math.cos(a) * rad
    const py = Math.sin(a) * rad
    if (i === 0) k.moveTo(px, py)
    else k.lineTo(px, py)
  }
  k.closePath()
  k.fillStyle = props.tone === 'gold' ? pal.red : pal.gold
  k.fill()
  k.strokeStyle = pal.ink
  k.lineWidth = 2.4
  k.lineJoin = 'round'
  k.stroke()
  k.restore()
}

// 小楔（按住时上方 3 根、松手两侧各 2 根、对勾旁 2 根）
function drawTicks(
  k: CanvasRenderingContext2D,
  t: number,
  x: number,
  y: number,
  opts: { n: number; r: number; len: number; dir: number; life: number; fan?: number; color?: string }
) {
  if (t < 0 || t > opts.life) return
  const p = t / opts.life
  const fan = opts.fan ?? 0.55
  const grow = out3(clamp(p / 0.22))
  const fade = p > 0.65 ? 1 - (p - 0.65) / 0.35 : 1
  k.save()
  k.translate(x, y)
  k.globalAlpha = clamp(fade)
  k.fillStyle = opts.color ?? pal.red
  k.strokeStyle = pal.ink
  k.lineWidth = 1.6
  for (let i = 0; i < opts.n; i++) {
    const frac = opts.n === 1 ? 0 : (i / (opts.n - 1) - 0.5) * 2
    const a = opts.dir + frac * fan
    const r0 = opts.r + p * 8
    const l = opts.len * grow * (1 - p * 0.25)
    k.save()
    k.rotate(a)
    k.beginPath()
    k.moveTo(r0, 0)
    k.lineTo(r0 + l, -3.2)
    k.lineTo(r0 + l, 3.2)
    k.closePath()
    k.fill()
    k.stroke()
    k.restore()
  }
  k.restore()
}

// 四角烟团：每团 5 朵圆泡，大小 12–16px
function drawPuff(
  k: CanvasRenderingContext2D,
  t: number,
  x: number,
  y: number,
  seed: number,
  opts: { size: number; n: number; vx: number; vy: number; life: number }
) {
  if (t < 0 || t > opts.life) return
  const p = t / opts.life
  const R = makeRng(seed)
  const ease = out3(p)
  const alpha = p < 0.5 ? 1 : 1 - (p - 0.5) / 0.5
  k.save()
  k.globalAlpha = clamp(alpha)
  for (let i = 0; i < opts.n; i++) {
    const ang = R(0, TAU)
    const spread = R(0.35, 1.05) * opts.size * ease
    const px = x + opts.vx * ease * 0.85 + Math.cos(ang) * spread
    const py = y + opts.vy * ease * 0.85 + Math.sin(ang) * spread
    const rad = opts.size * R(0.55, 1.05) * (0.45 + 0.75 * Math.sin(p * Math.PI))
    if (rad <= 0.5) continue
    k.beginPath()
    k.arc(px, py, rad, 0, TAU)
    k.fillStyle = pal.card
    k.fill()
    k.strokeStyle = pal.ink
    k.lineWidth = 2
    k.stroke()
  }
  k.restore()
}

// 晶片四散：11 片 / 底部落片，带重力与旋转
function drawShards(
  k: CanvasRenderingContext2D,
  t: number,
  x: number,
  y: number,
  seed: number,
  opts: { n: number; speed: number; size: number; life: number; arc: number; grav: number; dir?: number }
) {
  if (t < 0 || t > opts.life) return
  const p = t / opts.life
  const R = makeRng(seed)
  const colors = [pal.red, pal.gold, pal.card, pal.warm]
  const baseDir = opts.dir ?? 0
  k.save()
  k.globalAlpha = clamp(p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35)
  for (let i = 0; i < opts.n; i++) {
    const a = baseDir + (i / opts.n - 0.5) * opts.arc + R(-0.22, 0.22)
    const spd = opts.speed * R(0.55, 1.18)
    const vx = Math.cos(a) * spd
    const vy = Math.sin(a) * spd
    const px = x + vx * t * 0.62
    const py = y + vy * t * 0.62 + 0.5 * opts.grav * t * t
    const rot = R(0, TAU) + R(-8, 8) * t
    const sz = opts.size * R(0.7, 1.25) * (1 - p * 0.45)
    if (sz <= 0.5) continue
    k.save()
    k.translate(px, py)
    k.rotate(rot)
    k.beginPath()
    k.moveTo(0, -sz)
    k.lineTo(sz * 0.75, 0)
    k.lineTo(0, sz * 0.9)
    k.lineTo(-sz * 0.65, sz * 0.15)
    k.closePath()
    k.fillStyle = colors[i % colors.length]
    k.fill()
    k.strokeStyle = pal.ink
    k.lineWidth = 1.6
    k.lineJoin = 'round'
    k.stroke()
    k.restore()
  }
  k.restore()
}

// 拟声字「砰！」：宽 110px，从 0.2 倍弹簧弹到原大，旋转 -0.12 rad，寿命 1.05s
function drawSfx(k: CanvasRenderingContext2D, t: number, text: string, x: number, y: number) {
  const life = 1.05
  if (t < 0 || t > life || !text) return
  const p = t / life
  const sc = springVal(t, 0.2, 1)
  const fade = p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1
  const floatY = -p * 10
  k.save()
  k.translate(x, y + floatY)
  k.rotate(-0.12)
  k.scale(sc, sc)
  k.globalAlpha = clamp(fade)
  const fontSize = text.length <= 2 ? 42 : text.length === 3 ? 34 : 28
  k.font = `900 ${fontSize}px 'LXGW WenKai', 'Kaiti SC', sans-serif`
  k.textAlign = 'center'
  k.textBaseline = 'middle'
  // 纸色厚外框 + 墨线描边 + 朱红填充，贴纸感拉满
  k.lineJoin = 'round'
  k.lineWidth = 10
  k.strokeStyle = pal.card
  k.strokeText(text, 0, 0, 120)
  k.lineWidth = 5.5
  k.strokeStyle = pal.ink
  k.strokeText(text, 0, 0, 120)
  k.fillStyle = pal.red
  k.fillText(text, 0, 0, 120)
  k.restore()
}

// 两侧颤动弧（松手 0.2s 后）
function drawWob(k: CanvasRenderingContext2D, t: number, x: number, y: number, dir: -1 | 1) {
  const life = 0.42
  if (t < 0 || t > life) return
  const p = t / life
  const alpha = 1 - p
  const spread = p * 12
  k.save()
  k.translate(x + dir * spread, y)
  k.globalAlpha = clamp(alpha)
  k.strokeStyle = pal.ink
  k.lineWidth = 2.4
  k.lineCap = 'round'
  for (let i = 0; i < 2; i++) {
    const r = 13 + i * 7
    k.beginPath()
    if (dir < 0) k.arc(r * 0.55, 0, r, Math.PI * 0.72, Math.PI * 1.28)
    else k.arc(-r * 0.55, 0, r, -Math.PI * 0.28, Math.PI * 0.28)
    k.stroke()
  }
  k.restore()
}

// 烟圈（30、18、10 px 依次往右上飘走）
function drawDonut(
  k: CanvasRenderingContext2D,
  t: number,
  x: number,
  y: number,
  opts: { r: number; vx: number; vy: number; life: number }
) {
  if (t < 0 || t > opts.life) return
  const p = t / opts.life
  const ease = out3(p)
  const px = x + opts.vx * ease
  const py = y + opts.vy * ease
  const rad = opts.r * (0.45 + 0.65 * ease)
  const alpha = p < 0.55 ? 0.92 : 0.92 * (1 - (p - 0.55) / 0.45)
  k.save()
  k.translate(px, py)
  k.globalAlpha = clamp(alpha)
  k.strokeStyle = pal.ink
  k.lineWidth = Math.max(1.5, 4.5 * (1 - p * 0.7))
  k.beginPath()
  k.ellipse(0, 0, rad, rad * 0.62, -0.22, 0, TAU)
  k.stroke()
  k.strokeStyle = pal.card
  k.lineWidth = Math.max(1, 2.2 * (1 - p * 0.7))
  k.beginPath()
  k.ellipse(0, 0, rad - 1.5, (rad - 1.5) * 0.62, -0.22, 0, TAU)
  k.stroke()
  k.restore()
}

// 对勾闪光四角星（TD 时长出）
function drawKira(k: CanvasRenderingContext2D, t: number, x: number, y: number, r: number, life: number) {
  if (t < 0 || t > life) return
  const p = t / life
  const sc = Math.sin(p * Math.PI)
  const rad = r * sc
  if (rad <= 0.5) return
  k.save()
  k.translate(x, y)
  k.rotate(p * 0.6)
  k.globalAlpha = clamp(sc * 1.2)
  k.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const rr = i % 2 === 0 ? rad : rad * 0.28
    const px = Math.cos(a) * rr
    const py = Math.sin(a) * rr
    if (i === 0) k.moveTo(px, py)
    else k.lineTo(px, py)
  }
  k.closePath()
  k.fillStyle = pal.gold
  k.fill()
  k.strokeStyle = pal.ink
  k.lineWidth = 1.5
  k.stroke()
  k.restore()
}

function clearBoth() {
  for (const cv of [backCanvasRef.value, frontCanvasRef.value]) {
    if (!cv) continue
    const ctx = cv.getContext('2d')
    if (!ctx) continue
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cv.width / dpr, cv.height / dpr)
  }
}

const { kick } = useRaf((dt) => {
  clock += dt
  const sinceRelease = clock - releaseTime
  const hasActiveImpact = releaseTime > -50 && sinceRelease <= MAX_IMPACT_LIFE

  if (!isHolding && !hasActiveImpact) {
    if (isInverted.value) isInverted.value = false
    if (checkScale.value !== 0) checkScale.value = 0
    return
  }

  // 1) 严格按 #1-266 规格计算按钮压扁 / 反色 / 歪斜 / 拉高 / 对勾
  let s = 1
  let pop = 1
  let tiltDeg = 0

  if (isHolding) {
    s = springVal(clock - pressStart, 1, 0.78)
    isInverted.value = false
    checkScale.value = 0
  } else if (hasActiveImpact) {
    if (sinceRelease < T2_OFFSET) {
      s = springVal(sinceRelease, 0.6, 1)
    } else {
      s = springVal(sinceRelease - T2_OFFSET, 1.22, 1)
    }
    pop = springVal(sinceRelease, 1.24, 1)
    tiltDeg = springVal(sinceRelease, -5, 0)
    isInverted.value = sinceRelease >= 0 && sinceRelease < INV_DUR

    if (sinceRelease < TD_OFFSET) {
      checkScale.value = 0
    } else if (sinceRelease < TO_OFFSET) {
      checkScale.value = clamp(springVal(sinceRelease - TD_OFFSET, 0, 1), 0, 1.35)
    } else {
      checkScale.value = clamp(springVal(sinceRelease - TO_OFFSET, 1, 0), 0, 1.35)
    }
  }

  const sx = pop * (1 + (1 - s) * 0.6)
  const sy = pop * s
  btnTransform.value = `translate3d(0,0,0) rotate(${tiltDeg.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`

  // 2) 绘制双层 Canvas 特效
  const bcv = backCanvasRef.value
  const fcv = frontCanvasRef.value
  if (!bcv || !fcv) return
  const bk = bcv.getContext('2d')
  const fk = fcv.getContext('2d')
  if (!bk || !fk) return

  const cw = bcv.width / dpr
  const ch = bcv.height / dpr
  const cx = cw / 2
  const cy = ch / 2

  bk.setTransform(dpr, 0, 0, dpr, 0, 0)
  bk.clearRect(0, 0, cw, ch)
  fk.setTransform(dpr, 0, 0, dpr, 0, 0)
  fk.clearRect(0, 0, cw, ch)

  if (prefersReduced()) return

  // 按住时上方 3 根小楔指着按钮
  if (isHolding) {
    drawTicks(fk, clock - pressStart, cx, cy - btnH / 2 - 6, {
      n: 3, r: 6, len: 14, dir: -Math.PI / 2, life: 99, fan: 0.5, color: pal.red
    })
  }

  if (hasActiveImpact) {
    const dt1 = sinceRelease
    const dt2 = sinceRelease - T2_OFFSET
    const dtD = sinceRelease - TD_OFFSET
    const sd = impactSeq * 37

    // 背后冲击星（17 个尖角，0.48s 展开到 88px）
    drawBurst(bk, dt1, cx, cy, 11 + sd)

    // 松手瞬间：四角烟团、11 片晶片四散、拟声字「砰！」、两侧小楔
    const corners: [number, number][] = [[-1, -0.5], [1, -1], [-1, 0.9], [1, 1]]
    corners.forEach(([dx, dy], i) => {
      const R = makeRng(40 + i + sd)
      drawPuff(fk, dt1, cx + dx * (btnW / 2 + 6), cy + dy * (btnH / 2 + 3), 40 + i + sd, {
        size: R(12, 16),
        n: 5,
        vx: dx * 46,
        vy: dy * 30 - 6,
        life: R(0.75, 1.05)
      })
    })
    drawShards(fk, dt1, cx, cy, 21 + sd, {
      n: 11, speed: 260, size: 9, life: 0.95, arc: TAU, grav: 300
    })
    drawSfx(fk, dt1, props.onomatopoeia, cx + 8, cy - btnH / 2 - 48)
    drawTicks(fk, dt1, cx - btnW / 2 - 22, cy - btnH / 2 - 36, {
      dir: -2.4, n: 2, r: 4, len: 22, life: 0.45, color: pal.red
    })
    drawTicks(fk, dt1, cx + btnW / 2 + 32, cy - btnH / 2 - 28, {
      dir: -0.7, n: 2, r: 4, len: 22, life: 0.45, color: pal.gold
    })

    // 松手 0.2s 后：两侧颤动弧、3 个烟圈（30、18、10px）往右上飘、底部各落 2 片小晶片
    drawWob(fk, dt2, cx - btnW / 2 - 8, cy, -1)
    drawWob(fk, dt2, cx + btnW / 2 + 8, cy, 1)
    drawDonut(fk, dt2, cx + 6, cy - btnH / 2 - 20, { r: 30, vx: 22, vy: -52, life: 1.25 })
    drawDonut(fk, dt2 - 0.09, cx + 54, cy - btnH / 2 - 26, { r: 18, vx: 34, vy: -40, life: 1.1 })
    drawDonut(fk, dt2 - 0.17, cx + 86, cy - btnH / 2 - 22, { r: 10, vx: 40, vy: -30, life: 0.95 })
    drawShards(fk, dt2, cx - 30, cy + btnH / 2 + 6, 51 + sd, {
      n: 2, speed: 20, size: 6, dir: Math.PI / 2, arc: 1, grav: 380, life: 0.85
    })
    drawShards(fk, dt2, cx + 34, cy + btnH / 2 + 6, 52 + sd, {
      n: 2, speed: 20, size: 6, dir: Math.PI / 2, arc: 1, grav: 380, life: 0.85
    })

    // 对勾出现时的闪光和小楔
    drawKira(fk, dtD, cx + btnW / 2 - 14, cy + 2, 15, 1)
    drawTicks(fk, dtD, cx + btnW / 2 + 2, cy - 12, {
      dir: -0.8, n: 2, r: 6, len: 12, life: 0.5, color: pal.red
    })
  }

  if (sinceRelease > MAX_IMPACT_LIFE && !isHolding) {
    btnTransform.value = 'translate3d(0,0,0) scale(1,1) rotate(0deg)'
    checkScale.value = 0
    isInverted.value = false
    clearBoth()
  }
}, { el: rootRef })

function startPress() {
  syncPalette()
  updateCanvasSize()
  isHolding = true
  pressStart = clock
  kick()
}

function triggerImpact() {
  if (!isHolding) return
  isHolding = false
  releaseTime = clock
  impactSeq++
  emit('impact')
  if (prefersReduced()) {
    btnTransform.value = 'translate3d(0,0,0) scale(1,1) rotate(0deg)'
    return
  }
  kick()
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  btnRef.value?.setPointerCapture?.(e.pointerId)
  startPress()
}

function onPointerUp(e: PointerEvent) {
  if (btnRef.value?.hasPointerCapture?.(e.pointerId)) {
    btnRef.value.releasePointerCapture(e.pointerId)
  }
  triggerImpact()
}

function onPointerCancel() {
  isHolding = false
  btnTransform.value = 'translate3d(0,0,0) scale(1,1) rotate(0deg)'
  clearBoth()
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    if (e.repeat) return
    startPress()
    if (kbReleaseTimer) clearTimeout(kbReleaseTimer)
    kbReleaseTimer = setTimeout(() => {
      triggerImpact()
    }, 140)
  }
}

const toneClass = computed(() => `tone-${props.tone}`)

onMounted(() => {
  syncPalette()
  updateCanvasSize()
  if ('ResizeObserver' in window && btnRef.value) {
    ro = new ResizeObserver(() => updateCanvasSize())
    ro.observe(btnRef.value)
  }
  if ('MutationObserver' in window) {
    mo = new MutationObserver(() => syncPalette())
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  }
})

onBeforeUnmount(() => {
  if (kbReleaseTimer) clearTimeout(kbReleaseTimer)
  ro?.disconnect()
  mo?.disconnect()
})
</script>

<template>
  <span ref="rootRef" class="ib-root">
    <canvas ref="backCanvasRef" class="ib-canvas ib-back" aria-hidden="true" />
    <button
      ref="btnRef"
      type="button"
      class="ib-btn"
      :class="[toneClass, { 'is-inv': isInverted }]"
      :style="{ transform: btnTransform }"
      :aria-label="label"
      @pointerdown="onPointerDown"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @keydown="onKeyDown"
    >
      <span class="ib-label"><slot>{{ label }}</slot></span>
      <span
        v-if="checkScale > 0.02"
        class="ib-check"
        aria-hidden="true"
        :style="{ transform: `scale(${checkScale.toFixed(3)})` }"
      >
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
          <path
            d="M4 10.5L8.2 14.5L16.2 5.5"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
    </button>
    <canvas ref="frontCanvasRef" class="ib-canvas ib-front" aria-hidden="true" />
  </span>
</template>

<style scoped>
.ib-root {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  vertical-align: middle;
}

.ib-canvas {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.ib-back {
  z-index: 0;
}
.ib-front {
  z-index: 3;
}

.ib-btn {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 150px;
  min-height: 46px;
  padding: 10px 24px;
  border: 3.2px solid var(--ink);
  border-radius: 15px;
  box-shadow: 6px 7px 0 var(--sk-shadow);
  font-family: var(--kai);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1.2;
  user-select: none;
  touch-action: manipulation;
  will-change: transform;
  transition: background-color 0.06s linear, color 0.06s linear, border-color 0.06s linear;
}

.ib-btn.tone-red {
  background: var(--card);
  color: var(--ink);
}
.ib-btn.tone-red .ib-check {
  color: var(--red);
}

.ib-btn.tone-ink {
  background: var(--sk-warm-4);
  color: var(--ink);
}
.ib-btn.tone-ink .ib-check {
  color: var(--green);
}

.ib-btn.tone-gold {
  background: var(--sk-gold);
  color: var(--ink);
}
.ib-btn.tone-gold .ib-check {
  color: var(--red);
}

/* 松手 0.19s 反色态 */
.ib-btn.is-inv.tone-red {
  background: var(--red);
  color: var(--sk-on-red);
  border-color: var(--ink);
}
.ib-btn.is-inv.tone-ink {
  background: var(--ink);
  color: var(--sk-on-ink);
  border-color: var(--ink);
}
.ib-btn.is-inv.tone-gold {
  background: var(--ink);
  color: var(--sk-gold);
  border-color: var(--ink);
}

.ib-label {
  display: inline-block;
}

.ib-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  transform-origin: center;
}
</style>
