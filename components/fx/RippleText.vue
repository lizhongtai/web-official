<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { clamp, prefersReduced } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

const props = withDefaults(defineProps<{
  text: string
  tag?: string
  emphasis?: string[]
  stagger?: boolean
}>(), {
  tag: 'h1',
  emphasis: () => [],
  stagger: true
})

// #1-186 精确运动规格常量
const RIPL_SIG = 34        // 高斯影响半径 σ = 34px
const RIPL_AMP = 34        // 最大抬起幅度 34px（向上 -34px）
const SPRING_K = 0.16      // 弹簧刚度系数 0.16（每 60Hz 步）
const SPRING_DAMP = 0.8    // 弹簧阻尼系数 0.8（每 60Hz 步）
const WAVE_DUR = 1.1       // 发送波浪脉冲时长 1.1s
const WAVE_AMP_MUL = 1.35  // 波浪脉冲幅度倍率 1.35
const WAVE_SIG_MUL = 1.2   // 波浪脉冲高斯宽度倍率 1.2
const FIXED_DT = 1 / 60

interface CharToken {
  ch: string
  globalIdx: number
  isSpace: boolean
}
interface SegmentToken {
  em: boolean
  chars: CharToken[]
}
interface LineToken {
  segments: SegmentToken[]
}

// 将 text 按 \n 分行，并在每行内匹配 emphasis 片段
const parsedLines = computed<LineToken[]>(() => {
  const rawLines = (props.text || '').split('\n')
  const emList = (props.emphasis || []).filter((s) => s.length > 0).sort((a, b) => b.length - a.length)
  let gIdx = 0

  return rawLines.map((line) => {
    const segs: { text: string; em: boolean }[] = []
    if (!emList.length) {
      segs.push({ text: line, em: false })
    } else {
      let pos = 0
      while (pos < line.length) {
        let bestIdx = -1
        let bestWord = ''
        for (const w of emList) {
          const idx = line.indexOf(w, pos)
          if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) {
            bestIdx = idx
            bestWord = w
          }
        }
        if (bestIdx === -1) {
          segs.push({ text: line.slice(pos), em: false })
          break
        }
        if (bestIdx > pos) {
          segs.push({ text: line.slice(pos, bestIdx), em: false })
        }
        segs.push({ text: bestWord, em: true })
        pos = bestIdx + bestWord.length
      }
    }

    const segments: SegmentToken[] = segs.map((seg) => {
      const chars: CharToken[] = Array.from(seg.text).map((ch) => ({
        ch,
        globalIdx: gIdx++,
        isSpace: ch === ' '
      }))
      return { em: seg.em, chars }
    })

    return { segments }
  })
})

const plainLabel = computed(() => (props.text || '').replace(/\n+/g, ' '))
const totalChars = computed(() =>
  parsedLines.value.reduce((acc, l) => acc + l.segments.reduce((a, s) => a + s.chars.length, 0), 0)
)

const rootRef = ref<HTMLElement | null>(null)
const charEls: (HTMLElement | null)[] = []
const shadowEls: (HTMLElement | null)[] = []

function setCharRef(el: unknown, idx: number) {
  charEls[idx] = (el as HTMLElement) || null
}
function setShadowRef(el: unknown, idx: number) {
  shadowEls[idx] = (el as HTMLElement) || null
}

// 缓存的布局与弹簧状态（绝不在 rAF 中读布局）
let centersX: number[] = []
let centersY: number[] = []
let lineH = 56
let minX = 0
let maxX = 320
let rootRectLeft = 0
let rootRectTop = 0

let yArr: number[] = []
let vArr: number[] = []
let isEmArr: boolean[] = []
let accDt = 0

// 交互指针与波浪状态
let pointerActive = false
let pointerX = 0
let pointerY = 0
let waveTime = -1
let hasStaggered = false
let activeAnimating = false

let ro: ResizeObserver | null = null
let io: IntersectionObserver | null = null

function syncArrays() {
  const n = totalChars.value
  yArr = new Array(n).fill(0)
  vArr = new Array(n).fill(0)
  centersX = new Array(n).fill(0)
  centersY = new Array(n).fill(0)
  isEmArr = new Array(n).fill(false)
  for (const l of parsedLines.value) {
    for (const s of l.segments) {
      for (const c of s.chars) {
        isEmArr[c.globalIdx] = s.em
      }
    }
  }
}

