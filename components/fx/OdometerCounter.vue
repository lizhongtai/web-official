<template>
  <div
    ref="rootRef"
    class="od-root"
    :class="{ 'is-interactive': interactive }"
    role="group"
    :aria-label="`计数器，当前数值 ${formattedValue}`"
  >
    <div class="od-slab">
      <!-- 左侧「−」键（交互模式） -->
      <button
        v-if="interactive"
        type="button"
        class="od-btn od-minus"
        :class="{ 'is-active': holdDir === -1 }"
        :disabled="currentVal <= min"
        aria-label="减少"
        @pointerdown="onBtnDown($event, -1)"
        @pointerup="onBtnUp"
        @pointercancel="onBtnUp"
        @lostpointercapture="onBtnUp"
        @keydown="onBtnKeyDown($event, -1)"
        @keyup="onBtnUp"
      >
        <svg viewBox="0 0 24 24" class="od-icon" aria-hidden="true">
          <path d="M5 12h14" />
        </svg>
      </button>

      <!-- 数字滚筒窗口（外框保留完整墨线，内层上下 20% 渐隐） -->
      <div
        class="od-window"
        :tabindex="interactive ? 0 : undefined"
        @keydown="onWindowKeyDown"
      >
        <div class="od-viewport">
          <!-- 负号（当数值 < 0 时展开） -->
          <span class="od-sign" :class="{ 'is-open': currentVal < 0 }" aria-hidden="true">−</span>

          <template v-for="p in placesDesc" :key="p">
            <span
              class="od-col"
              :class="{ 'is-open': p < visibleDigits }"
              aria-hidden="true"
            >
              <span
                :ref="el => setStripRef(p, el as HTMLElement | null)"
                class="od-strip"
              >
                <span v-for="(d, idx) in WHEEL_DIGITS" :key="idx" class="od-digit">{{ d }}</span>
              </span>
            </span>

            <!-- 千分位逗号（format === 'comma' 且高位展开时显示） -->
            <span
              v-if="format === 'comma' && p > 0 && p % 3 === 0"
              class="od-comma"
              :class="{ 'is-open': p < visibleDigits }"
              aria-hidden="true"
            >,</span>
          </template>
        </div>

        <!-- 屏幕阅读器实时播报 -->
        <span class="sr-only" aria-live="polite">{{ formattedValue }}</span>
      </div>

      <!-- 右侧「+」键（交互模式） -->
      <button
        v-if="interactive"
        type="button"
        class="od-btn od-plus"
        :class="{ 'is-active': holdDir === 1 }"
        :disabled="currentVal >= max"
        aria-label="增加"
        @pointerdown="onBtnDown($event, 1)"
        @pointerup="onBtnUp"
        @pointercancel="onBtnUp"
        @lostpointercapture="onBtnUp"
        @keydown="onBtnKeyDown($event, 1)"
        @keyup="onBtnUp"
      >
        <svg viewBox="0 0 24 24" class="od-icon" aria-hidden="true">
          <path d="M5 12h14M12 5v14" />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { clamp, prefersReduced } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

const props = withDefaults(defineProps<{
  value?: number
  autoPlay?: boolean
  duration?: number
  digits?: number
  format?: 'plain' | 'comma'
  interactive?: boolean
  min?: number
  max?: number
  step?: number
}>(), {
  value: 0,
  autoPlay: true,
  duration: 1200,
  digits: undefined,
  format: 'plain',
  interactive: false,
  min: 0,
  max: 99999,
  step: 1,
})

const emit = defineEmits<{
  (e: 'change', value: number): void
}>()

// ── 严格对照 #1-253 规格常量 ──────────────────────────────────
const OD_BOUNCE = 45
const OD_K = 0.08 + (OD_BOUNCE / 100) * 0.16     // 0.152
const OD_D = 0.62 + (OD_BOUNCE / 100) * 0.2      // 0.71
const OD_STAGGER = 0.045                         // 每列错开 45 ms
const OD_BLUR = 50                               // 最大模糊 3 px
const FIXED_DT = 1 / 60                          // 60 Hz 固定步长积分

// 按住连发规则（原作 press()）
const HOLD_DELAY = 0.38                          // 380 ms 后开始连发
const HOLD_FAST_AT = 0.9                         // 按住 0.9 s 后加速
const HOLD_TEN_AT = 1.5                          // 按住 1.5 s 后步长 ×10
const HOLD_INTERVAL_SLOW = 0.09                  // 90 ms
const HOLD_INTERVAL_FAST = 0.055                 // 55 ms

