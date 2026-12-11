<template>
  <div class="sky-layer" aria-hidden="true">
    <canvas ref="bgCvRef" class="sky-cv sky-cv--bg"></canvas>
    <canvas ref="fgCvRef" class="sky-cv sky-cv--fg"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { clamp, hash, lerp, prefersReduced, safeDt, TAU } from '~/utils/fx'

/**
 * 电影级四季昼夜天空光照与天气粒子引擎
 * phase ∈ [0, 4] 连续插值：
 *   0 = 春晨 (Spring Dawn)   —— 朝阳升起、粉金薄雾、樱花瓣飘落
 *   1 = 夏午 (Summer Noon)   —— 澄澈晴空、丁达尔光束、金色浮尘与蒲公英
 *   2 = 秋暮 (Autumn Dusk)   —— 琥珀暮霞、长斜阳、赤金枫叶旋落
 *   3 = 冬夜 (Winter Night)  —— 靛蓝星河、明月与极光微光、多层雪花
 *   4 = 都会 (City Night)    —— 深空霓虹紫蓝、都会天际光晕、暖金灯火流星
 */
const props = defineProps<{
  phase: number
  mouseX: number // -1 ~ 1
  mouseY: number // -1 ~ 1
  nightBoost?: boolean
  paused?: boolean
}>()

const bgCvRef = ref<HTMLCanvasElement | null>(null)
const fgCvRef = ref<HTMLCanvasElement | null>(null)

interface SkyPalette {
  top: [number, number, number]
  mid: [number, number, number]
  bot: [number, number, number]
  glow: [number, number, number]
  starAlpha: number
  rayAlpha: number
  auroraAlpha: number
  cityGlowAlpha: number
}

const PALETTES: SkyPalette[] = [
  // 0 春晨：暖粉金 + 淡青晨空
  {
    top: [126, 168, 212],
    mid: [242, 198, 174],
    bot: [255, 236, 198],
    glow: [255, 212, 138],
    starAlpha: 0.06,
    rayAlpha: 0.36,
    auroraAlpha: 0,
    cityGlowAlpha: 0,
  },
  // 1 夏午：晴朗瓷蓝 + 暖白纸光
  {
    top: [54, 132, 206],
    mid: [134, 194, 232],
    bot: [244, 240, 216],
    glow: [255, 244, 196],
    starAlpha: 0,
    rayAlpha: 0.52,
    auroraAlpha: 0,
    cityGlowAlpha: 0,
  },
  // 2 秋暮：深绯紫 + 琥珀落日
  {
    top: [52, 42, 82],
    mid: [188, 92, 68],
    bot: [244, 176, 102],
    glow: [255, 148, 72],
    starAlpha: 0.28,
    rayAlpha: 0.28,
    auroraAlpha: 0,
    cityGlowAlpha: 0.08,
  },
  // 3 冬夜：静谧靛蓝午夜 + 冰银星月
  {
    top: [10, 18, 42],
    mid: [22, 40, 78],
    bot: [42, 66, 106],
    glow: [176, 214, 255],
    starAlpha: 0.96,
    rayAlpha: 0.08,
    auroraAlpha: 0.55,
    cityGlowAlpha: 0.12,
  },
  // 4 现代都市夜景：深邃午夜蓝紫 + 暖金灯火天际光晕
  {
    top: [9, 13, 28],
    mid: [24, 28, 58],
    bot: [68, 48, 86],
    glow: [255, 194, 106],
    starAlpha: 0.85,
    rayAlpha: 0.14,
    auroraAlpha: 0.18,
    cityGlowAlpha: 0.88,
  },
]

function mixRGB(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ]
}
const toRgb = (c: [number, number, number], a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

// 110 颗确定性星空点
const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: hash(i * 17 + 3),
  y: hash(i * 31 + 7) * 0.64,
  r: 0.7 + hash(i * 13 + 11) * 1.7,
  sp: 1.2 + hash(i * 23 + 5) * 2.6,
  ph: hash(i * 41 + 9) * TAU,
}))

