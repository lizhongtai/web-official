<template>
  <!--
    Motion Prompt #1-047 · 3D 环形轮播 (MIT License (c) 2026 Hannah)
    × Motion Prompt #1-254 · 流麻闪卡 Quicksand holo card (MIT License (c) 2026 holo-card-3d contributors)
    V43 深度融合升级：
    将 3D 可拖拽全息星海环轨中的 8 张卡片 1:1 升级为真正的「流麻闪卡」——
    每张卡片均具备 3:4 比例、0.036W 3D 金属厚度侧壁、−0.082W 星芒底纹视差、
    双色流动丝带、约 260 枚重力流沙亮片（法线×半程向量锐利闪光）、−0.03W 浮雕金星徽章、
    三钻名牌、斜向全息扫光、倒角金边与四角十字星芒；背面翻显鎏金 G 徽印。
  -->
  <div ref="rootRef" class="rc-museum">
    <div class="rc-canvas-wrap">
      <canvas
        ref="canvasRef"
        class="rc-canvas"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
        @pointerleave="onLeave"
      ></canvas>
    </div>

    <div class="rc-controls">
      <button type="button" class="rc-nav" @click="stepRing(-1)">← 上一张</button>
      <div class="rc-focus-info">
        <span class="rc-role-pill">{{ CARDS[frontIdx].role }}</span>
        <strong>{{ CARDS[frontIdx].title }}</strong>
        <span class="rc-sep">·</span>
        <span class="rc-desc">{{ CARDS[frontIdx].desc }}</span>
      </div>
      <button type="button" class="rc-nav" @click="stepRing(1)">下一张 →</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface HoloRingCard {
  role: string
  roleKey: 'teacher' | 'parent' | 'principal'
  title: string
  sub: string
  code: string
  desc: string
  tag: string
  baseTop: string
  baseBot: string
  glowRgb: string
  sandA: [number, number, number]
  sandB: [number, number, number]
  seqC: Array<[number, number, number]>
  rim: [string, string, string, string]
  emTint: [number, number, number]
}