function measureCenters() {
  const root = rootRef.value
  if (!root) return
  const rRect = root.getBoundingClientRect()
  rootRectLeft = rRect.left
  rootRectTop = rRect.top
  const n = totalChars.value
  let lo = Infinity
  let hi = -Infinity
  let sampleH = 48
  for (let i = 0; i < n; i++) {
    const el = charEls[i]
    if (!el) continue
    const cr = el.getBoundingClientRect()
    const cx = cr.left - rRect.left + cr.width * 0.5
    const cy = cr.top - rRect.top + cr.height * 0.5
    centersX[i] = cx
    centersY[i] = cy
    if (cx < lo) lo = cx
    if (cx > hi) hi = cx
    if (cr.height > 10) sampleH = cr.height
  }
  minX = isFinite(lo) ? lo : 0
  maxX = isFinite(hi) ? hi : rRect.width
  lineH = Math.max(24, sampleH * 1.15)
}

const gauss = (d: number, sigma: number) => Math.exp(-(d * d) / (2 * sigma * sigma))

function wave() {
  if (prefersReduced()) return
  measureCenters()
  waveTime = 0
  activeAnimating = true
  kick()
}

const { kick } = useRaf((dt) => {
  if (prefersReduced()) return
  if (!activeAnimating && !pointerActive && waveTime < 0) return

  const n = totalChars.value
  if (n === 0) return

  accDt += dt
  // 限制最大补帧数防止切后台瞬跳
  const maxSteps = 4
  let steps = 0

  while (accDt >= FIXED_DT && steps < maxSteps) {
    accDt -= FIXED_DT
    steps++

    let pc: number | null = null
    if (waveTime >= 0) {
      const pk = waveTime / WAVE_DUR
      if (pk < 1) {
        pc = (minX - 60) + (maxX - minX + 120) * pk
      } else {
        waveTime = -1
      }
      if (waveTime >= 0) waveTime += FIXED_DT
    }

    for (let i = 0; i < n; i++) {
      let tgt = 0
      const cx = centersX[i]
      const cy = centersY[i]

      if (pointerActive) {
        const dx = cx - pointerX
        const dy = cy - pointerY
        // 多行时按垂直行距做平滑衰减，避免误触其他行
        const rowWeight = Math.abs(dy) < lineH * 0.72 ? 1 : gauss(dy, lineH * 0.45)
        tgt -= RIPL_AMP * gauss(dx, RIPL_SIG) * rowWeight
      }

      if (pc !== null) {
        tgt -= RIPL_AMP * WAVE_AMP_MUL * gauss(cx - pc, RIPL_SIG * WAVE_SIG_MUL)
      }

      // 严格按 #1-186 规格：v += (tgt - y) * 0.16; v *= 0.8; y += v;
      vArr[i] += (tgt - yArr[i]) * SPRING_K
      vArr[i] *= SPRING_DAMP
      yArr[i] += vArr[i]
    }
  }

  // 批量写 DOM transform / 投影 / 抬起混色
  let stillMoving = pointerActive || waveTime >= 0
  for (let i = 0; i < n; i++) {
    const y = yArr[i]
    const v = vArr[i]
    if (Math.abs(y) > 0.06 || Math.abs(v) > 0.06) {
      stillMoving = true
    } else if (!pointerActive && waveTime < 0) {
      yArr[i] = 0
      vArr[i] = 0
    }

    const el = charEls[i]
    const sh = shadowEls[i]
    const t = clamp(-yArr[i] / 50)
    const sy = 1 + clamp(-vArr[i] * 0.02, -0.08, 0.14)

    if (el) {
      if (yArr[i] === 0 && vArr[i] === 0) {
        el.style.transform = ''
        el.style.removeProperty('--rt-lift')
      } else {
        el.style.transform = `translate3d(0, ${yArr[i].toFixed(2)}px, 0) scale(1, ${sy.toFixed(4)})`
        el.style.setProperty('--rt-lift', `${Math.round(t * 100)}%`)
      }
    }

    if (sh) {
      if (t < 0.01) {
        sh.style.opacity = '0'
        sh.style.transform = 'scaleX(1)'
      } else {
        // 规格：地面投影抬得越高越淡越窄 0.3*(1 - t*0.7), scaleX(1 - t*0.5)
        sh.style.opacity = (0.3 * (1 - t * 0.7)).toFixed(3)
        sh.style.transform = `scaleX(${(1 - t * 0.5).toFixed(3)})`
      }
    }
  }

  activeAnimating = stillMoving
}, { el: rootRef })