const WHEEL_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0']

// ── 状态与位列管理 ────────────────────────────────────────────
const rootRef = ref<HTMLElement | null>(null)
const stripRefs = new Map<number, HTMLElement>()

function setStripRef(p: number, el: HTMLElement | null) {
  if (el) stripRefs.set(p, el)
  else stripRefs.delete(p)
}

function clampVal(n: number): number {
  return Math.round(clamp(n, props.min, props.max))
}

// 初始值：autoPlay 时从 0（或 min）起步等待进入视口
const initialStart = props.autoPlay ? clampVal(0) : clampVal(props.value)
const currentVal = ref<number>(initialStart)
const hasPlayed = ref<boolean>(!props.autoPlay)

const maxPlaces = computed(() => {
  const biggest = Math.max(
    Math.abs(props.max),
    Math.abs(props.min),
    Math.abs(props.value),
    Math.abs(currentVal.value),
    1,
  )
  const byVal = String(Math.floor(biggest)).length
  return Math.max(byVal, props.digits ?? 1, 1)
})

// 从高位到低位（左→右）
const placesDesc = computed(() => {
  const arr: number[] = []
  for (let p = maxPlaces.value - 1; p >= 0; p--) arr.push(p)
  return arr
})

const visibleDigits = computed(() => {
  const len = Math.max(1, String(Math.abs(Math.trunc(currentVal.value))).length)
  return Math.max(len, props.digits ?? 1)
})

const formattedValue = computed(() => {
  const n = Math.trunc(currentVal.value)
  if (props.format === 'comma') return n.toLocaleString('en-US')
  return String(n)
})

// ── 每列物理状态 ──────────────────────────────────────────────
interface ColState {
  pos: number
  vel: number
  target: number
  queue: Array<{ at: number; target: number }>
}

const cols = new Map<number, ColState>()
let simTime = 0
let acc = 0

function ensureCol(p: number): ColState {
  let c = cols.get(p)
  if (!c) {
    const initDigit = Math.floor(Math.abs(currentVal.value) / (10 ** p))
    c = { pos: initDigit, vel: 0, target: initDigit, queue: [] }
    cols.set(p, c)
  }
  return c
}

function syncColsImmediate(val: number) {
  const absV = Math.abs(Math.trunc(val))
  for (let p = 0; p < maxPlaces.value; p++) {
    const c = ensureCol(p)
    const d = Math.floor(absV / (10 ** p))
    c.pos = d
    c.vel = 0
    c.target = d
    c.queue.length = 0
  }
  applyDom()
}

function scheduleTarget(val: number, instant = false) {
  const next = clampVal(val)
  const changed = next !== currentVal.value
  currentVal.value = next

  if (instant || prefersReduced()) {
    syncColsImmediate(next)
    if (changed) emit('change', next)
    return
  }

  const absV = Math.abs(Math.trunc(next))
  // 依据 duration 控制单次大跨度最大圈数（保持自然节奏且不卡顿）
  const maxSpan = clamp(Math.round((props.duration / 1200) * 20), 12, 24)

  for (let p = 0; p < maxPlaces.value; p++) {
    const c = ensureCol(p)
    const nextDigit = Math.floor(absV / (10 ** p))
    // 清理尚未生效的旧队列中同一列后续目标，按规格 p * 45ms 错开传递
    c.queue.push({ at: simTime + p * OD_STAGGER, target: nextDigit })
    // 如果大跨度（如 0→2048），在生效时跳近到 maxSpan 格以内（整 10 跳近保持相位不变）
    if (Math.abs(nextDigit - c.pos) > maxSpan + 4 && c.queue.length === 1) {
      const delta = nextDigit - c.pos
      const turns = Math.trunc((delta - Math.sign(delta) * maxSpan) / 10)
      c.pos += turns * 10
    }
  }

  if (changed) emit('change', next)
}

function setValue(n: number) {
  hasPlayed.value = true
  scheduleTarget(n)
}

defineExpose({ setValue })

// ── 交互按键：按下 + 380ms 连发 + 0.9s 加速 + 1.5s ×10 ───────
const holdDir = ref<-1 | 0 | 1>(0)
let holdElapsed = 0
let nextRepeatAt = HOLD_DELAY

function bump(delta: number) {
  hasPlayed.value = true
  const next = clampVal(currentVal.value + delta)
  if (next !== currentVal.value) {
    scheduleTarget(next)
  }
}