const CARDS: HoloRingCard[] = [
  {
    role: '教师端',
    roleKey: 'teacher',
    title: '四维排课',
    sub: 'ZERO CONFLICT',
    code: 'NO.01',
    desc: '时间、教室、老师、学员自动避让零冲突',
    tag: '壹',
    // #1-254 原版深紫流麻闪卡配色（sar_quicksand）
    baseTop: '#2c1c62',
    baseBot: '#110a2c',
    glowRgb: '150, 90, 255',
    sandA: [1.0, 0.55, 0.82],
    sandB: [1.0, 0.84, 0.45],
    seqC: [[1, 0.84, 0.42], [1, 0.56, 0.82], [0.56, 0.9, 1], [1, 1, 1]],
    rim: ['#fff1bd', '#e8b954', '#9e6b20', '#ffe38e'],
    emTint: [1.0, 0.82, 0.5],
  },
  {
    role: '家长端',
    roleKey: 'parent',
    title: '朱印票根',
    sub: 'TICKET STUB',
    code: 'NO.02',
    desc: '消课瞬间微信弹出电影票质感电子存根',
    tag: '贰',
    baseTop: '#4e1828',
    baseBot: '#1a0810',
    glowRgb: '255, 118, 128',
    sandA: [1.0, 0.52, 0.46],
    sandB: [1.0, 0.85, 0.48],
    seqC: [[1, 0.84, 0.42], [1, 0.52, 0.56], [1, 0.78, 0.62], [1, 1, 1]],
    rim: ['#fff2c4', '#eab756', '#9a5822', '#ffe092'],
    emTint: [1.0, 0.82, 0.52],
  },
  {
    role: '学员端',
    roleKey: 'parent',
    title: '成长手账',
    sub: 'GROWTH BOOK',
    code: 'NO.03',
    desc: '每次课堂评语与作品自动汇集成册',
    tag: '叁',
    baseTop: '#163566',
    baseBot: '#09142b',
    glowRgb: '104, 188, 255',
    sandA: [0.5, 0.88, 1.0],
    sandB: [1.0, 0.84, 0.46],
    seqC: [[0.56, 0.9, 1], [1, 0.84, 0.42], [0.76, 0.88, 1], [1, 1, 1]],
    rim: ['#f2f8ff', '#a2d6ff', '#3a6ea8', '#ffe49e'],
    emTint: [0.84, 0.94, 1.0],
  },
  {
    role: '教务端',
    roleKey: 'principal',
    title: '课时账本',
    sub: 'CLEAR LEDGER',
    code: 'NO.04',
    desc: '余课、续费、请假补课一笔笔清清楚楚',
    tag: '肆',
    baseTop: '#3e2b12',
    baseBot: '#181007',
    glowRgb: '255, 204, 102',
    sandA: [1.0, 0.82, 0.42],
    sandB: [1.0, 0.64, 0.44],
    seqC: [[1, 0.86, 0.46], [1, 0.72, 0.48], [1, 0.94, 0.76], [1, 1, 1]],
    rim: ['#fff5cc', '#e8b954', '#8e6018', '#ffe492'],
    emTint: [1.0, 0.86, 0.52],
  },
  {
    role: '教师端',
    roleKey: 'teacher',
    title: '语音点评',
    sub: 'VOICE NOTE',
    code: 'NO.05',
    desc: '下课 30 秒完成批改与语音手账反馈',
    tag: '伍',
    baseTop: '#4a1b4a',
    baseBot: '#190922',
    glowRgb: '242, 126, 204',
    sandA: [1.0, 0.56, 0.84],
    sandB: [1.0, 0.86, 0.54],
    seqC: [[1, 0.56, 0.82], [1, 0.84, 0.42], [0.78, 0.72, 1], [1, 1, 1]],
    rim: ['#ffe8f5', '#f0a6ce', '#8e3b6e', '#ffe49e'],
    emTint: [1.0, 0.82, 0.66],
  },
  {
    role: '家长端',
    roleKey: 'parent',
    title: '请假调课',
    sub: 'FAST SWAP',
    code: 'NO.06',
    desc: '手机一键请假，自动同步老师与教室空位',
    tag: '陆',
    baseTop: '#123e42',
    baseBot: '#081920',
    glowRgb: '82, 240, 198',
    sandA: [0.44, 0.96, 0.8],
    sandB: [1.0, 0.85, 0.48],
    seqC: [[0.44, 0.96, 0.8], [1, 0.84, 0.42], [0.58, 0.9, 1], [1, 1, 1]],
    rim: ['#e8fff8', '#74e6c2', '#1d7668', '#ffe59c'],
    emTint: [0.76, 0.98, 0.86],
  },
  {
    role: '学员端',
    roleKey: 'parent',
    title: '荣誉勋章',
    sub: 'HONOR BADGE',
    code: 'NO.07',
    desc: '全勤、进步、结业自动点亮专属纸艺徽章',
    tag: '柒',
    baseTop: '#2e1d5c',
    baseBot: '#120b28',
    glowRgb: '184, 134, 255',
    sandA: [0.78, 0.62, 1.0],
    sandB: [1.0, 0.84, 0.45],
    seqC: [[1, 0.84, 0.42], [0.8, 0.62, 1], [0.56, 0.9, 1], [1, 1, 1]],
    rim: ['#fff1bd', '#d6b0ff', '#6c42a8', '#ffe38e'],
    emTint: [1.0, 0.84, 0.56],
  },
  {
    role: '教务端',
    roleKey: 'principal',
    title: '温和续课',
    sub: 'GENTLE REMIND',
    code: 'NO.08',
    desc: '余课不足自动生成暖心手写体续课便签',
    tag: '捌',
    baseTop: '#47241a',
    baseBot: '#1c0d0a',
    glowRgb: '255, 168, 96',
    sandA: [1.0, 0.68, 0.46],
    sandB: [1.0, 0.86, 0.54],
    seqC: [[1, 0.84, 0.42], [1, 0.62, 0.44], [1, 0.88, 0.72], [1, 1, 1]],
    rim: ['#fff2cc', '#f0b668', '#985420', '#ffe49e'],
    emTint: [1.0, 0.84, 0.54],
  },
]

const props = defineProps<{
  focusRole?: 'teacher' | 'parent' | 'principal'
}>()

const emit = defineEmits<{
  'focus-change': [roleKey: 'teacher' | 'parent' | 'principal']
}>()

// 舞台与卡片精确 3:4 规格（CW=144, CH=192, 圆角 0.045W, 厚度 0.036W）
const W = 960
const H = 376
const N = CARDS.length
const R = 352
const CW = 144
const CH = 192
const CR = CW * 0.045
const THICK = CW * 0.036
const REV_SPEED = (Math.PI * 2) / 28

