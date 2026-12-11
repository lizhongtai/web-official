<template>
  <!-- Motion Prompt #1-226 · 弧面画廊 (Arc gallery) · MIT License (c) sadjjk -->
  <!-- V43 升级为「水彩纸艺浮雕拍立得星河画廊」：暖宣纸相框、7幅程序化水彩纸艺微型课堂插画、鎏金编号与黄铜展轨 -->
  <div ref="rootEl" class="arc-host">
    <div
      class="arc-stage"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    >
      <canvas ref="canvasRef" class="arc-canvas"></canvas>
      <div class="arc-hint sk-mono" aria-hidden="true">✦ DRAG ARC · 左右拨动水彩手账画廊</div>
    </div>

    <div class="arc-bar">
      <button type="button" class="arc-btn" aria-label="上一张" @click="step(-1)">←</button>
      <div class="arc-meta">
        <span class="arc-badge sk-mono">№ 0{{ activeCard + 1 }} / 0{{ ITEMS.length }}</span>
        <strong class="arc-name">{{ ITEMS[activeCard].name }}</strong>
        <span class="arc-sub">{{ ITEMS[activeCard].sub }}</span>
      </div>
      <button type="button" class="arc-btn" aria-label="下一张" @click="step(1)">→</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { clamp, prefersReduced } from '~/utils/fx'

const AG_N = 7
const AG_W = 104
const AG_H = 132
const AG_SP = 122
const AG_R = 570
const AG_Y = 98
const TAU = Math.PI * 2

const ITEMS = [
  { id: 'piano', name: '钢琴考级', sub: '朵朵 · 琴房 A 独奏', sky: ['#263159', '#6e4c7a'] as [string, string], accent: '#ffd878' },
  { id: 'watercolor', name: '水彩绘本', sub: '4人小班 · 晨光写生', sky: ['#f4a678', '#d45c5c'] as [string, string], accent: '#ffe5a8' },
  { id: 'sport', name: '体能跳绳', sub: '阳光馆 · 1分钟180次', sky: ['#2a6484', '#5cc2c8'] as [string, string], accent: '#9af6e4' },
  { id: 'calligraphy', name: '书法临摹', sub: '兰亭小班 · 狼毫初成', sky: ['#efe2c8', '#d6be96'] as [string, string], accent: '#c84228' },
  { id: 'logic', name: '趣味思维', sub: '乐乐 · 连续打卡30天', sky: ['#1a1c42', '#3a2a6c'] as [string, string], accent: '#b8a2ff' },
  { id: 'english', name: '英语伴读', sub: '书房 D · 绘本配音秀', sky: ['#1b3556', '#32688a'] as [string, string], accent: '#ffe08a' },
  { id: 'honor', name: '结课星章', sub: '年度荣誉 · 全勤小达人', sky: ['#4c1624', '#8e2c34'] as [string, string], accent: '#ffd878' },
]

const rootEl = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const activeCard = ref(0)

const LOGICAL_W = 539
const LOGICAL_H = 240

let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let lastTs = 0
let tClock = 0
let visible = false
let reduced = false
let io: IntersectionObserver | null = null

let offset = 0
let snapTarget = 0
let dragging = false
let dragStartX = 0
let dragStartOff = 0
let dragMoved = false
let autoPauseUntil = 0

const stars = Array.from({ length: 30 }, (_, i) => ({
  x: (i * 73 + 17) % LOGICAL_W,
  y: (i * 41 + 11) % LOGICAL_H,
  r: 0.7 + (i % 3) * 0.5,
  ph: i * 1.17,
}))

function agPt(s: number, t: number): [number, number, number] {
  const f = s / AG_R
  return [LOGICAL_W * 0.5 + (AG_R + t) * Math.sin(f), AG_Y + AG_R - (AG_R + t) * Math.cos(f), f]
}

function updateActiveIndex(off: number) {
  const raw = Math.round(-off / AG_SP)
  const idx = ((raw % AG_N) + AG_N) % AG_N
  if (idx !== activeCard.value) activeCard.value = idx
}

// 预烘焙 7 幅水彩纸艺微型课堂插画（仅生成一次，零每帧重绘开销，细节与上方五座纸艺村落同源）
const artCache: HTMLCanvasElement[] = []

