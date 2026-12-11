<script setup lang="ts">
/**
 * 1:1 移植用户提供的 Verlet 物理挂绳识别证（双画布零漂移架构：静止局部绝对定位 + 拖拽全视口 Teleport）
 * V22 核心架构升级：
 * - 【彻底根治钉子滚动漂移】常态与悬垂摆动时，挂绳与黄铜铆钉直接绘制在 `.ly-slot-anchor` 内部的
 *   `position: absolute` 局部画布上，随浏览器 GPU 合成线程 120Hz 同步滚动，实现数学级 0.00px 漂移！
 * - 【全视口自由甩动完整保留】当用户按住工牌拖拽（或松手甩出局部画布范围正在回弹）时，无缝切换至
 *   `<Teleport to="body">` 的 `position: fixed` 全视口画布，坐标精确无跳变，全屏四边框内自由拉扯翻面！
 * - 完整保留原版 5 节 Verlet 粒子链、D 型金属扣环零脱节咬合、AIV3 紫色大眼圆团子（鼠标跟随眼神）、
 *   水平甩动翻面显背面「PASS」大字，并新增微光鎏金舞台光晕与质感升级。
 */
import { inject, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

interface Props {
  name?: string
  role?: string
  tag?: string
  roles?: string[]
  roleCode?: string
  tenantName?: string
  enabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  name: '林知夏',
  role: '钢琴 · 主讲教师',
  tag: 'G课代表 · 荣誉工作证',
  roles: () => [],
  roleCode: '',
  tenantName: '',
  enabled: true,
})

const emit = defineEmits<{
  (e: 'grab'): void
  (e: 'release'): void
}>()

const skTheme = inject<Ref<'light' | 'night'>>('skTheme', ref('light'))

const SEG_COUNT = 5
const SEG_LEN = 11.5
const CARD_W = 148
const CARD_H = 186
const CLIP_DROP = 15
const HOLE_INSET = 9
const PIVOT_TO_CENTER = CLIP_DROP + CARD_H * 0.5
const BADGE_SPAN = 104
const GRAVITY = 0.42
const DAMPING = 0.945

// 局部零漂移画布尺寸（锚定在 .ly-slot-anchor 顶部中央）
const LOCAL_W = 540
const LOCAL_H = 440
const LOCAL_TOP_OFFSET = 36
const LOCAL_AX = LOCAL_W * 0.5 // 270
const LOCAL_AY = LOCAL_TOP_OFFSET + 4 // 40，与原 rect.top + 4 严丝合缝

interface Particle {
  x: number
  y: number
  ox: number
  oy: number
  pinned: boolean
}

const slotRef = ref<HTMLElement | null>(null)
const localCanvasRef = ref<HTMLCanvasElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

// 双模式：'local'（GPU 跟随页面零漂移） | 'viewport'（全视口自由拖拽/回弹）
let renderMode: 'local' | 'viewport' = 'local'
let rafId = 0
let pts: Particle[] = []
let bars: Array<{ w: number; gap: number }> = []
let flipAngle = -0.35
let flipVel = 0.075
let dragging = false
let pointerId = -1
let dragOffsetX = 0
let dragOffsetY = 0
let lastPointerX = 0
let lastPointerY = 0
let dragVx = 0
let dragVy = 0
let cursorX = 0
let cursorY = 0
let eyeCurX = 0
let eyeCurY = 0
let breezePhase = Math.random() * Math.PI * 2
let nextNudgeAt = Date.now() + 3800
let suppressNextClickUntil = 0

function isDarkMode() {
  if (skTheme.value === 'night') return true
  if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'night') return true
  return false
}

function makeBarcode(seedStr: string) {
  const s = String(seedStr || 'SKPASS')
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const out: Array<{ w: number; gap: number }> = []
  for (let i = 0; i < 24; i++) {
    h = Math.imul(h ^ (i * 37), 16777619)
    const w = (h >>> 0) % 3 === 0 ? 2.5 : 1.3
    const gap = (h >>> 3) % 2 === 0 ? 1.8 : 2.7
    out.push({ w, gap })
  }
  return out
}

function drawRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.lineTo(x + w - rr, y)
  ctx.arcTo(x + w, y, x + w, y + rr, rr)
  ctx.lineTo(x + w, y + h - rr)
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr)
  ctx.lineTo(x + rr, y + h)
  ctx.arcTo(x, y + h, x, y + h - rr, rr)
  ctx.lineTo(x, y + rr)
  ctx.arcTo(x, y, x + rr, y, rr)
  ctx.closePath()
}