// 15×19 约 260 枚流麻亮片表（前排焦点卡全量渲染，侧排卡按步长抽样兼顾 60fps）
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
}
const SEQUINS: Sequin[] = []
function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return x - Math.floor(x)
}
for (let r = 0; r < 19; r++) {
  for (let c = 0; c < 15; c++) {
    const idx = r * 15 + c
    if (seeded(idx * 3.1 + 7) < 0.08) continue
    const jx = (seeded(idx * 1.7 + 1) - 0.5) * 0.72
    const jy = (seeded(idx * 2.3 + 2) - 0.5) * 0.72
    const nx = (seeded(idx * 4.1 + 3) - 0.5) * 1.2
    const ny = (seeded(idx * 5.3 + 4) - 0.5) * 1.2
    const nz = 0.7 + seeded(idx * 6.7 + 5) * 0.55
    const inv = 1 / Math.hypot(nx, ny, nz)
    SEQUINS.push({
      gx: (c + 0.5 + jx) / 15,
      gy: (r + 0.5 + jy) / 19,
      r: 0.0115 + seeded(idx * 7.9 + 6) * 0.0105,
      orbR: 0.006 + seeded(idx * 8.3 + 8) * 0.0075,
      orbSpd: 0.85 + seeded(idx * 9.1 + 9) * 1.3,
      ph: seeded(idx * 10.7 + 10) * Math.PI * 2,
      colIdx: Math.floor(seeded(idx * 11.3 + 11) * 4) % 4,
      nx: nx * inv,
      ny: ny * inv,
      nz: nz * inv,
    })
  }
}

const rootRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const frontIdx = ref(0)

let ctx: CanvasRenderingContext2D | null = null
let dpr = 1
let raf = 0
let lastNow = 0
let tClock = 0
let visible = false
let io: IntersectionObserver | null = null

let angle = 0
let targetAngle: number | null = null
let dragVel = 0
let dragging = false
let pointerId = -1
let lastX = 0
let hoverTiltX = 0
let hoverTiltY = 0
let curTiltX = 0
let curTiltY = 0

const starMotes = Array.from({ length: 36 }, (_, i) => ({
  x: (i * 97 + 23) % W,
  y: (i * 61 + 19) % H,
  r: 0.9 + (i % 3) * 0.72,
  sp: 8 + (i % 5) * 4,
  ph: i * 1.27,
  gold: i % 2 === 0,
}))

function spinToIndex(idx: number) {
  const desired = -(idx / N) * Math.PI * 2
  const diff = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle))
  targetAngle = angle + diff
  dragVel = 0
}

watch(
  () => props.focusRole,
  (role) => {
    if (!role) return
    if (CARDS[frontIdx.value]?.roleKey === role) return
    const targetIdx = CARDS.findIndex((c) => c.roleKey === role)
    if (targetIdx !== -1) spinToIndex(targetIdx)
  },
)

function stepRing(dir: number) {
  targetAngle = null
  dragVel -= dir * 2.15
}