function onBtnDown(e: PointerEvent, dir: -1 | 1) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  const target = e.currentTarget as HTMLElement | null
  target?.setPointerCapture?.(e.pointerId)
  holdDir.value = dir
  holdElapsed = 0
  nextRepeatAt = HOLD_DELAY
  bump(dir * props.step)
}

function onBtnUp() {
  holdDir.value = 0
  holdElapsed = 0
}

function onBtnKeyDown(e: KeyboardEvent, dir: -1 | 1) {
  if (e.key !== 'Enter' && e.key !== ' ') return
  e.preventDefault()
  if (e.repeat) {
    bump(dir * props.step)
  } else {
    holdDir.value = dir
    holdElapsed = 0
    nextRepeatAt = HOLD_DELAY
    bump(dir * props.step)
  }
}

function onWindowKeyDown(e: KeyboardEvent) {
  if (!props.interactive) return
  if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
    e.preventDefault()
    bump(props.step)
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
    e.preventDefault()
    bump(-props.step)
  }
}

// ── DOM 批量样式更新（仅写 transform 与 filter） ──────────────
function applyDom() {
  const reduced = prefersReduced()
  for (let p = 0; p < maxPlaces.value; p++) {
    const el = stripRefs.get(p)
    if (!el) continue
    const c = ensureCol(p)
    const m = ((c.pos % 10) + 10) % 10
    el.style.transform = `translate3d(0, ${(-m * 100).toFixed(3)}%, 0)`
    if (!reduced) {
      // 规格：min(3, |vel| * 2.4) * (blur / 50)
      const smear = Math.min(3, Math.abs(c.vel) * 2.4) * (OD_BLUR / 50)
      el.style.filter = smear > 0.15 ? `blur(${smear.toFixed(2)}px)` : ''
    } else if (el.style.filter) {
      el.style.filter = ''
    }
  }
}

// ── 单管线 rAF 固定子步长积分 ─────────────────────────────────
useRaf((dt) => {
  // 1. 按住连发计时（严格按 380ms / 90ms→55ms / 1.5s ×10）
  if (holdDir.value !== 0) {
    holdElapsed += dt
    while (holdElapsed >= nextRepeatAt) {
      const mult = holdElapsed > HOLD_TEN_AT ? 10 : 1
      bump(holdDir.value * props.step * mult)
      const interval = holdElapsed > HOLD_FAST_AT ? HOLD_INTERVAL_FAST : HOLD_INTERVAL_SLOW
      nextRepeatAt += interval
    }
  }

  // 2. 弹簧固定步长（1/60s）推进
  acc += dt
  let stepped = false
  let safety = 0
  while (acc >= FIXED_DT && safety < 6) {
    acc -= FIXED_DT
    simTime += FIXED_DT
    safety++
    stepped = true

    for (let p = 0; p < maxPlaces.value; p++) {
      const c = ensureCol(p)
      while (c.queue.length > 0 && c.queue[0].at <= simTime) {
        const item = c.queue.shift()!
        // 大跳变整圈跳近（原作对相差 24 以上先跳近）
        if (Math.abs(item.target - c.pos) > 24) {
          const delta = item.target - c.pos
          const turns = Math.trunc((delta - Math.sign(delta) * 20) / 10)
          c.pos += turns * 10
        }
        c.target = item.target
      }

      if (c.pos !== c.target || c.vel !== 0) {
        c.vel += (c.target - c.pos) * OD_K
        c.vel *= OD_D
        c.pos += c.vel
        if (c.queue.length === 0 && Math.abs(c.target - c.pos) < 0.0005 && Math.abs(c.vel) < 0.0005) {
          c.pos = c.target
          c.vel = 0
        }
      }
    }
  }

  if (stepped) applyDom()
}, { el: rootRef })

// ── 外部 value 变化监听与视口自动触发 ─────────────────────────
watch(() => props.value, (nv) => {
  if (hasPlayed.value) {
    scheduleTarget(nv)
  }
})

let io: IntersectionObserver | null = null

onMounted(() => {
  syncColsImmediate(currentVal.value)

  if (props.autoPlay && !hasPlayed.value && rootRef.value && 'IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting) && !hasPlayed.value) {
        hasPlayed.value = true
        io?.disconnect()
        io = null
        // 稍作 1 帧让初始 0 绘制落位，再触发从 0 滚到目标值
        requestAnimationFrame(() => {
          scheduleTarget(props.value)
        })
      }
    }, { threshold: 0.25 })
    io.observe(rootRef.value)
  } else if (props.autoPlay && !hasPlayed.value) {
    hasPlayed.value = true
    scheduleTarget(props.value)
  }
})