function clipText(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const str = String(text || '')
  if (!str) return ''
  if (ctx.measureText(str).width <= maxW) return str
  let out = str
  while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
    out = out.slice(0, -1)
  }
  return out + '…'
}

function buildPalette() {
  const dark = isDarkMode()
  const t = dark
    ? {
        paper: '#181410',
        card: '#251e18',
        ink: '#f0e6d6',
        ink2: '#b4a690',
        ink3: '#877965',
        red: '#e87c5d',
        green: '#79be94',
        blue: '#7ca8dc',
        yellow: '#f2c15a',
        avatarBg: '#322640',
      }
    : {
        paper: '#fbf6ea',
        card: '#fffdf7',
        ink: '#3a342c',
        ink2: '#70675b',
        ink3: '#9c9282',
        red: '#c7452a',
        green: '#4b7c5c',
        blue: '#4d73a3',
        yellow: '#e8b64c',
        avatarBg: '#f2eafb',
      }
  return {
    dark,
    ...t,
    onAccent: dark ? t.paper : t.card,
    warmBg: t.paper,
    metal: t.ink3,
    metalHi: t.card,
    metalDark: t.ink2,
  }
}

function getRoleInfo() {
  const code = (props.roleCode || '').toUpperCase()
  const label = props.role || props.roles?.[0] || ''
  if (code.includes('PARENT') || label.includes('家长')) {
    return { pass: props.tag || 'PARENT PASS', badge: label || '在册家长', accent: 'green' as const }
  }
  if (code.includes('STUDENT') || label.includes('学生') || label.includes('学员')) {
    return { pass: props.tag || 'STUDENT PASS', badge: label || '在册学员', accent: 'blue' as const }
  }
  if (code.includes('ADMIN') || label.includes('管理')) {
    return { pass: props.tag || 'ADMIN PASS', badge: label || '系统管理员', accent: 'red' as const }
  }
  return { pass: props.tag || 'TEACHER PASS', badge: label || '钢琴 · 主讲教师', accent: 'red' as const }
}

function getViewportAnchor() {
  const el = slotRef.value
  if (!el) return { ax: window.innerWidth * 0.72, ay: window.innerHeight * 0.5, visible: false }
  const rect = el.getBoundingClientRect()
  const vh = window.innerHeight
  const visible = props.enabled !== false && rect.bottom > 10 && rect.top < vh - 10
  return {
    ax: rect.left + rect.width * 0.5,
    ay: rect.top + 4,
    visible,
  }
}

function clearCanvasEl(cv: HTMLCanvasElement | null) {
  if (!cv) return
  const c = cv.getContext('2d')
  if (!c) return
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, cv.width, cv.height)
  c.restore()
}

function switchToViewportMode() {
  if (renderMode === 'viewport') return
  const { ax, ay } = getViewportAnchor()
  const dx = ax - LOCAL_AX
  const dy = ay - LOCAL_AY
  for (let i = 0; i < pts.length; i++) {
    pts[i].x += dx
    pts[i].y += dy
    pts[i].ox += dx
    pts[i].oy += dy
  }
  renderMode = 'viewport'
  clearCanvasEl(localCanvasRef.value)
}

function switchToLocalMode() {
  if (renderMode === 'local') return
  const { ax, ay } = getViewportAnchor()
  const dx = LOCAL_AX - ax
  const dy = LOCAL_AY - ay
  for (let i = 0; i < pts.length; i++) {
    pts[i].x += dx
    pts[i].y += dy
    pts[i].ox += dx
    pts[i].oy += dy
  }
  renderMode = 'local'
  clearCanvasEl(canvasRef.value)
}

function isWithinLocalBounds(ax: number, ay: number) {
  const marginX = LOCAL_W * 0.5 - CARD_W * 0.5 - 20
  for (let i = 1; i < pts.length; i++) {
    const lx = pts[i].x - ax
    const ly = pts[i].y - ay
    if (Math.abs(lx) > marginX || ly < -18 || ly > LOCAL_H - LOCAL_AY - CARD_H * 0.5 - 12) {
      return false
    }
  }
  return true
}

