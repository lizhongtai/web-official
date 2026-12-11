<!--
  Motion Prompt #1-254 · MIT License (c) 2026 holo-card-3d contributors
  https://github.com/deepslit/holo-card-3d
  流麻闪卡 / Quicksand holo card (sar_quicksand)
  1:1 还原官方运动规格（3:4 卡片、0.045W 圆角、0.036W 厚度、6.4s 摆动轨迹、
  15×19 约 260 枚重力流沙亮片 + 双丝带 + 多层视差 −0.082W/−0.03W + 倒角金属边框 + 四角星芒），
  并结合 G课代表 官网星夜典藏美学升级交互倾角与主题切换。
-->
<template>
  <div
    ref="wrapRef"
    class="qh-wrap"
    :class="{ 'is-compact': compact }"
    @pointermove="onPointerMove"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @pointerdown="onPointerDown"
  >
    <canvas ref="cvRef" class="qh-canvas" aria-label="流麻闪卡 3D 全息交互展示"></canvas>
    <div v-if="showCaption" class="qh-foot">
      <span class="qh-pill">
        <i class="qh-dot" :style="{ background: accentHex }"></i>
        <span>{{ badge }}</span>
      </span>
      <span class="qh-hint">移动指针倾斜流沙 · 点击闪耀脉冲</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'

export interface QuicksandTheme {
  baseTop: string
  baseBot: string
  glowRgb: string
  sandA: [number, number, number]
  sandB: [number, number, number]
  seqC: Array<[number, number, number]>
  rimColors: [string, string, string, string]
  emTint: [number, number, number]
  accent: string
}

const PRESETS: Record<string, QuicksandTheme> = {
  // #1-254 原版深紫流麻闪卡（sar_quicksand 原作配色）
  quicksand: {
    baseTop: '#2c1c62',
    baseBot: '#110a2c',
    glowRgb: '150, 90, 255',
    sandA: [1.0, 0.55, 0.82],
    sandB: [1.0, 0.84, 0.45],
    seqC: [
      [1, 0.84, 0.42],
      [1, 0.56, 0.82],
      [0.56, 0.9, 1],
      [1, 1, 1],
    ],
    rimColors: ['#fff1bd', '#e8b954', '#9e6b20', '#ffe38e'],
    emTint: [1.0, 0.82, 0.5],
    accent: '#ffd878',
  },
  // 教师端 · 蔚蓝星穹流麻卡
  teacher: {
    baseTop: '#163566',
    baseBot: '#09142b',
    glowRgb: '96, 188, 255',
    sandA: [0.48, 0.88, 1.0],
    sandB: [1.0, 0.84, 0.46],
    seqC: [
      [0.56, 0.9, 1],
      [1, 0.84, 0.42],
      [0.64, 0.98, 0.84],
      [1, 1, 1],
    ],
    rimColors: ['#eef8ff', '#8ad2ff', '#2c6aa8', '#ffe49e'],
    emTint: [0.76, 0.93, 1.0],
    accent: '#7cd4ff',
  },
  // 家长端 · 玫瑰星河典藏卡
  parent: {
    baseTop: '#4c1b47',
    baseBot: '#190a22',
    glowRgb: '255, 128, 184',
    sandA: [1.0, 0.55, 0.82],
    sandB: [1.0, 0.86, 0.54],
    seqC: [
      [1, 0.56, 0.82],
      [1, 0.84, 0.42],
      [1, 0.78, 0.92],
      [1, 1, 1],
    ],
    rimColors: ['#ffe6f2', '#f4a2c8', '#983d6c', '#ffe29c'],
    emTint: [1.0, 0.82, 0.62],
    accent: '#ff96c4',
  },
  // 教务端 · 翡翠极光领航卡
  principal: {
    baseTop: '#123e42',
    baseBot: '#081920',
    glowRgb: '82, 240, 198',
    sandA: [0.42, 0.96, 0.78],
    sandB: [1.0, 0.85, 0.48],
    seqC: [
      [0.44, 0.96, 0.8],
      [1, 0.84, 0.42],
      [0.58, 0.9, 1],
      [1, 1, 1],
    ],
    rimColors: ['#e8fff8', '#6ee8c2', '#1d7668', '#ffe59c'],
    emTint: [0.74, 0.98, 0.84],
    accent: '#68f2c8',
  },
}