// 8 朵剪纸层次云
const CLOUDS = Array.from({ length: 8 }, (_, i) => ({
  x: hash(i * 19 + 1),
  y: 0.12 + hash(i * 29 + 4) * 0.28,
  w: 110 + hash(i * 37 + 2) * 140,
  sp: 0.004 + hash(i * 11 + 8) * 0.008,
  depth: 0.4 + hash(i * 53 + 6) * 0.7,
}))

// 120 颗四季可变天气粒子（樱花 / 浮尘 / 枫叶 / 雪花 / 都市灯火光斑）
interface Particle {
  x: number
  y: number
  z: number // 0.35 ~ 1.25 景深
  vx: number
  vy: number
  rot: number
  vr: number
  sway: number
  ph: number
  size: number
  tint: number
}
const PARTICLES: Particle[] = Array.from({ length: 115 }, (_, i) => ({
  x: hash(i * 13 + 1),
  y: hash(i * 29 + 2),
  z: 0.4 + hash(i * 43 + 3) * 0.85,
  vx: (hash(i * 7 + 4) - 0.35) * 0.04,
  vy: 0.025 + hash(i * 19 + 5) * 0.055,
  rot: hash(i * 31 + 6) * TAU,
  vr: (hash(i * 53 + 7) - 0.5) * 2.4,
  sway: 0.012 + hash(i * 61 + 8) * 0.025,
  ph: hash(i * 71 + 9) * TAU,
  size: 4 + hash(i * 83 + 10) * 6.5,
  tint: hash(i * 97 + 11),
}))

// 流星状态（冬夜/都会）
let meteor = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, cd: 2.2 }

let w = 1440
let h = 900
let dpr = 1
let bgCtx: CanvasRenderingContext2D | null = null
let fgCtx: CanvasRenderingContext2D | null = null
let raf = 0
let lastNow = 0
let clock = 0
let reduced = false