function initPhysics() {
  renderMode = 'local'
  const ax = LOCAL_AX
  const ay = LOCAL_AY
  const nextPts: Particle[] = []
  for (let i = 0; i <= SEG_COUNT; i++) {
    const x = ax - i * 4.5
    const y = ay + i * (SEG_LEN * 0.72)
    nextPts.push({
      x,
      y,
      ox: x - (i === 0 ? 0 : 2.2),
      oy: y + (i === 0 ? 0 : 0.9),
      pinned: i === 0,
    })
  }
  const topP = nextPts[SEG_COUNT]
  nextPts.push({
    x: topP.x - 12,
    y: topP.y + BADGE_SPAN * 0.94,
    ox: topP.x - 16,
    oy: topP.y + BADGE_SPAN * 0.94,
    pinned: false,
  })
  pts = nextPts
  flipAngle = -0.35
  flipVel = 0.075
  dragging = false
  dragVx = 0
  dragVy = 0
  breezePhase = Math.random() * Math.PI * 2
  nextNudgeAt = Date.now() + 3800
}

function getBadgePose() {
  const top = pts[SEG_COUNT]
  const bot = pts[SEG_COUNT + 1]
  const dx = bot.x - top.x
  const dy = bot.y - top.y
  const len = Math.sqrt(dx * dx + dy * dy) || 1
  const ux = dx / len
  const uy = dy / len
  return {
    pivotX: top.x,
    pivotY: top.y,
    cx: top.x + ux * PIVOT_TO_CENTER,
    cy: top.y + uy * PIVOT_TO_CENTER,
    tilt: Math.atan2(-ux, uy),
  }
}

function hitTestBadge(clientX: number, clientY: number) {
  if (pts.length < SEG_COUNT + 2) return false
  let px = clientX
  let py = clientY
  if (renderMode === 'local') {
    const { ax, ay } = getViewportAnchor()
    px = clientX - (ax - LOCAL_AX)
    py = clientY - (ay - LOCAL_AY)
  }
  const pose = getBadgePose()
  const dx = px - pose.cx
  const dy = py - pose.cy
  const cos = Math.cos(-pose.tilt)
  const sin = Math.sin(-pose.tilt)
  const lx = dx * cos - dy * sin
  const ly = dx * sin + dy * cos
  return Math.abs(lx) <= CARD_W / 2 + 16 && Math.abs(ly) <= CARD_H / 2 + 20
}

/** 1:1 绘制官网原版 AIV3 紫色大眼圆团子吉祥物（带眼神追踪与双高光） */
function drawCartoonMascot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  pal: ReturnType<typeof buildPalette>,
  lookX: number,
  lookY: number,
) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fillStyle = pal.avatarBg
  ctx.fill()

  ctx.save()
  ctx.clip()

  ctx.save()
  ctx.globalAlpha = 0.22
  ctx.setLineDash([2.5, 2.5])
  ctx.beginPath()
  ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2)
  ctx.strokeStyle = pal.ink
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()

  const bodyW = radius * 1.54
  const bodyH = radius * 1.48
  const bx = cx - bodyW * 0.5
  const by = cy - radius * 0.42
  const bg = ctx.createRadialGradient(
    cx - radius * 0.25,
    cy - radius * 0.3,
    radius * 0.12,
    cx,
    cy + radius * 0.2,
    radius * 1.15,
  )
  bg.addColorStop(0, '#b28cf2')
  bg.addColorStop(0.85, '#7c56c8')
  bg.addColorStop(1, '#6844b2')

  ctx.beginPath()
  ctx.ellipse(cx - radius * 0.14, by + 2, radius * 0.24, radius * 0.22, -0.25, Math.PI, Math.PI * 2)
  ctx.fillStyle = '#a880ec'
  ctx.fill()
  ctx.lineWidth = 1.6
  ctx.strokeStyle = pal.ink
  ctx.stroke()

  drawRoundRect(ctx, bx, by, bodyW, bodyH, radius * 0.72)
  ctx.fillStyle = bg
  ctx.fill()
  ctx.lineWidth = 1.7
  ctx.strokeStyle = pal.ink
  ctx.stroke()

  ctx.fillStyle = 'rgba(244, 152, 176, 0.72)'
  ctx.beginPath()
  ctx.ellipse(cx - radius * 0.44, cy + radius * 0.28, radius * 0.16, radius * 0.1, 0, 0, Math.PI * 2)
  ctx.ellipse(cx + radius * 0.44, cy + radius * 0.28, radius * 0.16, radius * 0.1, 0, 0, Math.PI * 2)
  ctx.fill()

  const eyeOffX = radius * 0.28
  const eyeY = cy + radius * 0.04
  const eyeR = radius * 0.23
  for (const dir of [-1, 1]) {
    const ex = cx + dir * eyeOffX
    ctx.beginPath()
    ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2)
    ctx.fillStyle = '#fffdf8'
    ctx.fill()
    ctx.lineWidth = 1.4
    ctx.strokeStyle = '#23201c'
    ctx.stroke()

    const px = ex + lookX * eyeR * 0.34
    const py = eyeY + lookY * eyeR * 0.34
    const pr = eyeR * 0.62
    ctx.beginPath()
    ctx.arc(px, py, pr, 0, Math.PI * 2)
    ctx.fillStyle = '#23201c'
    ctx.fill()

    ctx.fillStyle = '#fffdf8'
    ctx.beginPath()
    ctx.arc(px - pr * 0.32, py - pr * 0.3, pr * 0.34, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 0.78
    ctx.beginPath()
    ctx.arc(px + pr * 0.32, py + pr * 0.3, pr * 0.18, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }

  ctx.beginPath()
  ctx.moveTo(cx - radius * 0.18, cy + radius * 0.36)
  ctx.quadraticCurveTo(cx, cy + radius * 0.54, cx + radius * 0.18, cy + radius * 0.36)
  ctx.strokeStyle = '#2b241d'
  ctx.lineWidth = 2.1
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.restore()

  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.lineWidth = 1.8
  ctx.strokeStyle = pal.ink
  ctx.stroke()
  ctx.restore()
}

