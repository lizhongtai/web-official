<template>
  <Teleport to="body">
    <div
      v-if="!gone"
      class="seal-fx-layer"
      :class="{ 'is-passing': passing }"
      role="dialog"
      aria-label="朱红八芒星火漆印章真实碎裂，唯一一本精装魔法书 3D 展开"
      tabindex="0"
      @click="onStageClick"
      @keydown.enter.prevent="fastFinish"
      @keydown.space.prevent="fastFinish"
      @keydown.esc.prevent="fastFinish"
    >
      <!-- 轻量化 Canvas 2D 物理碎裂层：零 CSS 假书、零 DOM 缩放重绘，仅在 3D 封面火漆印精确像素中心渲染 10 块咬合蜡块与金箔花瓣 -->
      <canvas ref="cvRef" class="fx-canvas" aria-hidden="true"></canvas>

      <div class="si-caption sk-mono" :style="{ opacity: captionOpacity.toFixed(3) }">
        <span class="si-dot"></span>
        <span>{{ sealBroken ? 'OPENING THE POP-UP WORLD · 立体书展开中' : 'BREAKING THE WAX SEAL · 启封精装立体书' }}</span>
      </div>

      <button type="button" class="si-skip sk-mono" @click.stop="fastFinish">跳过开场 ESC</button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