function onPointerEnter(e: PointerEvent) {
  if (prefersReduced()) return
  measureCenters()
  pointerActive = true
  pointerX = e.clientX - rootRectLeft
  pointerY = e.clientY - rootRectTop
  activeAnimating = true
  kick()
}

function onPointerMove(e: PointerEvent) {
  if (prefersReduced()) return
  if (!pointerActive) {
    measureCenters()
    pointerActive = true
  }
  pointerX = e.clientX - rootRectLeft
  pointerY = e.clientY - rootRectTop
  activeAnimating = true
  kick()
}

function onPointerLeave() {
  pointerActive = false
}

watch(() => [props.text, props.emphasis], async () => {
  syncArrays()
  await nextTick()
  measureCenters()
}, { deep: true })

syncArrays()

onMounted(() => {
  measureCenters()
  if ('ResizeObserver' in window && rootRef.value) {
    ro = new ResizeObserver(() => measureCenters())
    ro.observe(rootRef.value)
  }
  if (props.stagger && !prefersReduced()) {
    if ('IntersectionObserver' in window && rootRef.value) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting) && !hasStaggered) {
          hasStaggered = true
          wave()
          io?.disconnect()
          io = null
        }
      }, { threshold: 0.2 })
      io.observe(rootRef.value)
    } else {
      hasStaggered = true
      wave()
    }
  }
})

onBeforeUnmount(() => {
  ro?.disconnect()
  io?.disconnect()
})

defineExpose({ wave })
</script>

<template>
  <component
    :is="tag"
    ref="rootRef"
    class="rt-root sk-ht"
    :aria-label="plainLabel"
    @pointerenter="onPointerEnter"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
  >
    <span
      v-for="(line, li) in parsedLines"
      :key="li"
      class="rt-line"
      aria-hidden="true"
    >
      <template v-for="(seg, si) in line.segments" :key="si">
        <span :class="seg.em ? 'em rt-seg' : 'rt-seg'">
          <span
            v-for="item in seg.chars"
            :key="item.globalIdx"
            class="rt-cell"
            :class="{ 'is-space': item.isSpace }"
          >
            <span
              :ref="(el) => setCharRef(el, item.globalIdx)"
              class="rt-ch"
              :class="{ 'is-em': seg.em }"
            >{{ item.isSpace ? '\u00A0' : item.ch }}</span>
            <span
              :ref="(el) => setShadowRef(el, item.globalIdx)"
              class="rt-shadow"
            />
          </span>
        </span>
      </template>
    </span>
  </component>
</template>

<style scoped>
.rt-root {
  margin: 0;
  display: block;
  user-select: none;
  cursor: default;
  touch-action: pan-y;
}

.rt-line {
  display: block;
}

.rt-seg {
  display: inline;
}

.rt-seg.em {
  display: inline-block;
  color: var(--red);
  position: relative;
  z-index: 0;
}

.rt-cell {
  position: relative;
  display: inline-block;
  vertical-align: baseline;
}

.rt-cell.is-space {
  width: 0.34em;
}

.rt-ch {
  display: inline-block;
  transform-origin: center bottom;
  will-change: transform;
  color: color-mix(in srgb, var(--ink) calc(100% - var(--rt-lift, 0%)), var(--ube-d) var(--rt-lift, 0%));
}

.rt-ch.is-em {
  color: color-mix(in srgb, var(--red) calc(100% - var(--rt-lift, 0%)), var(--ube-d) var(--rt-lift, 0%));
}

.rt-shadow {
  position: absolute;
  left: 12%;
  right: 12%;
  bottom: -0.06em;
  height: 5px;
  border-radius: 50%;
  background: var(--ink);
  opacity: 0;
  pointer-events: none;
  transform-origin: center;
  will-change: transform, opacity;
}

@media (prefers-reduced-motion: reduce) {
  .rt-ch,
  .rt-shadow {
    transition: none !important;
    transform: none !important;
  }
}
</style>