function stepPhysics() {
  if (pts.length < SEG_COUNT + 2) return
  const topIdx = SEG_COUNT
  const botIdx = SEG_COUNT + 1

  let ax = LOCAL_AX
  let ay = LOCAL_AY
  if (renderMode === 'viewport') {
    const va = getViewportAnchor()
    ax = va.ax
    ay = va.ay
  }

  const now = Date.now()
  if (!dragging) {
    const tSec = now * 0.001 + breezePhase
    const breezeX = Math.sin(tSec * 1.35) * 0.055 + Math.sin(tSec * 2.25) * 0.025
    pts[botIdx].x += breezeX
    flipVel += Math.cos(tSec * 1.15) * 0.0022

    if (now >= nextNudgeAt) {
      const vxBot = pts[botIdx].x - pts[botIdx].ox
      if (Math.abs(vxBot) < 1.2) {
        const dir = Math.random() > 0.5 ? 1 : -1
        // 主动俏皮轻甩 + 顺滑 360° 翻面展示背面 PASS，再自然回正
        pts[botIdx].ox -= dir * (4.6 + Math.random() * 2.2)
        flipVel += dir * (0.34 + Math.random() * 0.08)
      }
      nextNudgeAt = now + 3400 + Math.random() * 1400
    }
  }

  for (let i = 1; i < pts.length; i++) {
    const p = pts[i]
    if (dragging && i === botIdx) continue
    const vx = (p.x - p.ox) * DAMPING
    const vy = (p.y - p.oy) * DAMPING
    p.ox = p.x
    p.oy = p.y
    p.x += vx
    p.y += vy + (i === botIdx ? GRAVITY * 1.1 : GRAVITY)
  }

  const ropeStiff = dragging ? 0.28 : 1.0
  const iters = dragging ? 6 : 10

  for (let iter = 0; iter < iters; iter++) {
    pts[0].x = ax
    pts[0].y = ay

    for (let i = 0; i < SEG_COUNT; i++) {
      const a = pts[i]
      const b = pts[i + 1]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001
      const diff = ((dist - SEG_LEN) / dist) * ropeStiff
      if (a.pinned) {
        b.x -= dx * diff
        b.y -= dy * diff
      } else {
        a.x += dx * diff * 0.5
        a.y += dy * diff * 0.5
        b.x -= dx * diff * 0.5
        b.y -= dy * diff * 0.5
      }
    }

    const top = pts[topIdx]
    const bot = pts[botIdx]
    const dx = bot.x - top.x
    const dy = bot.y - top.y
    const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001
    const diff = (dist - BADGE_SPAN) / dist
    if (dragging) {
      top.x += dx * diff
      top.y += dy * diff
    } else {
      top.x += dx * diff * 0.35
      top.y += dy * diff * 0.35
      bot.x -= dx * diff * 0.65
      bot.y -= dy * diff * 0.65
    }
  }

  // 翻面角速度弹簧
  if (dragging) {
    flipVel += dragVx * 0.011
    flipVel *= 0.88
  } else {
    const botVx = pts[botIdx].x - pts[botIdx].ox
    flipVel += botVx * 0.0068
    const target = Math.round(flipAngle / (Math.PI * 2)) * (Math.PI * 2)
    flipVel += (target - flipAngle) * 0.012
    flipVel *= 0.945
  }
  flipAngle += flipVel
  if (Math.abs(flipAngle) > Math.PI * 8) {
    flipAngle %= Math.PI * 2
  }

  // 回弹回到局部画布内时，无缝切回零漂移局部画布
  if (!dragging && renderMode === 'viewport' && isWithinLocalBounds(ax, ay)) {
    switchToLocalMode()
  }
}