const props = withDefaults(
  defineProps<{
    preset?: 'quicksand' | 'teacher' | 'parent' | 'principal'
    title?: string
    subtitle?: string
    code?: string
    badge?: string
    compact?: boolean
    showCaption?: boolean
  }>(),
  {
    preset: 'quicksand',
    title: 'G课代表 · 星河典藏',
    subtitle: 'QUICKSAND HOLO',
    code: 'NO.0168',
    badge: 'SAR · 流麻闪卡 #1-254',
    compact: false,
    showCaption: true,
  },
)

const wrapRef = ref<HTMLElement | null>(null)
const cvRef = ref<HTMLCanvasElement | null>(null)

const theme = computed<QuicksandTheme>(() => PRESETS[props.preset] || PRESETS.quicksand)
const accentHex = computed(() => theme.value.accent)

// 15 × 19 格约 260 片亮片（严格遵循 #1-254 规格）
interface Sequin {
  gx: number
  gy: number
  r: number
  orbR: number
  orbSpd: number
  ph: number
  colIdx: number
  nx: number
  ny: number
  nz: number
  shape: number // 0=hex/diamond, 1=circle, 2=star4
}

const COLS = 15
const ROWS = 19
const sequins: Sequin[] = []

function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}

for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const idx = r * COLS + c
    // 剔除极少数边缘空隙，保持约 260 枚（15*19=285 -> ~262 枚）
    if (seeded(idx * 3.1 + 7) < 0.08) continue
    const jx = (seeded(idx * 1.7 + 1) - 0.5) * 0.72
    const jy = (seeded(idx * 2.3 + 2) - 0.5) * 0.72
    const nx = (seeded(idx * 4.1 + 3) - 0.5) * 1.15
    const ny = (seeded(idx * 5.3 + 4) - 0.5) * 1.15
    const nz = 0.72 + seeded(idx * 6.7 + 5) * 0.55
    const inv = 1 / Math.hypot(nx, ny, nz)
    sequins.push({
      gx: (c + 0.5 + jx) / COLS,
      gy: (r + 0.5 + jy) / ROWS,
      r: 0.0115 + seeded(idx * 7.9 + 6) * 0.011,
      orbR: 0.006 + seeded(idx * 8.3 + 8) * 0.008,
      orbSpd: 0.8 + seeded(idx * 9.1 + 9) * 1.35,
      ph: seeded(idx * 10.7 + 10) * Math.PI * 2,
      colIdx: Math.floor(seeded(idx * 11.3 + 11) * 4) % 4,
      nx: nx * inv,
      ny: ny * inv,
      nz: nz * inv,
      shape: idx % 7 === 0 ? 2 : idx % 3 === 0 ? 1 : 0,
    })
  }
}

let ctx: CanvasRenderingContext2D | null = null
let cw = 320
let ch = 360
let dpr = 1
let raf = 0
let visible = true
let io: IntersectionObserver | null = null
let clock = 0
let lastTs = 0

// 指针交互与脉冲状态（平滑叠加在 6.4s 自动摆动之上）
let hovering = false
let ptrX = 0
let ptrY = 0
let curPtrX = 0
let curPtrY = 0
let hoverMix = 0
let pulseEnergy = 0

// 重力流沙阻尼偏移（倾角越大，亮片与丝带越顺势朝低处滑动）
let sandOffX = 0
let sandOffY = 0

watch(
  () => [props.preset, props.title, props.code],
  () => {
    pulseEnergy = Math.min(1.4, pulseEnergy + 0.95)
  },
)

function onPointerEnter() {
  hovering = true
}

function onPointerLeave() {
  hovering = false
}

function onPointerMove(e: PointerEvent) {
  const el = wrapRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  ptrX = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1
  ptrY = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1
  hovering = true
}

function onPointerDown() {
  pulseEnergy = Math.min(1.6, pulseEnergy + 1.15)
}

function resize() {
  const el = wrapRef.value
  const cv = cvRef.value
  if (!el || !cv) return
  cw = Math.max(200, el.clientWidth)
  ch = Math.max(240, el.clientHeight - (props.showCaption ? 34 : 0))
  dpr = Math.min(1.5, window.devicePixelRatio || 1)
  cv.width = Math.round(cw * dpr)
  cv.height = Math.round(ch * dpr)
  cv.style.width = `${cw}px`
  cv.style.height = `${ch}px`
  ctx = cv.getContext('2d')
}