function buildArtScenes() {
  if (artCache.length === ITEMS.length || typeof document === 'undefined') return
  const aw = 148
  const ah = 136
  for (let i = 0; i < ITEMS.length; i++) {
    const item = ITEMS[i]
    const c = document.createElement('canvas')
    c.width = aw
    c.height = ah
    const g = c.getContext('2d')!

    // 天空水彩底色
    const sg = g.createLinearGradient(0, 0, 0, ah)
    sg.addColorStop(0, item.sky[0])
    sg.addColorStop(1, item.sky[1])
    g.fillStyle = sg
    g.fillRect(0, 0, aw, ah)

    // 柔和月光/晨光圆晕
    const sun = g.createRadialGradient(aw * 0.72, ah * 0.26, 4, aw * 0.72, ah * 0.26, 46)
    sun.addColorStop(0, 'rgba(255, 246, 214, 0.85)')
    sun.addColorStop(0.45, 'rgba(255, 216, 136, 0.28)')
    sun.addColorStop(1, 'rgba(255, 216, 136, 0)')
    g.fillStyle = sun
    g.fillRect(0, 0, aw, ah)

    if (item.id === 'piano') {
      // 拱形星夜琴房窗 + 三角钢琴纸艺剪影 + 金色音符
      g.fillStyle = 'rgba(20, 16, 40, 0.55)'
      g.beginPath()
      g.moveTo(14, ah)
      g.lineTo(14, 42)
      g.arc(aw * 0.5, 42, aw * 0.5 - 14, Math.PI, 0)
      g.lineTo(aw - 14, ah)
      g.closePath()
      g.fill()
      // 钢琴主体
      g.fillStyle = '#151226'
      g.fillRect(28, 78, 92, 22)
      g.beginPath()
      g.moveTo(28, 78)
      g.quadraticCurveTo(56, 48, 118, 66)
      g.lineTo(118, 78)
      g.closePath()
      g.fill()
      // 琴键白条
      g.fillStyle = '#faf3e4'
      g.fillRect(34, 92, 68, 7)
      g.fillStyle = '#241c18'
      for (let k = 0; k < 9; k++) g.fillRect(38 + k * 7, 92, 3, 4)
      // 金色飘浮音符
      g.fillStyle = '#ffe29a'
      g.font = '700 18px Georgia, serif'
      g.fillText('♪', 48, 44)
      g.fillText('♫', 96, 36)
    } else if (item.id === 'watercolor') {
      // 层叠水彩秋山 + 木质画架 + 飘落红枫
      g.fillStyle = 'rgba(182, 68, 56, 0.55)'
      g.beginPath()
      g.moveTo(0, ah)
      g.quadraticCurveTo(44, 62, 92, 86)
      g.quadraticCurveTo(124, 72, aw, 92)
      g.lineTo(aw, ah)
      g.closePath()
      g.fill()
      g.fillStyle = 'rgba(116, 36, 42, 0.72)'
      g.beginPath()
      g.moveTo(0, ah)
      g.quadraticCurveTo(56, 86, aw, 102)
      g.lineTo(aw, ah)
      g.closePath()
      g.fill()
      // 画架与宣纸画板
      g.strokeStyle = '#5a3622'
      g.lineWidth = 3.2
      g.beginPath()
      g.moveTo(74, 42)
      g.lineTo(54, 126)
      g.moveTo(74, 42)
      g.lineTo(94, 126)
      g.stroke()
      g.fillStyle = '#fbf4e4'
      g.fillRect(50, 48, 48, 38)
      g.strokeStyle = '#d49a48'
      g.lineWidth = 1.5
      g.strokeRect(50, 48, 48, 38)
      // 画板上的小太阳与山
      g.fillStyle = '#e05a3a'
      g.beginPath()
      g.arc(82, 60, 5, 0, TAU)
      g.fill()
      g.fillStyle = '#2d6a62'
      g.beginPath()
      g.moveTo(52, 84)
      g.lineTo(68, 66)
      g.lineTo(82, 78)
      g.lineTo(96, 84)
      g.closePath()
      g.fill()
    } else if (item.id === 'sport') {
      // 阳光拱门 + 跃动流光跳绳弧线 + 金色星尘
      g.strokeStyle = 'rgba(255, 240, 198, 0.35)'
      g.lineWidth = 2
      g.beginPath()
      g.arc(aw * 0.5, 118, 56, Math.PI, 0)
      g.stroke()
      g.strokeStyle = '#ffe28a'
      g.lineWidth = 2.6
      g.beginPath()
      g.moveTo(28, 104)
      g.bezierCurveTo(36, 22, 112, 22, 120, 104)
      g.stroke()
      g.strokeStyle = 'rgba(130, 248, 224, 0.7)'
      g.lineWidth = 1.4
      g.beginPath()
      g.moveTo(32, 108)
      g.bezierCurveTo(44, 34, 104, 34, 116, 108)
      g.stroke()
      // 活力剪影小人
      g.fillStyle = '#fff6e0'
      g.beginPath()
      g.arc(74, 58, 7, 0, TAU)
      g.fill()
      g.strokeStyle = '#fff6e0'
      g.lineWidth = 3
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(74, 66)
      g.lineTo(74, 92)
      g.moveTo(58, 78)
      g.lineTo(74, 72)
      g.lineTo(90, 78)
      g.moveTo(74, 92)
      g.lineTo(65, 110)
      g.moveTo(74, 92)
      g.lineTo(83, 108)
      g.stroke()
    } else if (item.id === 'calligraphy') {
      // 暖宣纸水墨竹枝 + 挥毫行草 + 朱砂印章
      g.strokeStyle = '#2c2520'
      g.lineWidth = 2.6
      g.beginPath()
      g.moveTo(22, 126)
      g.quadraticCurveTo(34, 82, 46, 32)
      g.stroke()
      // 竹叶
      g.fillStyle = '#36302a'
      for (const [lx, ly, rot] of [[44, 46, -0.5], [50, 56, 0.3], [34, 74, -0.8], [42, 82, 0.4]]) {
        g.save()
        g.translate(lx, ly)
        g.rotate(rot)
        g.beginPath()
        g.ellipse(8, 0, 11, 2.8, 0, 0, TAU)
        g.fill()
        g.restore()
      }
      // 雄浑行书一笔
      g.strokeStyle = '#1a1512'
      g.lineWidth = 5
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(64, 46)
      g.bezierCurveTo(88, 34, 116, 52, 86, 72)
      g.bezierCurveTo(64, 86, 98, 104, 124, 92)
      g.stroke()
      // 朱砂印章
      g.fillStyle = '#c83e26'
      g.fillRect(108, 22, 18, 18)
      g.fillStyle = '#faf2e4'
      g.font = '700 11px "Songti SC", serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('印', 117, 31)
    } else if (item.id === 'logic') {
      // 星盘黄金几何与星座连线
      g.strokeStyle = 'rgba(255, 222, 138, 0.55)'
      g.lineWidth = 1.4
      g.beginPath()
      g.arc(74, 68, 42, 0, TAU)
      g.stroke()
      g.setLineDash([3, 4])
      g.beginPath()
      g.arc(74, 68, 28, 0, TAU)
      g.stroke()
      g.setLineDash([])
      // 黄金六芒几何
      g.strokeStyle = '#9ee8ff'
      g.lineWidth = 1.2
      g.beginPath()
      g.moveTo(74, 28); g.lineTo(108, 88); g.lineTo(40, 88); g.closePath()
      g.moveTo(74, 108); g.lineTo(40, 48); g.lineTo(108, 48); g.closePath()
      g.stroke()
      g.fillStyle = '#ffe498'
      for (const [px, py] of [[74, 28], [108, 88], [40, 88], [74, 68]]) {
        g.beginPath(); g.arc(px, py, 3.2, 0, TAU); g.fill()
      }
    } else if (item.id === 'english') {
      // 展开的立体故事书 + 升空暖光孔明灯
      g.fillStyle = '#fbf3e2'
      g.beginPath()
      g.moveTo(74, 106)
      g.quadraticCurveTo(46, 94, 20, 102)
      g.lineTo(28, 76)
      g.quadraticCurveTo(52, 70, 74, 82)
      g.quadraticCurveTo(96, 70, 120, 76)
      g.lineTo(128, 102)
      g.quadraticCurveTo(102, 94, 74, 106)
      g.closePath()
      g.fill()
      g.strokeStyle = '#c89a48'
      g.lineWidth = 1.4
      g.stroke()
      // 飘升的暖光灯笼
      for (const [lx, ly, lr] of [[52, 42, 7], [78, 28, 8.5], [102, 48, 6]]) {
        g.fillStyle = '#ffd878'
        g.beginPath()
        g.roundRect(lx - lr * 0.7, ly - lr, lr * 1.4, lr * 1.8, 3)
        g.fill()
      }
    } else {
      // 结课星章：鎏金月桂花环 + 浮雕五角星
      g.strokeStyle = '#ffe08a'
      g.lineWidth = 2.2
      g.beginPath()
      g.arc(74, 68, 36, 0.35, Math.PI - 0.35, true)
      g.stroke()
      // 五角星
      g.fillStyle = '#ffe498'
      g.beginPath()
      for (let s = 0; s < 10; s++) {
        const a = -Math.PI / 2 + (s * Math.PI) / 5
        const rad = s % 2 === 0 ? 22 : 9.5
        const px = 74 + Math.cos(a) * rad
        const py = 66 + Math.sin(a) * rad
        if (s === 0) g.moveTo(px, py)
        else g.lineTo(px, py)
      }
      g.closePath()
      g.fill()
    }

    artCache.push(c)
  }
}

