<template>
  <!--
    Motion Prompt #1-035 · 滑动删除 (Swipe to delete)
    1:1 保留原作左滑显红、0.3s t^3 滑出与 0.3s 行高塌陷物理引擎（MIT License (c) 2026 Hannah），
    V23 升级为「极光充能星火销项台」：新增实时极光能量进度槽（0%→100% 满格爆发）、滑除星火粒子与金色星雨！
  -->
  <div ref="rootRef" class="sd-notebook">
    <canvas ref="fxCanvasRef" class="sd-fx-canvas" aria-hidden="true"></canvas>

    <div class="sd-nb-head">
      <div class="sd-head-left">
        <span class="sd-nb-date">✦ AURORA CHARGE LEDGER · 极光销项充能台</span>
        <div class="sd-charge-track">
          <div class="sd-charge-fill" :style="{ width: `${clearedPct}%` }"></div>
        </div>
      </div>
      <button type="button" class="sd-nb-reset" @click="restoreAll">
        ↺ 重新装订 ({{ clearedPct }}%)
      </button>
    </div>

    <div class="sd-nb-list">
      <div
        v-for="(item, idx) in rows"
        :key="item.id"
        class="sd-row-shell"
        :style="{
          height: `${item.height}px`,
          marginBottom: item.height > 4 ? '12px' : '0px',
          opacity: item.height < 6 ? 0 : 1,
        }"
      >
        <div class="sd-seal-bg">
          <span
            class="sd-seal-lbl"
            :style="{ opacity: Math.min(1, Math.max(0, -item.offset / 76)).toFixed(3) }"
          >
            ✦ 朱笔销项 · 充能 +25% ✓
          </span>
        </div>

        <div
          class="sd-slip"
          :style="{ transform: `translate3d(${item.offset.toFixed(1)}px, 0, 0)` }"
          @pointerdown="onDown($event, item)"
          @pointermove="onMove($event, item)"
          @pointerup="onUp($event, item, idx)"
          @pointercancel="onUp($event, item, idx)"
        >
          <span class="sd-tab-bar" :style="{ background: item.grad }"></span>
          <span class="sd-tag" :style="{ color: item.glow, borderColor: item.glow }">{{ item.tag }}</span>
          <div class="sd-text">
            <strong>{{ item.title }}</strong>
            <small>{{ item.meta }}</small>
          </div>
          <button
            type="button"
            class="sd-quick-btn"
            title="点击滑动销项"
            @pointerdown.stop
            @click.stop="triggerDelete(item, idx)"
          >
            ← 滑除
          </button>
        </div>
      </div>

      <div v-if="activeCount === 0" class="sd-empty">
        <span class="sd-empty-seal">清</span>
        <strong>100% 极光满格 · 今日教务全部清零</strong>
        <button type="button" class="sd-empty-btn" @click="restoreAll">✦ 重新装订待办</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

interface TodoRow {
  id: number
  tag: string
  title: string
  meta: string
  glow: string
  grad: string
  offset: number
  height: number
  state: 'idle' | 'dragging' | 'slidingOut' | 'collapsing' | 'gone' | 'springBack'
  animT: number
  startOff: number
}

interface Ember {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
  maxLife: number
  color: string
}

const ROW_H = 66

const INITIAL_ITEMS = [
  { id: 1, tag: '紧急', title: '审批 · 乐乐周三请假申请', meta: '二年级阅读班 · 补课位已预留', glow: '#ff8a6b', grad: 'linear-gradient(180deg, #ff6b4a, #ffb347)' },
  { id: 2, tag: '作业', title: '批改 · 12 份课堂手账作业', meta: '钢琴启蒙班 · 附语音点评', glow: '#ffd66b', grad: 'linear-gradient(180deg, #ffc84a, #ff8f3a)' },
  { id: 3, tag: '回执', title: '发送 · 今日课后成长反馈', meta: '家长端自动推送电子票根', glow: '#62f2c8', grad: 'linear-gradient(180deg, #3ee8b8, #36b5e8)' },
  { id: 4, tag: '续课', title: '提醒 · 5 位学员余课 ≤ 2 节', meta: '手写体温和续课便签已就绪', glow: '#98c8ff', grad: 'linear-gradient(180deg, #6ba8ff, #b378ff)' },
]

const rootRef = ref<HTMLElement | null>(null)
const fxCanvasRef = ref<HTMLCanvasElement | null>(null)
const rows = reactive<TodoRow[]>(
  INITIAL_ITEMS.map((it) => ({
    ...it,
    offset: 0,
    height: ROW_H,
    state: 'idle',
    animT: 0,
    startOff: 0,
  })),
)

const activeCount = computed(() => rows.filter((r) => r.state !== 'gone').length)
const clearedPct = computed(() => Math.round(((4 - activeCount.value) / 4) * 100))

let raf = 0
let lastNow = 0
let visible = false
let idleClock = 0
let io: IntersectionObserver | null = null
let dragRow: TodoRow | null = null
let dragStartX = 0
let dragPointerId = -1