function onDown(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  dragging = true
  targetAngle = null
  pointerId = e.pointerId
  lastX = e.clientX
  dragVel = 0
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

let cachedRect: DOMRect | null = null
function refreshRect() {
  cachedRect = canvasRef.value?.getBoundingClientRect() || null
}

function onMove(e: PointerEvent) {
  if (!cachedRect) refreshRect()
  if (cachedRect) {
    hoverTiltX = ((e.clientX - cachedRect.left) / Math.max(1, cachedRect.width)) * 2 - 1
    hoverTiltY = ((e.clientY - cachedRect.top) / Math.max(1, cachedRect.height)) * 2 - 1
  }
  if (!dragging || e.pointerId !== pointerId) return
  const dx = e.clientX - lastX
  lastX = e.clientX
  angle += dx * 0.0072
  dragVel = dx * 0.12
}

function onUp(e: PointerEvent) {
  if (!dragging || e.pointerId !== pointerId) return
  dragging = false
  ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
}

function onLeave() {
  hoverTiltX = 0
  hoverTiltY = 0
  cachedRect = null
}

function drawRoundedRect(k: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

function drawCrossStar(k: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0.03 || r <= 0.5) return
  k.save()
  k.translate(x, y)
  k.globalAlpha = Math.min(1, alpha)
  k.fillStyle = '#fff6d6'
  const t = r * 0.18
  k.beginPath()
  k.moveTo(0, -r)
  k.quadraticCurveTo(t, -t, r, 0)
  k.quadraticCurveTo(t, t, 0, r)
  k.quadraticCurveTo(-t, t, -r, 0)
  k.quadraticCurveTo(-t, -t, 0, -r)
  k.closePath()
  k.fill()
  k.restore()
}

function drawPerspectiveGrid(k: CanvasRenderingContext2D, cx: number, horizonY: number) {
  k.save()
  k.strokeStyle = 'rgba(232, 196, 118, 0.12)'
  k.lineWidth = 1
  for (let i = 1; i <= 5; i++) {
    const t = Math.pow(i / 5, 1.75)
    const y = horizonY + t * (H - horizonY)
    k.beginPath()
    k.moveTo(0, y)
    k.lineTo(W, y)
    k.stroke()
  }
  for (let i = -7; i <= 7; i++) {
    const bx = cx + i * 108
    k.beginPath()
    k.moveTo(cx + i * 18, horizonY)
    k.lineTo(bx, H)
    k.stroke()
  }
  k.restore()
}

function drawHoloCardFront(
  k: CanvasRenderingContext2D,
  card: HoloRingCard,
  yawRad: number,
  pitchRad: number,
  alpha64: number,
  isFocus: boolean,
) {
  const x0 = -CW * 0.5
  const y0 = -CH * 0.5

  // 0. 3D 金属侧壁厚度（0.036W）
  const extX = -Math.sin(yawRad) * THICK * 2.1
  const extY = Math.sin(pitchRad) * THICK * 1.9
  for (let s = 4; s >= 1; s--) {
    const f = s / 4
    drawRoundedRect(k, x0 + extX * f, y0 + extY * f, CW, CH, CR)
    k.fillStyle = s === 4 ? card.rim[2] : s % 2 === 0 ? card.rim[1] : card.rim[3]
    k.fill()
  }

  // 裁剪入流麻闪卡腔体
  k.save()
  drawRoundedRect(k, x0, y0, CW, CH, CR)
  k.clip()

  // 1. 深色天鹅绒卡底
  const bg = k.createLinearGradient(x0, y0, x0 + CW * 0.65, y0 + CH)
  bg.addColorStop(0, card.baseTop)
  bg.addColorStop(1, card.baseBot)
  k.fillStyle = bg
  k.fillRect(x0 - 2, y0 - 2, CW + 4, CH + 4)

  // 2. 底层淡星芒箔（−0.082W 视差）
  const pxBg = Math.sin(yawRad) * CW * 0.082 * 2.2
  const pyBg = -Math.sin(pitchRad) * CW * 0.082 * 2.2
  k.save()
  k.translate(pxBg, pyBg - CH * 0.06)
  const rayCount = isFocus ? 20 : 12
  const rayR = CH * 0.72
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * Math.PI * 2 + alpha64 * 0.18
    const a1 = a0 + (Math.PI / rayCount) * 0.52
    k.beginPath()
    k.moveTo(0, 0)
    k.arc(0, 0, rayR, a0, a1)
    k.closePath()
    k.fillStyle = i % 2 === 0 ? `rgba(${card.glowRgb}, 0.12)` : 'rgba(255, 240, 200, 0.045)'
    k.fill()
  }
  k.strokeStyle = 'rgba(255, 224, 150, 0.16)'
  k.lineWidth = 0.8
  k.beginPath()
  k.arc(0, 0, CW * 0.34, 0, Math.PI * 2)
  k.stroke()
  k.restore()

  // 3. 重力驱动流沙偏移 + 双色流动丝带
  const sandX = Math.sin(yawRad) * 0.15
  const sandY = -Math.sin(pitchRad) * 0.12
  const ribbons = [
    { col: card.sandA, yBase: 0.34, amp: 0.095, freq: 2.3, ph: 0.4, w: CH * 0.14 },
    { col: card.sandB, yBase: 0.62, amp: 0.088, freq: 2.0, ph: 2.5, w: CH * 0.13 },
  ]
  for (let ri = 0; ri < 2; ri++) {
    const rb = ribbons[ri]
    const ryMid = y0 + (rb.yBase + sandY * 0.7) * CH
    const r0 = Math.round(rb.col[0] * 255)
    const g0 = Math.round(rb.col[1] * 255)
    const b0 = Math.round(rb.col[2] * 255)
    const rg = k.createLinearGradient(x0, ryMid - rb.w, x0 + CW, ryMid + rb.w)
    rg.addColorStop(0, `rgba(${r0},${g0},${b0},0.06)`)
    rg.addColorStop(0.5, `rgba(${r0},${g0},${b0},0.42)`)
    rg.addColorStop(1, `rgba(${r0},${g0},${b0},0.08)`)
    k.beginPath()
    const segs = 10
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const sx = x0 - 10 + t * (CW + 20) + sandX * CW * 0.4
      const wy = Math.sin(t * Math.PI * rb.freq + tClock * 1.4 + rb.ph) * CH * rb.amp
      const sy = ryMid + wy - rb.w * 0.44
      if (i === 0) k.moveTo(sx, sy)
      else k.lineTo(sx, sy)
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs
      const sx = x0 - 10 + t * (CW + 20) + sandX * CW * 0.4
      const wy = Math.sin(t * Math.PI * rb.freq + tClock * 1.4 + rb.ph) * CH * rb.amp
      k.lineTo(sx, ryMid + wy + rb.w * 0.44)
    }
    k.closePath()
    k.fillStyle = rg
    k.fill()
  }

  // 4. 流麻亮片（焦点卡渲染全量 ~260 枚，侧卡按步长 3 渲染保持 60fps）
  const lightAng = alpha64 + yawRad * 1.5
  let hx = Math.cos(lightAng) * 0.62 - Math.sin(yawRad) * 0.56
  let hy = -0.34 + Math.sin(lightAng) * 0.42 + Math.sin(pitchRad) * 0.54
  let hz = 0.72 + Math.cos(yawRad) * Math.cos(pitchRad)
  const hinv = 1 / Math.max(0.001, Math.hypot(hx, hy, hz))
  hx *= hinv
  hy *= hinv
  hz *= hinv

  const step = isFocus ? 1 : 3
  for (let i = 0; i < SEQUINS.length; i += step) {
    const s = SEQUINS[i]
    const ox = Math.cos(tClock * s.orbSpd + s.ph) * s.orbR
    const oy = Math.sin(tClock * s.orbSpd + s.ph) * s.orbR
    const u = Math.max(0.05, Math.min(0.95, s.gx + sandX * 0.85 + ox))
    const v = Math.max(0.06, Math.min(0.94, s.gy + sandY * 0.85 + oy))
    const sx = x0 + u * CW
    const sy = y0 + v * CH
    const ndh = Math.max(0, s.nx * hx + s.ny * hy + s.nz * hz)
    const spec = Math.pow(ndh, 10)
    const a = 0.16 + spec * 0.84
    if (a < 0.14) continue
    const col = card.seqC[s.colIdx]
    const rr = s.r * CW * (0.85 + spec * 0.65)
    const r2 = Math.min(255, Math.round((col[0] + spec * 0.55) * 255))
    const g2 = Math.min(255, Math.round((col[1] + spec * 0.55) * 255))
    const b2 = Math.min(255, Math.round((col[2] + spec * 0.55) * 255))
    k.fillStyle = `rgba(${r2},${g2},${b2},${a.toFixed(2)})`
    k.beginPath()
    k.moveTo(sx, sy - rr)
    k.lineTo(sx + rr * 0.78, sy)
    k.lineTo(sx, sy + rr)
    k.lineTo(sx - rr * 0.78, sy)
    k.closePath()
    k.fill()
  }

  // 5. 悬浮金色五角星徽章（−0.03W 视差）
  const pxEm = Math.sin(yawRad) * CW * 0.03 * 2.2
  const pyEm = -Math.sin(pitchRad) * CW * 0.03 * 2.2
  const emX = pxEm
  const emY = -CH * 0.11 + pyEm
  const starOut = CW * 0.23
  const starIn = starOut * 0.43

  const emGrad = k.createLinearGradient(emX - starOut, emY - starOut, emX + starOut, emY + starOut)
  emGrad.addColorStop(0, '#fff9db')
  emGrad.addColorStop(0.48, `rgb(${Math.round(card.emTint[0] * 255)},${Math.round(card.emTint[1] * 255)},${Math.round(card.emTint[2] * 255)})`)
  emGrad.addColorStop(1, '#9f6a1c')
  drawStar5(k, emX, emY, starOut, starIn)
  k.fillStyle = emGrad
  k.fill()
  k.strokeStyle = 'rgba(255, 250, 224, 0.82)'
  k.lineWidth = 1
  k.stroke()

  // 顶部角色标牌
  k.fillStyle = 'rgba(255, 236, 186, 0.85)'
  k.font = '700 8.5px ui-monospace, SFMono-Regular, monospace'
  k.textAlign = 'center'
  k.textBaseline = 'middle'
  k.fillText(`${card.role} · ${card.code}`, pxEm * 0.4, y0 + 16)

  // 6. 底部名牌与三颗小钻
  const pW = CW * 0.84
  const pH = CH * 0.245
  const pX = -pW * 0.5 + pxEm * 0.4
  const pY = CH * 0.195 + pyEm * 0.4
  drawRoundedRect(k, pX, pY, pW, pH, 5)
  k.fillStyle = 'rgba(12, 10, 28, 0.82)'
  k.fill()
  k.strokeStyle = 'rgba(255, 224, 150, 0.46)'
  k.lineWidth = 0.9
  k.stroke()

  const diaY = pY + pH * 0.22
  for (let di = -1; di <= 1; di++) {
    const dx = pX + pW * 0.5 + di * pW * 0.14
    const dr = di === 0 ? 3.2 : 2.1
    k.beginPath()
    k.moveTo(dx, diaY - dr)
    k.lineTo(dx + dr * 0.85, diaY)
    k.lineTo(dx, diaY + dr)
    k.lineTo(dx - dr * 0.85, diaY)
    k.closePath()
    k.fillStyle = di === 0 ? '#fff7d6' : '#ffd578'
    k.fill()
  }

  k.fillStyle = '#fff9ec'
  k.font = '800 13px "Songti SC", "Noto Serif SC", serif'
  k.fillText(card.title, pX + pW * 0.5, pY + pH * 0.56)

  k.fillStyle = 'rgba(255, 220, 142, 0.78)'
  k.font = '600 7.8px ui-monospace, SFMono-Regular, monospace'
  k.fillText(card.sub, pX + pW * 0.5, pY + pH * 0.82)

  // 7. 斜向全息扫光
  const sweep = Math.sin(alpha64 + yawRad * 2.1) * CW * 0.95
  const sg = k.createLinearGradient(sweep - CW * 0.42, y0, sweep + CW * 0.42, y0 + CH)
  sg.addColorStop(0, 'rgba(255,255,255,0)')
  sg.addColorStop(0.45, `rgba(${card.glowRgb}, 0.14)`)
  sg.addColorStop(0.5, 'rgba(255, 252, 236, 0.3)')
  sg.addColorStop(0.55, 'rgba(130, 226, 255, 0.12)')
  sg.addColorStop(1, 'rgba(255,255,255,0)')
  k.fillStyle = sg
  k.fillRect(x0, y0, CW, CH)

  k.restore()

  // 8. 倒角金属金边
  const rimG = k.createLinearGradient(x0, y0, x0 + CW, y0 + CH)
  rimG.addColorStop(0, card.rim[0])
  rimG.addColorStop(0.35, card.rim[1])
  rimG.addColorStop(0.7, card.rim[2])
  rimG.addColorStop(1, card.rim[3])
  drawRoundedRect(k, x0, y0, CW, CH, CR)
  k.strokeStyle = rimG
  k.lineWidth = isFocus ? 2.8 : 2
  k.stroke()

  // 9. 四角十字星芒（焦点卡更璀璨）
  if (isFocus) {
    const sp1 = Math.pow(0.5 + 0.5 * Math.sin(alpha64 * 2 + 0.6), 3)
    const sp2 = Math.pow(0.5 + 0.5 * Math.sin(alpha64 * 2 + 2.7), 3)
    drawCrossStar(k, x0 + CR, y0 + CR, 12 * (0.4 + sp1 * 0.7), sp1)
    drawCrossStar(k, emX, emY - starOut * 0.95, 14 * (0.35 + sp2 * 0.8), sp2)
  }
}

