<template>
  <!--
    Motion Prompt #1-241 · 刻度尺拨时间 (Time ruler)
    1:1 保留原作物理引擎（MIT License (c) 2026 Lorenzo Cabra），
    V23 升级为「日夜星穹联动天文排课仪」：
    拨动刻度尺时，上方真实日/月星轨弧线与整个舞台天色随时间实时从晨曦珊瑚 → 午后蔚蓝 → 暮色鎏金 → 星夜极光流畅渐变！
  -->
  <div ref="rootRef" class="tr-gallery" :style="skyThemeVars">
    <!-- 实时日夜星轨穹顶弧（随刻度尺时间实时移动太阳/弯月与星光） -->
    <div class="tr-sky-arc" aria-hidden="true">
      <svg viewBox="0 0 560 92" class="tr-arc-svg">
        <defs>
          <linearGradient id="trArcStroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="rgba(255,154,118,0.15)" />
            <stop offset="50%" stop-color="rgba(255,222,132,0.88)" />
            <stop offset="100%" stop-color="rgba(116,214,255,0.15)" />
          </linearGradient>
        </defs>
        <path d="M 36 82 Q 280 -18 524 82" fill="none" stroke="url(#trArcStroke)" stroke-width="1.6" stroke-dasharray="4 6" />
        <!-- 轨道刻度点 -->
        <circle cx="116" cy="50" r="2.2" fill="rgba(255,226,158,0.55)" />
        <circle cx="280" cy="32" r="2.6" fill="rgba(255,226,158,0.8)" />
        <circle cx="444" cy="50" r="2.2" fill="rgba(130,224,255,0.55)" />
        <!-- 随时间沿弧线飞行的发光太阳 / 弯月 -->
        <g :transform="`translate(${celestialPos.x.toFixed(1)}, ${celestialPos.y.toFixed(1)})`">
          <circle r="22" :fill="celestialPos.halo" />
          <circle r="9.5" :fill="celestialPos.core" />
          <circle v-if="celestialPos.isNight" cx="4" cy="-2" r="7.5" fill="#0d142a" />
        </g>
      </svg>
      <div class="tr-sky-badge">
        <span>{{ skyPeriod.icon }} {{ skyPeriod.label }}</span>
        <small>{{ skyPeriod.en }}</small>
      </div>
    </div>

    <!-- 星轨鎏金精密时间卡（1:1 保留 220ms 过冲数字滚动 + 微模糊动效） -->
    <div class="tr-monolith">
      <div class="tr-conic-glow" aria-hidden="true"></div>
      <div class="tr-monolith-frame">
        <div class="tr-sheen" aria-hidden="true"></div>

        <div class="tr-top-strip">
          <span class="tr-orbit-dot"><i></i>LIVE ASTROLABE SYNC</span>
          <span class="tr-slot-code">{{ activeSlot.room }}</span>
        </div>

        <div class="tr-time-row">
          <div class="tr-digits" aria-live="polite">
            <span
              v-for="(ch, i) in digitChars"
              :key="i"
              class="tr-char"
              :class="{ 'is-colon': ch === ':', 'is-roll': rollingIdx[i] }"
            >
              {{ ch }}
            </span>
          </div>
          <span class="tr-ampm" :class="{ 'is-roll': ampmRolling }">{{ ampmText }}</span>
        </div>

        <div class="tr-course-line">
          <strong>{{ activeSlot.course }}</strong>
          <span>{{ activeSlot.teacher }} · 四维锁定 0 冲突</span>
        </div>

        <div class="tr-4d-pills">
          <span><i></i>时间零重叠</span>
          <span><i></i>教室已锁</span>
          <span><i></i>师资空档</span>
          <span><i></i>三端直达</span>
        </div>
      </div>
    </div>

    <!-- 全宽星尘发光刻度尺（1:1 保留 TR_PX=2px/min、22% 边缘淡出与二阶阻尼弹簧吸附） -->
    <div
      ref="rulerWrapRef"
      class="tr-ruler-wrap"
      role="slider"
      tabindex="0"
      aria-label="左右拖动刻度尺拨动排课时间"
      :aria-valuemin="0"
      :aria-valuemax="1440"
      :aria-valuenow="snappedMin"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @keydown="onKey"
    >
      <canvas ref="rulerCanvasRef" class="tr-ruler-canvas"></canvas>
      <div class="tr-center-needle" aria-hidden="true"></div>
    </div>

    <!-- 流光宝石时段索引 -->
    <div class="tr-presets">
      <button
        v-for="p in PRESET_SLOTS"
        :key="p.min"
        type="button"
        class="tr-preset-btn"
        :class="{ 'is-on': Math.abs(snappedMin - p.min) <= 15 }"
        @click="jumpToMin(p.min)"
      >
        <span class="tr-p-time">{{ p.label }}</span>
        <small>{{ p.short }}</small>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface SlotInfo {
  min: number
  label: string
  short: string
  course: string
  room: string
  teacher: string
}