function roundRectPath(k: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w * 0.5, h * 0.5)
  k.beginPath()
  k.moveTo(x + rr, y)
  k.arcTo(x + w, y, x + w, y + h, rr)
  k.arcTo(x + w, y + h, x, y + h, rr)
  k.arcTo(x, y + h, x, y, rr)
  k.arcTo(x, y, x + w, y, rr)
  k.closePath()
}

function drawStar5(k: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number) {
  k.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rad = i % 2 === 0 ? outerR : innerR
    const px = cx + Math.cos(a) * rad
    const py = cy + Math.sin(a) * rad
    if (i === 0) k.moveTo(px, py)
    else k.lineTo(px, py)
  }
  k.closePath()
}

function drawCrossStar(k: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, color = '#fff7d6') {
  if (alpha <= 0.02 || r <= 0.5) return
  k.save()
  k.translate(x, y)
  k.globalAlpha = Math.min(1, alpha)
  k.fillStyle = color
  // 四角十字星芒
  k.beginPath()
  const t = r * 0.17
  k.moveTo(0, -r)
  k.quadraticCurveTo(t, -t, r, 0)
  k.quadraticCurveTo(t, t, 0, r)
  k.quadraticCurveTo(-t, t, -r, 0)
  k.quadraticCurveTo(-t, -t, 0, -r)
  k.closePath()
  k.fill()
  // 中心亮点
  k.beginPath()
  k.arc(0, 0, r * 0.2, 0, Math.PI * 2)
  k.fillStyle = '#ffffff'
  k.fill()
  k.restore()
}