function drawHoloCardBack(k: CanvasRenderingContext2D, card: HoloRingCard) {
  const x0 = -CW * 0.5
  const y0 = -CH * 0.5
  drawRoundedRect(k, x0, y0, CW, CH, CR)
  const bg = k.createLinearGradient(x0, y0, x0 + CW, y0 + CH)
  bg.addColorStop(0, '#18142a')
  bg.addColorStop(1, '#0b0916')
  k.fillStyle = bg
  k.fill()

  k.strokeStyle = 'rgba(232, 196, 118, 0.42)'
  k.lineWidth = 1.6
  k.stroke()

  drawRoundedRect(k, x0 + 7, y0 + 7, CW - 14, CH - 14, Math.max(2, CR - 2))
  k.strokeStyle = 'rgba(232, 196, 118, 0.22)'
  k.lineWidth = 0.8
  k.stroke()

  k.fillStyle = 'rgba(255, 224, 150, 0.82)'
  k.font = '900 32px Georgia, serif'
  k.textAlign = 'center'
  k.textBaseline = 'middle'
  k.fillText('G', 0, -6)

  k.fillStyle = 'rgba(255, 224, 150, 0.5)'
  k.font = '700 8px ui-monospace, monospace'
  k.fillText(`SAR · ${card.code}`, 0, 24)
}

