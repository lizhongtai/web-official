<template>
  <!-- Motion Prompt #1-068 · 卡片堆叠吸顶 (Shrinking sticky card stack) · MIT License (c) Seokwoooo -->
  <!-- V43 升级为「立体烫金典藏手账册页」：与五座 3D 纸艺村落同源的宣纸/青瓷/绛漆/曜黑四卷装帧、黄铜角饰与朱砂藏书印 -->
  <div
    ref="rootEl"
    class="stack-host"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
  >
    <div
      class="stack-stage"
      @wheel.passive="onWheel"
      @pointerdown="onDragStart"
      @pointermove="onDragMove"
      @pointerup="onDragEnd"
      @pointercancel="onDragEnd"
    >
      <div class="stack-viewport">
        <div
          v-for="(item, i) in cards"
          :key="item.no"
          class="stack-card"
          :class="{ 'is-light': item.light }"
          :style="cardStyles[i]"
          @click="jumpTo(i)"
        >
          <span class="sc-corner sc-corner--tl" aria-hidden="true"></span>
          <span class="sc-corner sc-corner--tr" aria-hidden="true"></span>
          <span class="sc-corner sc-corner--bl" aria-hidden="true"></span>
          <span class="sc-corner sc-corner--br" aria-hidden="true"></span>
          <div class="sc-sheen" aria-hidden="true"></div>
          <span class="sc-roman" aria-hidden="true">{{ item.roman }}</span>

          <div class="sc-top">
            <span class="sc-seal">{{ item.seal }}</span>
            <span class="sc-year sk-mono">{{ item.year }}</span>
          </div>
          <h4 class="sc-title">{{ item.title }}</h4>
          <p class="sc-desc">{{ item.desc }}</p>

          <div class="sc-shade" :style="{ opacity: cardShades[i] }" aria-hidden="true"></div>
        </div>
      </div>

      <div class="stack-bar" aria-hidden="true">
        <span class="stack-thumb" :style="thumbStyle"></span>
      </div>
    </div>

    <div class="stack-controls">
      <button
        v-for="(item, i) in cards"
        :key="'btn-' + item.no"
        type="button"
        class="sc-tab sk-mono"
        :class="{ 'is-on': activeIdx === i }"
        @click="jumpTo(i)"
      >
        <span>{{ item.no }}</span>
        <span class="sc-tab-label">{{ item.short }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { clamp, prefersReduced } from '~/utils/fx'

interface MilestoneCard {
  no: string
  roman: string
  seal: string
  year: string
  short: string
  title: string
  desc: string
  light?: boolean
  bg: string
  border: string
}

const cards: MilestoneCard[] = [
  {
    no: '01',
    roman: 'I',
    seal: '卷壹 · 宣纸初印',
    year: '2024 · 春晨',
    short: '缘起',
    title: '一处规划 · 告别纸质排课表',
    desc: '把零散的课程表、琴房与学员笔记，装订成一本会呼吸的立体纸艺手账。',
    light: true,
    bg: 'linear-gradient(145deg, #fbf4e6 0%, #f1e4cb 62%, #e6d3b1 100%)',
    border: 'rgba(176, 128, 56, 0.55)',
  },
  {
    no: '02',
    roman: 'II',
    seal: '卷贰 · 青瓷星盘',
    year: '2025 · 夏晴',
    short: '四维',
    title: '一起打磨 · 四维引擎零撞课',
    desc: '时间、教室、师资、学员四维联动校验，冲突瞬间自动规避并毫秒锁档。',
    bg: 'linear-gradient(145deg, #17303d 0%, #0f202c 58%, #0a141e 100%)',
    border: 'rgba(224, 192, 120, 0.42)',
  },
  {
    no: '03',
    roman: 'III',
    seal: '卷叁 · 绛漆朱印',
    year: '2025 · 秋枫',
    short: '三端',
    title: '即刻同步 · 师家生三端相连',
    desc: '动态签到码 3 秒核销，家长微信实时收到带朱红印章与温度的课堂票根。',
    bg: 'linear-gradient(145deg, #3e1720 0%, #240d13 58%, #15070b 100%)',
    border: 'rgba(236, 184, 108, 0.44)',
  },
  {
    no: '04',
    roman: 'IV',
    seal: '卷肆 · 曜黑鎏金',
    year: '2026 · 星夜',
    short: '立体书',
    title: '看看成长 · 立体纸艺手账纪元',
    desc: '每一节消课与成长瞬间都沉淀为可翻阅的时光典藏册，陪孩子慢慢长大。',
    bg: 'linear-gradient(145deg, #1b1834 0%, #100e24 58%, #090814 100%)',
    border: 'rgba(246, 212, 130, 0.5)',
  },
]

const STACK_H = 152
const STACK_GAP = 16
const STACK_HEAD = 14
const stickY = (i: number) => 14 + i * 8
const STACK_MAX = STACK_HEAD + (cards.length - 1) * (STACK_H + STACK_GAP) - stickY(cards.length - 1)

const rootEl = ref<HTMLElement | null>(null)
const progress = ref(0)
const hovered = ref(false)
let targetProg = 0
let raf = 0
let lastTs = 0
let visible = false
let reduced = false
let autoDir = 1
let pauseUntil = 0
let io: IntersectionObserver | null = null

const activeIdx = computed(() => {
  const s = progress.value * STACK_MAX
  let idx = 0
  for (let i = 0; i < cards.length; i++) {
    const nat = STACK_HEAD + i * (STACK_H + STACK_GAP) - s
    if (nat <= stickY(i) + 42) idx = i
  }
  return idx
})

const cardLayout = computed(() => {
  const s = progress.value * STACK_MAX
  const pos = cards.map((_, i) => Math.max(stickY(i), STACK_HEAD + i * (STACK_H + STACK_GAP) - s))
  return cards.map((item, i) => {
    let depth = 0
    for (let j = i + 1; j < cards.length; j++) {
      depth += clamp(1 - (pos[j] - stickY(j)) / STACK_H, 0, 1)
    }
    const sc = 1 - depth * 0.055
    const y = pos[i]
    return {
      style: {
        transform: `translate3d(0, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`,
        background: item.bg,
        borderColor: item.border,
        zIndex: String(i + 1),
      },
      shade: (0.22 * depth).toFixed(3),
    }
  })
})

const cardStyles = computed(() => cardLayout.value.map((x) => x.style))
const cardShades = computed(() => cardLayout.value.map((x) => x.shade))

const thumbStyle = computed(() => ({
  transform: `translate3d(0, ${(progress.value * 140).toFixed(1)}px, 0)`,
}))

function jumpTo(i: number) {
  const sNeeded = Math.max(0, STACK_HEAD + i * (STACK_H + STACK_GAP) - stickY(i))
  targetProg = clamp(sNeeded / Math.max(1, STACK_MAX), 0, 1)
  pauseUntil = performance.now() + 5000
}

let stackDragging = false
let stackStartY = 0
let stackStartProg = 0

function onDragStart(e: PointerEvent) {
  if (e.button !== 0 && e.pointerType === 'mouse') return
  stackDragging = true
  stackStartY = e.clientY
  stackStartProg = targetProg
  pauseUntil = performance.now() + 5500
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onDragMove(e: PointerEvent) {
  if (!stackDragging) return
  const dy = stackStartY - e.clientY
  targetProg = clamp(stackStartProg + dy / 260, 0, 1)
  pauseUntil = performance.now() + 5500
}

function onDragEnd(e: PointerEvent) {
  if (!stackDragging) return
  stackDragging = false
  ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
}

function onWheel(e: WheelEvent) {
  const delta = clamp(e.deltaY / 900, -0.18, 0.18)
  targetProg = clamp(targetProg + delta, 0, 1)
  pauseUntil = performance.now() + 4500
}

function tick(now: number) {
  if (!visible) {
    raf = 0
    return
  }
  raf = requestAnimationFrame(tick)
  if (!lastTs) lastTs = now - 16.67
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000))
  lastTs = now

  if (!reduced && !hovered.value && now > pauseUntil) {
    const speed = autoDir > 0 ? 1 / 5.2 : 1 / 1.45
    targetProg += autoDir * dt * speed
    if (targetProg >= 1) {
      targetProg = 1
      autoDir = -1
      pauseUntil = now + 1100
    } else if (targetProg <= 0) {
      targetProg = 0
      autoDir = 1
      pauseUntil = now + 900
    }
  }

  const diff = targetProg - progress.value
  if (Math.abs(diff) > 0.0004) {
    progress.value += diff * Math.min(1, dt * 8.5)
  }
}