const PRESET_SLOTS: SlotInfo[] = [
  { min: 570, label: '09:30', short: '春晨 · 钢琴启蒙', course: '钢琴一对一启蒙', room: 'A1 琴房', teacher: '林知夏老师' },
  { min: 840, label: '14:00', short: '夏午 · 少儿美育', course: '水彩绘本写生', room: 'B2 画室', teacher: '周清远老师' },
  { min: 990, label: '16:30', short: '秋暮 · 阅读写作', course: '二年级阅读写作', room: 'A2 教室', teacher: '王语晨老师' },
  { min: 1140, label: '19:00', short: '星夜 · 围棋进阶', course: '围棋段位实战', room: 'C1 棋室', teacher: '沈弈老师' },
]

const TR_PX = 2
const DAY_MINS = 1440

const rootRef = ref<HTMLElement | null>(null)
const rulerWrapRef = ref<HTMLElement | null>(null)
const rulerCanvasRef = ref<HTMLCanvasElement | null>(null)

let x = 570
let v = 0
let targetX: number | null = null
let dragging = false
let pointerId = -1
let lastClientX = 0
let lastMoveT = 0
let dragVelMinPerFrame = 0
let idleClock = 0
let demoIdx = 0
let visible = false
let raf = 0
let tClock = 0
let ctx: CanvasRenderingContext2D | null = null
let rw = 640
let rh = 82
let dpr = 1
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null

const sparkles = Array.from({ length: 24 }, (_, i) => ({
  u: (i * 0.173 + 0.07) % 1,
  y: 12 + ((i * 29) % 48),
  r: 0.9 + (i % 3) * 0.7,
  sp: 0.5 + (i % 4) * 0.35,
  ph: i * 1.4,
}))

const snappedMin = ref(570)
const rollingIdx = ref<boolean[]>([false, false, false, false, false])
const ampmRolling = ref(false)
let rollTimers: Array<ReturnType<typeof setTimeout>> = []

function modDay(m: number) {
  return ((m % DAY_MINS) + DAY_MINS) % DAY_MINS
}