function drawScene() {
  if (!ctx) return
  buildArtScenes()
  const k = ctx

  const bg = k.createLinearGradient(0, 0, 0, LOGICAL_H)
  bg.addColorStop(0, '#101224')
  bg.addColorStop(1, '#080914')
  k.fillStyle = bg
  k.fillRect(0, 0, LOGICAL_W, LOGICAL_H)

  // 暖金博物展厅顶光
  const bgGlow = k.createRadialGradient(LOGICAL_W * 0.5, 16, 10, LOGICAL_W * 0.5, 110, 290)
  bgGlow.addColorStop(0, 'rgba(236, 198, 120, 0.2)')
  bgGlow.addColorStop(0.55, 'rgba(136, 112, 196, 0.1)')
  bgGlow.addColorStop(1, 'rgba(8, 9, 20, 0)')
  k.fillStyle = bgGlow
  k.fillRect(0, 0, LOGICAL_W, LOGICAL_H)

  for (const st of stars) {
    const a = 0.18 + 0.6 * (0.5 + 0.5 * Math.sin(tClock * 2.0 + st.ph))
    k.fillStyle = `rgba(255, 232, 178, ${a.toFixed(2)})`
    k.beginPath()
    k.arc(st.x, st.y, st.r, 0, TAU)
    k.fill()
  }

  // 双层鎏金黄铜展轨弧线
  k.save()
  k.strokeStyle = 'rgba(232, 196, 118, 0.3)'
  k.lineWidth = 1.2
  k.beginPath()
  for (let s = -320; s <= 320; s += 16) {
    const [ax, ay] = agPt(s, -AG_H * 0.5 - 8)
    if (s === -320) k.moveTo(ax, ay)
    else k.lineTo(ax, ay)
  }
  k.stroke()
  k.restore()

  const tot = AG_N * AG_SP
  for (let i = 0; i < AG_N; i++) {
    const s = (((i * AG_SP + offset + tot / 2) % tot) + tot) % tot - tot / 2
    if (Math.abs(s) > 350) continue

    const [px, py, f] = agPt(s, 0)
    const focusRatio = 1 - clamp(Math.abs(s) / 145, 0, 1)

    k.save()
    k.translate(px, py)
    k.rotate(f)
    const sc = 0.88 + focusRatio * 0.15
    k.scale(sc, sc)

    const x0 = -AG_W * 0.5
    const y0 = -AG_H * 0.5

    // 暖宣纸典藏拍立得相框
    const paperG = k.createLinearGradient(x0, y0, x0 + AG_W, y0 + AG_H)
    paperG.addColorStop(0, '#fcf6ea')
    paperG.addColorStop(1, '#ede0c8')
    k.fillStyle = paperG
    k.beginPath()
    k.roundRect(x0, y0, AG_W, AG_H, 6)
    k.fill()

    // 聚焦卡鎏金描边
    k.strokeStyle = focusRatio > 0.2 ? `rgba(232, 190, 108, ${(0.45 + focusRatio * 0.55).toFixed(2)})` : 'rgba(196, 174, 138, 0.45)'
    k.lineWidth = focusRatio > 0.4 ? 1.8 : 1
    k.stroke()

    // 内部水彩纸艺画窗
    const pad = 7
    const winW = AG_W - pad * 2
    const winH = AG_H - 34
    k.save()
    k.beginPath()
    k.roundRect(x0 + pad, y0 + pad, winW, winH, 3)
    k.clip()
    if (artCache[i]) {
      k.drawImage(artCache[i], x0 + pad, y0 + pad, winW, winH)
    }
    // 聚焦卡斜向箔光
    if (focusRatio > 0.35) {
      const sw = Math.sin(tClock * 1.4 + i) * winW * 0.8
      const sg = k.createLinearGradient(sw - 26, y0, sw + 26, y0 + winH)
      sg.addColorStop(0, 'rgba(255,255,255,0)')
      sg.addColorStop(0.5, `rgba(255, 248, 224, ${(focusRatio * 0.24).toFixed(2)})`)
      sg.addColorStop(1, 'rgba(255,255,255,0)')
      k.fillStyle = sg
      k.fillRect(x0 + pad, y0 + pad, winW, winH)
    }
    k.restore()

    // 画窗内细金线
    k.strokeStyle = 'rgba(172, 132, 66, 0.42)'
    k.lineWidth = 0.8
    k.strokeRect(x0 + pad, y0 + pad, winW, winH)

    // 相框下方手写体标题 + 编号
    k.fillStyle = '#2a2018'
    k.font = '800 11px "Songti SC", "Noto Serif SC", serif'
    k.textAlign = 'left'
    k.textBaseline = 'middle'
    k.fillText(ITEMS[i].name, x0 + 8, y0 + AG_H - 13)

    k.fillStyle = '#b4482c'
    k.font = '700 8.5px ui-monospace, monospace'
    k.textAlign = 'right'
    k.fillText(`№0${i + 1}`, x0 + AG_W - 8, y0 + AG_H - 13)

    // 侧边景深柔暗
    const dim = clamp(Math.abs(s) / 320, 0, 1) * 0.52
    if (dim > 0.01) {
      k.fillStyle = `rgba(8, 9, 20, ${dim.toFixed(2)})`
      k.beginPath()
      k.roundRect(x0, y0, AG_W, AG_H, 6)
      k.fill()
    }

    k.restore()
  }
}