onMounted(() => {
  reduced = prefersReduced()
  if (rootEl.value) {
    io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting)
        if (visible && !raf) {
          lastTs = performance.now()
          raf = requestAnimationFrame(tick)
        }
      },
      { rootMargin: '120px 0px' },
    )
    io.observe(rootEl.value)
  }
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  io?.disconnect()
})
</script>

<style scoped>
.stack-host {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  user-select: none;
}

.stack-stage {
  position: relative;
  height: 214px;
  border-radius: 14px;
  background: radial-gradient(circle at 50% 0%, rgba(232, 196, 118, 0.1) 0%, rgba(8, 10, 20, 0.72) 72%);
  border: 1px solid rgba(232, 196, 118, 0.22);
  overflow: hidden;
  cursor: ns-resize;
  touch-action: pan-x;
}

.stack-viewport {
  position: relative;
  width: calc(100% - 26px);
  height: 100%;
  margin-left: 10px;
}

.stack-card {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 152px;
  padding: 16px 20px;
  border-radius: 12px;
  border: 1.5px solid rgba(232, 196, 118, 0.4);
  box-shadow:
    0 14px 32px rgba(4, 5, 14, 0.45),
    inset 0 0 0 4px rgba(255, 248, 232, 0.06);
  color: #faf3e4;
  transform-origin: center top;
  overflow: hidden;
  cursor: pointer;
}