onBeforeUnmount(() => {
  io?.disconnect()
})
</script>

<style scoped>
.od-root {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  user-select: none;
  -webkit-user-select: none;
}

/* 手账风计数盒：纸卡底 + 2px 墨线 + 微旋第二轮廓 + 硬投影 */
.od-slab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px;
  background: var(--card);
  border: 2px solid var(--ink);
  border-radius: 16px;
  box-shadow: var(--sh-card);
  transition:
    background-color .45s var(--ease),
    border-color .45s var(--ease),
    box-shadow .3s var(--ease);
}

.od-slab::before {
  content: '';
  position: absolute;
  inset: -4px;
  border: 1.5px solid var(--sk-line-weak);
  border-radius: 19px;
  transform: rotate(-.45deg);
  pointer-events: none;
}

/* 数字滚筒凹槽：保留手账墨线框，内层 od-viewport 上下 20% 渐隐 */
.od-window {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 52px;
  padding: 0 14px;
  background: var(--sk-warm-3);
  border: 1.5px solid var(--sk-line);
  border-radius: 10px;
  font-family: var(--kai);
  font-size: 32px;
  font-weight: 700;
  line-height: 1;
  color: var(--ink);
}

.od-viewport {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 20%, #000 80%, transparent 100%);
  mask-image: linear-gradient(to bottom, transparent 0%, #000 20%, #000 80%, transparent 100%);
}

/* 每一列：规格 320ms cubic-bezier(0.3, 1.2, 0.4, 1) 宽度展开 + 220ms 透明度 */
.od-col {
  position: relative;
  display: inline-block;
  width: 0;
  height: 100%;
  opacity: 0;
  overflow: hidden;
  transition:
    width 320ms cubic-bezier(.3, 1.2, .4, 1),
    opacity 220ms cubic-bezier(.25, .1, .25, 1);
}

.od-col.is-open {
  width: 0.64em;
  opacity: 1;
}

.od-strip {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  will-change: transform, filter;
}

.od-digit {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  font-variant-numeric: tabular-nums;
}

/* 负号与千分位逗号平滑展开 */
.od-sign,
.od-comma {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 0;
  height: 100%;
  opacity: 0;
  overflow: hidden;
  color: var(--ink2);
  transition:
    width 320ms cubic-bezier(.3, 1.2, .4, 1),
    opacity 220ms cubic-bezier(.25, .1, .25, 1);
}

.od-sign.is-open {
  width: 0.56em;
  opacity: 1;
}

.od-comma.is-open {
  width: 0.34em;
  opacity: 1;
}

/* 交互按键：规格 40×46 px，按下 110ms 缩到 0.9，松开 200ms 回 1 */
.od-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 48px;
  border-radius: 11px;
  border: 1.5px solid var(--ink);
  box-shadow: 1.5px 2px 0 var(--sk-line);
  touch-action: manipulation;
  transform: scale(1);
  transition:
    transform 200ms cubic-bezier(.3, .9, .4, 1),
    background-color 160ms cubic-bezier(.25, .1, .25, 1),
    box-shadow 160ms cubic-bezier(.25, .1, .25, 1),
    opacity 160ms ease;
}

.od-minus {
  background: var(--sk-blue-face);
  color: var(--sk-blue-text);
  border-color: var(--sk-blue-line);
}

.od-plus {
  background: var(--sk-green-face);
  color: var(--sk-green-text);
  border-color: var(--sk-green-line);
}

.od-minus:hover:not(:disabled) {
  background: var(--blue);
  color: var(--sk-on-ink);
  border-color: var(--blue);
}

.od-plus:hover:not(:disabled) {
  background: var(--green);
  color: var(--sk-on-ink);
  border-color: var(--green);
}

.od-btn.is-active,
.od-btn:active:not(:disabled) {
  transform: scale(0.9);
  box-shadow: 0 0 0 var(--sk-line);
  transition-duration: 110ms;
}

.od-btn:disabled {
  opacity: .38;
  cursor: not-allowed;
  box-shadow: none;
}

.od-icon {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (prefers-reduced-motion: reduce) {
  .od-col,
  .od-sign,
  .od-comma,
  .od-btn {
    transition-duration: 1ms !important;
  }
}
</style>