function sizeCanvas() {
  const c = canvasRef.value
  if (!c) return
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  c.width = Math.round(LOGICAL_W * dpr)
  c.height = Math.round(LOGICAL_H * dpr)
  ctx = c.getContext('2d')
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawScene()
  }
}

function step(dir: number) {
  snapTarget = Math.round(snapTarget / AG_SP) * AG_SP - dir * AG_SP
  autoPauseUntil = performance.now() + 5500
}

function onDown(e: PointerEvent) {
  dragging = true
  dragMoved = false
  dragStartX = e.clientX
  dragStartOff = offset
  autoPauseUntil = performance.now() + 6000
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onMove(e: PointerEvent) {
  if (!dragging) return
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const scale = LOGICAL_W / Math.max(1, rect.width)
  const dx = (e.clientX - dragStartX) * scale
  if (Math.abs(dx) > 4) dragMoved = true
  offset = dragStartOff + dx
  snapTarget = Math.round(offset / AG_SP) * AG_SP
  updateActiveIndex(offset)
  drawScene()
}

function onUp(e: PointerEvent) {
  if (!dragging) return
  dragging = false
  if (!dragMoved) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width)
    if (relX < 0.36) step(-1)
    else if (relX > 0.64) step(1)
  } else {
    snapTarget = Math.round(offset / AG_SP) * AG_SP
  }
  autoPauseUntil = performance.now() + 5000
  ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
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
  tClock += dt

  if (!dragging) {
    if (!reduced && now > autoPauseUntil) {
      snapTarget -= dt * 36
    }
    const diff = snapTarget - offset
    if (Math.abs(diff) > 0.08) {
      offset += diff * Math.min(1, dt * 8.5)
    }
    updateActiveIndex(offset)
  }
  drawScene()
}

