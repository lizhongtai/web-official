<script setup lang="ts">
/**
 * #1-267 涂抹开关（Smear toggle）—— 1:1 还原 Motion Prompt #1-267 动漫作画风 Canvas 2D
 * MIT License (c) 2026 Justin Finkelman · https://github.com/finktheartist/sakuga-vfx
 * 动画演示：https://motion.sadjjk.cn/?lang=zh-Hans#1-267
 *
 * 完整保留原版运动规格与物理参数，适配 2026 圣诞贺卡暗夜香槟金高定配色：
 * - 0.22s 加速冲向尽头，途中拉成泪滴；
 * - 撞击横向压扁 0.62（回左端 0.75）再按刚度 420 / 阻尼 14 弹簧回弹；
 * - 尽头背后 11 角冲击星（0.32s）+ 上沿水花冠与 7 颗水珠 + 7 道回射速度线 + 5 片晶片 + 弹出「啪！」拟声字 + 轨道白亮带回晃 0.5s；
 * - 关闭滑回左端时冒一小团烟；
 * - 所有溢出特效与「啪！」通过 <Teleport to="body"> 顶层浮层 Canvas 渲染，绝不被弹窗或外边框遮挡截断。
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    disabled?: boolean
    ariaLabel?: string
  }>(),
  {
    disabled: false,
    ariaLabel: '切换开关'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  change: [value: boolean]
}>()

const trackRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const fxCanvasRef = ref<HTMLCanvasElement | null>(null)

// 按原规格 132x64 / KR=24 等比缩放至 52x26 / KR=9.5，适配弹窗表单行
const BASE_W = 62
const BASE_H = 34
const BASE_TX = 31
const BASE_TY = 17

// Teleport 顶层特效画布：充足上/右/左留白，完整容纳「啪！」、水花冠、水珠、冲击星与烟团
const FX_W = 168
const FX_H = 104
const FX_TX = 72
const FX_TY = 64

const TW = 52
const TH = 26
const KR = 9.5
const TAU = Math.PI * 2

const fxVisible = ref(false)
const fxPos = ref({ left: 0, top: 0 })

// 暗夜香槟金高定语义色板
const PALETTE = {
  shade: 'rgba(2, 6, 16, 0.55)',
  trackOff: '#0d1528',
  pri: '#e8b654',
  priBright: '#ffd97d',
  inkOff: 'rgba(242, 202, 118, 0.55)',
  inkOn: '#ffe6a3',
  knob: '#fff9eb',
  knobStroke: '#1a1510',
  sfxStroke: '#090e1c',
  smoke: 'rgba(218, 210, 194, 0.65)'
}

let rafId = 0
let animType: 'none' | 'on' | 'off' = 'none'
let animStart = 0

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const out3 = (t: number) => 1 - Math.pow(1 - t, 3)

function updateFxAnchor() {
  const el = trackRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  fxPos.value = {
    left: rect.left + rect.width / 2 - FX_TX,
    top: rect.top + rect.height / 2 - FX_TY
  }
}

function springVal(t: number, from: number, to: number, k = 420, d = 14) {
  if (t <= 0) return from
  if (t > 1.2) return to
  const w0 = Math.sqrt(k)
  const z = d / (2 * w0)
  const wd = w0 * Math.sqrt(Math.max(0.01, 1 - z * z))
  return to + (from - to) * Math.exp(-z * w0 * t) * Math.cos(wd * t)
}

function drawRoundedRect(k: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  k.beginPath()
  k.moveTo(x + rr, y)
  k.arcTo(x + w, y, x + w, y + h, rr)
  k.arcTo(x + w, y + h, x, y + h, rr)
  k.arcTo(x, y + h, x, y, rr)
  k.arcTo(x, y, x + w, y, rr)
  k.closePath()
}

function drawBaseSwitch(dt: number, p: number, vel: number, sq: number) {
  const canvas = canvasRef.value
  if (!canvas) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const targetW = Math.round(BASE_W * dpr)
  const targetH = Math.round(BASE_H * dpr)
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW
    canvas.height = targetH
  }
  const k = canvas.getContext('2d')
  if (!k) return
  k.setTransform(dpr, 0, 0, dpr, 0, 0)
  k.clearRect(0, 0, BASE_W, BASE_H)

  const TX = BASE_TX
  const TY = BASE_TY
  const TL = TX - TW / 2
  const X0 = TL + KR + 3.5
  const X1 = TX + TW / 2 - KR - 3.5
  const kx = X0 + (X1 - X0) * p
  const moving = vel !== 0
  const dir = vel < 0 ? -1 : 1

  // 轨道柔和投影（向右 2.5px、向下 3px）
  k.fillStyle = PALETTE.shade
  drawRoundedRect(k, TL + 2.4, TY - TH / 2 + 2.8, TW, TH, TH / 2)
  k.fill()

  // 轨道暗底 + 香槟金主色灌满（冲刺时前沿带波浪）
  k.save()
  drawRoundedRect(k, TL, TY - TH / 2, TW, TH, TH / 2)
  k.fillStyle = PALETTE.trackOff
  k.fill()
  k.clip()

  const fr = TL + TW * p
  if (fr > TL + 1) {
    const gr = k.createLinearGradient(TL, TY - TH / 2, TL + TW, TY + TH / 2)
    gr.addColorStop(0, '#c89132')
    gr.addColorStop(0.55, PALETTE.pri)
    gr.addColorStop(1, PALETTE.priBright)
    k.fillStyle = gr
    k.beginPath()
    k.moveTo(TL, TY - TH / 2)
    for (let y = TY - TH / 2; y <= TY + TH / 2; y += 3) {
      k.lineTo(fr + (moving ? 2.6 * Math.sin(y * 0.48 + dt * 40) : 0), y)
    }
    k.lineTo(TL, TY + TH / 2)
    k.closePath()
    k.fill()
  }

  // 亮波：撞上后一道白色斜带在 0.5 秒内从右往左晃过轨道
  if (animType === 'on' && dt >= 0.22 && dt < 0.72) {
    const wv = seg(dt, 0.22, 0.72)
    const wx = X1 + KR - (X1 + KR - (TL - 12)) * out3(wv)
    k.fillStyle = `rgba(255, 250, 232, ${0.68 * (1 - wv)})`
    k.beginPath()
    k.moveTo(wx, TY - TH / 2)
    k.lineTo(wx + 9, TY - TH / 2)
    k.lineTo(wx + 3, TY + TH / 2)
    k.lineTo(wx - 6, TY + TH / 2)
    k.closePath()
    k.fill()
  }
  k.restore()

  // 轨道精致鎏金边框
  k.strokeStyle = p > 0.5 ? PALETTE.inkOn : PALETTE.inkOff
  k.lineWidth = 1.6
  drawRoundedRect(k, TL, TY - TH / 2, TW, TH, TH / 2)
  k.stroke()

  // 圆钮：冲刺时拉成泪滴，撞上后横向压扁并弹性回弹
  k.save()
  if (moving) {
    const sl = 11.5 * Math.abs(vel)
    const r = KR / Math.sqrt(1 + 0.25 * Math.abs(vel))
    const tx = kx - dir * (r + sl)
    k.beginPath()
    k.moveTo(tx, TY)
    k.quadraticCurveTo(kx - dir * r * 0.6, TY - r * 1.02, kx, TY - r)
    k.arc(kx, TY, r, -Math.PI / 2, Math.PI / 2, dir < 0)
    k.quadraticCurveTo(kx - dir * r * 0.6, TY + r * 1.02, tx, TY)
    k.fillStyle = PALETTE.knob
    k.fill()
    k.strokeStyle = PALETTE.knobStroke
    k.lineWidth = 1.6
    k.lineJoin = 'round'
    k.stroke()
  } else {
    const side = p > 0.5 ? 1 : -1
    const ex = (p > 0.5 ? X1 : X0) + side * KR * (1 - sq)
    k.beginPath()
    k.ellipse(ex, TY, KR * sq, KR * (1 + (1 - sq) * 0.6), 0, 0, TAU)
    k.fillStyle = PALETTE.knob
    k.fill()
    k.strokeStyle = PALETTE.knobStroke
    k.lineWidth = 1.6
    k.stroke()
  }
  k.restore()
}

function drawOverlayFx(dt: number) {
  const canvas = fxCanvasRef.value
  if (!canvas) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const targetW = Math.round(FX_W * dpr)
  const targetH = Math.round(FX_H * dpr)
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW
    canvas.height = targetH
  }
  const k = canvas.getContext('2d')
  if (!k) return
  k.setTransform(dpr, 0, 0, dpr, 0, 0)
  k.clearRect(0, 0, FX_W, FX_H)

  const TX = FX_TX
  const TY = FX_TY
  const TL = TX - TW / 2
  const X0 = TL + KR + 3.5
  const X1 = TX + TW / 2 - KR - 3.5

  // 1. 尽头 11 角冲击星（持续 0.32s）
  if (animType === 'on' && dt >= 0.22 && dt < 0.54) {
    const bt = (dt - 0.22) / 0.32
    const br = 20 * out3(bt)
    k.save()
    k.translate(X1 + 5, TY)
    k.globalAlpha = 1 - bt
    k.fillStyle = PALETTE.priBright
    k.beginPath()
    for (let i = 0; i < 22; i++) {
      const a = (i * Math.PI) / 11
      const r = i % 2 === 0 ? br : br * 0.44
      if (i === 0) k.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else k.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    k.closePath()
    k.fill()
    k.restore()
  }

  // 2. 撞击上沿水花冠 + 7 颗水珠 + 7 道回射速度线 + 5 片晶片 + 「啪！」拟声字
  if (animType === 'on' && dt >= 0.22 && dt < 1.17) {
    const t = dt - 0.22

    // 上沿水花冠 + 7 颗水珠（持续 0.7s）
    if (t < 0.7) {
      const f = t / 0.7
      const rise = Math.sin(Math.min(1, f * 1.45) * Math.PI)
      k.save()
      k.globalAlpha = 1 - f
      k.fillStyle = PALETTE.priBright
      const sx = X1 + 4
      const sy = TY - TH / 2 + 1
      // 水花冠主体
      k.beginPath()
      k.moveTo(sx - 9, sy)
      k.quadraticCurveTo(sx - 6, sy - 13 * rise, sx - 3, sy - 10 * rise)
      k.quadraticCurveTo(sx, sy - 16 * rise, sx + 4, sy - 11 * rise)
      k.quadraticCurveTo(sx + 8, sy - 13 * rise, sx + 10, sy)
      k.closePath()
      k.fill()
      // 7 颗飞溅水珠
      for (let i = 0; i < 7; i++) {
        const ang = -Math.PI * 0.88 + (i / 6) * Math.PI * 0.76
        const spd = 16 + (i % 3) * 7
        const dx = Math.cos(ang) * spd * out3(f)
        const dy = Math.sin(ang) * spd * out3(f) + 14 * f * f
        k.beginPath()
        k.arc(sx + dx, sy + dy, 1.75 * (1 - f * 0.45), 0, TAU)
        k.fill()
      }
      k.restore()
    }

    // 5 片飞出晶片
    if (t < 0.46) {
      const f = t / 0.46
      k.save()
      k.globalAlpha = 1 - f
      k.fillStyle = PALETTE.pri
      for (let i = 0; i < 5; i++) {
        const a = -1.25 + i * 0.46
        const dist = 7 + 26 * out3(f)
        const px = X1 + 7 + Math.cos(a) * dist
        const py = TY - 3 + Math.sin(a) * dist
        k.save()
        k.translate(px, py)
        k.rotate(a + f * 2.4)
        k.fillRect(-2.1, -1.2, 4.2, 2.4)
        k.restore()
      }
      k.restore()
    }

    // 7 道往回射的速度线（0.34s）
    if (t < 0.34) {
      const f = t / 0.34
      k.save()
      k.globalAlpha = 1 - f
      k.strokeStyle = '#fff3cf'
      k.lineWidth = 1.25
      k.lineCap = 'round'
      for (let i = 0; i < 7; i++) {
        const yy = TY - 9 + i * 3
        const xStart = X1 - 6 - 17 * f
        k.beginPath()
        k.moveTo(xStart, yy)
        k.lineTo(xStart - 13 * (1 - f), yy)
        k.stroke()
      }
      k.restore()
    }

    // 弹出「啪！」拟声字（0.95s，绝不被弹窗边框裁切）
    const st = seg(t, 0, 0.95)
    if (st < 1) {
      k.save()
      const sc = st < 0.18 ? 0.45 + 0.72 * (st / 0.18) : 1.17 - 0.17 * ((st - 0.18) / 0.82)
      k.translate(TX + 20, TY - 28 - st * 6)
      k.rotate(-0.12)
      k.scale(sc, sc)
      k.globalAlpha = st > 0.68 ? 1 - (st - 0.68) / 0.32 : 1
      k.font = '900 15px "PingFang SC", "Microsoft YaHei", sans-serif'
      k.lineJoin = 'round'
      k.lineWidth = 3.8
      k.strokeStyle = PALETTE.sfxStroke
      k.strokeText('啪！', 0, 0)
      k.fillStyle = PALETTE.priBright
      k.fillText('啪！', 0, 0)
      k.restore()
    }
  }

  // 3. 关闭滑回左端时：左端冒一小团烟 + 外侧颤动弧
  if (animType === 'off' && dt >= 0.22 && dt < 0.82) {
    const f = (dt - 0.22) / 0.6
    k.save()
    k.globalAlpha = 0.62 * (1 - f)
    k.fillStyle = PALETTE.smoke
    for (let i = 0; i < 4; i++) {
      k.beginPath()
      k.arc(X0 - 9 - f * 14 - i * 2.2, TY + 6 - f * 9 - i * 2.1, 2.5 + f * 4.2, 0, TAU)
      k.fill()
    }
    // 左端颤动弧
    if (f < 0.55) {
      const wf = f / 0.55
      k.globalAlpha = 0.75 * (1 - wf)
      k.strokeStyle = PALETTE.inkOn
      k.lineWidth = 1.4
      k.lineCap = 'round'
      k.beginPath()
      k.arc(X0 - 9 - wf * 4, TY, 8 + wf * 3, Math.PI * 0.72, Math.PI * 1.28)
      k.stroke()
    }
    k.restore()
  }
}

function drawFrame(now: number) {
  const dt = animType === 'none' ? 99 : (now - animStart) / 1000

  let p = props.modelValue ? 1 : 0
  let vel = 0
  let sq = 1

  if (animType === 'on') {
    if (dt < 0.22) {
      const q = dt / 0.22
      p = q * q
      vel = 2 * q
    } else {
      p = 1
      sq = springVal(dt - 0.22, 0.62, 1, 420, 14)
    }
  } else if (animType === 'off') {
    if (dt < 0.22) {
      const q = dt / 0.22
      p = 1 - q * q
      vel = -2 * q
    } else {
      p = 0
      sq = springVal(dt - 0.22, 0.75, 1, 420, 14)
    }
  }

  drawBaseSwitch(dt, p, vel, sq)

  if (fxVisible.value) {
    drawOverlayFx(dt)
  }

  if (animType !== 'none' && dt < 1.2) {
    rafId = requestAnimationFrame(drawFrame)
  } else {
    animType = 'none'
    rafId = 0
    fxVisible.value = false
  }
}

function trigger(next: boolean) {
  updateFxAnchor()
  fxVisible.value = true
  animType = next ? 'on' : 'off'
  animStart = performance.now()
  if (rafId) cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(drawFrame)
}

let internalToggling = false

function toggle() {
  if (props.disabled) return
  const next = !props.modelValue
  internalToggling = true
  emit('update:modelValue', next)
  emit('change', next)
  trigger(next)
  queueMicrotask(() => {
    internalToggling = false
  })
}

watch(
  () => props.modelValue,
  (val, oldVal) => {
    if (val === oldVal) return
    if (internalToggling) return
    trigger(val)
  }
)

onMounted(() => {
  drawFrame(performance.now())
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  fxVisible.value = false
})
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :aria-label="ariaLabel"
    :disabled="disabled"
    class="xm-smear-btn"
    @click.stop="toggle"
  >
    <span ref="trackRef" class="xm-smear-track-slot">
      <canvas ref="canvasRef" class="xm-smear-base-canvas" />
    </span>
  </button>

  <!-- 顶层 Teleport 特效画布：高于一切弹窗与容器边框，「啪！」与水花永不被遮挡 -->
  <Teleport to="body">
    <canvas
      v-if="fxVisible"
      ref="fxCanvasRef"
      class="xm-smear-fx-canvas"
      :style="{
        left: `${fxPos.left}px`,
        top: `${fxPos.top}px`,
        width: `${FX_W}px`,
        height: `${FX_H}px`
      }"
    />
  </Teleport>
</template>

<style scoped>
.xm-smear-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.xm-smear-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.xm-smear-track-slot {
  position: relative;
  display: inline-block;
  width: 54px;
  height: 26px;
  overflow: visible;
}

.xm-smear-base-canvas {
  position: absolute;
  top: -4px;
  left: -4px;
  width: 62px;
  height: 34px;
  display: block;
  pointer-events: none;
}

.xm-smear-fx-canvas {
  position: fixed;
  z-index: 99999;
  display: block;
  pointer-events: none;
}
</style>