function drawFrame(dt: number) {
  if (!ctx) return
  const k = ctx
  const th = theme.value
  clock += dt

  // 平滑混合指针交互与 6.4s 自动摆动
  const hmTarget = hovering ? 1 : 0
  hoverMix += (hmTarget - hoverMix) * Math.min(1, dt * 6.5)
  curPtrX += (ptrX - curPtrX) * Math.min(1, dt * 8.5)
  curPtrY += (ptrY - curPtrY) * Math.min(1, dt * 8.5)
  if (pulseEnergy > 0.001) pulseEnergy *= Math.pow(0.14, dt)
  else pulseEnergy = 0

  // #1-254 精确 6.4 秒周期运动参数：
  // yaw = 24°·sin α, pitch = 11.5°·sin 2α, roll = 1.6°·sin α, 上下浮动 1.3%
  const CYCLE = 6.4
  const alpha = ((clock % CYCLE) / CYCLE) * Math.PI * 2
  const autoYaw = ((24 * Math.PI) / 180) * Math.sin(alpha)
  const autoPitch = ((11.5 * Math.PI) / 180) * Math.sin(alpha * 2)
  const autoRoll = ((1.6 * Math.PI) / 180) * Math.sin(alpha)

  const ptrYaw = curPtrX * ((26 * Math.PI) / 180)
  const ptrPitch = -curPtrY * ((16 * Math.PI) / 180)
  const ptrRoll = curPtrX * ((2.6 * Math.PI) / 180)

  const yaw = autoYaw * (1 - hoverMix * 0.72) + ptrYaw * hoverMix
  const pitch = autoPitch * (1 - hoverMix * 0.72) + ptrPitch * hoverMix
  const roll = autoRoll * (1 - hoverMix * 0.72) + ptrRoll * hoverMix

  // 卡片 3:4 比例（按舞台尺寸等比放大，保留圆角 0.045W 与厚度 0.036W）
  const maxH = ch * 0.82
  const maxW = cw * 0.78
  let cardW = Math.min(maxW, maxH * 0.75)
  let cardH = cardW / 0.75
  if (cardH > maxH) {
    cardH = maxH
    cardW = cardH * 0.75
  }
  const rad = cardW * 0.045
  const thick = cardW * 0.036
  const floatY = -Math.sin(alpha) * cardH * 0.013

  // 重力驱动流沙整体朝低处滑动（带粘滞液态阻尼）
  const gravX = Math.sin(yaw) * 0.165
  const gravY = -Math.sin(pitch) * 0.145
  sandOffX += (gravX - sandOffX) * Math.min(1, dt * 4.2)
  sandOffY += (gravY - sandOffY) * Math.min(1, dt * 4.2)

  // 旋转光照方向向量 L 与半程向量 H（随角度转动）
  const lightAng = alpha + yaw * 1.45
  const lx = Math.cos(lightAng) * 0.62
  const ly = -0.35 + Math.sin(lightAng) * 0.42
  const lz = 0.72
  const linv = 1 / Math.hypot(lx, ly, lz)
  const Lx = lx * linv
  const Ly = ly * linv
  const Lz = lz * linv
  // 视线方向 V 受卡片旋转相对偏移
  const vx = -Math.sin(yaw) * 0.58
  const vy = Math.sin(pitch) * 0.58
  const vz = Math.cos(yaw) * Math.cos(pitch)
  let hx = Lx + vx
  let hy = Ly + vy
  let hz = Lz + vz
  const hinv = 1 / Math.max(0.001, Math.hypot(hx, hy, hz))
  hx *= hinv
  hy *= hinv
  hz *= hinv

  k.setTransform(dpr, 0, 0, dpr, 0, 0)
  k.clearRect(0, 0, cw, ch)

  const cx = cw * 0.5
  const cy = ch * 0.5 + floatY

  // 台面环境柔光（跟随卡片摇曳微移）
  const glowR = cardH * 0.66
  const bgGlow = k.createRadialGradient(
    cx + Math.sin(yaw) * 18,
    cy + 14,
    8,
    cx,
    cy + 10,
    glowR,
  )
  bgGlow.addColorStop(0, `rgba(${th.glowRgb}, ${(0.28 + pulseEnergy * 0.14).toFixed(3)})`)
  bgGlow.addColorStop(0.55, `rgba(${th.glowRgb}, 0.08)`)
  bgGlow.addColorStop(1, 'rgba(0,0,0,0)')
  k.fillStyle = bgGlow
  k.fillRect(0, 0, cw, ch)

  // 台面投影椭圆
  k.save()
  k.translate(cx - Math.sin(yaw) * 14, cy + cardH * 0.53)
  k.scale(1, 0.2)
  const shG = k.createRadialGradient(0, 0, 4, 0, 0, cardW * 0.68)
  shG.addColorStop(0, 'rgba(2, 4, 14, 0.62)')
  shG.addColorStop(1, 'rgba(2, 4, 14, 0)')
  k.fillStyle = shG
  k.beginPath()
  k.arc(0, 0, cardW * 0.68, 0, Math.PI * 2)
  k.fill()
  k.restore()

  // 伪 3D 透视投影变换（yaw / pitch 压缩与斜切 + roll）
  const cosY = Math.cos(yaw)
  const cosP = Math.cos(pitch)
  const skewX = Math.sin(yaw) * Math.sin(pitch) * 0.24
  const skewY = -Math.sin(yaw) * 0.085

  k.save()
  k.translate(cx, cy)
  k.rotate(roll)
  k.transform(cosY, skewY, skewX, cosP, 0, 0)

  const x0 = -cardW * 0.5
  const y0 = -cardH * 0.5

  // ── 0. 卡片 3D 金属厚度侧壁（厚 0.036W，按偏航/俯仰方向挤出）──
  const extX = -Math.sin(yaw) * thick * 2.15
  const extY = Math.sin(pitch) * thick * 2.15
  const steps = 6
  for (let s = steps; s >= 1; s--) {
    const f = s / steps
    roundRectPath(k, x0 + extX * f, y0 + extY * f, cardW, cardH, rad)
    k.fillStyle = s === steps ? th.rimColors[2] : s % 2 === 0 ? th.rimColors[1] : th.rimColors[3]
    k.fill()
  }

  // ── 裁剪入卡面内部流麻腔体 ──
  k.save()
  roundRectPath(k, x0, y0, cardW, cardH, rad)
  k.clip()

  // 1. 底层深色底纹（视差深度 −0.082W）
  const pxBg = Math.sin(yaw) * cardW * 0.082 * 2.2
  const pyBg = -Math.sin(pitch) * cardW * 0.082 * 2.2
  const baseGrad = k.createLinearGradient(x0, y0, x0 + cardW * 0.6, y0 + cardH)
  baseGrad.addColorStop(0, th.baseTop)
  baseGrad.addColorStop(1, th.baseBot)
  k.fillStyle = baseGrad
  k.fillRect(x0 - 4, y0 - 4, cardW + 8, cardH + 8)

  // 底层淡星芒箔（−0.082W 视差）
  k.save()
  k.translate(pxBg, pyBg - cardH * 0.06)
  const rayCount = 24
  const rayR = cardH * 0.78
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * Math.PI * 2 + alpha * 0.18
    const a1 = a0 + (Math.PI / rayCount) * 0.55
    k.beginPath()
    k.moveTo(0, 0)
    k.arc(0, 0, rayR, a0, a1)
    k.closePath()
    k.fillStyle = i % 2 === 0 ? `rgba(${th.glowRgb}, 0.11)` : 'rgba(255, 240, 200, 0.045)'
    k.fill()
  }
  // 细密星盘同心圆纹
  k.strokeStyle = 'rgba(255, 224, 150, 0.14)'
  k.lineWidth = 0.85
  k.beginPath()
  k.arc(0, 0, cardW * 0.34, 0, Math.PI * 2)
  k.stroke()
  k.setLineDash([3, 5])
  k.beginPath()
  k.arc(0, 0, cardW * 0.44, 0, Math.PI * 2)
  k.stroke()
  k.setLineDash([])
  k.restore()

  // 2. 两条波动流沙丝带（粉金双带，随重力与周期起伏）
  const ribbonSpecs = [
    { col: th.sandA, yBase: 0.36, amp: 0.11, freq: 2.35, ph: 0.4, w: cardH * 0.145 },
    { col: th.sandB, yBase: 0.64, amp: 0.1, freq: 2.05, ph: 2.5, w: cardH * 0.135 },
  ]
  for (let ri = 0; ri < ribbonSpecs.length; ri++) {
    const rb = ribbonSpecs[ri]
    const rCol = `rgb(${Math.round(rb.col[0] * 255)}, ${Math.round(rb.col[1] * 255)}, ${Math.round(rb.col[2] * 255)})`
    const ryMid = y0 + (rb.yBase + sandOffY * 0.78) * cardH
    const rGrad = k.createLinearGradient(x0, ryMid - rb.w, x0 + cardW, ryMid + rb.w)
    rGrad.addColorStop(0, `rgba(${Math.round(rb.col[0] * 255)}, ${Math.round(rb.col[1] * 255)}, ${Math.round(rb.col[2] * 255)}, 0.06)`)
    rGrad.addColorStop(0.5, `rgba(${Math.round(rb.col[0] * 255)}, ${Math.round(rb.col[1] * 255)}, ${Math.round(rb.col[2] * 255)}, 0.42)`)
    rGrad.addColorStop(1, `rgba(${Math.round(rb.col[0] * 255)}, ${Math.round(rb.col[1] * 255)}, ${Math.round(rb.col[2] * 255)}, 0.08)`)

    k.save()
    k.beginPath()
    const segs = 18
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const sx = x0 - cardW * 0.08 + t * cardW * 1.16 + sandOffX * cardW * 0.45
      const wave =
        Math.sin(t * Math.PI * rb.freq + clock * 1.35 + rb.ph) * cardH * rb.amp +
        Math.cos(t * Math.PI * 1.3 - clock * 0.9 + ri) * cardH * 0.03
      const sy = ryMid + wave - rb.w * 0.46
      if (i === 0) k.moveTo(sx, sy)
      else k.lineTo(sx, sy)
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs
      const sx = x0 - cardW * 0.08 + t * cardW * 1.16 + sandOffX * cardW * 0.45
      const wave =
        Math.sin(t * Math.PI * rb.freq + clock * 1.35 + rb.ph) * cardH * rb.amp +
        Math.cos(t * Math.PI * 1.3 - clock * 0.9 + ri) * cardH * 0.03
      const sy = ryMid + wave + rb.w * 0.46
      k.lineTo(sx, sy)
    }
    k.closePath()
    k.fillStyle = rGrad
    k.fill()

    // 丝带高光细边
    k.strokeStyle = rCol
    k.globalAlpha = 0.28 + Math.abs(Math.sin(alpha + ri)) * 0.2
    k.lineWidth = 1.1
    k.stroke()
    k.restore()
  }

  // 3. 15×19 约 260 枚亮片（重力滑动 + 微圆轨 + 法线与半程向量锐利闪光）
  const pxSeq = Math.sin(yaw) * cardW * 0.052 * 2.1
  const pySeq = -Math.sin(pitch) * cardW * 0.052 * 2.1
  for (let i = 0; i < sequins.length; i++) {
    const s = sequins[i]
    const ox = Math.cos(clock * s.orbSpd + s.ph) * s.orbR
    const oy = Math.sin(clock * s.orbSpd + s.ph) * s.orbR
    // 流沙朝低处聚合 + 软边界包裹
    let u = s.gx + sandOffX * 0.92 + ox
    let v = s.gy + sandOffY * 0.92 + oy
    u = Math.max(0.05, Math.min(0.95, u))
    v = Math.max(0.06, Math.min(0.94, v))

    const sx = x0 + u * cardW + pxSeq * 0.55
    const sy = y0 + v * cardH + pySeq * 0.55

    // 半程向量镜面反射锐利闪光：pow(max(0, dot(N, H)), 14)
    const ndh = Math.max(0, s.nx * hx + s.ny * hy + s.nz * hz)
    const spec = Math.pow(ndh, 11)
    const baseA = 0.16 + spec * 0.84 + pulseEnergy * 0.25 * ndh
    if (baseA < 0.12) continue

    const col = th.seqC[s.colIdx]
    const rr = s.r * cardW * (0.85 + spec * 0.65)
    const r255 = Math.min(255, Math.round((col[0] + spec * 0.55) * 255))
    const g255 = Math.min(255, Math.round((col[1] + spec * 0.55) * 255))
    const b255 = Math.min(255, Math.round((col[2] + spec * 0.55) * 255))
    k.fillStyle = `rgba(${r255}, ${g255}, ${b255}, ${Math.min(1, baseA).toFixed(3)})`

    if (s.shape === 1) {
      k.beginPath()
      k.arc(sx, sy, rr, 0, Math.PI * 2)
      k.fill()
    } else if (s.shape === 2 && spec > 0.35) {
      drawCrossStar(k, sx, sy, rr * 2.3, Math.min(1, baseA), `rgb(${r255},${g255},${b255})`)
    } else {
      // 菱形/六角亮片随自身相位轻旋
      const ang = s.ph + clock * 0.55
      const ca = Math.cos(ang) * rr
      const sa = Math.sin(ang) * rr
      k.beginPath()
      k.moveTo(sx + ca, sy + sa)
      k.lineTo(sx - sa * 0.68, sy + ca * 0.68)
      k.lineTo(sx - ca, sy - sa)
      k.lineTo(sx + sa * 0.68, sy - ca * 0.68)
      k.closePath()
      k.fill()
    }
  }

  // 4. 悬浮金色五角星徽章（视差深度 −0.03W）
  const pxEm = Math.sin(yaw) * cardW * 0.03 * 2.2
  const pyEm = -Math.sin(pitch) * cardW * 0.03 * 2.2
  const emX = pxEm
  const emY = -cardH * 0.07 + pyEm
  const starOuter = cardW * 0.255
  const starInner = starOuter * 0.43

  // 徽章柔和背光
  const emHalo = k.createRadialGradient(emX, emY, 2, emX, emY, starOuter * 1.45)
  emHalo.addColorStop(0, `rgba(${Math.round(th.emTint[0] * 255)}, ${Math.round(th.emTint[1] * 255)}, ${Math.round(th.emTint[2] * 255)}, 0.44)`)
  emHalo.addColorStop(1, 'rgba(0,0,0,0)')
  k.fillStyle = emHalo
  k.beginPath()
  k.arc(emX, emY, starOuter * 1.45, 0, Math.PI * 2)
  k.fill()

  // 徽章阴影层
  k.save()
  k.translate(emX - Math.sin(yaw) * 4, emY + 5)
  drawStar5(k, 0, 0, starOuter, starInner)
  k.fillStyle = 'rgba(8, 4, 20, 0.42)'
  k.fill()
  k.restore()

  // 金色浮雕五角星本体
  const starGrad = k.createLinearGradient(
    emX - starOuter,
    emY - starOuter,
    emX + starOuter,
    emY + starOuter,
  )
  starGrad.addColorStop(0, '#fff9db')
  starGrad.addColorStop(0.45, `rgb(${Math.round(th.emTint[0] * 255)}, ${Math.round(th.emTint[1] * 255)}, ${Math.round(th.emTint[2] * 255)})`)
  starGrad.addColorStop(1, '#a9711e')
  drawStar5(k, emX, emY, starOuter, starInner)
  k.fillStyle = starGrad
  k.fill()
  k.strokeStyle = 'rgba(255, 250, 224, 0.85)'
  k.lineWidth = 1.2
  k.stroke()

  // 徽章中央刻面高光星线
  k.strokeStyle = 'rgba(255, 255, 255, 0.45)'
  k.lineWidth = 0.8
  k.beginPath()
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5
    k.moveTo(emX, emY)
    k.lineTo(emX + Math.cos(a) * starOuter * 0.9, emY + Math.sin(a) * starOuter * 0.9)
  }
  k.stroke()

  // 5. 底部名牌与三颗小钻（#1-254 原作「名牌三颗小钻」细节，匹配官网品牌信息）
  const plateW = cardW * 0.82
  const plateH = cardH * 0.21
  const plateX = -plateW * 0.5 + pxEm * 0.45
  const plateY = cardH * 0.235 + pyEm * 0.45

  roundRectPath(k, plateX, plateY, plateW, plateH, cardW * 0.032)
  const plateG = k.createLinearGradient(plateX, plateY, plateX + plateW, plateY + plateH)
  plateG.addColorStop(0, 'rgba(14, 12, 34, 0.78)')
  plateG.addColorStop(1, 'rgba(24, 18, 52, 0.62)')
  k.fillStyle = plateG
  k.fill()
  k.strokeStyle = 'rgba(255, 224, 150, 0.42)'
  k.lineWidth = 1
  k.stroke()

  // 名牌上方三颗菱形小钻
  const diaY = plateY + plateH * 0.22
  const diaOffsets = [-plateW * 0.14, 0, plateW * 0.14]
  for (let di = 0; di < 3; di++) {
    const dx = plateX + plateW * 0.5 + diaOffsets[di]
    const dr = di === 1 ? cardW * 0.022 : cardW * 0.015
    k.beginPath()
    k.moveTo(dx, diaY - dr)
    k.lineTo(dx + dr * 0.85, diaY)
    k.lineTo(dx, diaY + dr)
    k.lineTo(dx - dr * 0.85, diaY)
    k.closePath()
    k.fillStyle = di === 1 ? '#fff7d6' : th.accent
    k.fill()
  }

  // 名牌文字
  k.textAlign = 'center'
  k.textBaseline = 'middle'
  k.fillStyle = '#fff9eb'
  k.font = `700 ${Math.max(10, Math.round(cardW * 0.072))}px "Songti SC", "Noto Serif SC", serif`
  k.fillText(props.title, plateX + plateW * 0.5, plateY + plateH * 0.57)

  k.fillStyle = 'rgba(255, 222, 146, 0.8)'
  k.font = `600 ${Math.max(8, Math.round(cardW * 0.044))}px ui-monospace, SFMono-Regular, monospace`
  k.fillText(`${props.subtitle} · ${props.code}`, plateX + plateW * 0.5, plateY + plateH * 0.82)

  // 6. 卡面斜向扫光与顶层全息箔光（topG: 0.12）
  const sweepPos = Math.sin(alpha * 1.0 + yaw * 1.8) * cardW * 0.95
  const sweepGrad = k.createLinearGradient(
    sweepPos - cardW * 0.45,
    y0,
    sweepPos + cardW * 0.45,
    y0 + cardH,
  )
  sweepGrad.addColorStop(0, 'rgba(255, 255, 255, 0)')
  sweepGrad.addColorStop(0.42, `rgba(${th.glowRgb}, ${(0.12 + pulseEnergy * 0.12).toFixed(3)})`)
  sweepGrad.addColorStop(0.5, `rgba(255, 252, 236, ${(0.28 + pulseEnergy * 0.22).toFixed(3)})`)
  sweepGrad.addColorStop(0.58, 'rgba(130, 226, 255, 0.12)')
  sweepGrad.addColorStop(1, 'rgba(255, 255, 255, 0)')
  k.fillStyle = sweepGrad
  k.fillRect(x0, y0, cardW, cardH)

  k.restore() // 结束卡面裁剪

  // 7. 倒角金色金属边框（HC_GOLD）
  const rimGrad = k.createLinearGradient(
    x0 + Math.cos(lightAng) * cardW * 0.5,
    y0 + Math.sin(lightAng) * cardH * 0.5,
    x0 + cardW - Math.cos(lightAng) * cardW * 0.5,
    y0 + cardH - Math.sin(lightAng) * cardH * 0.5,
  )
  rimGrad.addColorStop(0, th.rimColors[0])
  rimGrad.addColorStop(0.32, th.rimColors[1])
  rimGrad.addColorStop(0.68, th.rimColors[2])
  rimGrad.addColorStop(1, th.rimColors[3])

  roundRectPath(k, x0, y0, cardW, cardH, rad)
  k.strokeStyle = rimGrad
  k.lineWidth = Math.max(2.6, cardW * 0.022)
  k.stroke()

  // 内倒角细金线
  const inset = Math.max(4, cardW * 0.032)
  roundRectPath(k, x0 + inset, y0 + inset, cardW - inset * 2, cardH - inset * 2, Math.max(2, rad * 0.72))
  k.strokeStyle = 'rgba(255, 244, 204, 0.36)'
  k.lineWidth = 0.9
  k.stroke()

  // 8. 边框角与徽章顶端四角十字星芒闪烁
  const sp1 = Math.pow(0.5 + 0.5 * Math.sin(alpha * 2 + 0.6), 4) + pulseEnergy * 0.5
  const sp2 = Math.pow(0.5 + 0.5 * Math.sin(alpha * 2 + 2.4), 4) + pulseEnergy * 0.4
  const sp3 = Math.pow(0.5 + 0.5 * Math.sin(alpha * 2 + 4.1), 4) + pulseEnergy * 0.6
  drawCrossStar(k, x0 + rad * 0.9, y0 + rad * 0.9, cardW * 0.095 * (0.4 + sp1 * 0.75), sp1 * 0.95)
  drawCrossStar(k, x0 + cardW - rad * 0.9, y0 + cardH - rad * 0.9, cardW * 0.085 * (0.4 + sp2 * 0.75), sp2 * 0.9)
  drawCrossStar(k, emX, emY - starOuter * 0.95, cardW * 0.11 * (0.35 + sp3 * 0.8), sp3)

  k.restore()
}

