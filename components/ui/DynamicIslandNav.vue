<template>
  <div v-if="isOpen" class="island-scrim" aria-hidden="true" @click="isOpen = false"></div>
  <div class="island-host" :class="{ 'is-open': isOpen, 'is-corner': dockCorner && !isOpen }">
    <div
      ref="shellRef"
      class="island-shell"
      :style="shellStyle"
      role="navigation"
      aria-label="手账灵动章节导航"
      @pointerdown="pressed = true"
      @pointerup="pressed = false"
      @pointerleave="pressed = false"
    >
      <!-- 收起态内容层（按 #1-238 规格：晚 0.06s、0.22s 交叉淡换 + 6px 模糊 + 0.92->1 缩放） -->
      <div class="isl-layer isl-shut" :style="shutStyle">
        <button
          type="button"
          class="isl-main-btn"
          data-cursor="展开目录"
          @click="toggle"
        >
          <span class="isl-dot" :style="{ background: activeChapter.accent }"></span>
          <span class="isl-idx">{{ activeChapter.idx }}</span>
          <span class="isl-name">{{ activeChapter.title }}</span>
          <span class="isl-pct">{{ Math.round(progress * 100) }}%</span>
          <span class="isl-chev">▾</span>
        </button>
        <button
          type="button"
          class="isl-xmas-mini"
          title="点亮 2026 圣诞许愿树"
          data-cursor="圣诞许愿树"
          @click.stop="emit('open-xmas')"
        >
          ✦
        </button>
      </div>

      <!-- 展开态内容层 -->
      <div class="isl-layer isl-open" :style="openStyle">
        <div class="isl-head">
          <div class="isl-head-l">
            <span class="isl-badge">G课代表 · 时空手账</span>
            <span class="isl-prog-text">第 {{ activeChapter.idx }} / 0{{ chapters.length }} 幕 · {{ Math.round(progress * 100) }}%</span>
          </div>
          <div class="isl-head-r">
            <button type="button" class="isl-micro" title="高速倒放翻回封面" @click="onRewind">◂◂ 倒放</button>
            <button type="button" class="isl-micro isl-micro--gold" @click="onXmas">✦ 圣诞树</button>
            <button type="button" class="isl-close" aria-label="收起目录" @click="toggle">✕</button>
          </div>
        </div>

        <div class="isl-grid" :style="{ gridTemplateColumns: `repeat(${chapters.length}, minmax(0, 1fr))` }">
          <button
            v-for="(ch, i) in chapters"
            :key="ch.id"
            type="button"
            class="isl-card"
            :class="{ 'is-active': i === activeIndex }"
            @click="goChapter(i)"
          >
            <span class="ic-idx" :style="{ color: ch.accent }">{{ ch.idx }}</span>
            <span class="ic-title">{{ ch.title }}</span>
            <span class="ic-sub">{{ ch.sub }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { clamp, mix, seg } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

export interface ChapterItem {
  id: string
  idx: string
  title: string
  sub: string
  accent: string
}

const props = defineProps<{
  chapters: ChapterItem[]
  activeIndex: number
  progress: number
  dockCorner?: boolean
}>()

const emit = defineEmits<{
  'go-chapter': [index: number]
  'kick': []
  'rewind': []
  'open-xmas': []
}>()

const shellRef = ref<HTMLElement | null>(null)
const isOpen = ref(false)
const pressed = ref(false)

/**
 * 严格遵循 Motion Prompt #1-238 灵动岛弹簧参数：
 * stiffness = 380, damping = 34 - 0.4 * 16 = 27.6 (bounce 40), mass = 0.9
 * 欠阻尼二阶解析阶跃响应
 */
const M = 0.9
const S = 380
const C = 34 - 0.4 * 16 // 27.6
const W0 = Math.sqrt(S / M)
const Z = C / (2 * Math.sqrt(S * M))
const WD = W0 * Math.sqrt(1 - Z * Z)

function springStep(t: number): number {
  if (t <= 0) return 0
  if (t > 1.8) return 1
  return 1 - Math.exp(-Z * W0 * t) * (Math.cos(WD * t) + ((Z * W0) / WD) * Math.sin(WD * t))
}

// 规格中内容交叉淡换曲线：cubic-bezier(0.25, 0.1, 0.25, 1) 近似
const easeContent = (t: number) => t * t * (3 - 2 * t)

let animClock = 0
let lastSwitchTime = -10
let animSettled = true
let fromState = 0 // 0=closed, 1=open
let targetState = 0
const morphG = ref(0)
const contentOpenA = ref(0)
const contentShutA = ref(1)

const activeChapter = computed(() => props.chapters[props.activeIndex] || props.chapters[0])

function toggle() {
  isOpen.value = !isOpen.value
}

watch(isOpen, (val) => {
  fromState = morphG.value
  targetState = val ? 1 : 0
  lastSwitchTime = animClock
  animSettled = false
})

useRaf((dt) => {
  animClock += dt
  if (animSettled || lastSwitchTime < 0) return
  const elapsed = animClock - lastSwitchTime

  if (elapsed >= 1.85) {
    morphG.value = targetState
    contentOpenA.value = targetState
    contentShutA.value = 1 - targetState
    animSettled = true
    return
  }

  const s = springStep(elapsed)
  morphG.value = mix(fromState, targetState, s)

  // 规格：内容晚 0.06s，用 0.22s（0.06 -> 0.28）交叉淡换
  const f = easeContent(seg(elapsed, 0.06, 0.28))
  if (targetState === 1) {
    contentOpenA.value = f
    contentShutA.value = 1 - f
  } else {
    contentOpenA.value = 1 - f
    contentShutA.value = f
  }
})

// 收起 272×44 r=22；展开 610×184 r=24（桌面端自适应不超过 94vw）
const shellStyle = computed(() => {
  const g = morphG.value
  const maxW = typeof window !== 'undefined' ? Math.min(620, window.innerWidth - 28) : 620
  const w = mix(264, maxW, g)
  const h = mix(40, 182, g)
  const r = Math.max(12, mix(22, 22, g))
  const sc = pressed.value ? 0.97 : 1
  return {
    width: `${w.toFixed(1)}px`,
    height: `${h.toFixed(1)}px`,
    borderRadius: `${r.toFixed(1)}px`,
    transform: `scale(${sc})`,
  }
})

function layerStyle(alpha: number) {
  const a = clamp(alpha, 0, 1)
  const blur = (6 * (1 - a)).toFixed(2)
  const sc = (0.92 + 0.08 * a).toFixed(4)
  return {
    opacity: a.toFixed(3),
    filter: a < 0.995 ? `blur(${blur}px)` : 'none',
    transform: `scale(${sc})`,
    pointerEvents: a > 0.5 ? ('auto' as const) : ('none' as const),
  }
}

const shutStyle = computed(() => layerStyle(contentShutA.value))
const openStyle = computed(() => layerStyle(contentOpenA.value))

function goChapter(i: number) {
  emit('go-chapter', i)
  isOpen.value = false
}
function onRewind() {
  isOpen.value = false
  emit('rewind')
}
function onXmas() {
  isOpen.value = false
  emit('open-xmas')
}
function onKeyEsc(e: KeyboardEvent) {
  if (e.key === 'Escape' && isOpen.value) isOpen.value = false
}
onMounted(() => window.addEventListener('keydown', onKeyEsc))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyEsc))
</script>

