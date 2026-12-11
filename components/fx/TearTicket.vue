<template>
  <!--
    Motion Prompt #1-143 · 撕票根 (Tear-off ticket stub)
    1:1 保留原作 Canvas 2D 撕裂物理引擎（MIT License (c) 2026 sadjjk），
    V23 升级为「鎏金探照灯影院核销剧场」：
    新增交错扫射的体积光探照灯柱、60 枚金红星火烟花礼炮、盖章瞬间镜头微震动与三环冲击波！
  -->
  <div ref="rootRef" class="tt-counter">
    <div class="tt-canvas-wrap">
      <canvas
        ref="canvasRef"
        class="tt-canvas"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
      ></canvas>
    </div>

    <div class="tt-bar">
      <span class="tt-tip">
        {{ torn ? '✦ 朱红「已核销」印章轰然落定 · 60 枚星火礼花绽放 · 三端同步完成' : '按住右侧副券沿流光锯齿撕开，感受纸纤维断裂、镜头微震与烟花绽放' }}
      </span>
      <button type="button" class="tt-btn" @click="triggerOrReset">
        {{ torn ? '↺ 换一张新票根' : '✂ 一键撕开核销' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

interface Props {
  no?: string
  course?: string
  time?: string
  room?: string
  teacher?: string
  code?: string
}

const props = withDefaults(defineProps<Props>(), {
  no: 'No.0427',
  course: '二年级 · 阅读与写作',
  time: '周三 16:30–18:00',
  room: 'A2 教室',
  teacher: '王老师',
  code: '8394',
})

const W = 600
const H = 256
const MW = 318
const SW = 98
const TH = 152
const R = 8
const N = 10
const STEP = 1.6
const TILT = 0.3
const PULL = 0.024
const OX = (W - (MW + SW)) * 0.5
const OY = (H - TH) * 0.5
const PX = OX + MW

const rootRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const torn = ref(false)

let ctx: CanvasRenderingContext2D | null = null
let grainCanvas: HTMLCanvasElement | null = null
let dpr = 1
let raf = 0
let lastNow = 0
let tClock = 0
let visible = false
let io: IntersectionObserver | null = null

let mode: 'idle' | 'dragging' | 'tearing' | 'fallen' = 'idle'
let rawT = 0
let stubX = 0
let stubY = 0
let stubVx = 0
let stubVy = 0
let stubAng = 0
let stubW = 0
let recoilT = -1
let stampT = -1
let shakeT = -1
let idleClock = 0
let pointerId = -1
let dragStartX = 0
let dragStartY = 0

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vr: number
  life: number
  maxLife: number
  color: string
  shape: 'dot' | 'rect' | 'star'
}

const sparks: Spark[] = []
const dustMotes = Array.from({ length: 30 }, (_, i) => ({
  x: (i * 83) % W,
  y: (i * 57) % H,
  r: 1 + (i % 3) * 0.75,
  sp: 10 + (i % 5) * 4,
  ph: i * 1.1,
}))

const fiberNoise: number[] = []
for (let i = 0; i < Math.ceil(TH / STEP) + 4; i++) {
  const s = Math.sin(i * 12.9898) * 43758.5453
  fiberNoise.push(s - Math.floor(s))
}

function spawnBurst(cx: number, cy: number, count = 30) {
  const palette = ['#ffd468', '#ff6e48', '#fff4cc', '#ff9b42', '#62f2c8', '#ff80b5']
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35
    const spd = 90 + Math.random() * 240
    sparks.push({
      x: cx + (Math.random() - 0.5) * 16,
      y: cy + (Math.random() - 0.5) * 28,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 55,
      size: 2.4 + Math.random() * 4.2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 12,
      life: 0,
      maxLife: 0.7 + Math.random() * 0.6,
      color: palette[i % palette.length],
      shape: i % 3 === 0 ? 'star' : i % 2 === 0 ? 'rect' : 'dot',
    })
  }
}