function render() {
  if (pts.length < SEG_COUNT + 2) return
  const va = getViewportAnchor()
  const visible = dragging || va.visible

  const isLocal = renderMode === 'local'
  const cv = isLocal ? localCanvasRef.value : canvasRef.value
  if (!cv) return
  const ctx = cv.getContext('2d')
  if (!ctx) return

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  const w = isLocal ? LOCAL_W : window.innerWidth
  const h = isLocal ? LOCAL_H : window.innerHeight
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
  }

  ctx.save()
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)

  if (!visible) {
    ctx.restore()
    return
  }

  const pal = buildPalette()
  const roleInfo = getRoleInfo()
  const accent = pal[roleInfo.accent] || pal.red
  const topIdx = SEG_COUNT

  // ── 0. 铆钉微光聚光晕（让挂牌舞台更具仪式感） ──
  const nailGlow = ctx.createRadialGradient(pts[0].x, pts[0].y, 2, pts[0].x, pts[0].y, 44)
  nailGlow.addColorStop(0, 'rgba(246, 198, 90, 0.32)')
  nailGlow.addColorStop(1, 'rgba(246, 198, 90, 0)')
  ctx.fillStyle = nailGlow
  ctx.beginPath()
  ctx.arc(pts[0].x, pts[0].y, 44, 0, Math.PI * 2)
  ctx.fill()

  // ── 1. 织带挂绳（平滑二次贝塞尔曲线 + 中央编织虚线） ──
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const traceRope = () => {
    ctx.beginPath()
    ctx.moveTo(pts[0].x, pts[0].y)
    for (let i = 1; i < topIdx; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5
      const my = (pts[i].y + pts[i + 1].y) * 0.5
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my)
    }
    ctx.lineTo(pts[topIdx].x, pts[topIdx].y)
  }

  ctx.strokeStyle = pal.dark ? 'rgba(0,0,0,0.45)' : 'rgba(58,52,44,0.16)'
  ctx.lineWidth = 10
  ctx.save()
  ctx.translate(2, 3)
  traceRope()
  ctx.stroke()
  ctx.restore()

  ctx.strokeStyle = pal.ink
  ctx.lineWidth = 10
  traceRope()
  ctx.stroke()

  ctx.strokeStyle = accent
  ctx.lineWidth = 7.2
  traceRope()
  ctx.stroke()

  ctx.save()
  ctx.strokeStyle = pal.onAccent
  ctx.globalAlpha = 0.45
  ctx.lineWidth = 1.4
  ctx.setLineDash([4, 4])
  traceRope()
  ctx.stroke()
  ctx.restore()

  // 顶部黄铜铆钉（在局部模式下坐标恒为 (270, 40)，绝对 0.00px 漂移！）
  ctx.beginPath()
  ctx.arc(pts[0].x, pts[0].y, 6.2, 0, Math.PI * 2)
  const nailGrad = ctx.createRadialGradient(pts[0].x - 2, pts[0].y - 2, 1, pts[0].x, pts[0].y, 6.2)
  nailGrad.addColorStop(0, '#ffe8a8')
  nailGrad.addColorStop(0.6, '#d99e3a')
  nailGrad.addColorStop(1, '#7a5216')
  ctx.fillStyle = nailGrad
  ctx.fill()
  ctx.lineWidth = 1.4
  ctx.strokeStyle = pal.ink
  ctx.stroke()

  // 绳末金属套箍
  const prevP = pts[topIdx - 1]
  const endP = pts[topIdx]
  const ropeAngle = Math.atan2(endP.y - prevP.y, endP.x - prevP.x)
  ctx.save()
  ctx.translate(endP.x, endP.y)
  ctx.rotate(ropeAngle - Math.PI / 2)
  drawRoundRect(ctx, -5, -10, 10, 10, 2.5)
  ctx.fillStyle = pal.metalDark
  ctx.fill()
  ctx.lineWidth = 1.4
  ctx.strokeStyle = pal.ink
  ctx.stroke()
  ctx.restore()
  ctx.restore()

  // ── 2. 工牌卡片本体（枢轴 = 绳子末端粒子，零脱节） ──
  const pose = getBadgePose()
  const cosFlip = Math.cos(flipAngle)
  const isBack = cosFlip < 0
  const flipScaleX = Math.max(0.08, Math.abs(cosFlip))
  const cardTopY = CLIP_DROP

  ctx.save()
  ctx.translate(pose.pivotX, pose.pivotY)
  ctx.rotate(pose.tilt)

  ctx.save()
  ctx.scale(flipScaleX, 1)

  // 卡片立体阴影
  ctx.save()
  ctx.shadowColor = dragging ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.28)'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = dragging ? 4 : 2
  ctx.shadowOffsetY = dragging ? 16 : 9
  drawRoundRect(ctx, -CARD_W / 2, cardTopY, CARD_W, CARD_H, 12)
  ctx.fillStyle = pal.card
  ctx.fill()
  ctx.restore()

  // 卡片底色 + 鎏金描边
  drawRoundRect(ctx, -CARD_W / 2, cardTopY, CARD_W, CARD_H, 12)
  ctx.fillStyle = pal.card
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = pal.dark ? 'rgba(246, 198, 90, 0.72)' : pal.ink
  ctx.stroke()

  ctx.save()
  drawRoundRect(ctx, -CARD_W / 2 + 1, cardTopY + 1, CARD_W - 2, CARD_H - 2, 11)
  ctx.clip()

  if (!isBack) {
    // 顶部角色彩色头带
    ctx.fillStyle = accent
    ctx.fillRect(-CARD_W / 2, cardTopY, CARD_W, 38)

    ctx.fillStyle = pal.onAccent
    ctx.font = '800 8.5px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(clipText(ctx, roleInfo.pass, CARD_W - 18), 0, cardTopY + 26)

    // 鼠标跟随眼神向量（将视口坐标对齐到当前渲染坐标系）
    const curX = isLocal ? cursorX - (va.ax - LOCAL_AX) : cursorX
    const curY = isLocal ? cursorY - (va.ay - LOCAL_AY) : cursorY
    const targetLookX = Math.max(-1, Math.min(1, (curX - pose.cx) / 220))
    const targetLookY = Math.max(-1, Math.min(1, (curY - pose.cy) / 220))
    eyeCurX += (targetLookX - eyeCurX) * 0.16
    eyeCurY += (targetLookY - eyeCurY) * 0.16

    // 1:1 AIV3 紫色大眼圆团子吉祥物
    drawCartoonMascot(ctx, 0, cardTopY + 75, 29, pal, eyeCurX, eyeCurY)

    // 右上角朱红印章「今日无冲突」
    ctx.save()
    ctx.translate(CARD_W * 0.31, cardTopY + 54)
    ctx.rotate(0.2)
    ctx.strokeStyle = 'rgba(199, 69, 42, 0.78)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(0, 0, 15, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(199, 69, 42, 0.88)'
    ctx.font = '800 6.2px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('今日', 0, -4)
    ctx.fillText('无冲突', 0, 4.5)
    ctx.restore()

    // 姓名 + 身份胶囊
    ctx.fillStyle = pal.ink
    ctx.font = '900 16px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(clipText(ctx, props.name || '林知夏', CARD_W - 18), 0, cardTopY + 118)

    const pillText = clipText(ctx, roleInfo.badge, CARD_W - 26)
    ctx.font = '700 9.5px sans-serif'
    const pillW = Math.min(CARD_W - 18, ctx.measureText(pillText).width + 16)
    drawRoundRect(ctx, -pillW / 2, cardTopY + 131, pillW, 17, 8.5)
    ctx.fillStyle = pal.warmBg
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = pal.ink3
    ctx.stroke()
    ctx.fillStyle = pal.ink2
    ctx.fillText(pillText, 0, cardTopY + 139.5)

    // 底部装饰条形码
    const barY = cardTopY + 157
    let totalW = 0
    for (let i = 0; i < bars.length; i++) totalW += bars[i].w + bars[i].gap
    let bx = -totalW * 0.5
    ctx.fillStyle = pal.ink
    ctx.globalAlpha = 0.75
    for (let i = 0; i < bars.length; i++) {
      ctx.fillRect(bx, barY, bars[i].w, 16)
      bx += bars[i].w + bars[i].gap
    }
    ctx.globalAlpha = 1

    // 动态光泽反光
    const sheenX = -CARD_W * 0.5 + (0.5 + 0.5 * Math.sin(flipAngle * 1.4 + Date.now() * 0.0012)) * CARD_W
    const sheen = ctx.createLinearGradient(sheenX - 28, cardTopY, sheenX + 28, cardTopY + CARD_H)
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)')
    sheen.addColorStop(0.5, 'rgba(255, 245, 210, 0.16)')
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = sheen
    ctx.fillRect(-CARD_W / 2, cardTopY, CARD_W, CARD_H)
  } else {
    // ── 背面（甩动转过 90° 显背面大字 PASS） ──
    ctx.fillStyle = pal.warmBg
    ctx.fillRect(-CARD_W / 2, cardTopY, CARD_W, CARD_H)

    ctx.fillStyle = pal.ink
    ctx.fillRect(-CARD_W / 2, cardTopY + 34, CARD_W, 24)

    ctx.save()
    ctx.globalAlpha = 0.14
    ctx.strokeStyle = accent
    ctx.lineWidth = 3
    for (let sx = -CARD_W; sx < CARD_W; sx += 14) {
      ctx.beginPath()
      ctx.moveTo(sx, cardTopY + 60)
      ctx.lineTo(sx + 50, cardTopY + CARD_H)
      ctx.stroke()
    }
    ctx.restore()

    ctx.fillStyle = pal.ink
    ctx.font = '900 36px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('PASS', 0, cardTopY + 102)

    ctx.fillStyle = accent
    ctx.fillRect(-34, cardTopY + 124, 68, 3.2)

    ctx.fillStyle = pal.ink2
    ctx.font = '700 10.5px sans-serif'
    ctx.fillText(clipText(ctx, roleInfo.badge, CARD_W - 20), 0, cardTopY + 146)
  }

  ctx.restore()

  // 顶部穿绳挂孔
  drawRoundRect(ctx, -13, cardTopY + HOLE_INSET - 3, 26, 6, 3)
  ctx.fillStyle = pal.paper
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = pal.ink
  ctx.stroke()

  ctx.restore()

  // ── 3. 金属连接件（D 型扣环套住 y=0 → 金属夹体无缝咬进挂孔） ──
  drawRoundRect(ctx, -7.5, -5, 15, 10, 3.5)
  ctx.fillStyle = pal.metal
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = pal.ink
  ctx.stroke()

  drawRoundRect(ctx, -6, 3, 12, cardTopY + HOLE_INSET - 1.5, 3)
  ctx.fillStyle = pal.metal
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = pal.ink
  ctx.stroke()

  ctx.fillStyle = pal.metalHi
  ctx.fillRect(-3, 5.5, 2.6, cardTopY + HOLE_INSET - 6.5)

  ctx.beginPath()
  ctx.arc(0, cardTopY + HOLE_INSET, 2.5, 0, Math.PI * 2)
  ctx.fillStyle = pal.metalDark
  ctx.fill()

  ctx.restore()
  ctx.restore()
}