function tick(now: number) {
  if (!visible) {
    raf = 0
    return
  }
  const dt = lastTs ? Math.min(0.05, (now - lastTs) * 0.001) : 0.016
  lastTs = now
  drawFrame(dt)
  raf = requestAnimationFrame(tick)
}

onMounted(() => {
  resize()
  window.addEventListener('resize', resize)
  if (wrapRef.value && typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        if (visible && !raf) {
          lastTs = 0
          raf = requestAnimationFrame(tick)
        }
      },
      { rootMargin: '120px 0px', threshold: 0.01 },
    )
    io.observe(wrapRef.value)
  }
  raf = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  window.removeEventListener('resize', resize)
  io?.disconnect()
})
</script>

<style scoped>
.qh-wrap {
  position: relative;
  width: 100%;
  height: clamp(290px, 37vh, 388px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: grab;
  user-select: none;
  touch-action: pan-y;
}
.qh-wrap:active {
  cursor: grabbing;
}
.qh-wrap.is-compact {
  height: clamp(248px, 31vh, 320px);
}
.qh-canvas {
  display: block;
}
.qh-foot {
  margin-top: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}
.qh-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(255, 224, 150, 0.09);
  border: 1px solid rgba(255, 224, 150, 0.24);
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 10px;
  letter-spacing: 0.08em;
  color: rgba(255, 236, 192, 0.92);
}
.qh-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  box-shadow: 0 0 8px currentColor;
}
.qh-hint {
  font-size: 11px;
  color: rgba(214, 224, 248, 0.62);
}
</style>