function buildGrainTexture() {
  const c = document.createElement('canvas')
  c.width = 160
  c.height = 160
  const k = c.getContext('2d')
  if (!k) return c
  k.fillStyle = '#fdf8ec'
  k.fillRect(0, 0, 160, 160)
  for (let i = 0; i < 420; i++) {
    const x = (Math.sin(i * 78.233) * 0.5 + 0.5) * 160
    const y = (Math.cos(i * 45.164) * 0.5 + 0.5) * 160
    const len = 2 + (i % 5)
    const ang = (i * 1.7) % Math.PI
    k.strokeStyle = i % 3 === 0 ? 'rgba(128, 108, 82, 0.09)' : 'rgba(255, 255, 255, 0.38)'
    k.lineWidth = 0.7
    k.beginPath()
    k.moveTo(x, y)
    k.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len)
    k.stroke()
  }
  return c
}

function resetTicket() {
  mode = 'idle'
  rawT = 0
  stubX = 0
  stubY = 0
  stubVx = 0
  stubVy = 0
  stubAng = 0
  stubW = 0
  recoilT = -1
  stampT = -1
  shakeT = -1
  idleClock = 0
  torn.value = false
}

function startTear() {
  if (mode === 'fallen' || mode === 'tearing') return
  mode = 'tearing'
  idleClock = 0
}

function triggerOrReset() {
  if (torn.value || mode === 'fallen') resetTicket()
  else startTear()
}

function toLogical(e: PointerEvent) {
  const cv = canvasRef.value
  if (!cv) return { x: 0, y: 0 }
  const rect = cv.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * W,
    y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * H,
  }
}

function onDown(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  const pt = toLogical(e)
  idleClock = 0
  if (mode === 'fallen') {
    resetTicket()
    idleClock = -3.5
    return
  }
  if (pt.x >= PX - 30 && pt.x <= PX + SW + 36 && pt.y >= OY - 24 && pt.y <= OY + TH + 24) {
    mode = 'dragging'
    pointerId = e.pointerId
    dragStartX = pt.x
    dragStartY = pt.y
    ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
  } else {
    startTear()
  }
}

function onMove(e: PointerEvent) {
  if (mode !== 'dragging' || e.pointerId !== pointerId) return
  const pt = toLogical(e)
  const dy = Math.max(0, pt.y - dragStartY)
  const dx = Math.max(0, pt.x - dragStartX)
  rawT = Math.max(0, Math.min(1, (dy * 0.85 + dx * 0.6) / 115))
  if (rawT >= 0.92) detachStub()
}

function onUp(e: PointerEvent) {
  if (mode !== 'dragging' || e.pointerId !== pointerId) return
  ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  if (rawT >= 0.35) mode = 'tearing'
  else {
    mode = 'idle'
    rawT = 0
  }
}

function detachStub() {
  const tearP = rawT * rawT * (1.6 - 0.6 * rawT)
  mode = 'fallen'
  rawT = 1
  stubX = tearP * 14
  stubY = tearP * 16
  stubVx = 70
  stubVy = 25
  stubAng = TILT * tearP
  stubW = 2.4
  recoilT = 0
  stampT = 0
  shakeT = 0
  torn.value = true
  idleClock = 0
  spawnBurst(PX, OY + TH * 0.5, 30)
  spawnBurst(OX + MW - 70, OY + TH - 50, 30)
}

function traceMainPath(k: CanvasRenderingContext2D, tearLen: number) {
  k.beginPath()
  k.moveTo(OX + R, OY)
  k.lineTo(PX, OY)
  const steps = Math.floor(TH / STEP)
  for (let i = 0; i <= steps; i++) {
    const yy = OY + Math.min(TH, i * STEP)
    const isTornHere = yy - OY <= tearLen
    const jitter = isTornHere ? (fiberNoise[i] - 0.5) * 3.4 : 0
    k.lineTo(PX + jitter, yy)
  }
  k.lineTo(OX + R, OY + TH)
  k.quadraticCurveTo(OX, OY + TH, OX, OY + TH - R)
  k.lineTo(OX, OY + R)
  k.quadraticCurveTo(OX, OY, OX + R, OY)
  k.closePath()
}