onMounted(() => {
  reduced = prefersReduced()
  sizeCanvas()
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
  window.addEventListener('resize', sizeCanvas)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  io?.disconnect()
  window.removeEventListener('resize', sizeCanvas)
})
</script>

<style scoped>
.arc-host {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  user-select: none;
}

.arc-stage {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid rgba(232, 196, 118, 0.22);
  background: #0a0b16;
  cursor: grab;
  touch-action: pan-y;
}
.arc-stage:active { cursor: grabbing; }

.arc-canvas {
  display: block;
  width: 100%;
  height: auto;
}

.arc-hint {
  position: absolute;
  left: 50%;
  bottom: 8px;
  transform: translateX(-50%);
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(10, 11, 22, 0.72);
  border: 1px solid rgba(232, 196, 118, 0.22);
  font-size: 9.5px;
  letter-spacing: 0.12em;
  color: rgba(246, 226, 174, 0.78);
  pointer-events: none;
  white-space: nowrap;
}

.arc-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.arc-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid rgba(232, 196, 118, 0.3);
  background: rgba(18, 16, 30, 0.7);
  color: #f6e2ae;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
}
.arc-btn:hover {
  background: rgba(232, 196, 118, 0.18);
  border-color: #ffe29a;
}

.arc-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  font-size: 12px;
}
.arc-badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(232, 196, 118, 0.14);
  border: 1px solid rgba(232, 196, 118, 0.34);
  color: #ffe29a;
  font-size: 10px;
  font-weight: 700;
}
.arc-name {
  font-family: var(--kai, serif);
  font-size: 13.5px;
  color: #fffdf8;
}
.arc-sub {
  color: rgba(226, 218, 204, 0.7);
  font-size: 11.5px;
}
</style>