let fxCtx: CanvasRenderingContext2D | null = null
let fw = 520
let fh = 340
let dpr = 1
const embers: Ember[] = []

const easeInCubic = (t: number) => t * t * t
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function resizeFx() {
  const host = rootRef.value
  const cv = fxCanvasRef.value
  if (!host || !cv) return
  dpr = Math.min(1.5, window.devicePixelRatio || 1)
  fw = Math.max(280, host.clientWidth)
  fh = Math.max(280, host.clientHeight)
  cv.width = Math.round(fw * dpr)
  cv.height = Math.round(fh * dpr)
  fxCtx = cv.getContext('2d')
}

function burstEmbers(rowIdx: number, color: string, count = 28) {
  const yBase = 74 + rowIdx * 74
  const palette = [color, '#ffd86e', '#ffffff', '#62f2c8']
  for (let i = 0; i < count; i++) {
    embers.push({
      x: fw * (0.22 + Math.random() * 0.68),
      y: yBase + (Math.random() - 0.5) * 28,
      vx: -95 - Math.random() * 210,
      vy: (Math.random() - 0.6) * 150,
      r: 1.7 + Math.random() * 3,
      life: 0,
      maxLife: 0.58 + Math.random() * 0.48,
      color: palette[i % palette.length],
    })
  }
}

function burstCelebration() {
  const palette = ['#ffd86e', '#62f2c8', '#ff8a6b', '#98c8ff', '#ffffff']
  for (let i = 0; i < 54; i++) {
    const ang = (Math.PI * 2 * i) / 54
    const spd = 75 + Math.random() * 180
    embers.push({
      x: fw * 0.5,
      y: fh * 0.54,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      r: 2 + Math.random() * 2.8,
      life: 0,
      maxLife: 0.85 + Math.random() * 0.55,
      color: palette[i % palette.length],
    })
  }
}

function restoreAll() {
  idleClock = 0
  rows.forEach((r) => {
    r.offset = 0
    r.height = ROW_H
    r.state = 'idle'
    r.animT = 0
    r.startOff = 0
  })
}

function triggerDelete(row: TodoRow, idx = 0) {
  if (row.state !== 'idle' && row.state !== 'dragging') return
  idleClock = 0
  row.state = 'slidingOut'
  row.animT = 0
  row.startOff = row.offset
  burstEmbers(idx, row.glow, 28)
}

function onDown(e: PointerEvent, row: TodoRow) {
  if ((e.button !== 0 && e.pointerType === 'mouse') || row.state !== 'idle') return
  idleClock = -4.2
  dragRow = row
  dragPointerId = e.pointerId
  dragStartX = e.clientX
  row.state = 'dragging'
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onMove(e: PointerEvent, row: TodoRow) {
  if (dragRow !== row || e.pointerId !== dragPointerId || row.state !== 'dragging') return
  const dx = e.clientX - dragStartX
  row.offset = Math.min(0, Math.max(-240, dx))
}

function onUp(e: PointerEvent, row: TodoRow, idx: number) {
  if (dragRow !== row || e.pointerId !== dragPointerId) return
  ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  dragRow = null
  dragPointerId = -1
  if (row.offset < -78) {
    triggerDelete(row, idx)
  } else {
    row.state = 'springBack'
    row.animT = 0
    row.startOff = row.offset
  }
}

function drawEmbers(dt: number) {
  if (!fxCtx) return
  const k = fxCtx
  k.save()
  k.scale(dpr, dpr)
  k.clearRect(0, 0, fw, fh)
  for (let i = embers.length - 1; i >= 0; i--) {
    const e = embers[i]
    e.life += dt
    if (e.life >= e.maxLife) {
      embers.splice(i, 1)
      continue
    }
    e.vy += 195 * dt
    e.x += e.vx * dt
    e.y += e.vy * dt
    const a = 1 - e.life / e.maxLife
    k.globalAlpha = a
    k.fillStyle = e.color
    k.shadowColor = e.color
    k.shadowBlur = 6
    k.beginPath()
    k.arc(e.x, e.y, e.r * a + 0.5, 0, Math.PI * 2)
    k.fill()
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

  let anyBusy = false
  let justClearedLast = false
  for (const r of rows) {
    if (r.state === 'slidingOut') {
      anyBusy = true
      r.animT = Math.min(1, r.animT + dt / 0.3)
      r.offset = r.startOff + (-380 - r.startOff) * easeInCubic(r.animT)
      if (r.animT >= 1) {
        r.state = 'collapsing'
        r.animT = 0
      }
    } else if (r.state === 'collapsing') {
      anyBusy = true
      r.animT = Math.min(1, r.animT + dt / 0.3)
      r.height = ROW_H * (1 - easeInOutCubic(r.animT))
      if (r.animT >= 1) {
        r.height = 0
        r.state = 'gone'
        if (rows.every((x) => x.state === 'gone')) justClearedLast = true
      }
    } else if (r.state === 'springBack') {
      anyBusy = true
      r.animT = Math.min(1, r.animT + dt / 0.24)
      r.offset = r.startOff * (1 - easeInOutCubic(r.animT))
      if (r.animT >= 1) {
        r.offset = 0
        r.state = 'idle'
      }
    } else if (r.state === 'dragging') {
      anyBusy = true
    }
  }

  if (justClearedLast) burstCelebration()

  if (!anyBusy) {
    idleClock += dt
    const nextIdx = rows.findIndex((r) => r.state === 'idle')
    if (nextIdx >= 0) {
      if (idleClock > 1.35 && idleClock <= 2.05) {
        const pullT = (idleClock - 1.35) / 0.7
        rows[nextIdx].offset = -92 * (pullT * pullT * (3 - 2 * pullT))
      } else if (idleClock > 2.05) {
        idleClock = 0
        triggerDelete(rows[nextIdx], nextIdx)
      }
    } else if (idleClock > 2.4) {
      restoreAll()
    }
  }

  drawEmbers(dt)
}

onMounted(() => {
  resizeFx()
  window.addEventListener('resize', resizeFx, { passive: true })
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
  window.removeEventListener('resize', resizeFx)
  io?.disconnect()
})
</script>

<style scoped>
.sd-notebook {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  user-select: none;
}

.sd-fx-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 12;
}

.sd-nb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(98, 242, 200, 0.25);
}