function traceStubPath(k: CanvasRenderingContext2D, tearLen: number) {
  k.beginPath()
  k.moveTo(PX, OY)
  k.lineTo(PX + SW - R, OY)
  k.quadraticCurveTo(PX + SW, OY, PX + SW, OY + R)
  k.lineTo(PX + SW, OY + TH - R)
  k.quadraticCurveTo(PX + SW, OY + TH, PX + SW - R, OY + TH)
  k.lineTo(PX, OY + TH)
  const steps = Math.floor(TH / STEP)
  for (let i = steps; i >= 0; i--) {
    const yy = OY + Math.min(TH, i * STEP)
    const isTornHere = yy - OY <= tearLen
    const jitter = isTornHere ? (fiberNoise[i] - 0.5) * 3.4 : 0
    k.lineTo(PX + jitter, yy)
  }
  k.closePath()
}

function drawNotches(k: CanvasRenderingContext2D, tearLen: number) {
  const gap = TH / (N + 1)
  k.fillStyle = '#241512'
  for (let i = 1; i <= N; i++) {
    const ny = OY + gap * i
    if (ny - OY < tearLen) continue
    k.beginPath()
    k.arc(PX, ny, 3.4, 0, Math.PI * 2)
    k.fill()
  }

  if (mode === 'idle') {
    const pulseY = OY + ((tClock * 78) % TH)
    const glow = k.createRadialGradient(PX, pulseY, 1, PX, pulseY, 22)
    glow.addColorStop(0, 'rgba(255, 228, 134, 0.96)')
    glow.addColorStop(1, 'rgba(255, 196, 80, 0)')
    k.fillStyle = glow
    k.beginPath()
    k.arc(PX, pulseY, 22, 0, Math.PI * 2)
    k.fill()
  }
}

function drawStamp(k: CanvasRenderingContext2D, elapsed: number) {
  const cx = OX + MW - 70
  const cy = OY + TH - 50

  // 盖章瞬间三环冲击波
  if (elapsed < 0.85) {
    const wp = elapsed / 0.85
    const rad = 30 + wp * 96
    const a = (1 - wp) * 0.85
    k.save()
    k.strokeStyle = `rgba(255, 212, 108, ${a.toFixed(3)})`
    k.lineWidth = 3 * (1 - wp)
    k.beginPath()
    k.arc(cx, cy, rad, 0, Math.PI * 2)
    k.stroke()
    k.strokeStyle = `rgba(232, 74, 48, ${(a * 0.85).toFixed(3)})`
    k.lineWidth = 2 * (1 - wp)
    k.beginPath()
    k.arc(cx, cy, rad * 0.72, 0, Math.PI * 2)
    k.stroke()
    k.strokeStyle = `rgba(255, 244, 198, ${(a * 0.65).toFixed(3)})`
    k.lineWidth = 1.2 * (1 - wp)
    k.beginPath()
    k.arc(cx, cy, rad * 0.45, 0, Math.PI * 2)
    k.stroke()
    k.restore()
  }

  const p = Math.min(1, elapsed / 0.12)
  const sc = 1.65 - 0.65 * (1 - Math.pow(1 - p, 3))
  k.save()
  k.translate(cx, cy)
  k.rotate(-0.24)
  k.scale(sc, sc)
  k.globalCompositeOperation = 'multiply'
  k.strokeStyle = 'rgba(208, 54, 34, 0.94)'
  k.fillStyle = 'rgba(208, 54, 34, 0.94)'

  k.lineWidth = 2.6
  k.beginPath()
  k.arc(0, 0, 31, 0, Math.PI * 2)
  k.stroke()

  k.lineWidth = 1.2
  k.setLineDash([4, 2])
  k.beginPath()
  k.arc(0, 0, 25, 0, Math.PI * 2)
  k.stroke()
  k.setLineDash([])

  k.font = '800 14px "Noto Serif SC", serif'
  k.textAlign = 'center'
  k.textBaseline = 'middle'
  k.fillText('已核销', 0, -3)

  k.font = '700 8px ui-monospace, monospace'
  k.fillText('VERIFIED', 0, 12)
  k.restore()
}