const formattedParts = computed(() => {
  const m = modDay(Math.round(snappedMin.value))
  const h24 = Math.floor(m / 60)
  const mm = m % 60
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const str = `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
  const ampm = h24 < 12 ? 'AM' : 'PM'
  return { chars: str.split(''), ampm }
})

const digitChars = computed(() => formattedParts.value.chars)
const ampmText = computed(() => formattedParts.value.ampm)

// 实时计算太阳 / 弯月沿穹顶贝塞尔弧线的坐标与色温
const celestialPos = computed(() => {
  const m = modDay(snappedMin.value)
  const t = Math.max(0.04, Math.min(0.96, (m - 360) / 960))
  const mt = 1 - t
  const cx = mt * mt * 36 + 2 * mt * t * 280 + t * t * 524
  const cy = mt * mt * 82 + 2 * mt * t * -18 + t * t * 82
  const isNight = m >= 1080 || m < 360
  const isSunset = m >= 930 && m < 1080
  const isMorning = m >= 360 && m < 690
  return {
    x: cx,
    y: cy,
    isNight,
    core: isNight ? '#dcecff' : isSunset ? '#ff9d52' : isMorning ? '#ffd078' : '#fff5c8',
    halo: isNight
      ? 'rgba(128, 206, 255, 0.34)'
      : isSunset
        ? 'rgba(255, 126, 62, 0.38)'
        : isMorning
          ? 'rgba(255, 168, 126, 0.36)'
          : 'rgba(104, 214, 255, 0.34)',
  }
})

const skyPeriod = computed(() => {
  const m = modDay(snappedMin.value)
  if (m >= 360 && m < 690) return { icon: '☀', label: '晨曦樱谷时刻', en: 'MORNING CORAL', glow: 'rgba(255, 142, 112, 0.28)' }
  if (m >= 690 && m < 930) return { icon: '✦', label: '蔚蓝晴空时刻', en: 'NOON AZURE', glow: 'rgba(72, 186, 255, 0.30)' }
  if (m >= 930 && m < 1080) return { icon: '✹', label: '红枫日落时刻', en: 'SUNSET AMBER', glow: 'rgba(255, 154, 58, 0.32)' }
  return { icon: '☾', label: '极光星夜时刻', en: 'AURORA NIGHT', glow: 'rgba(98, 242, 200, 0.28)' }
})

const skyThemeVars = computed(() => ({
  '--tr-sky-glow': skyPeriod.value.glow,
}))

const activeSlot = computed(() => {
  const cur = modDay(snappedMin.value)
  let best = PRESET_SLOTS[0]
  let bestDiff = Infinity
  for (const s of PRESET_SLOTS) {
    const d = Math.abs(cur - s.min)
    if (d < bestDiff) {
      bestDiff = d
      best = s
    }
  }
  return best
})

watch(digitChars, (next, prev) => {
  if (!prev) return
  next.forEach((ch, idx) => {
    if (ch !== prev[idx]) {
      rollingIdx.value[idx] = true
      const t = setTimeout(() => {
        rollingIdx.value[idx] = false
      }, 240)
      rollTimers.push(t)
    }
  })
})

watch(ampmText, (next, prev) => {
  if (!prev || next === prev) return
  ampmRolling.value = true
  const t = setTimeout(() => {
    ampmRolling.value = false
  }, 240)
  rollTimers.push(t)
})

function jumpToMin(m: number) {
  idleClock = -3.2
  targetX = m
  v = (m - x) * 0.06
}

function onDown(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  dragging = true
  pointerId = e.pointerId
  lastClientX = e.clientX
  lastMoveT = performance.now()
  dragVelMinPerFrame = 0
  targetX = null
  v = 0
  idleClock = 0
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onMove(e: PointerEvent) {
  if (!dragging || e.pointerId !== pointerId) return
  const now = performance.now()
  const dx = e.clientX - lastClientX
  const dtMs = Math.max(4, now - lastMoveT)
  lastClientX = e.clientX
  lastMoveT = now

  const dMin = -dx / TR_PX
  x = modDay(x + dMin)
  const inst = (dMin / dtMs) * 16.67
  dragVelMinPerFrame = dragVelMinPerFrame * 0.45 + inst * 0.55
  const nextSnap = modDay(Math.round(x / 5) * 5)
  if (nextSnap !== snappedMin.value) snappedMin.value = nextSnap
}

function onUp(e: PointerEvent) {
  if (!dragging || e.pointerId !== pointerId) return
  dragging = false
  ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  const vv = Math.max(-42, Math.min(42, dragVelMinPerFrame))
  targetX = Math.round((x + vv * 21) / 15) * 15
  v = vv * 0.6
  idleClock = -3.6
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') {
    e.preventDefault()
    jumpToMin(Math.round(x / 15) * 15 + 15)
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    jumpToMin(Math.round(x / 15) * 15 - 15)
  }
}

function resizeCanvas() {
  const wrap = rulerWrapRef.value
  const cv = rulerCanvasRef.value
  if (!wrap || !cv) return
  dpr = Math.min(1.5, window.devicePixelRatio || 1)
  rw = Math.max(260, wrap.clientWidth)
  rh = 82
  cv.width = Math.round(rw * dpr)
  cv.height = Math.round(rh * dpr)
  cv.style.width = `${rw}px`
  cv.style.height = `${rh}px`
  ctx = cv.getContext('2d')
  drawRuler()
}

function drawRuler() {
  if (!ctx) return
  const k = ctx
  k.save()
  k.scale(dpr, dpr)
  k.clearRect(0, 0, rw, rh)

  const cx = rw * 0.5
  const halfMins = cx / TR_PX + 10
  const startMin = Math.floor((x - halfMins) / 5) * 5
  const endMin = Math.ceil((x + halfMins) / 5) * 5

  // 动态频率光波（随拖动速度振幅放大！）
  const speedAmp = Math.min(14, 3 + Math.abs(v) * 1.4)
  k.save()
  k.beginPath()
  for (let px = 0; px <= rw; px += 12) {
    const dist = Math.abs(px - cx) / Math.max(1, cx)
    const env = Math.max(0, 1 - dist * 1.15)
    const wy = rh - 36 + Math.sin(px * 0.032 - tClock * 4.2) * speedAmp * env
    if (px === 0) k.moveTo(px, wy)
    else k.lineTo(px, wy)
  }
  k.strokeStyle = 'rgba(116, 224, 255, 0.28)'
  k.lineWidth = 1.6
  k.stroke()
  k.restore()

  // 中心星轨辉光束
  const centerGlow = k.createRadialGradient(cx, rh - 28, 4, cx, rh - 28, 155)
  centerGlow.addColorStop(0, 'rgba(255, 208, 102, 0.38)')
  centerGlow.addColorStop(0.55, 'rgba(98, 224, 248, 0.14)')
  centerGlow.addColorStop(1, 'rgba(255, 208, 102, 0)')
  k.fillStyle = centerGlow
  k.fillRect(0, 0, rw, rh)

  // 漂浮星尘光点
  for (const sp of sparkles) {
    const sx = ((sp.u + tClock * 0.014 * sp.sp) % 1) * rw
    const sy = sp.y + Math.sin(tClock * 1.8 + sp.ph) * 5
    const a = 0.24 + 0.58 * (0.5 + 0.5 * Math.sin(tClock * 2.5 + sp.ph))
    const edgeL = Math.min(1, sx / (rw * 0.18))
    const edgeR = Math.min(1, (rw - sx) / (rw * 0.18))
    const ef = Math.max(0, Math.min(edgeL, edgeR))
    k.fillStyle = `rgba(255, 224, 144, ${(a * ef).toFixed(3)})`
    k.beginPath()
    k.arc(sx, sy, sp.r, 0, Math.PI * 2)
    k.fill()
  }

  // 底部流光基线
  const lineGrad = k.createLinearGradient(0, rh - 22, rw, rh - 22)
  lineGrad.addColorStop(0, 'rgba(246, 198, 90, 0)')
  lineGrad.addColorStop(0.25, 'rgba(130, 192, 255, 0.36)')
  lineGrad.addColorStop(0.5, 'rgba(255, 214, 118, 0.85)')
  lineGrad.addColorStop(0.75, 'rgba(130, 192, 255, 0.36)')
  lineGrad.addColorStop(1, 'rgba(246, 198, 90, 0)')
  k.strokeStyle = lineGrad
  k.lineWidth = 1.5
  k.beginPath()
  k.moveTo(0, rh - 22)
  k.lineTo(rw, rh - 22)
  k.stroke()

  for (let m = startMin; m <= endMin; m += 5) {
    const px = cx + (m - x) * TR_PX
    if (px < -4 || px > rw + 4) continue

    const distRatio = Math.min(1, Math.abs(px - cx) / Math.max(1, cx))
    const f = Math.max(0, 1 - distRatio)
    const edgeL = Math.min(1, px / (rw * 0.22))
    const edgeR = Math.min(1, (rw - px) / (rw * 0.22))
    const edgeFade = Math.max(0, Math.min(edgeL, edgeR))

    const mm = modDay(m)
    const isHour = mm % 60 === 0
    const isQuarter = mm % 15 === 0
    const baseH = isHour ? 34 : isQuarter ? 22 : 11
    const tickH = baseH * (0.55 + 0.45 * f)
    const alpha = (0.34 + 0.66 * f) * edgeFade

    k.strokeStyle = isHour
      ? `rgba(255, 212, 108, ${alpha.toFixed(3)})`
      : isQuarter
        ? `rgba(148, 224, 255, ${(alpha * 0.88).toFixed(3)})`
        : `rgba(232, 236, 255, ${(alpha * 0.5).toFixed(3)})`
    k.lineWidth = isHour ? 2.2 : isQuarter ? 1.45 : 1
    k.lineCap = 'round'
    k.beginPath()
    k.moveTo(px, rh - 22)
    k.lineTo(px, rh - 22 - tickH)
    k.stroke()

    if (isHour) {
      const h24 = Math.floor(mm / 60)
      const lbl = `${String(h24).padStart(2, '0')}:00`
      k.fillStyle = `rgba(255, 226, 162, ${(alpha * 0.94).toFixed(3)})`
      k.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace'
      k.textAlign = 'center'
      k.fillText(lbl, px, rh - 5)
    }
  }
  k.restore()
}

function tick() {
  if (!visible) {
    raf = 0
    return
  }
  raf = requestAnimationFrame(tick)
  tClock += 1 / 60

  if (!dragging) {
    if (targetX !== null) {
      v += (targetX - x) * 0.022 - v * 0.26
      x += v
      if (Math.abs(targetX - x) < 0.08 && Math.abs(v) < 0.05) {
        x = modDay(targetX)
        targetX = null
        v = 0
      }
      const nextSnap = modDay(Math.round(x / 5) * 5)
      if (nextSnap !== snappedMin.value) snappedMin.value = nextSnap
    } else {
      idleClock += 1 / 60
      if (idleClock > 2.8) {
        idleClock = 0
        demoIdx = (demoIdx + 1) % PRESET_SLOTS.length
        const dest = PRESET_SLOTS[demoIdx].min
        let delta = dest - x
        if (delta > 720) delta -= 1440
        if (delta < -720) delta += 1440
        targetX = x + delta
        v = delta * 0.02
      }
    }
  }

  drawRuler()
}

onMounted(() => {
  resizeCanvas()
  if (rulerWrapRef.value) {
    ro = new ResizeObserver(resizeCanvas)
    ro.observe(rulerWrapRef.value)
  }
  if (rootRef.value) {
    io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        if (visible && !raf) raf = requestAnimationFrame(tick)
      },
      { rootMargin: '120px 0px' },
    )
    io.observe(rootRef.value)
  }
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  io?.disconnect()
  ro?.disconnect()
  rollTimers.forEach((t) => clearTimeout(t))
})
</script>

<style scoped>
.tr-gallery {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  user-select: none;
}

.tr-gallery::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 22%;
  width: min(620px, 100%);
  height: 280px;
  transform: translate(-50%, -35%);
  background: radial-gradient(ellipse at center, var(--tr-sky-glow, rgba(255, 196, 80, 0.26)) 0%, transparent 72%);
  pointer-events: none;
  transition: background 0.65s ease;
  z-index: 0;
}

.tr-sky-arc {
  position: relative;
  z-index: 2;
  width: min(560px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.tr-arc-svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.tr-sky-badge {
  margin-top: -22px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 14px;
  border-radius: 999px;
  background: rgba(12, 18, 38, 0.78);
  border: 1px solid rgba(255, 214, 118, 0.36);
  color: #ffe294;
  font-size: 11.5px;
  font-weight: 700;
  /* V44 removed redundant backdrop-filter over rotating gradient */
}

.tr-sky-badge small {
  font-family: ui-monospace, monospace;
  font-size: 9.5px;
  letter-spacing: 0.1em;
  opacity: 0.72;
}

.tr-monolith {
  position: relative;
  z-index: 2;
  width: min(510px, 100%);
  padding: 2.2px;
  border-radius: 20px;
  overflow: hidden;
  box-shadow:
    0 26px 68px rgba(4, 10, 28, 0.62),
    0 0 46px var(--tr-sky-glow, rgba(246, 198, 90, 0.24));
}

.tr-conic-glow {
  position: absolute;
  inset: -60%;
  background: conic-gradient(
    from 0deg,
    rgba(255, 206, 92, 0.95),
    rgba(88, 212, 255, 0.85),
    rgba(232, 102, 168, 0.8),
    rgba(104, 242, 198, 0.85),
    rgba(255, 206, 92, 0.95)
  );
  animation: trSpinBorder 7s linear infinite;
}

@keyframes trSpinBorder {
  to { transform: rotate(360deg); }
}

.tr-monolith-frame {
  position: relative;
  z-index: 2;
  border-radius: 18px;
  padding: 22px 26px 20px;
  background: radial-gradient(circle at 50% 0%, #1d2b52 0%, #0d142a 65%, #090e1d 100%);
  color: #f8f2e6;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  overflow: hidden;
}

.tr-sheen {
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 20%, rgba(255, 232, 170, 0.14) 48%, rgba(130, 224, 255, 0.16) 52%, transparent 80%);
  transform: translateX(-120%);
  animation: trSheenSweep 5s ease-in-out infinite;
  pointer-events: none;
}

@keyframes trSheenSweep {
  0%, 15% { transform: translateX(-120%); }
  55%, 100% { transform: translateX(120%); }
}

.tr-top-strip {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 10.5px;
  letter-spacing: 0.12em;
  color: rgba(255, 218, 134, 0.88);
}

.tr-orbit-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tr-orbit-dot i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #62f2c8;
  box-shadow: 0 0 10px #62f2c8;
  animation: trPulse 1.8s ease-in-out infinite;
}

@keyframes trPulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.4); opacity: 0.65; }
}

.tr-slot-code {
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(255, 206, 92, 0.16);
  border: 1px solid rgba(255, 206, 92, 0.38);
  color: #ffe29a;
}

.tr-time-row {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.tr-digits {
  display: inline-flex;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: clamp(48px, 6.2vw, 62px);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
  background: linear-gradient(180deg, #fffdf6 0%, #ffe094 58%, #f0ad42 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 20px rgba(255, 198, 86, 0.5));
}

.tr-char {
  display: inline-block;
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.22s ease;
}

.tr-char.is-roll,
.tr-ampm.is-roll {
  transform: translateY(-4px) scale(1.07);
  filter: blur(1.2px);
}

.tr-char.is-colon {
  margin: 0 2px;
  color: #7ae2ff;
  -webkit-text-fill-color: #7ae2ff;
}

.tr-ampm {
  font-family: ui-monospace, monospace;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.14em;
  color: #82e0ff;
  text-shadow: 0 0 12px rgba(130, 224, 255, 0.6);
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.tr-course-line {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

.tr-course-line strong {
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: 16.5px;
  font-weight: 800;
  color: #fffaf0;
}

.tr-course-line span {
  font-size: 12.5px;
  color: rgba(214, 226, 250, 0.8);
}

.tr-4d-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 2px;
}

.tr-4d-pills span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: #dcebff;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(130, 206, 255, 0.24);
}

.tr-4d-pills i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #62f2c8;
  box-shadow: 0 0 6px #62f2c8;
}

.tr-ruler-wrap {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 82px;
  border-radius: 0;
  background: transparent;
  border: none;
  box-shadow: none;
  cursor: grab;
  touch-action: pan-y;
  outline: none;
  overflow: hidden;
}

.tr-ruler-wrap:active { cursor: grabbing; }

.tr-ruler-canvas {
  display: block;
  width: 100%;
  height: 82px;
}

.tr-center-needle {
  position: absolute;
  left: 50%;
  top: 6px;
  bottom: 20px;
  width: 2.6px;
  transform: translateX(-50%);
  background: linear-gradient(180deg, #ff5d47 0%, #ffd066 100%);
  border-radius: 999px;
  box-shadow:
    0 0 14px rgba(255, 198, 86, 0.95),
    0 0 26px rgba(255, 93, 71, 0.7);
  pointer-events: none;
}

.tr-center-needle::before {
  content: '';
  position: absolute;
  top: -4px;
  left: 50%;
  width: 10px;
  height: 10px;
  transform: translateX(-50%) rotate(45deg);
  background: #ffd470;
  box-shadow: 0 0 12px #ffd470;
}

.tr-presets {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.tr-preset-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 212, 120, 0.24);
  background: rgba(18, 28, 54, 0.72);
  color: rgba(235, 240, 255, 0.86);
  cursor: pointer;
  transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.2s, box-shadow 0.2s, background 0.2s;
}

.tr-preset-btn:hover {
  transform: translateY(-2px);
  border-color: rgba(255, 212, 120, 0.65);
  box-shadow: 0 8px 22px rgba(255, 196, 80, 0.22);
}

.tr-preset-btn.is-on {
  background: linear-gradient(135deg, rgba(255, 196, 80, 0.28) 0%, rgba(84, 198, 255, 0.24) 100%);
  border-color: rgba(255, 214, 118, 0.88);
  color: #fff9ec;
  box-shadow: 0 0 24px rgba(255, 196, 80, 0.36);
}

.tr-p-time {
  font-family: ui-monospace, monospace;
  font-size: 13px;
  font-weight: 800;
  color: #ffd778;
}

.tr-preset-btn small {
  font-size: 12px;
  opacity: 0.92;
}

/* V43 紧凑黄金比例，确保 REEL 01 整屏居中零溢出 */
.tr-gallery { gap: 10px !important; }
.tr-sky-arc { height: 68px !important; }
.tr-monolith-frame { padding: 14px 22px !important; }
.tr-ruler-wrap { height: 66px !important; }

</style>