function render(dt: number) {
  if (!ctx) return
  const k = ctx
  tClock += dt

  curTiltX += (hoverTiltX - curTiltX) * Math.min(1, dt * 6)
  curTiltY += (hoverTiltY - curTiltY) * Math.min(1, dt * 6)

  if (!dragging) {
    if (targetAngle !== null) {
      const diff = targetAngle - angle
      angle += diff * Math.min(1, dt * 7.5)
      if (Math.abs(diff) < 0.004) {
        angle = targetAngle
        targetAngle = null
      }
    } else {
      angle += (REV_SPEED + dragVel) * dt
      dragVel *= Math.pow(0.06, dt)
      if (Math.abs(dragVel) < 0.002) dragVel = 0
    }
  }

  k.save()
  k.scale(dpr, dpr)
  k.clearRect(0, 0, W, H)

  const cx = W * 0.5
  const cy = H * 0.46

  // 1. 建筑金格透视地平线
  drawPerspectiveGrid(k, cx, cy + 72)

  // 2. 中央鎏金全息光柱
  const beam = k.createLinearGradient(cx, cy + 124, cx, 0)
  beam.addColorStop(0, 'rgba(232, 196, 118, 0.22)')
  beam.addColorStop(0.45, 'rgba(150, 108, 255, 0.12)')
  beam.addColorStop(1, 'rgba(0, 0, 0, 0)')
  k.fillStyle = beam
  k.beginPath()
  k.moveTo(cx - 108, cy + 124)
  k.lineTo(cx + 108, cy + 124)
  k.lineTo(cx + 260, 0)
  k.lineTo(cx - 260, 0)
  k.closePath()
  k.fill()

  // 3. 漂浮星尘
  for (const m of starMotes) {
    const mx = (m.x + Math.sin(tClock * 0.6 + m.ph) * 18 + W) % W
    const my = (m.y - tClock * m.sp + H * 100) % H
    const a = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(tClock * 2.2 + m.ph))
    k.fillStyle = m.gold ? `rgba(255, 224, 146, ${a.toFixed(2)})` : `rgba(186, 212, 255, ${a.toFixed(2)})`
    k.beginPath()
    k.arc(mx, my, m.r, 0, Math.PI * 2)
    k.fill()
  }

  // 4. 双层鎏金星轨环
  k.save()
  k.translate(cx, cy + 96)
  k.strokeStyle = 'rgba(232, 196, 118, 0.42)'
  k.lineWidth = 1.5
  k.beginPath()
  k.ellipse(0, 0, 405, 44, 0, 0, Math.PI * 2)
  k.stroke()

  k.strokeStyle = 'rgba(232, 196, 118, 0.22)'
  k.setLineDash([6, 8])
  k.lineWidth = 1.1
  k.beginPath()
  k.ellipse(0, 0, 336, 30, 0, 0, Math.PI * 2)
  k.stroke()
  k.setLineDash([])
  k.restore()

  // 5. Z 排序 8 张 3D 流麻闪卡
  const order: Array<{ idx: number; th: number; z: number }> = []
  let bestZ = -2
  let bestI = 0
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2 + angle
    const z = Math.cos(th)
    order.push({ idx: i, th, z })
    if (z > bestZ) {
      bestZ = z
      bestI = i
    }
  }
  if (bestI !== frontIdx.value) {
    frontIdx.value = bestI
    emit('focus-change', CARDS[bestI].roleKey)
  }
  order.sort((a, b) => a.z - b.z)

  const alpha64 = ((tClock % 6.4) / 6.4) * Math.PI * 2

  for (const item of order) {
    const card = CARDS[item.idx]
    const isFocus = item.idx === bestI
    const sx = cx + Math.sin(item.th) * R
    const depth = (item.z + 1) * 0.5
    const scale = 0.62 + depth * 0.46
    const faceScaleX = Math.cos(item.th)
    const absScaleX = Math.max(0.06, Math.abs(faceScaleX))
    // #1-254 6.4s 浮动 + 摆动
    const cardAlpha = alpha64 + item.idx * 0.78
    const floatY = -Math.sin(cardAlpha) * CH * 0.013
    const sy = cy + (1 - depth) * 26 - (isFocus ? 10 : 0) + floatY

    const localYaw = Math.sin(item.th) * 0.42 + (isFocus ? curTiltX * 0.34 + 0.28 * Math.sin(cardAlpha) : 0.24 * Math.sin(cardAlpha))
    const localPitch = (isFocus ? -curTiltY * 0.24 : 0) + 0.16 * Math.sin(cardAlpha * 2)
    const localRoll = 0.028 * Math.sin(cardAlpha)

    k.save()
    k.translate(sx, sy)
    k.rotate(localRoll)
    k.scale(scale * absScaleX, scale)
    k.globalAlpha = 0.36 + depth * 0.64

    if (faceScaleX >= 0) {
      if (isFocus) {
        k.shadowColor = `rgba(${card.glowRgb}, 0.42)`
        k.shadowBlur = 0
      }
      drawHoloCardFront(k, card, localYaw, localPitch, cardAlpha, isFocus)
    } else {
      drawHoloCardBack(k, card)
    }
    k.restore()
  }

  k.restore()
}