/**
 * V56 零卡顿物理火漆碎裂层（无任何第二本 CSS 假书，纯 60fps Canvas 2D 10 块真实咬合纹理蜡块）：
 * - 直接读取 Three.js 唯一一本真 3D 魔法书投影出的 `window.__gSealScreen` 像素中心与半径
 * - 0.36s -> 0.74s：在 3D 封面火漆印上蔓延 10 条折线脆裂深纹与熔金内光
 * - 0.74s -> 0.84s：10 块带原图八芒星纹理的真实咬合蜡块微张分离
 * - 0.84s：触发 `book-open`！10 块带 4.5mm 哑光粉红断面的真实蜡块 + 18 片尖锐蜡渣 + 42 颗金箔樱花瓣物理抛射，同时下方唯一一本真 3D 魔法书丝滑放大放平 180° 展开 → 樱谷纸艺村立刻拔地立起！
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { clamp, hash, prefersReduced, safeDt, smoothstep, TAU } from '~/utils/fx'

const emit = defineEmits<{
  'book-open': []
  done: []
}>()

const cvRef = ref<HTMLCanvasElement | null>(null)
const gone = ref(false)
const passing = ref(false)
const sealBroken = ref(false)
const captionOpacity = ref(0)

interface CrackLine {
  pts: Array<[number, number]>
  width: number
  delay: number
}

interface RealWaxChunk {
  poly: Array<[number, number]>
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  rot: number
  vr: number
  pitch: number
  vpitch: number
  roll: number
  vroll: number
  dirX: number
  dirY: number
  thickness: number
  alpha: number
  mass: number
}

interface WaxSplinter {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  flip: number
  vflip: number
  verts: Array<[number, number]>
  topCol: string
  fractureCol: string
  alpha: number
  gravity: number
}

interface GoldSpark {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  alpha: number
  decay: number
  petal: boolean
  crumb: boolean
  rot: number
  vr: number
  color: string
}

let fw = 1280
let fh = 720
let dpr = 1
let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let lastTime = 0
let sealCx = 640
let sealCy = 410
let sealRadius = 46

let waxTexCanvas: HTMLCanvasElement | null = null
const WAX_TEX_SIZE = 220
const CHUNK_COUNT = 10
const CRACK_LINES: CrackLine[] = []
let realChunks: RealWaxChunk[] = []
let splinters: WaxSplinter[] = []
let sparks: GoldSpark[] = []

const st = {
  active: true,
  t: 0,
  preSplitSpawned: false,
  shattered: false,
  bookOpenEmitted: false,
  doneEmitted: false,
  shockT: -1,
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3)

function readSealScreen() {
  const rec = (window as unknown as { __gSealScreen?: { cx: number; cy: number; r: number } }).__gSealScreen
  if (rec && rec.r > 12) {
    sealCx = rec.cx
    sealCy = rec.cy
    sealRadius = rec.r
  } else {
    sealCx = fw * 0.5
    sealCy = fh * 0.56
    sealRadius = Math.max(34, Math.min(54, fh * 0.052))
  }
}

function initCrackGeometry() {
  CRACK_LINES.length = 0
  const baseAngles: number[] = []
  for (let i = 0; i < CHUNK_COUNT; i++) {
    baseAngles.push((i / CHUNK_COUNT) * TAU + (hash(i * 29 + 5) - 0.5) * 0.28)
  }
  baseAngles.sort((a, b) => a - b)
  for (let i = 0; i < CHUNK_COUNT; i++) {
    const a = baseAngles[i]
    const pts: Array<[number, number]> = [[0, 0]]
    for (let s = 1; s <= 4; s++) {
      const r = s === 4 ? 1.08 : (s / 4) * 0.96
      const angOff = s === 4 ? 0 : (hash(i * 71 + s * 17) - 0.5) * 0.18
      pts.push([Math.cos(a + angOff) * r, Math.sin(a + angOff) * r])
    }
    CRACK_LINES.push({ pts, width: 1.3 + hash(i * 37 + 9) * 1.1, delay: (i % 3) * 0.045 })
  }
}

function buildWaxSealTexture() {
  const c = document.createElement('canvas')
  c.width = WAX_TEX_SIZE
  c.height = WAX_TEX_SIZE
  const g = c.getContext('2d')
  if (!g) return
  const sc = WAX_TEX_SIZE / 120
  g.scale(sc, sc)

  const waxPath = new Path2D(
    'M60 7 C71 6,83 11,91 18 C100 24,109 34,111 46 C114 58,111 71,105 82 C99 93,88 103,76 108 C63 113,48 113,36 106 C24 100,14 89,10 76 C6 63,8 48,15 36 C21 25,31 15,43 11 C49 9,54 7,60 7 Z',
  )
  const bodyGrad = g.createRadialGradient(44, 38, 4, 60, 60, 62)
  bodyGrad.addColorStop(0, '#ec5e43')
  bodyGrad.addColorStop(0.46, '#ba2e1d')
  bodyGrad.addColorStop(0.84, '#7d170f')
  bodyGrad.addColorStop(1, '#520d08')
  g.fillStyle = bodyGrad
  g.fill(waxPath)
  g.strokeStyle = '#4e0c07'
  g.lineWidth = 1.6
  g.stroke(waxPath)

  const wellGrad = g.createRadialGradient(53, 49, 4, 60, 60, 36)
  wellGrad.addColorStop(0, '#a82417')
  wellGrad.addColorStop(0.72, '#871a10')
  wellGrad.addColorStop(1, '#611009')
  g.beginPath()
  g.arc(60, 60, 35, 0, TAU)
  g.fillStyle = wellGrad
  g.fill()
  g.strokeStyle = '#dd5b3f'
  g.lineWidth = 1.8
  g.stroke()

  const goldGrad = g.createLinearGradient(25, 25, 95, 95)
  goldGrad.addColorStop(0, '#ffe8b0')
  goldGrad.addColorStop(0.55, '#e0a94a')
  goldGrad.addColorStop(1, '#a16d1e')
  g.beginPath()
  g.arc(60, 60, 26, 0, TAU)
  g.strokeStyle = goldGrad
  g.lineWidth = 1.1
  g.stroke()

  g.beginPath()
  g.moveTo(60, 36); g.lineTo(64.2, 55.8); g.lineTo(84, 60); g.lineTo(64.2, 64.2)
  g.lineTo(60, 84); g.lineTo(55.8, 64.2); g.lineTo(36, 60); g.lineTo(55.8, 55.8)
  g.closePath()
  g.fillStyle = goldGrad
  g.fill()

  waxTexCanvas = c
}

function spawnInterlockingChunks() {
  readSealScreen()
  realChunks = []
  const R = sealRadius
  for (let i = 0; i < CHUNK_COUNT; i++) {
    const lineA = CRACK_LINES[i].pts
    const lineB = CRACK_LINES[(i + 1) % CHUNK_COUNT].pts
    const poly: Array<[number, number]> = []
    for (let j = 0; j < lineA.length; j++) poly.push([lineA[j][0] * R, lineA[j][1] * R])
    const endA = lineA[lineA.length - 1]
    const endB = lineB[lineB.length - 1]
    let angA = Math.atan2(endA[1], endA[0])
    let angB = Math.atan2(endB[1], endB[0])
    if (angB < angA) angB += TAU
    for (let k = 1; k <= 2; k++) {
      const aMid = angA + ((angB - angA) * k) / 3
      poly.push([Math.cos(aMid) * R * 1.08, Math.sin(aMid) * R * 1.08])
    }
    for (let j = lineB.length - 1; j >= 1; j--) poly.push([lineB[j][0] * R, lineB[j][1] * R])

    let cx = 0; let cy = 0
    for (const [px, py] of poly) { cx += px; cy += py }
    cx /= poly.length; cy /= poly.length
    const len = Math.hypot(cx, cy) || 1
    const dirX = cx / len; const dirY = cy / len
    const mass = 0.78 + hash(i * 43 + 7) * 0.6
    const baseSpeed = (180 + hash(i * 31 + 3) * 240) / mass
    const towardCam = i === 1 || i === 5 || i === 8

    realChunks.push({
      poly,
      x: sealCx,
      y: sealCy,
      z: 0,
      vx: dirX * baseSpeed + (hash(i * 17) - 0.5) * 45,
      vy: dirY * baseSpeed - (90 + hash(i * 23) * 140),
      vz: towardCam ? 0.55 + hash(i * 59) * 0.42 : -(0.12 + hash(i * 67) * 0.2),
      rot: 0,
      vr: (hash(i * 47) - 0.5) * 11,
      pitch: 0,
      vpitch: (hash(i * 53) > 0.5 ? 1 : -1) * (4.5 + hash(i * 61) * 6.2),
      roll: 0,
      vroll: (hash(i * 71) - 0.5) * 7.2,
      dirX,
      dirY,
      thickness: 4.2 + hash(i * 79) * 1.8,
      alpha: 1,
      mass,
    })
  }
}

function spawnSecondaryDebris() {
  splinters = []
  sparks = []
  const TOP_COLS = ['#c83420', '#9e2115', '#df4d34', '#85180f']
  const FRAC_COLS = ['#df725c', '#cf5c47', '#e78772', '#c04c38']
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * TAU + (hash(i * 19 + 4) - 0.5) * 0.35
    const ringR = 4 + hash(i * 23 + 2) * (sealRadius * 0.7)
    const speed = 260 + hash(i * 29 + 7) * 320
    const size = 4.2 + hash(i * 31 + 1) * 6.0
    splinters.push({
      x: sealCx + Math.cos(ang) * ringR,
      y: sealCy + Math.sin(ang) * ringR,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - (110 + hash(i * 37) * 150),
      rot: hash(i * 41) * TAU,
      vr: (hash(i * 43) - 0.5) * 18,
      flip: hash(i * 47) * TAU,
      vflip: 8 + hash(i * 53) * 10,
      verts: [[-size * 0.9, -size * 0.32], [size * 0.4, -size * 0.58], [size * 1.1, size * 0.14], [-size * 0.25, size * 0.52]],
      topCol: TOP_COLS[i % TOP_COLS.length],
      fractureCol: FRAC_COLS[i % FRAC_COLS.length],
      alpha: 1,
      gravity: 1120 + hash(i * 61) * 300,
    })
  }
  const SPARK_COLS = ['#e6745c', '#b92d1b', '#ffe8a3', '#ffc857', '#f7b9c4']
  for (let i = 0; i < 42; i++) {
    const ang = hash(i * 17 + 9) * TAU
    const isCrumb = i < 18
    const isPetal = !isCrumb && i % 3 === 0
    const spd = isCrumb ? 140 + hash(i * 23 + 4) * 340 : 90 + hash(i * 23 + 4) * 320
    sparks.push({
      x: sealCx + (hash(i * 11) - 0.5) * 36,
      y: sealCy + (hash(i * 13) - 0.5) * 36,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (65 + hash(i * 31) * 125),
      r: isCrumb ? 1.3 + hash(i * 37) * 2.0 : isPetal ? 4.2 + hash(i * 37) * 3.2 : 1.5 + hash(i * 37) * 2.2,
      alpha: 0.95,
      decay: isCrumb ? 1.1 + hash(i * 41) * 0.45 : isPetal ? 0.68 + hash(i * 41) * 0.32 : 0.92 + hash(i * 41) * 0.4,
      petal: isPetal,
      crumb: isCrumb,
      rot: hash(i * 47) * TAU,
      vr: (hash(i * 53) - 0.5) * 10,
      color: isCrumb ? SPARK_COLS[i % 2] : SPARK_COLS[2 + (i % 3)],
    })
  }
}

function drawRealChunk(k: CanvasRenderingContext2D, c: RealWaxChunk, splitSpread: number) {
  if (c.alpha <= 0.01) return
  const zScale = clamp(1 + c.z * 0.42, 0.58, 1.48)
  const cosP = Math.cos(c.pitch)
  const sinP = Math.sin(c.pitch)
  const cosR = Math.cos(c.roll)
  const tiltY = 0.22 + Math.abs(cosP) * 0.78
  const tiltX = 0.42 + Math.abs(cosR) * 0.58
  const showBack = cosP < 0
  const extrudeX = Math.sin(c.roll) * c.thickness * 0.9
  const extrudeY = (sinP >= 0 ? 1 : -1) * Math.max(1.8, Math.abs(sinP) * c.thickness + 1.8)

  k.save()
  k.translate(c.x + c.dirX * splitSpread, c.y + c.dirY * splitSpread)
  k.scale(zScale, zScale)
  k.rotate(c.rot)
  k.scale(tiltX, tiltY)
  k.globalAlpha = c.alpha

  k.beginPath()
  for (let j = 0; j < c.poly.length; j++) {
    const [px, py] = c.poly[j]
    if (j === 0) k.moveTo(px + extrudeX, py + extrudeY)
    else k.lineTo(px + extrudeX, py + extrudeY)
  }
  k.closePath()
  k.fillStyle = showBack ? '#5a0f09' : '#d5634d'
  k.fill()

  k.save()
  k.beginPath()
  for (let j = 0; j < c.poly.length; j++) {
    const [px, py] = c.poly[j]
    if (j === 0) k.moveTo(px, py)
    else k.lineTo(px, py)
  }
  k.closePath()
  k.clip()
  if (!showBack && waxTexCanvas) {
    const d = sealRadius * 2
    k.drawImage(waxTexCanvas, -sealRadius, -sealRadius, d, d)
  } else {
    k.fillStyle = '#73160f'
    k.fillRect(-sealRadius, -sealRadius, sealRadius * 2, sealRadius * 2)
  }
  k.restore()

  k.strokeStyle = showBack ? 'rgba(218, 108, 86, 0.35)' : 'rgba(255, 198, 172, 0.56)'
  k.lineWidth = 1.0
  k.stroke()
  k.restore()
}

function resize() {
  const cv = cvRef.value
  if (!cv) return
  fw = window.innerWidth
  fh = window.innerHeight
  dpr = Math.min(window.devicePixelRatio || 1, 1.25)
  cv.width = Math.round(fw * dpr)
  cv.height = Math.round(fh * dpr)
  ctx = cv.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  readSealScreen()
}

function onStageClick() {
  if (!st.active) return
  if (st.t < 0.72) {
    st.t = 0.72
  } else {
    fastFinish()
  }
}

function fastFinish() {
  if (!st.active) return
  st.active = false
  sealBroken.value = true
  if (!st.bookOpenEmitted) {
    st.bookOpenEmitted = true
    emit('book-open')
  }
  if (!st.doneEmitted) {
    st.doneEmitted = true
    passing.value = true
    emit('done')
  }
  captionOpacity.value = 0
  cancelAnimationFrame(raf)
  window.setTimeout(() => { gone.value = true }, 140)
}

function step(now: number) {
  if (!st.active || !ctx) return
  raf = requestAnimationFrame(step)
  if (!lastTime) lastTime = now - 16.67
  const dt = safeDt(now, lastTime)
  lastTime = now
  st.t += dt
  const t = st.t
  const k = ctx
  k.clearRect(0, 0, fw, fh)

  captionOpacity.value = smoothstep(0.08, 0.28, t) * (1 - smoothstep(1.32, 1.58, t))

  // 0.36s -> 0.74s：在 3D 火漆印投影处绘制脆裂深纹与熔金内光
  if (t >= 0.36 && !st.preSplitSpawned) {
    readSealScreen()
    const crackProg = clamp((t - 0.36) / 0.38, 0, 1)
    k.save()
    k.translate(sealCx, sealCy)
    for (const line of CRACK_LINES) {
      const lp = clamp((crackProg - line.delay) / (1 - line.delay), 0, 1)
      if (lp <= 0.01) continue
      k.beginPath()
      k.moveTo(0, 0)
      const segs = line.pts.length - 1
      const total = lp * segs
      const full = Math.floor(total)
      const frac = total - full
      for (let s = 1; s <= full; s++) {
        k.lineTo(line.pts[s][0] * sealRadius, line.pts[s][1] * sealRadius)
      }
      if (full < segs) {
        const p0 = line.pts[full]
        const p1 = line.pts[full + 1]
        k.lineTo((p0[0] + (p1[0] - p0[0]) * frac) * sealRadius, (p0[1] + (p1[1] - p0[1]) * frac) * sealRadius)
      }
      k.strokeStyle = 'rgba(34, 6, 4, 0.92)'
      k.lineWidth = line.width + 1.4
      k.lineCap = 'round'
      k.stroke()
      k.strokeStyle = `rgba(255, 224, 140, ${(0.85 * lp).toFixed(2)})`
      k.lineWidth = line.width * 0.62
      k.stroke()
    }
    k.restore()
  }

  // 0.74s：无缝切换为 10 块真实咬合纹理蜡块微张分离
  if (t >= 0.74 && !st.preSplitSpawned) {
    st.preSplitSpawned = true
    spawnInterlockingChunks()
  }

  // 0.84s：火漆轰然炸裂 + 通知唯一一本真 3D 魔法书原地放大放平并 180° 展开！
  if (t >= 0.84 && !st.shattered) {
    st.shattered = true
    sealBroken.value = true
    st.shockT = 0
    spawnSecondaryDebris()
    if (!st.bookOpenEmitted) {
      st.bookOpenEmitted = true
      emit('book-open')
    }
  }

  if (st.preSplitSpawned) {
    if (!st.shattered) {
      const splitU = easeOutCubic(clamp((t - 0.74) / 0.1, 0, 1))
      const spread = 1.2 + splitU * 4.8
      for (const c of realChunks) {
        c.x = sealCx
        c.y = sealCy
        c.pitch = splitU * 0.14
        drawRealChunk(k, c, spread)
      }
    } else {
      for (const c of realChunks) {
        if (c.alpha <= 0.01) continue
        c.vy += 1160 * c.mass * dt
        c.vx *= 1 - 0.38 * dt
        c.x += c.vx * dt
        c.y += c.vy * dt
        c.z += c.vz * dt
        c.rot += c.vr * dt
        c.pitch += c.vpitch * dt
        c.roll += c.vroll * dt
        c.alpha = clamp(c.alpha - dt * 1.25, 0, 1)
        drawRealChunk(k, c, 6.0)
      }
    }
  }

  if (st.shockT >= 0 && st.shockT < 0.56) {
    st.shockT += dt
    const u = clamp(st.shockT / 0.54, 0, 1)
    const eu = easeOutCubic(u)
    k.save()
    k.strokeStyle = `rgba(255, 224, 146, ${((1 - u) * 0.55).toFixed(3)})`
    k.lineWidth = Math.max(1, 3.6 * (1 - eu))
    k.beginPath()
    k.arc(sealCx, sealCy, sealRadius * 0.7 + eu * Math.min(fw, fh) * 0.32, 0, TAU)
    k.stroke()
    k.restore()
  }

  for (const s of splinters) {
    if (s.alpha <= 0.01) continue
    s.vy += s.gravity * dt
    s.vx *= 1 - 0.55 * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.rot += s.vr * dt
    s.flip += s.vflip * dt
    s.alpha = clamp(s.alpha - dt * 1.05, 0, 1)
    k.save()
    k.translate(s.x, s.y)
    k.rotate(s.rot)
    k.scale(1, 0.24 + Math.abs(Math.cos(s.flip)) * 0.76)
    k.globalAlpha = s.alpha
    k.fillStyle = s.fractureCol
    k.beginPath()
    s.verts.forEach(([vx, vy], idx) => (idx === 0 ? k.moveTo(vx, vy + 2) : k.lineTo(vx, vy + 2)))
    k.closePath()
    k.fill()
    k.fillStyle = s.topCol
    k.beginPath()
    s.verts.forEach(([vx, vy], idx) => (idx === 0 ? k.moveTo(vx, vy) : k.lineTo(vx, vy)))
    k.closePath()
    k.fill()
    k.restore()
  }

  for (const p of sparks) {
    if (p.alpha <= 0.01) continue
    p.vy += (p.crumb ? 780 : p.petal ? 110 : 195) * dt
    p.vx *= 1 - (p.crumb ? 0.95 : p.petal ? 1.35 : 0.85) * dt
    p.x += p.vx * dt + (p.petal ? Math.sin(t * 4.5) * 24 * dt : 0)
    p.y += p.vy * dt
    p.rot += p.vr * dt
    p.alpha = clamp(p.alpha - dt * p.decay, 0, 1)
    k.save()
    k.translate(p.x, p.y)
    k.rotate(p.rot)
    k.globalAlpha = p.alpha
    k.fillStyle = p.color
    if (p.petal) {
      k.beginPath(); k.ellipse(0, 0, p.r, p.r * 0.56, 0, 0, TAU); k.fill()
    } else if (p.crumb) {
      k.fillRect(-p.r, -p.r * 0.7, p.r * 2, p.r * 1.4)
    } else {
      k.beginPath(); k.arc(0, 0, p.r, 0, TAU); k.fill()
    }
    k.restore()
  }

  if (t >= 1.60 && !st.doneEmitted) {
    st.doneEmitted = true
    passing.value = true
    emit('done')
  }

  if (t >= 1.92) {
    st.active = false
    gone.value = true
    cancelAnimationFrame(raf)
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') fastFinish()
}

onMounted(() => {
  if (prefersReduced()) {
    fastFinish()
    return
  }
  initCrackGeometry()
  buildWaxSealTexture()
  resize()
  window.addEventListener('resize', resize)
  window.addEventListener('keydown', onKeyDown)
  raf = requestAnimationFrame(step)
})

onBeforeUnmount(() => {
  st.active = false
  cancelAnimationFrame(raf)
  window.removeEventListener('resize', resize)
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<style scoped>
.seal-fx-layer {
  position: fixed;
  inset: 0;
  z-index: 2300;
  pointer-events: auto;
  cursor: pointer;
  user-select: none;
  outline: none;
}
.seal-fx-layer.is-passing {
  pointer-events: none;
}
.fx-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.si-caption {
  position: fixed;
  left: 50%;
  bottom: max(22px, env(safe-area-inset-bottom, 18px));
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 9px 18px;
  border-radius: 999px;
  background: rgba(24, 15, 10, 0.78);
  border: 1px solid rgba(232, 186, 108, 0.36);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.34);
  color: #f6e4c1;
  font-size: 11.5px;
  letter-spacing: 0.12em;
  white-space: nowrap;
  pointer-events: none;
}
.si-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #e4563b;
  box-shadow: 0 0 10px rgba(228, 86, 59, 0.85);
}
.si-skip {
  position: fixed;
  right: max(20px, env(safe-area-inset-right, 16px));
  bottom: max(22px, env(safe-area-inset-bottom, 18px));
  padding: 8px 15px;
  border-radius: 999px;
  background: rgba(24, 15, 10, 0.74);
  border: 1px solid rgba(232, 186, 108, 0.32);
  color: rgba(246, 228, 193, 0.9);
  font-size: 11px;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease;
}
.si-skip:hover {
  background: rgba(44, 27, 17, 0.9);
  border-color: rgba(247, 214, 146, 0.65);
}
</style>