function resize() {
  w = window.innerWidth
  h = window.innerHeight
  dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  for (const cv of [bgCvRef.value, fgCvRef.value]) {
    if (!cv) continue
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
  }
  bgCtx = bgCvRef.value?.getContext('2d') || null
  fgCtx = fgCvRef.value?.getContext('2d') || null
  bgCtx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  fgCtx?.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function samplePalette(u: number): SkyPalette {
  const c = clamp(u, 0, 4)
  const i = Math.min(3, Math.floor(c))
  const t = c - i
  const a = PALETTES[i]
  const b = PALETTES[i + 1]
  return {
    top: mixRGB(a.top, b.top, t),
    mid: mixRGB(a.mid, b.mid, t),
    bot: mixRGB(a.bot, b.bot, t),
    glow: mixRGB(a.glow, b.glow, t),
    starAlpha: lerp(a.starAlpha, b.starAlpha, t),
    rayAlpha: lerp(a.rayAlpha, b.rayAlpha, t),
    auroraAlpha: lerp(a.auroraAlpha, b.auroraAlpha, t),
    cityGlowAlpha: lerp(a.cityGlowAlpha, b.cityGlowAlpha, t),
  }
}

/**
 * 纯平滑贝塞尔单闭环剪纸云路径（彻底消除多段 arc 弦线交叉导致的云内三角形穿帮）
 * variant 0: 春晨柔润棉团云 | 1: 夏午高耸宫崎骏积云 | 2: 秋暮绵长晚霞流云 | 3: 冬夜薄纱极光云 | 4: 都会高空霓虹层云
 */
function traceCloudPath(k: CanvasRenderingContext2D, cw: number, variant: number, seed: number) {
  const hw = cw * 0.5
  const flip = seed > 0.5 ? 1 : -1
  k.beginPath()
  if (variant === 0) {
    // 0 · 春晨：圆润蓬松的四瓣暖棉云
    const bh = cw * 0.14
    k.moveTo(-hw * 0.88, bh)
    k.bezierCurveTo(-hw * 1.02, bh, -hw * 1.02, -bh * 0.9, -hw * 0.62, -bh * 1.05)
    k.bezierCurveTo(-hw * 0.52, -bh * 2.35, -hw * 0.08, -bh * 2.65, hw * 0.12, -bh * 1.78)
    k.bezierCurveTo(hw * 0.38, -bh * 2.35, hw * 0.78, -bh * 1.65, hw * 0.76, -bh * 0.68)
    k.bezierCurveTo(hw * 1.04, -bh * 0.58, hw * 1.02, bh, hw * 0.84, bh)
    k.closePath()
  } else if (variant === 1) {
    // 1 · 夏午：底部平整、中峰高耸的盛夏海港积云
    const bh = cw * 0.16
    k.moveTo(-hw * 0.95, bh)
    k.bezierCurveTo(-hw * 1.06, bh, -hw * 1.02, -bh * 0.65, -hw * 0.72, -bh * 0.9)
    k.bezierCurveTo(-hw * 0.68, -bh * 2.05, -hw * 0.34, -bh * 2.35, -hw * 0.22, -bh * 2.15)
    k.bezierCurveTo(-hw * 0.1, -bh * 3.45, hw * 0.32, -bh * 3.35, hw * 0.42, -bh * 1.95)
    k.bezierCurveTo(hw * 0.68, -bh * 2.1, hw * 0.92, -bh * 1.25, hw * 0.86, -bh * 0.42)
    k.bezierCurveTo(hw * 1.06, -bh * 0.28, hw * 1.04, bh, hw * 0.92, bh)
    k.closePath()
  } else if (variant === 2) {
    // 2 · 秋暮：修长飘逸、带风蚀尾迹的琥珀晚霞卷云
    const sw = hw * 1.38
    const bh = cw * 0.085
    k.moveTo(-sw, bh * 0.65)
    k.bezierCurveTo(-sw * 0.72, -bh * 0.35, -sw * 0.42, -bh * 1.65, -sw * 0.08 * flip, -bh * 1.55)
    k.bezierCurveTo(sw * 0.22, -bh * 2.15, sw * 0.55, -bh * 1.2, sw * 0.82, -bh * 0.35)
    k.bezierCurveTo(sw * 1.04, -bh * 0.1, sw * 1.02, bh * 0.85, sw * 0.74, bh * 0.85)
    k.bezierCurveTo(sw * 0.24, bh * 0.95, -sw * 0.38, bh * 0.95, -sw, bh * 0.65)
    k.closePath()
  } else if (variant === 3) {
    // 3 · 冬夜：轻薄纤长的寒夜极光薄纱云
    const sw = hw * 1.28
    const bh = cw * 0.072
    k.moveTo(-sw, bh * 0.5)
    k.bezierCurveTo(-sw * 0.65, -bh * 1.15, -sw * 0.18, -bh * 1.45, sw * 0.14, -bh * 0.9)
    k.bezierCurveTo(sw * 0.48, -bh * 1.35, sw * 0.86, -bh * 0.6, sw, bh * 0.35)
    k.bezierCurveTo(sw * 0.72, bh * 0.95, -sw * 0.62, bh * 0.95, -sw, bh * 0.5)
    k.closePath()
  } else {
    // 4 · 都会：层次分明的都市夜空高空平流层云
    const sw = hw * 1.24
    const bh = cw * 0.095
    k.moveTo(-sw * 0.96, bh * 0.75)
    k.bezierCurveTo(-sw * 1.04, bh * 0.2, -sw * 0.86, -bh * 0.85, -sw * 0.45, -bh * 0.95)
    k.bezierCurveTo(-sw * 0.24, -bh * 1.85, sw * 0.26, -bh * 1.75, sw * 0.46, -bh * 0.88)
    k.bezierCurveTo(sw * 0.84, -bh * 0.8, sw * 1.04, bh * 0.15, sw * 0.94, bh * 0.75)
    k.closePath()
  }
}

function drawCityCloud(
  k: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cw: number,
  variant: number,
  alpha: number,
  seed: number,
) {
  if (alpha < 0.015) return
  k.save()
  k.translate(cx, cy)
  k.globalAlpha = alpha

  // 1. 轻盈剪纸投影（替代高开销 shadowBlur，性能提升且边缘更干净）
  if (variant <= 2) {
    k.save()
    k.translate(0, 5)
    traceCloudPath(k, cw, variant, seed)
    k.fillStyle = variant === 2 ? 'rgba(92, 34, 24, 0.12)' : 'rgba(42, 34, 26, 0.075)'
    k.fill()
    k.restore()
  }

  // 2. 主体平滑云形 + 城市专属受光渐变
  traceCloudPath(k, cw, variant, seed)
  const bh = cw * 0.34
  const grad = k.createLinearGradient(0, -bh, 0, bh * 0.6)
  let edge = 'rgba(58, 52, 44, 0.09)'
  if (variant === 0) {
    // 春晨暖杏粉棉云
    grad.addColorStop(0, 'rgba(255, 253, 247, 0.9)')
    grad.addColorStop(0.68, 'rgba(255, 244, 232, 0.82)')
    grad.addColorStop(1, 'rgba(246, 218, 202, 0.72)')
    edge = 'rgba(138, 102, 86, 0.12)'
  } else if (variant === 1) {
    // 夏午明朗亮白海港积云
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.94)')
    grad.addColorStop(0.7, 'rgba(244, 250, 255, 0.86)')
    grad.addColorStop(1, 'rgba(208, 228, 244, 0.76)')
    edge = 'rgba(72, 114, 152, 0.14)'
  } else if (variant === 2) {
    // 秋暮琥珀红霞卷云
    grad.addColorStop(0, 'rgba(255, 224, 178, 0.72)')
    grad.addColorStop(0.55, 'rgba(245, 164, 118, 0.56)')
    grad.addColorStop(1, 'rgba(196, 98, 78, 0.42)')
    edge = 'rgba(255, 226, 176, 0.22)'
  } else if (variant === 3) {
    // 冬夜冷银薄纱云（顶部微染极光青）
    grad.addColorStop(0, 'rgba(138, 228, 206, 0.24)')
    grad.addColorStop(0.5, 'rgba(156, 188, 232, 0.2)')
    grad.addColorStop(1, 'rgba(84, 114, 168, 0.12)')
    edge = 'rgba(176, 234, 226, 0.16)'
  } else {
    // 都会夜空云（底部被城市万家灯火映出暖金边）
    grad.addColorStop(0, 'rgba(62, 76, 124, 0.22)')
    grad.addColorStop(0.65, 'rgba(92, 96, 138, 0.26)')
    grad.addColorStop(1, 'rgba(255, 194, 108, 0.34)')
    edge = 'rgba(255, 208, 136, 0.18)'
  }

  k.fillStyle = grad
  k.fill()
  k.strokeStyle = edge
  k.lineWidth = 1.1
  k.stroke()
  k.restore()
}