.sd-head-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.sd-nb-date {
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #78f5d2;
  text-shadow: 0 0 12px rgba(98, 242, 200, 0.45);
}

.sd-charge-track {
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}

.sd-charge-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #3ee8b8 0%, #62d4ff 55%, #ffd86e 100%);
  box-shadow: 0 0 14px rgba(98, 242, 200, 0.85);
  transition: width 0.36s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.sd-nb-reset {
  flex-shrink: 0;
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 11px;
  font-weight: 700;
  color: #e8f8f2;
  background: rgba(98, 242, 200, 0.12);
  border: 1px solid rgba(98, 242, 200, 0.34);
  padding: 5px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: transform 0.2s, background 0.2s;
}

.sd-nb-reset:hover {
  transform: translateY(-1px);
  background: rgba(98, 242, 200, 0.24);
}

.sd-nb-list {
  min-height: 298px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.sd-row-shell {
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  will-change: height;
}

.sd-seal-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #b8291e 0%, #e85832 60%, #f4a438 100%);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 18px;
}

.sd-seal-lbl {
  color: #fffaf0;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: 13.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-shadow: 0 0 12px rgba(255, 226, 140, 0.75);
}

.sd-slip {
  position: relative;
  z-index: 2;
  height: 100%;
  background: linear-gradient(135deg, rgba(18, 40, 44, 0.92) 0%, rgba(12, 24, 34, 0.96) 100%);
  border: 1px solid rgba(112, 242, 208, 0.24);
  box-shadow:
    0 10px 26px rgba(0, 0, 0, 0.32),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 0 12px 0 0;
  display: flex;
  align-items: center;
  gap: 11px;
  cursor: grab;
  touch-action: pan-y;
  will-change: transform;
  overflow: hidden;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.sd-slip:hover {
  border-color: rgba(255, 212, 118, 0.6);
  box-shadow: 0 12px 28px rgba(98, 242, 200, 0.18);
}

.sd-slip:active { cursor: grabbing; }

.sd-tab-bar {
  width: 6px;
  height: 100%;
  flex-shrink: 0;
  box-shadow: 0 0 14px rgba(255, 204, 102, 0.55);
}

.sd-tag {
  flex-shrink: 0;
  font-size: 10.5px;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid;
  background: rgba(255, 255, 255, 0.06);
}

.sd-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sd-text strong {
  font-size: 13.5px;
  font-weight: 700;
  color: #f6fbf9;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sd-text small {
  font-size: 11.5px;
  color: rgba(190, 224, 218, 0.72);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sd-quick-btn {
  flex-shrink: 0;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 204, 112, 0.34);
  background: rgba(255, 204, 112, 0.12);
  color: #ffe094;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}

.sd-quick-btn:hover {
  background: rgba(232, 86, 48, 0.9);
  color: #fff;
  transform: scale(1.06);
}

.sd-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 36px 20px;
  border-radius: 16px;
  background: radial-gradient(circle at 50% 30%, rgba(98, 242, 200, 0.22), rgba(10, 22, 30, 0.85));
  border: 1px solid rgba(255, 214, 118, 0.5);
  box-shadow: 0 0 36px rgba(98, 242, 200, 0.2);
  text-align: center;
}

.sd-empty-seal {
  width: 58px;
  height: 58px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: 24px;
  font-weight: 900;
  color: #102420;
  background: linear-gradient(135deg, #ffe28a 0%, #62f2c8 100%);
  box-shadow: 0 0 32px rgba(98, 242, 200, 0.72);
}

.sd-empty strong {
  color: #f4fdf9;
  font-size: 15px;
}

.sd-empty-btn {
  padding: 8px 18px;
  border-radius: 999px;
  border: 1px solid rgba(255, 214, 118, 0.65);
  background: rgba(255, 214, 118, 0.16);
  color: #ffe49c;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}
</style>