function drawSearchlights(k: CanvasRenderingContext2D) {
  k.save()
  const beams = [
    { ox: W * 0.14, ang: -0.35 + Math.sin(tClock * 0.75) * 0.24, col: 'rgba(255, 206, 98, 0.13)' },
    { ox: W * 0.86, ang: 0.35 + Math.cos(tClock * 0.62) * 0.24, col: 'rgba(255, 118, 72, 0.12)' },
  ]
  for (const b of beams) {
    k.save()
    k.translate(b.ox, H + 10)
    k.rotate(b.ang)
    const g = k.createLinearGradient(0, 0, 0, -H * 1.35)
    g.addColorStop(0, b.col)
    g.addColorStop(1, 'rgba(255, 206, 98, 0)')
    k.fillStyle = g
    k.beginPath()
    k.moveTo(-14, 0)
    k.lineTo(14, 0)
    k.lineTo(84, -H * 1.35)
    k.lineTo(-84, -H * 1.35)
    k.closePath()
    k.fill()
    k.restore()
  }
  k.restore()
}

function renderFrame(dt: number) {
  if (!ctx) return
  const k = ctx
  tClock += dt

  if (mode === 'tearing') {
    rawT = Math.min(1, rawT + dt * 2.15)
    if (rawT >= 1) detachStub()
  } else if (mode === 'fallen') {
    stubVy += 900 * dt
    stubX += stubVx * dt
    stubY += stubVy * dt
    stubAng += stubW * dt
    if (recoilT >= 0) recoilT += dt
    if (stampT >= 0) stampT += dt
    if (shakeT >= 0) shakeT += dt
    idleClock += dt
    if (idleClock > 3.5) resetTicket()
  } else if (mode === 'idle') {
    idleClock += dt
    if (idleClock > 2.5) startTear()
  }

  const tearP = rawT * rawT * (1.6 - 0.6 * rawT)
  const tearLen = mode === 'fallen' ? TH : tearP * TH

  let mainRot = mode === 'dragging' || mode === 'tearing' ? PULL * tearP : 0
  let mainDipY = 0
  if (recoilT >= 0 && recoilT < 1.4) {
    mainRot = -PULL * Math.exp(-7 * recoilT) * Math.cos(16 * recoilT)
  }
  if (stampT >= 0 && stampT < 1.0) {
    mainDipY = 2.4 * Math.exp(-11 * stampT) * Math.sin(28 * stampT)
  }

  // 盖章瞬间微震动
  let sx = 0
  let sy = 0
  if (shakeT >= 0 && shakeT < 0.28) {
    const amp = (1 - shakeT / 0.28) * 3.8
    sx = Math.sin(shakeT * 95) * amp
    sy = Math.cos(shakeT * 115) * amp
  }

  k.save()
  k.scale(dpr, dpr)
  k.clearRect(0, 0, W, H)
  k.translate(sx, sy)

  // 交错影院探照灯光柱
  drawSearchlights(k)

  // 舞台暖金聚光氛围与漂浮金粉星尘
  const spot = k.createRadialGradient(W * 0.5, H * 0.42, 16, W * 0.5, H * 0.5, 295)
  spot.addColorStop(0, 'rgba(255, 198, 92, 0.25)')
  spot.addColorStop(0.55, 'rgba(218, 76, 44, 0.12)')
  spot.addColorStop(1, 'rgba(0, 0, 0, 0)')
  k.fillStyle = spot
  k.fillRect(0, 0, W, H)

  for (const dm of dustMotes) {
    const dx = (dm.x + Math.sin(tClock * 0.8 + dm.ph) * 14 + W) % W
    const dy = (dm.y - tClock * dm.sp + H * 100) % H
    const a = 0.26 + 0.58 * (0.5 + 0.5 * Math.sin(tClock * 2.2 + dm.ph))
    k.fillStyle = `rgba(255, 224, 144, ${a.toFixed(3)})`
    k.beginPath()
    k.arc(dx, dy, dm.r, 0, Math.PI * 2)
    k.fill()
  }

  const pat = grainCanvas ? k.createPattern(grainCanvas, 'repeat') : null

  // 主票
  k.save()
  k.translate(OX + MW * 0.5, OY + TH * 0.5 + mainDipY)
  k.rotate(mainRot)
  k.translate(-(OX + MW * 0.5), -(OY + TH * 0.5))

  k.shadowColor = 'rgba(0, 0, 0, 0.65)'
  k.shadowBlur = 0
  k.shadowOffsetY = 16
  traceMainPath(k, tearLen)
  k.fillStyle = pat || '#fdf8ec'
  k.fill()
  k.shadowColor = 'transparent'

  k.save()
  traceMainPath(k, tearLen)
  k.clip()
  const barGrad = k.createLinearGradient(OX, OY, OX + MW, OY)
  barGrad.addColorStop(0, '#c83b24')
  barGrad.addColorStop(0.5, '#f07232')
  barGrad.addColorStop(1, '#c83b24')
  k.fillStyle = barGrad
  k.fillRect(OX, OY, MW, 7)
  k.fillStyle = '#e8b64c'
  k.fillRect(OX, OY + 7, MW, 2.5)

  k.strokeStyle = 'rgba(185, 130, 48, 0.36)'
  k.lineWidth = 1.1
  k.strokeRect(OX + 10, OY + 15, MW - 20, TH - 25)

  k.fillStyle = '#a43622'
  k.font = '700 11px ui-monospace, SFMono-Regular, monospace'
  k.fillText(`G课代表 · 课时朱印票根  ${props.no}`, OX + 22, OY + 35)

  k.fillStyle = '#241c15'
  k.font = '800 21px "Noto Serif SC", "PingFang SC", serif'
  k.fillText(props.course, OX + 22, OY + 68)

  k.fillStyle = '#5e5042'
  k.font = '600 12.5px "PingFang SC", sans-serif'
  k.fillText(`${props.time}  ·  ${props.room}`, OX + 22, OY + 96)
  k.fillText(`主讲：${props.teacher}  ·  动态口令 ${props.code}`, OX + 22, OY + 118)

  k.fillStyle = '#968470'
  k.font = '600 9.5px ui-monospace, monospace'
  k.fillText('BOX OFFICE LEDGER · ANTI-PROXY VERIFIED', OX + 22, OY + 138)
  k.restore()

  if (tearLen > 2) {
    k.strokeStyle = 'rgba(255, 248, 224, 0.96)'
    k.lineWidth = 1.9
    k.beginPath()
    const steps = Math.floor(tearLen / STEP)
    for (let i = 0; i <= steps; i++) {
      const yy = OY + Math.min(tearLen, i * STEP)
      const jitter = (fiberNoise[i] - 0.5) * 3.4
      if (i === 0) k.moveTo(PX + jitter, yy)
      else k.lineTo(PX + jitter, yy)
    }
    k.stroke()
  }

  if (stampT >= 0) drawStamp(k, stampT)
  k.restore()

  // 副券
  if (stubY < H + 140) {
    k.save()
    if (mode === 'fallen') {
      k.translate(PX + SW * 0.5 + stubX, OY + TH * 0.5 + stubY)
      k.rotate(stubAng)
      k.translate(-(PX + SW * 0.5), -(OY + TH * 0.5))
    } else {
      const pivotY = OY + TH
      k.translate(PX, pivotY)
      k.rotate(TILT * tearP)
      k.translate(-PX + tearP * 6, -pivotY + tearP * 4)
    }

    k.shadowColor = 'rgba(0, 0, 0, 0.56)'
    k.shadowBlur = 0
    k.shadowOffsetY = 12
    traceStubPath(k, tearLen)
    k.fillStyle = pat || '#fdf8ec'
    k.fill()
    k.shadowColor = 'transparent'

    k.save()
    traceStubPath(k, tearLen)
    k.clip()
    k.fillStyle = '#e4ad42'
    k.fillRect(PX, OY, SW, 9)

    k.fillStyle = '#8b6a24'
    k.font = '700 10px ui-monospace, monospace'
    k.textAlign = 'center'
    k.fillText('STUB', PX + SW * 0.5, OY + 32)

    k.fillStyle = '#241c15'
    k.font = '800 22px ui-monospace, monospace'
    k.fillText(props.code, PX + SW * 0.5, OY + 72)

    k.fillStyle = '#7d6e5d'
    k.font = '600 11px "Noto Serif SC", serif'
    k.fillText('沿齿撕开', PX + SW * 0.5, OY + 104)
    k.fillText('↓ 核销存根', PX + SW * 0.5, OY + 124)
    k.restore()
    k.restore()
  }

  if (mode !== 'fallen') drawNotches(k, tearLen)

  // 更新并绘制 60 枚星火烟花粒子
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]
    s.life += dt
    if (s.life >= s.maxLife) {
      sparks.splice(i, 1)
      continue
    }
    s.vy += 320 * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.rot += s.vr * dt
    const alpha = 1 - s.life / s.maxLife
    k.save()
    k.translate(s.x, s.y)
    k.rotate(s.rot)
    k.globalAlpha = alpha
    k.fillStyle = s.color
    k.shadowColor = s.color
    k.shadowBlur = 0
    if (s.shape === 'rect') {
      k.fillRect(-s.size, -s.size * 0.45, s.size * 2, s.size * 0.9)
    } else if (s.shape === 'star') {
      k.beginPath()
      k.moveTo(0, -s.size * 1.45)
      k.lineTo(s.size * 0.45, -s.size * 0.45)
      k.lineTo(s.size * 1.45, 0)
      k.lineTo(s.size * 0.45, s.size * 0.45)
      k.lineTo(0, s.size * 1.45)
      k.lineTo(-s.size * 0.45, s.size * 0.45)
      k.lineTo(-s.size * 1.45, 0)
      k.lineTo(-s.size * 0.45, -s.size * 0.45)
      k.closePath()
      k.fill()
    } else {
      k.beginPath()
      k.arc(0, 0, s.size * 0.72, 0, Math.PI * 2)
      k.fill()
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
  const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) * 0.001))
  lastNow = now
  renderFrame(dt)
}