function tick(now: number) {
  if (!visible) {
    raf = 0
    return
  }
  raf = requestAnimationFrame(tick)
  if (!lastNow) lastNow = now - 16.67
  const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
  lastNow = now
  render(dt)
}

function sizeCanvas() {
  const c = canvasRef.value
  if (!c) return
  dpr = Math.min(1.5, window.devicePixelRatio || 1)
  c.width = Math.round(W * dpr)
  c.height = Math.round(H * dpr)
  ctx = c.getContext('2d')
}

onMounted(() => {
  sizeCanvas()
  if (rootRef.value) {
    io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        if (visible && !raf) {
          lastNow = performance.now()
          raf = requestAnimationFrame(tick)
        }
      },
      { rootMargin: '120px 0px' },
    )
    io.observe(rootRef.value)
  }
  window.addEventListener('resize', sizeCanvas)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  io?.disconnect()
  window.removeEventListener('resize', sizeCanvas)
})
</script>

<style scoped>
.rc-museum {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.rc-canvas-wrap {
  width: 100%;
  max-width: 960px;
  cursor: grab;
  user-select: none;
  touch-action: pan-y;
}
.rc-canvas-wrap:active {
  cursor: grabbing;
}
.rc-canvas {
  display: block;
  width: 100%;
  height: auto;
}
.rc-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}
.rc-nav {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(232, 196, 118, 0.34);
  background: rgba(20, 18, 34, 0.72);
  color: #f6e2ae;
  font-family: var(--kai, serif);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s, transform 0.2s;
}
.rc-nav:hover {
  background: rgba(232, 196, 118, 0.18);
  border-color: #f6d482;
  transform: translateY(-1px);
}
.rc-focus-info {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 16px;
  border-radius: 999px;
  border: 1px solid rgba(232, 196, 118, 0.24);
  background: rgba(16, 15, 28, 0.78);
  font-size: 12.5px;
  color: rgba(244, 236, 222, 0.9);
}
.rc-role-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(232, 196, 118, 0.16);
  border: 1px solid rgba(232, 196, 118, 0.38);
  color: #ffe29a;
  font-family: var(--mono, monospace);
  font-size: 10.5px;
  font-weight: 800;
}
.rc-focus-info strong {
  color: #fffdf8;
  font-family: var(--kai, serif);
}
.rc-sep { opacity: 0.4; }
.rc-desc { color: rgba(226, 220, 210, 0.76); }
</style>