function renderBg(u: number, dt: number) {
  if (!bgCtx) return
  const k = bgCtx
  const pal = samplePalette(u)
  const px = props.mouseX * 26
  const py = props.mouseY * 14

  // 1. 三段天空渐变
  const g = k.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, toRgb(pal.top))
  g.addColorStop(0.54, toRgb(pal.mid))
  g.addColorStop(1, toRgb(pal.bot))
  k.fillStyle = g
  k.fillRect(0, 0, w, h)

  // 2. 极光光带（冬夜轻盈星云光纱，上下自然羽化消融，无任何平直硬边）
  if (pal.auroraAlpha > 0.02) {
    k.save()
    k.globalCompositeOperation = 'screen'
    const ribbons = [
      { yBase: 0.19, bandH: 0.18, amp: 24, freq: 0.0032, spd: 0.34, phase: 0.4, cCore: 'rgba(104, 234, 202, 0.24)', cMid: 'rgba(118, 198, 255, 0.14)', cTop: 'rgba(164, 146, 255, 0.07)' },
      { yBase: 0.27, bandH: 0.15, amp: 20, freq: 0.0041, spd: 0.26, phase: 2.3, cCore: 'rgba(142, 182, 255, 0.20)', cMid: 'rgba(184, 148, 255, 0.12)', cTop: 'rgba(108, 232, 204, 0.06)' },
      { yBase: 0.14, bandH: 0.13, amp: 16, freq: 0.0026, spd: 0.22, phase: 4.1, cCore: 'rgba(124, 240, 214, 0.16)', cMid: 'rgba(148, 168, 255, 0.09)', cTop: 'rgba(208, 154, 255, 0.04)' },
    ]
    const stepX = Math.max(36, Math.round(w / 28))
    for (let r = 0; r < ribbons.length; r++) {
      const rb = ribbons[r]
      const cy = h * rb.yBase - py * 0.32
      const halfH = h * rb.bandH * 0.5
      // 垂直柔和渐变：顶部与底部均衰减至完全透明 0，彻底消除幕布硬底边
      const vg = k.createLinearGradient(0, cy - halfH * 1.35, 0, cy + halfH * 1.35)
      vg.addColorStop(0, 'rgba(92, 232, 198, 0)')
      vg.addColorStop(0.24, rb.cTop)
      vg.addColorStop(0.56, rb.cCore)
      vg.addColorStop(0.80, rb.cMid)
      vg.addColorStop(1, 'rgba(128, 194, 255, 0)')

      k.globalAlpha = pal.auroraAlpha
      k.fillStyle = vg
      k.beginPath()
      // 上缘柔波
      for (let x = 0; x <= w + stepX; x += stepX) {
        const cx = Math.min(w, x)
        const env = Math.sin((cx / Math.max(1, w)) * Math.PI)
        const wave = Math.sin(cx * rb.freq + clock * rb.spd + rb.phase) * rb.amp
          + Math.cos(cx * rb.freq * 1.9 - clock * rb.spd * 0.65 + r) * (rb.amp * 0.38)
        const yTop = cy + wave - halfH * (0.45 + 0.65 * env)
        if (x === 0) k.moveTo(cx, yTop)
        else k.lineTo(cx, yTop)
      }
      // 下缘柔波（随波起伏并收束羽化）
      for (let x = w; x >= -stepX; x -= stepX) {
        const cx = Math.max(0, x)
        const env = Math.sin((cx / Math.max(1, w)) * Math.PI)
        const wave = Math.sin(cx * rb.freq + clock * rb.spd + rb.phase + 0.55) * (rb.amp * 0.85)
          + Math.cos(cx * rb.freq * 1.6 - clock * rb.spd * 0.5 + r) * (rb.amp * 0.3)
        const yBot = cy + wave + halfH * (0.38 + 0.62 * env)
        k.lineTo(cx, yBot)
      }
      k.closePath()
      k.fill()
    }
    k.restore()
  }

  // 3. 闪烁星河
  if (pal.starAlpha > 0.02) {
    k.save()
    for (let i = 0; i < STARS.length; i++) {
      const st = STARS[i]
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(clock * st.sp + st.ph))
      k.globalAlpha = pal.starAlpha * tw
      k.fillStyle = i % 5 === 0 ? '#ffe7b3' : '#f4f8ff'
      const sx = st.x * w - px * 0.35
      const sy = st.y * h - py * 0.35
      k.beginPath()
      k.arc(sx, sy, st.r, 0, TAU)
      k.fill()
    }
    k.restore()
  }

  // 4. 流星（冬夜与都会夜）
  if (u > 2.4 && !reduced) {
    meteor.cd -= dt
    if (!meteor.active && meteor.cd <= 0) {
      meteor.active = true
      meteor.x = w * (0.25 + Math.random() * 0.55)
      meteor.y = h * (0.06 + Math.random() * 0.16)
      meteor.vx = -380 - Math.random() * 180
      meteor.vy = 160 + Math.random() * 90
      meteor.life = 0
      meteor.maxLife = 0.72
      meteor.cd = 3.8 + Math.random() * 3.5
    }
    if (meteor.active) {
      meteor.life += dt
      meteor.x += meteor.vx * dt
      meteor.y += meteor.vy * dt
      const p = meteor.life / meteor.maxLife
      if (p >= 1) {
        meteor.active = false
      } else {
        const a = Math.sin(p * Math.PI) * clamp((u - 2.4) / 0.6, 0, 1)
        const mg = k.createLinearGradient(meteor.x, meteor.y, meteor.x - meteor.vx * 0.22, meteor.y - meteor.vy * 0.22)
        mg.addColorStop(0, `rgba(255, 250, 224, ${a.toFixed(3)})`)
        mg.addColorStop(1, 'rgba(255, 250, 224, 0)')
        k.strokeStyle = mg
        k.lineWidth = 2.2
        k.beginPath()
        k.moveTo(meteor.x, meteor.y)
        k.lineTo(meteor.x - meteor.vx * 0.22, meteor.y - meteor.vy * 0.22)
        k.stroke()
      }
    }
  }

  // 5. 太阳（0~2.45）与明月（2.2~4.0）弧线运行 + 纸艺光轮
  const sunVis = clamp(1 - Math.max(0, u - 2.05) / 0.5, 0, 1)
  if (sunVis > 0.01) {
    const sunArc = clamp(u / 2.2, 0, 1)
    const sx = w * lerp(0.5, 0.76, sunArc) - px * 0.55
    const sy = h * (0.48 - Math.sin(sunArc * Math.PI * 0.85 + 0.18) * 0.3) - py * 0.5
    const sr = Math.min(w, h) * lerp(0.082, 0.064, sunArc)

    k.save()
    k.globalAlpha = sunVis
    // 多层柔和纸艺光晕
    const halo = k.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 5.2)
    halo.addColorStop(0, toRgb(pal.glow, 0.7))
    halo.addColorStop(0.35, toRgb(pal.glow, 0.24))
    halo.addColorStop(1, toRgb(pal.glow, 0))
    k.fillStyle = halo
    k.beginPath()
    k.arc(sx, sy, sr * 5.2, 0, TAU)
    k.fill()

    // 立体剪纸太阳本体（带微暖边线）
    const disc = k.createRadialGradient(sx - sr * 0.2, sy - sr * 0.2, 2, sx, sy, sr)
    disc.addColorStop(0, '#fffdf4')
    disc.addColorStop(0.75, u > 1.5 ? '#ffae5c' : '#ffe399')
    disc.addColorStop(1, u > 1.5 ? '#e8683a' : '#f7ba54')
    k.fillStyle = disc
    k.beginPath()
    k.arc(sx, sy, sr, 0, TAU)
    k.fill()
    k.restore()

    // 丁达尔体积光束（春晨 & 夏午最明显）
    if (pal.rayAlpha > 0.04) {
      k.save()
      k.globalAlpha = pal.rayAlpha * sunVis
      for (let r = 0; r < 5; r++) {
        const ang = 0.72 + r * 0.24 + Math.sin(clock * 0.3 + r) * 0.03
        const len = Math.max(w, h) * 0.9
        const spread = 0.055 + (r % 2) * 0.03
        const rg = k.createLinearGradient(sx, sy, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len)
        rg.addColorStop(0, 'rgba(255, 248, 220, 0.24)')
        rg.addColorStop(0.6, 'rgba(255, 248, 220, 0.05)')
        rg.addColorStop(1, 'rgba(255, 248, 220, 0)')
        k.fillStyle = rg
        k.beginPath()
        k.moveTo(sx, sy)
        k.lineTo(sx + Math.cos(ang - spread) * len, sy + Math.sin(ang - spread) * len)
        k.lineTo(sx + Math.cos(ang + spread) * len, sy + Math.sin(ang + spread) * len)
        k.closePath()
        k.fill()
      }
      k.restore()
    }
  }

  const moonVis = clamp((u - 2.15) / 0.65, 0, 1)
  if (moonVis > 0.01) {
    const mArc = clamp((u - 2.2) / 1.8, 0, 1)
    const mx = w * lerp(0.74, 0.56, mArc) - px * 0.5
    const my = h * lerp(0.28, 0.19, mArc) - py * 0.45
    const mr = Math.min(w, h) * 0.062

    k.save()
    k.globalAlpha = moonVis
    const mHalo = k.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 4.8)
    mHalo.addColorStop(0, u > 3.4 ? 'rgba(255, 222, 162, 0.44)' : 'rgba(186, 222, 255, 0.42)')
    mHalo.addColorStop(0.42, 'rgba(142, 186, 248, 0.14)')
    mHalo.addColorStop(1, 'rgba(142, 186, 248, 0)')
    k.fillStyle = mHalo
    k.beginPath()
    k.arc(mx, my, mr * 4.8, 0, TAU)
    k.fill()

    const mDisc = k.createRadialGradient(mx - mr * 0.22, my - mr * 0.22, 2, mx, my, mr)
    mDisc.addColorStop(0, '#fffef8')
    mDisc.addColorStop(0.82, '#f2e8cc')
    mDisc.addColorStop(1, '#d9cb9e')
    k.fillStyle = mDisc
    k.beginPath()
    k.arc(mx, my, mr, 0, TAU)
    k.fill()
    k.restore()
  }

  // 6. 五城差异化剪纸云（随章节进度平滑渐变切换形态与受光色）
  const cIdx0 = Math.min(4, Math.max(0, Math.floor(u)))
  const cIdx1 = Math.min(4, cIdx0 + 1)
  const cMix = u - cIdx0
  for (let i = 0; i < CLOUDS.length; i++) {
    const c = CLOUDS[i]
    const cx = (((c.x + clock * c.sp) % 1.24) - 0.12) * w - px * c.depth
    const cy = c.y * h - py * c.depth * 0.6
    const seed = hash(i * 71 + 13)
    if (cMix < 0.02 || cIdx0 === cIdx1) {
      drawCityCloud(k, cx, cy, c.w, cIdx0, 1, seed)
    } else if (cMix > 0.98) {
      drawCityCloud(k, cx, cy, c.w, cIdx1, 1, seed)
    } else {
      drawCityCloud(k, cx, cy, c.w, cIdx0, 1 - cMix, seed)
      drawCityCloud(k, cx, cy, c.w, cIdx1, cMix, seed)
    }
  }

  // 7. 现代都市底部暖金光晕
  if (pal.cityGlowAlpha > 0.02) {
    const cg = k.createLinearGradient(0, h * 0.42, 0, h)
    cg.addColorStop(0, 'rgba(255, 184, 92, 0)')
    cg.addColorStop(0.65, `rgba(255, 166, 98, ${(pal.cityGlowAlpha * 0.22).toFixed(3)})`)
    cg.addColorStop(1, `rgba(255, 196, 118, ${(pal.cityGlowAlpha * 0.36).toFixed(3)})`)
    k.fillStyle = cg
    k.fillRect(0, h * 0.42, w, h * 0.58)
  }
}