onMounted(() => {
  grainCanvas = buildGrainTexture()
  const cv = canvasRef.value
  if (cv) {
    dpr = Math.min(1.5, window.devicePixelRatio || 1)
    cv.width = Math.round(W * dpr)
    cv.height = Math.round(H * dpr)
    ctx = cv.getContext('2d')
    renderFrame(0.016)
  }
  if (rootRef.value) {
    io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        if (visible && !raf) {
          lastNow = 0
          raf = requestAnimationFrame(tick)
        }
      },
      { rootMargin: '120px 0px' },
    )
    io.observe(rootRef.value)
  }
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  io?.disconnect()
})
</script>

<style scoped>
.tt-counter {
  display: flex;
  flex-direction: column;
  gap: 16px;
  user-select: none;
}

.tt-canvas-wrap {
  width: 100%;
  background: transparent;
  overflow: visible;
}

.tt-canvas {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 600 / 256;
  cursor: grab;
  touch-action: pan-y;
}

.tt-canvas:active { cursor: grabbing; }

.tt-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.tt-tip {
  font-size: 12.5px;
  color: rgba(252, 232, 204, 0.88);
}

.tt-btn {
  padding: 9px 20px;
  border-radius: 999px;
  border: 1px solid rgba(255, 214, 118, 0.65);
  background: linear-gradient(135deg, rgba(228, 78, 42, 0.94) 0%, rgba(242, 162, 52, 0.94) 100%);
  color: #fffaf0;
  font-size: 12.5px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 10px 26px rgba(224, 78, 42, 0.44);
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.22s;
}

.tt-btn:hover {
  transform: translateY(-2px) scale(1.04);
  box-shadow: 0 14px 32px rgba(255, 184, 72, 0.56);
}
</style>