.stack-card.is-light {
  color: #261e16;
  box-shadow:
    0 14px 30px rgba(8, 6, 4, 0.34),
    inset 0 0 0 4px rgba(176, 128, 56, 0.14);
}

.sc-corner {
  position: absolute;
  width: 10px;
  height: 10px;
  border-color: rgba(232, 196, 118, 0.6);
  border-style: solid;
  pointer-events: none;
}
.stack-card.is-light .sc-corner { border-color: rgba(182, 72, 46, 0.55); }
.sc-corner--tl { top: 7px; left: 7px; border-width: 1.5px 0 0 1.5px; }
.sc-corner--tr { top: 7px; right: 7px; border-width: 1.5px 1.5px 0 0; }
.sc-corner--bl { bottom: 7px; left: 7px; border-width: 0 0 1.5px 1.5px; }
.sc-corner--br { bottom: 7px; right: 7px; border-width: 0 1.5px 1.5px 0; }

.sc-sheen {
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 42%, rgba(255, 224, 146, 0.08) 100%);
  pointer-events: none;
}

.sc-roman {
  position: absolute;
  right: 16px;
  bottom: -8px;
  font-family: Georgia, "Songti SC", serif;
  font-size: 72px;
  font-weight: 900;
  line-height: 1;
  color: rgba(255, 224, 150, 0.11);
  pointer-events: none;
}
.stack-card.is-light .sc-roman { color: rgba(182, 72, 46, 0.1); }

.sc-top {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.sc-seal {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 4px;
  border: 1px solid rgba(232, 196, 118, 0.45);
  background: rgba(232, 196, 118, 0.14);
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #ffe29a;
}
.stack-card.is-light .sc-seal {
  border-color: rgba(196, 62, 40, 0.55);
  background: rgba(196, 62, 40, 0.1);
  color: #b83622;
}

.sc-year {
  font-size: 10.5px;
  letter-spacing: 0.14em;
  opacity: 0.72;
}

.sc-title {
  position: relative;
  z-index: 2;
  margin: 0 0 7px;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: 17px;
  font-weight: 900;
  letter-spacing: 0.02em;
}

.sc-desc {
  position: relative;
  z-index: 2;
  margin: 0;
  font-size: 12.5px;
  line-height: 1.62;
  opacity: 0.86;
  max-width: 92%;
}

.sc-shade {
  position: absolute;
  inset: 0;
  background: #060710;
  pointer-events: none;
}

.stack-bar {
  position: absolute;
  right: 6px;
  top: 16px;
  bottom: 16px;
  width: 3px;
  border-radius: 999px;
  background: rgba(232, 196, 118, 0.16);
}
.stack-thumb {
  display: block;
  width: 100%;
  height: 40px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffe29a, #d49c3d);
}

.stack-controls {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.sc-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 6px 8px;
  border-radius: 999px;
  border: 1px solid rgba(232, 196, 118, 0.2);
  background: rgba(16, 15, 28, 0.65);
  color: rgba(236, 226, 206, 0.7);
  font-size: 11px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s, color 0.2s;
}
.sc-tab:hover {
  border-color: rgba(232, 196, 118, 0.5);
  color: #fff6e0;
}
.sc-tab.is-on {
  border-color: #f0c972;
  background: rgba(232, 196, 118, 0.18);
  color: #ffe8a8;
  font-weight: 700;
}
.sc-tab-label {
  font-family: var(--kai, serif);
}
</style>