<style scoped>
.island-scrim {
  position: fixed;
  inset: 0;
  z-index: 915;
  background: rgba(5, 7, 16, 0.44);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
}
.island-host {
  position: fixed;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  z-index: 920;
  pointer-events: none;
  transition: left 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), bottom 0.35s ease;
}
.island-host.is-corner {
  left: 20px;
  bottom: 16px;
  transform: translateX(0);
}
.island-shell {
  position: relative;
  pointer-events: auto;
  overflow: hidden;
  background: rgba(18, 16, 24, 0.86);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  color: #f6efe2;
  border: 1px solid rgba(255, 224, 154, 0.24);
  box-shadow: 0 14px 36px rgba(6, 8, 18, 0.46), 0 0 0 1px rgba(255, 253, 248, 0.06) inset;
  transition: transform 0.14s var(--ease);
  will-change: width, height, transform;
}
.isl-layer {
  position: absolute;
  inset: 0;
  transform-origin: center center;
}
.isl-shut {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px 0 14px;
  gap: 8px;
}
.isl-main-btn {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 100%;
  font-family: var(--kai);
  font-size: 14px;
  white-space: nowrap;
}
.isl-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 8px currentColor;
}
.isl-idx {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--sk-panel-text);
  font-weight: 700;
}
.isl-name {
  font-weight: 700;
  color: #fffdf8;
}
.isl-pct {
  margin-left: auto;
  font-family: var(--mono);
  font-size: 11px;
  color: rgba(246, 239, 226, 0.62);
  font-variant-numeric: tabular-nums;
}
.isl-chev {
  font-size: 11px;
  color: rgba(246, 239, 226, 0.6);
}
.isl-xmas-mini {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(255, 196, 80, 0.16);
  border: 1px solid rgba(255, 196, 80, 0.5);
  color: #ffc450;
  font-size: 14px;
  flex-shrink: 0;
  transition: transform 0.25s var(--spring), background-color 0.2s;
}
.isl-xmas-mini:hover {
  background: #ffc450;
  color: #16130f;
  transform: scale(1.1) rotate(16deg);
}