function renderParticles(u: number, dt: number) {
  if (!fgCtx) return
  const k = fgCtx
  k.clearRect(0, 0, w, h)
  if (reduced) return

  const px = props.mouseX * 42
  const py = props.mouseY * 22

  // 依据阶段决定天气粒子形态权重
  // 0: 樱花瓣 | 1: 夏日光斑浮尘 | 2: 秋暮枫叶 | 3: 冬夜雪花 | 4: 都市暖金光点
  const isSpring = clamp(1 - Math.abs(u - 0) / 0.85, 0, 1)
  const isSummer = clamp(1 - Math.abs(u - 1) / 0.85, 0, 1)
  const isAutumn = clamp(1 - Math.abs(u - 2) / 0.85, 0, 1)
  const isWinter = clamp(1 - Math.abs(u - 3) / 0.85, 0, 1)
  const isCity = clamp(1 - Math.abs(u - 4) / 0.85, 0, 1)

  for (let i = 0; i < PARTICLES.length; i++) {
    const p = PARTICLES[i]
    const speedMul = isWinter > 0.4 ? 0.72 : isSummer > 0.4 ? 0.42 : isCity > 0.4 ? -0.35 : 0.9
    p.x += (p.vx + Math.sin(clock * 1.1 + p.ph) * p.sway) * dt * p.z
    p.y += p.vy * speedMul * dt * p.z
    p.rot += p.vr * dt

    if (p.y > 1.08) { p.y = -0.06; p.x = hash(i * 19 + clock * 0.1) }
    if (p.y < -0.08) { p.y = 1.06; p.x = hash(i * 23 + clock * 0.1) }
    if (p.x > 1.08) p.x = -0.06
    if (p.x < -0.08) p.x = 1.06

    const sx = p.x * w - px * p.z
    const sy = p.y * h - py * p.z * 0.7
    const sz = p.size * p.z

    k.save()
    k.translate(sx, sy)
    k.rotate(p.rot)

    if (isSpring >= 0.45) {
      // 樱花瓣
      k.globalAlpha = 0.78 * isSpring * clamp(p.z, 0.4, 1)
      k.fillStyle = p.tint > 0.45 ? '#ffd6df' : '#fff3f6'
      k.beginPath()
      k.ellipse(0, 0, sz * 0.72, sz * 0.36, 0, 0, TAU)
      k.fill()
    } else if (isAutumn >= 0.45) {
      // 秋枫叶
      k.globalAlpha = 0.84 * isAutumn * clamp(p.z, 0.4, 1)
      k.fillStyle = p.tint > 0.5 ? '#d9532f' : '#e89b3c'
      k.beginPath()
      k.moveTo(0, -sz * 0.75)
      k.lineTo(sz * 0.55, 0)
      k.lineTo(0, sz * 0.75)
      k.lineTo(-sz * 0.55, 0)
      k.closePath()
      k.fill()
    } else if (isWinter >= 0.45) {
      // 冬雪花
      k.globalAlpha = 0.88 * isWinter * clamp(p.z, 0.35, 1)
      k.fillStyle = '#f6fbff'
      k.beginPath()
      k.arc(0, 0, sz * 0.36, 0, TAU)
      k.fill()
    } else if (isCity >= 0.45) {
      // 都市升腾暖金光点
      k.globalAlpha = (0.45 + 0.4 * Math.sin(clock * 3 + p.ph)) * isCity
      k.fillStyle = p.tint > 0.55 ? '#ffc450' : p.tint > 0.25 ? '#9ecbff' : '#ff8c69'
      k.beginPath()
      k.arc(0, 0, sz * 0.34, 0, TAU)
      k.fill()
    } else {
      // 夏午金色暖阳浮尘
      k.globalAlpha = (0.38 + 0.32 * Math.sin(clock * 2.2 + p.ph)) * Math.max(isSummer, 0.35)
      k.fillStyle = '#fff5cc'
      k.beginPath()
      k.arc(0, 0, sz * 0.32, 0, TAU)
      k.fill()
    }
    k.restore()
  }
}

let skyWarmed = false
function loop(now: number) {
  if (props.paused && skyWarmed) {
    lastNow = now
    raf = requestAnimationFrame(loop)
    return
  }
  skyWarmed = true
  if (!lastNow) lastNow = now - 16.67
  const dt = safeDt(now, lastNow)
  lastNow = now
  clock += dt

  const effPhase = props.nightBoost ? Math.max(props.phase, 3) : props.phase
  renderBg(effPhase, dt)
  renderParticles(effPhase, dt)
  raf = requestAnimationFrame(loop)
}

onMounted(() => {
  reduced = prefersReduced()
  resize()
  window.addEventListener('resize', resize)
  raf = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  window.removeEventListener('resize', resize)
})
</script>

<style scoped>
.sky-layer {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}
.sky-cv {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.sky-cv--bg {
  z-index: 0;
}
.sky-cv--fg {
  z-index: 30;
}
</style>