let isNearViewport = false
let lanyardIo: IntersectionObserver | null = null
let canvasClearedWhenHidden = false

function loop() {
  if (!isNearViewport && !dragging) {
    if (!canvasClearedWhenHidden) {
      clearCanvasEl(localCanvasRef.value)
      clearCanvasEl(canvasRef.value)
      canvasClearedWhenHidden = true
    }
    rafId = 0
    return
  }
  canvasClearedWhenHidden = false
  stepPhysics()
  render()
  rafId = requestAnimationFrame(loop)
}

function ensureLoopRunning() {
  if (!rafId) {
    rafId = requestAnimationFrame(loop)
  }
}

function onWindowPointerDown(e: PointerEvent) {
  if (!isNearViewport) return
  const anchor = getViewportAnchor()
  if (!anchor.visible) return
  if (!hitTestBadge(e.clientX, e.clientY)) return
  e.preventDefault()
  e.stopPropagation()

  // 拖拽瞬间无缝切到全视口画布，实现全屏自由拉扯！
  switchToViewportMode()

  dragging = true
  pointerId = e.pointerId
  const bot = pts[SEG_COUNT + 1]
  dragOffsetX = bot.x - e.clientX
  dragOffsetY = bot.y - e.clientY
  lastPointerX = e.clientX
  lastPointerY = e.clientY
  dragVx = 0
  dragVy = 0
  document.body.style.cursor = 'grabbing'
  document.body.style.userSelect = 'none'
  emit('grab')
}