.isl-open {
  padding: 13px 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.isl-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px dashed rgba(246, 239, 226, 0.18);
  padding-bottom: 9px;
}
.isl-head-l {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.isl-badge {
  font-family: var(--kai);
  font-weight: 700;
  font-size: 13.5px;
  color: #fffdf8;
}
.isl-prog-text {
  font-family: var(--mono);
  font-size: 11px;
  color: rgba(246, 239, 226, 0.58);
}
.isl-head-r {
  display: flex;
  align-items: center;
  gap: 6px;
}
.isl-micro {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(246, 239, 226, 0.2);
  background: rgba(255, 253, 248, 0.06);
  color: #f6efe2;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color 0.2s, border-color 0.2s, transform 0.2s;
}
.isl-micro:hover {
  background: rgba(255, 253, 248, 0.16);
  transform: translateY(-1px);
}
.isl-micro--gold {
  border-color: rgba(255, 196, 80, 0.55);
  color: #ffc450;
}
.isl-micro--gold:hover {
  background: #ffc450;
  color: #16130f;
}
.isl-close {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: rgba(246, 239, 226, 0.7);
  font-size: 12px;
}
.isl-close:hover {
  background: rgba(255, 253, 248, 0.14);
  color: #fff;
}

.isl-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 7px;
}
.isl-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 9px 8px;
  border-radius: 9px;
  background: rgba(255, 253, 248, 0.05);
  border: 1px solid rgba(246, 239, 226, 0.12);
  text-align: left;
  transition: background-color 0.2s, border-color 0.2s, transform 0.22s var(--spring);
}
.isl-card:hover {
  background: rgba(255, 253, 248, 0.12);
  transform: translateY(-2px);
}
.isl-card.is-active {
  background: rgba(246, 198, 90, 0.16);
  border-color: rgba(246, 198, 90, 0.6);
}
.ic-idx {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
}
.ic-title {
  font-family: var(--kai);
  font-size: 13px;
  font-weight: 700;
  color: #fffdf8;
}
.ic-sub {
  font-size: 10px;
  color: rgba(246, 239, 226, 0.56);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

@media (max-width: 680px) {
  .isl-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .isl-prog-text {
    display: none;
  }
}
</style>