function onWindowPointerMove(e: PointerEvent) {
  cursorX = e.clientX
  cursorY = e.clientY
  if (!dragging) {
    if (!isNearViewport) return
    if (slotRef.value) {
      const anchor = getViewportAnchor()
      slotRef.value.style.cursor = anchor.visible && hitTestBadge(e.clientX, e.clientY) ? 'grab' : 'default'
    }
    return
  }
  if (e.pointerId !== pointerId || pts.length < SEG_COUNT + 2) return
  const vx = e.clientX - lastPointerX
  const vy = e.clientY - lastPointerY
  dragVx = dragVx * 0.45 + vx * 0.55
  dragVy = dragVy * 0.45 + vy * 0.55
  lastPointerX = e.clientX
  lastPointerY = e.clientY

  const bot = pts[SEG_COUNT + 1]
  const minX = CARD_W * 0.5 + 8
  const maxX = Math.max(minX, window.innerWidth - CARD_W * 0.5 - 8)
  const minY = CARD_H * 0.5 + 8
  const maxY = Math.max(minY, window.innerHeight - CARD_H * 0.5 - 8)
  bot.ox = bot.x
  bot.oy = bot.y
  bot.x = Math.max(minX, Math.min(maxX, e.clientX + dragOffsetX))
  bot.y = Math.max(minY, Math.min(maxY, e.clientY + dragOffsetY))
}

function onWindowPointerUp(e: PointerEvent) {
  if (!dragging || e.pointerId !== pointerId) return
  dragging = false
  pointerId = -1
  suppressNextClickUntil = performance.now() + 260
  document.body.style.cursor = ''
  document.body.style.userSelect = ''

  const bot = pts[SEG_COUNT + 1]
  const throwX = Math.max(-20, Math.min(20, dragVx * 0.88))
  const throwY = Math.max(-14, Math.min(14, dragVy * 0.68))
  bot.ox = bot.x - throwX
  bot.oy = bot.y - throwY
  flipVel += throwX * 0.052
  nextNudgeAt = Date.now() + 6400
  emit('release')
}

function onWindowClickCapture(e: MouseEvent) {
  if (performance.now() <= suppressNextClickUntil) {
    e.preventDefault()
    e.stopPropagation()
  }
}

watch(
  () => [props.name, props.role, props.roleCode],
  () => {
    bars = makeBarcode(props.name || props.role || props.roleCode)
  },
  { immediate: true },
)

watch(
  () => [props.name, props.role, props.roleCode],
  () => {
    if (pts.length > SEG_COUNT) {
      const bot = pts[SEG_COUNT + 1]
      bot.ox -= 10
      flipVel += 0.36
      ensureLoopRunning()
    }
  },
)

onMounted(() => {
  initPhysics()
  window.addEventListener('pointerdown', onWindowPointerDown, true)
  window.addEventListener('pointermove', onWindowPointerMove)
  window.addEventListener('pointerup', onWindowPointerUp)
  window.addEventListener('pointercancel', onWindowPointerUp)
  window.addEventListener('click', onWindowClickCapture, true)
  if (slotRef.value && typeof IntersectionObserver !== 'undefined') {
    lanyardIo = new IntersectionObserver(
      (entries) => {
        isNearViewport = Boolean(entries[0]?.isIntersecting)
        if (isNearViewport) ensureLoopRunning()
      },
      { rootMargin: '420px 0px' },
    )
    lanyardIo.observe(slotRef.value)
  } else {
    isNearViewport = true
    ensureLoopRunning()
  }
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  lanyardIo?.disconnect()
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
  window.removeEventListener('pointerdown', onWindowPointerDown, true)
  window.removeEventListener('pointermove', onWindowPointerMove)
  window.removeEventListener('pointerup', onWindowPointerUp)
  window.removeEventListener('pointercancel', onWindowPointerUp)
  window.removeEventListener('click', onWindowClickCapture, true)
})
</script>

<template>
  <!-- 局部零漂移锚点槽位：常态下直接随 GPU 同步滚动，钉子 0.00px 漂移 -->
  <div ref="slotRef" class="ly-slot-anchor">
    <canvas ref="localCanvasRef" class="ly-local-canvas" />
  </div>

  <!-- 拖拽时无缝接管的全视口 Canvas 层：全屏四边框自由拉扯甩动 -->
  <Teleport to="body">
    <canvas ref="canvasRef" class="ly-viewport-canvas" />
  </Teleport>
</template>

<style scoped>
.ly-slot-anchor {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 320px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding-bottom: 10px;
  overflow: visible;
}

.ly-local-canvas {
  position: absolute;
  left: 50%;
  top: -36px;
  transform: translateX(-50%);
  width: 540px;
  height: 440px;
  pointer-events: none;
  z-index: 6;
}

.ly-viewport-canvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 95;
}
</style>
