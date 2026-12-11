<template>
  <Teleport to="body">
    <div
      v-if="!gone"
      class="seal-intro"
      :class="{ 'is-passing': passing }"
      role="dialog"
      aria-label="朱红火漆印章碎裂，精装魔法书 3D 翻开"
      tabindex="0"
      @click="onStageClick"
      @keydown.enter.prevent="fastFinish"
      @keydown.space.prevent="fastFinish"
      @keydown.esc.prevent="fastFinish"
    >
      <!-- 深胡桃书案暖光幕布（随书页翻开丝滑淡出，无黑屏断层） -->
      <div class="si-backdrop" :style="{ opacity: backdropOpacity.toFixed(3) }">
        <div class="si-desk-glow"></div>
        <div class="si-grain"></div>
      </div>

      <!-- 3D 精装魔法书舞台（与 Three.js 真实书本 1:1 材质配色一致：深胡桃皮面 + 烫金护角 + 暖米纸边） -->
      <div class="si-stage" :style="stageStyle">
        <div class="magic-book" :style="bookTransformStyle">
          <!-- 书底投影 -->
          <div class="book-shadow" :style="{ opacity: shadowOpacity.toFixed(3) }"></div>

          <!-- 封底与厚实书页底座 -->
          <div class="book-back">
            <div class="book-back-inner">
              <!-- 书页展开后的晨光涌出传送门（与真实 3D 春晨无缝衔接） -->
              <div class="book-portal" :style="{ opacity: portalGlow.toFixed(3) }"></div>
              <!-- 右页手账微格线底纹与印章水印 -->
              <div class="inner-page-grid">
                <span class="ip-kicker sk-mono">CHAPTER 01 · SPRING DAWN</span>
                <strong class="ip-title sk-ht">樱谷纸艺村</strong>
                <span class="ip-line"></span>
                <span class="ip-sub">3D POP-UP CHRONICLE</span>
              </div>
            </div>
            <!-- 书本右侧阶梯式暖米棉纸厚度块 -->
            <div class="page-edge-right"></div>
            <!-- 书本底部棉纸厚度块 -->
            <div class="page-edge-bottom"></div>
            <!-- 底部垂出的朱红丝带书签尾 -->
            <div class="book-ribbon-tail" aria-hidden="true"></div>
          </div>

          <!-- 左侧硬壳书脊 + 4 道烫金装订环 -->
          <div class="book-spine">
            <span class="spine-rib" style="top: 16%"></span>
            <span class="spine-rib" style="top: 38%"></span>
            <span class="spine-rib" style="top: 62%"></span>
            <span class="spine-rib" style="top: 84%"></span>
          </div>

          <!-- 3 层随封面轰然扇形掠过的半透棉纸书页 -->
          <div
            v-for="(ang, idx) in leafAngles"
            :key="idx"
            class="book-leaf"
            :style="{
              transform: `translateZ(${(idx + 1) * 1.6}px) rotateY(${-ang.toFixed(2)}deg)`,
              opacity: leafOpacity.toFixed(3),
            }"
          >
            <div class="leaf-sheen"></div>
          </div>

          <!-- 精装前封面（沿左侧书脊真实 3D 翻转 0° → -168°） -->
          <div class="book-cover" :style="{ transform: `translateZ(8px) rotateY(${-coverAngle.toFixed(2)}deg)` }">
            <!-- 封面正面：深胡桃皮面 + 烫金双线框 + 四角金属护角 + 烫金徽章 -->
            <div class="cover-face cover-front">
              <div class="leather-grain"></div>
              <div class="cover-sheen" :style="{ transform: `translateX(${sheenX.toFixed(1)}%) skewX(-22deg)` }"></div>

              <!-- 皮革压线缝边 -->
              <div class="leather-stitch" aria-hidden="true"></div>
              <!-- 四角古铜烫金金属护角与铆钉 -->
              <span class="brass-corner bc-tl"><i></i></span>
              <span class="brass-corner bc-tr"><i></i></span>
              <span class="brass-corner bc-bl"><i></i></span>
              <span class="brass-corner bc-br"><i></i></span>

              <!-- 双层烫金雕花内框 -->
              <div class="gold-frame">
                <div class="gold-frame-inner">
                  <div class="cf-head">
                    <div class="cf-top sk-mono">✦ EST. 2026 · COLLECTOR EDITION ✦</div>
                    <div class="cf-crest">
                      <svg class="crest-svg" viewBox="0 0 120 120" aria-hidden="true">
                        <circle cx="60" cy="60" r="55" fill="none" stroke="url(#goldGrad)" stroke-width="1.1" stroke-dasharray="2.5 3.5" opacity="0.88" />
                        <circle cx="60" cy="60" r="47" fill="rgba(20, 12, 7, 0.42)" stroke="url(#goldGrad)" stroke-width="1.6" />
                        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#goldGrad)" stroke-width="0.7" opacity="0.55" />
                        <circle cx="60" cy="9" r="1.8" fill="#f7dfa0" />
                        <circle cx="60" cy="111" r="1.8" fill="#f7dfa0" />
                        <circle cx="9" cy="60" r="1.8" fill="#f7dfa0" />
                        <circle cx="111" cy="60" r="1.8" fill="#f7dfa0" />
                        <defs>
                          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#f7dfa0" />
                            <stop offset="50%" stop-color="#d9a441" />
                            <stop offset="100%" stop-color="#9e6f22" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <img src="/brand/logo.png" alt="G课代表" class="cf-crest-logo" />
                    </div>
                    <div class="cf-titles">
                      <h1 class="cf-main sk-ht">G课代表</h1>
                      <p class="cf-sub sk-mono">3D POP-UP CHRONICLE</p>
                    </div>
                    <div class="cf-divider">
                      <span></span><i>✦</i><span></span>
                    </div>
                  </div>

                  <div class="cf-seal-spacer" aria-hidden="true"></div>

                  <p class="cf-motto">翻开一本书 · 看见会呼吸的立体世界</p>
                </div>
              </div>

              <!-- 横跨封面的朱红金边丝带腰封（火漆碎裂瞬间从中央弹断甩开） -->
              <div class="belly-band" :class="{ 'is-snapped': sealBroken }">
                <span class="band-half band-left" :style="bandLeftStyle"></span>
                <span class="band-half band-right" :style="bandRightStyle"></span>
              </div>

              <!-- 中央雕塑感朱红火漆印章（进入真实裂块分离阶段后无缝交由 Canvas 接管） -->
              <div
                ref="sealRef"
                class="wax-seal-wrap"
                :class="{ 'is-broken': sealSplitActive }"
                :style="sealJitterStyle"
              >
                <div class="wax-aura" :style="{ opacity: sealAura.toFixed(3), transform: `scale(${(0.9 + sealAura * 0.55).toFixed(3)})` }"></div>
                <svg class="wax-svg" viewBox="0 0 120 120" aria-hidden="true">
                  <defs>
                    <radialGradient id="waxBody" cx="36%" cy="32%" r="68%">
                      <stop offset="0%" stop-color="#e8583e" />
                      <stop offset="48%" stop-color="#b82c1c" />
                      <stop offset="86%" stop-color="#7c170f" />
                      <stop offset="100%" stop-color="#530d08" />
                    </radialGradient>
                    <radialGradient id="waxWell" cx="44%" cy="40%" r="60%">
                      <stop offset="0%" stop-color="#a52316" />
                      <stop offset="72%" stop-color="#871a10" />
                      <stop offset="100%" stop-color="#611009" />
                    </radialGradient>
                    <linearGradient id="waxGold" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#ffe7ad" />
                      <stop offset="55%" stop-color="#e0a94a" />
                      <stop offset="100%" stop-color="#a16d1e" />
                    </linearGradient>
                  </defs>
                  <!-- 手工浇筑不规则蜡封外缘 -->
                  <path
                    d="M60 7 C71 6,83 11,91 18 C100 24,109 34,111 46 C114 58,111 71,105 82 C99 93,88 103,76 108 C63 113,48 113,36 106 C24 100,14 89,10 76 C6 63,8 48,15 36 C21 25,31 15,43 11 C49 9,54 7,60 7 Z"
                    fill="url(#waxBody)"
                    stroke="#500d07"
                    stroke-width="1.5"
                  />
                  <!-- 高光蜡唇 -->
                  <path
                    d="M27 32 C35 20,51 14,68 15"
                    fill="none"
                    stroke="rgba(255,214,198,0.48)"
                    stroke-width="3.2"
                    stroke-linecap="round"
                  />
                  <!-- 凹陷印槽 -->
                  <circle cx="60" cy="60" r="35" fill="url(#waxWell)" stroke="#d9573b" stroke-width="1.8" opacity="0.95" />
                  <!-- 古典星仪双金环 + 珠点纹 -->
                  <circle cx="60" cy="60" r="30.5" fill="none" stroke="url(#waxGold)" stroke-width="1.15" stroke-dasharray="2.2 2.6" opacity="0.9" />
                  <circle cx="60" cy="60" r="24.5" fill="none" stroke="url(#waxGold)" stroke-width="0.95" opacity="0.82" />
                  <!-- 斜向次星芒（45° 四芒） -->
                  <path
                    d="M60 60 L71.5 48.5 L62.4 60 Z M60 60 L71.5 71.5 L60 62.4 Z M60 60 L48.5 71.5 L57.6 60 Z M60 60 L48.5 48.5 L60 57.6 Z"
                    fill="url(#waxGold)"
                    opacity="0.78"
                  />
                  <path
                    d="M60 44.5 L63.2 56.8 L75.5 60 L63.2 63.2 L60 75.5 L56.8 63.2 L44.5 60 L56.8 56.8 Z"
                    transform="rotate(45 60 60)"
                    fill="none"
                    stroke="url(#waxGold)"
                    stroke-width="0.9"
                    opacity="0.72"
                  />
                  <!-- 主浮雕八芒星仪（正交四长芒，立体折面受光） -->
                  <path
                    d="M60 36 L64.2 55.8 L84 60 L64.2 64.2 L60 84 L55.8 64.2 L36 60 L55.8 55.8 Z"
                    fill="url(#waxGold)"
                    stroke="#7a4c12"
                    stroke-width="0.7"
                    stroke-linejoin="round"
                  />
                  <!-- 中心星核与四方位小菱星 -->
                  <circle cx="60" cy="60" r="5.2" fill="#82180f" stroke="url(#waxGold)" stroke-width="1.2" />
                  <circle cx="60" cy="60" r="2.2" fill="#fff2c2" />
                  <path d="M60 22 L61.7 25 L60 28 L58.3 25 Z" fill="#f8db96" />
                  <path d="M60 92 L61.7 95 L60 98 L58.3 95 Z" fill="#f8db96" />
                  <path d="M22 60 L25 58.3 L28 60 L25 61.7 Z" fill="#f8db96" />
                  <path d="M92 60 L95 58.3 L98 60 L95 61.7 Z" fill="#f8db96" />
                </svg>
              </div>
            </div>

            <!-- 封面背面：古典大理石纹鎏金环衬页 -->
            <div class="cover-face cover-inside">
              <div class="endpaper-pattern"></div>
              <div class="endpaper-plate">
                <span class="sk-mono">EX LIBRIS</span>
                <strong class="sk-ht">G课代表</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 晨光暖金丝滑转场幕（从翻开的书页内涌出，随后柔和散开呈现空书页 → 樱谷立体村拔地而起） -->
      <div class="si-sun-bloom" :style="{ opacity: sunBloom.toFixed(3), transform: `scale(${(0.76 + sunBloom * 0.38).toFixed(3)})` }" aria-hidden="true"></div>

      <!-- 全屏高帧率 Canvas 2D 特效层：真实脆裂深纹 + 10 块带原图浮雕 G 与哑光断面的真实咬合蜡块 + 细碎蜡屑 -->
      <canvas ref="cvRef" class="fx-canvas" aria-hidden="true"></canvas>

      <!-- 底部极简仪式感提示（开封瞬间自动淡出） -->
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
 * 方案 A · 「真实脆裂朱红火漆 + 精装魔法书 3D 翻开 + 首村破纸立起衔接」
 * - 物理级火漆碎裂：
 *   1. 离屏预绘高精朱红浮雕火漆纹理（不规则蜡边、凹陷印槽、虚线金环、浮雕 G 字）
 *   2. 0.38s → 0.78s：沿 10 条折线脆裂路径呈阶梯式崩裂（深暗裂沟 + 浅粉哑光崩边高光 + 细微熔金内透 + 边缘剥落蜡屑）
 *   3. 0.78s → 0.88s：无缝切换为 10 块真实咬合的纹理蜡块（保留完整印章图案与 G 字断口），沿裂隙微张分离并透出暖金光
 *   4. 0.88s：火漆轰然崩解！10 块带 4.5mm 哑光粉红断面与 3D 景深翻滚的真实蜡块 + 18 片尖锐蜡片 + 36 颗微蜡尘按质量差抛射坠落，伴随封面受冲击微震与腰封弹性甩断
 * - 1.28s 通知 3D 立体书启动（此时处于平贴空页状态），1.38s → 1.84s 暖金晨雾柔和散开，让用户亲眼见证「樱谷纸艺村」从平整书页层层立起！
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { clamp, hash, prefersReduced, safeDt, smoothstep, TAU } from '~/utils/fx'

const emit = defineEmits<{
  'book-open': []
  done: []
}>()

const cvRef = ref<HTMLCanvasElement | null>(null)
const sealRef = ref<HTMLElement | null>(null)

const gone = ref(false)
const passing = ref(false)
const sealBroken = ref(false)
const sealSplitActive = ref(false)

// 驱动模板的连续物理状态
const backdropOpacity = ref(1)
const stageOpacity = ref(1)
const shadowOpacity = ref(0.85)
const bookScale = ref(0.94)
const bookRotX = ref(12)
const bookRotY = ref(-8)
const bookShiftX = ref(0)
const bookShiftY = ref(0)
const coverAngle = ref(0)
const leafAngles = ref([0, 0, 0])
const leafOpacity = ref(0)
const portalGlow = ref(0)
const sunBloom = ref(0)
const sheenX = ref(-140)
const sealAura = ref(0.14)
const sealJx = ref(0)
const sealJy = ref(0)
const bandSnap = ref(0)
const captionOpacity = ref(0)

const stageStyle = computed(() => ({
  opacity: stageOpacity.value.toFixed(3),
}))

const bookTransformStyle = computed(() => ({
  transform: `translate3d(${bookShiftX.value.toFixed(1)}px, ${bookShiftY.value.toFixed(1)}px, 0) scale(${bookScale.value.toFixed(4)}) rotateX(${bookRotX.value.toFixed(2)}deg) rotateY(${bookRotY.value.toFixed(2)}deg)`,
}))

const sealJitterStyle = computed(() => ({
  transform: `translate3d(calc(-50% + ${sealJx.value.toFixed(2)}px), calc(-50% + ${sealJy.value.toFixed(2)}px), 2px)`,
}))

const bandLeftStyle = computed(() => {
  const s = bandSnap.value
  const whip = Math.sin(s * Math.PI) * 5
  return {
    transform: `translateX(${(-s * 86).toFixed(1)}px) rotate(${(-s * 13 - whip).toFixed(2)}deg) skewX(${(whip * 1.4).toFixed(1)}deg)`,
    opacity: clamp(1 - s * 1.12, 0, 1).toFixed(3),
  }
})

const bandRightStyle = computed(() => {
  const s = bandSnap.value
  const whip = Math.sin(s * Math.PI) * 5
  return {
    transform: `translateX(${(s * 86).toFixed(1)}px) rotate(${(s * 13 + whip).toFixed(2)}deg) skewX(${(-whip * 1.4).toFixed(1)}deg)`,
    opacity: clamp(1 - s * 1.12, 0, 1).toFixed(3),
  }
})

// ═══════════ 真实物理脆裂数据结构 ═══════════
interface CrackLine {
  pts: Array<[number, number]> // 归一化到 [-1, 1] 印章半径坐标
  ringBranch?: Array<[number, number]> // 沿凹槽环向延伸的次生裂纹
  width: number
  delay: number
}

interface RealWaxChunk {
  // 多边形顶点（以印章中心为原点的像素坐标）
  poly: Array<[number, number]>
  // 质心相对印章中心的偏移
  cx: number
  cy: number
  // 运行时物理状态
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

interface AmbientMote {
  x: number
  y: number
  vy: number
  r: number
  ph: number
  alpha: number
}

let fw = 1280
let fh = 720
let dpr = 1
let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let lastTime = 0
let sealCx = 640
let sealCy = 360
let sealRadius = 46

// 离屏高精火漆印章纹理（与 SVG 印章 1:1 匹配）
let waxTexCanvas: HTMLCanvasElement | null = null
const WAX_TEX_SIZE = 220

const CHUNK_COUNT = 10
const CRACK_LINES: CrackLine[] = []
let realChunks: RealWaxChunk[] = []
let splinters: WaxSplinter[] = []
let sparks: GoldSpark[] = []

const ambientMotes: AmbientMote[] = Array.from({ length: 30 }, (_, i) => ({
  x: hash(i * 13 + 7),
  y: hash(i * 19 + 3),
  vy: -(0.015 + hash(i * 29) * 0.03),
  r: 0.9 + hash(i * 31) * 1.8,
  ph: hash(i * 43) * TAU,
  alpha: 0.16 + hash(i * 47) * 0.34,
}))

const st = {
  active: true,
  t: 0,
  preSplitSpawned: false,
  shattered: false,
  bookOpenEmitted: false,
  doneEmitted: false,
  shockT: -1,
  flakeCooldown: 0,
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3)
const easeInOutCubic = (x: number) => {
  const c = clamp(x, 0, 1)
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
}

// 1. 生成 10 条贯穿印章的真实折线脆裂纹（同时作为 10 块咬合蜡块的精确切分边界）
function initCrackGeometry() {
  CRACK_LINES.length = 0
  const baseAngles: number[] = []
  for (let i = 0; i < CHUNK_COUNT; i++) {
    const jitter = (hash(i * 29 + 5) - 0.5) * 0.28
    baseAngles.push((i / CHUNK_COUNT) * TAU + jitter)
  }
  baseAngles.sort((a, b) => a - b)

  for (let i = 0; i < CHUNK_COUNT; i++) {
    const a = baseAngles[i]
    const pts: Array<[number, number]> = [[0, 0]]
    const steps = 4
    for (let s = 1; s <= steps; s++) {
      const r = s === steps ? 1.08 : (s / steps) * 0.96
      const angOff = s === steps ? 0 : (hash(i * 71 + s * 17) - 0.5) * 0.18
      pts.push([Math.cos(a + angOff) * r, Math.sin(a + angOff) * r])
    }

    // 每隔一条在凹陷印槽处（r ≈ 0.58）分叉出一条真实环向脆裂纹
    let ringBranch: Array<[number, number]> | undefined
    if (i % 2 === 0) {
      const dir = hash(i * 41 + 3) > 0.5 ? 1 : -1
      const pMid = pts[2]
      const a0 = Math.atan2(pMid[1], pMid[0])
      const a1 = a0 + dir * (0.22 + hash(i * 53) * 0.14)
      const a2 = a1 + dir * (0.16 + hash(i * 61) * 0.12)
      ringBranch = [
        [pMid[0], pMid[1]],
        [Math.cos(a1) * 0.62, Math.sin(a1) * 0.62],
        [Math.cos(a2) * 0.74, Math.sin(a2) * 0.74],
      ]
    }

    CRACK_LINES.push({
      pts,
      ringBranch,
      width: 1.3 + hash(i * 37 + 9) * 1.1,
      delay: (i % 3) * 0.055 + hash(i * 19) * 0.04,
    })
  }
}

// 2. 离屏绘制 1:1 雕塑感朱红火漆印章纹理（供 10 块真实裂块裁切使用）
function buildWaxSealTexture() {
  const c = document.createElement('canvas')
  c.width = WAX_TEX_SIZE
  c.height = WAX_TEX_SIZE
  const g = c.getContext('2d')
  if (!g) return
  const sc = WAX_TEX_SIZE / 120
  g.scale(sc, sc)

  // 手工浇筑不规则蜡封外缘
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

  // 高光蜡唇
  g.beginPath()
  g.moveTo(27, 32)
  g.bezierCurveTo(35, 20, 51, 14, 68, 15)
  g.strokeStyle = 'rgba(255, 222, 206, 0.54)'
  g.lineWidth = 3.2
  g.lineCap = 'round'
  g.stroke()

  // 凹陷印槽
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

  // 古典星仪双金环 + 珠点纹
  const goldGrad = g.createLinearGradient(25, 25, 95, 95)
  goldGrad.addColorStop(0, '#ffe8b0')
  goldGrad.addColorStop(0.55, '#e0a94a')
  goldGrad.addColorStop(1, '#a16d1e')
  g.save()
  g.setLineDash([2.2, 2.6])
  g.beginPath()
  g.arc(60, 60, 30.5, 0, TAU)
  g.strokeStyle = goldGrad
  g.lineWidth = 1.15
  g.stroke()
  g.restore()

  g.beginPath()
  g.arc(60, 60, 24.5, 0, TAU)
  g.strokeStyle = goldGrad
  g.lineWidth = 0.95
  g.globalAlpha = 0.82
  g.stroke()
  g.globalAlpha = 1

  // 斜向次四芒星（45°）
  g.save()
  g.translate(60, 60)
  g.rotate(Math.PI / 4)
  g.beginPath()
  g.moveTo(0, -15.5)
  g.lineTo(3.2, -3.2)
  g.lineTo(15.5, 0)
  g.lineTo(3.2, 3.2)
  g.lineTo(0, 15.5)
  g.lineTo(-3.2, 3.2)
  g.lineTo(-15.5, 0)
  g.lineTo(-3.2, -3.2)
  g.closePath()
  g.fillStyle = goldGrad
  g.globalAlpha = 0.72
  g.fill()
  g.restore()
  g.globalAlpha = 1

  // 主浮雕八芒星仪（正交四长芒）
  g.beginPath()
  g.moveTo(60, 36)
  g.lineTo(64.2, 55.8)
  g.lineTo(84, 60)
  g.lineTo(64.2, 64.2)
  g.lineTo(60, 84)
  g.lineTo(55.8, 64.2)
  g.lineTo(36, 60)
  g.lineTo(55.8, 55.8)
  g.closePath()
  g.fillStyle = goldGrad
  g.fill()
  g.strokeStyle = '#7a4c12'
  g.lineWidth = 0.7
  g.stroke()

  // 中心星核
  g.beginPath()
  g.arc(60, 60, 5.2, 0, TAU)
  g.fillStyle = '#82180f'
  g.fill()
  g.strokeStyle = goldGrad
  g.lineWidth = 1.2
  g.stroke()
  g.beginPath()
  g.arc(60, 60, 2.2, 0, TAU)
  g.fillStyle = '#fff2c2'
  g.fill()

  // 四方位小菱星
  g.fillStyle = '#f8db96'
  const diamonds: Array<[number, number, boolean]> = [
    [60, 25, true], [60, 95, true], [25, 60, false], [95, 60, false],
  ]
  for (const [dx, dy, vert] of diamonds) {
    g.beginPath()
    if (vert) {
      g.moveTo(dx, dy - 3); g.lineTo(dx + 1.7, dy); g.lineTo(dx, dy + 3); g.lineTo(dx - 1.7, dy)
    } else {
      g.moveTo(dx - 3, dy); g.lineTo(dx, dy - 1.7); g.lineTo(dx + 3, dy); g.lineTo(dx, dy + 1.7)
    }
    g.closePath()
    g.fill()
  }

  waxTexCanvas = c
}

function measureSealCenter() {
  const el = sealRef.value
  if (el) {
    const r = el.getBoundingClientRect()
    if (r.width > 4 && r.height > 4) {
      sealCx = r.left + r.width * 0.5
      sealCy = r.top + r.height * 0.5
      sealRadius = Math.max(36, r.width * 0.5)
      return
    }
  }
  sealCx = fw * 0.5
  sealCy = fh * 0.56
  sealRadius = 46
}

// 3. 在 0.78s 按 10 条裂纹精确生成 10 块真实咬合的纹理蜡块（先微张分离，0.88s 再轰然炸裂）
function spawnInterlockingChunks() {
  measureSealCenter()
  realChunks = []
  const R = sealRadius

  for (let i = 0; i < CHUNK_COUNT; i++) {
    const lineA = CRACK_LINES[i].pts
    const lineB = CRACK_LINES[(i + 1) % CHUNK_COUNT].pts
    const poly: Array<[number, number]> = []

    // 从中心沿裂纹 A 向外走到边缘
    for (let j = 0; j < lineA.length; j++) {
      poly.push([lineA[j][0] * R, lineA[j][1] * R])
    }
    // 沿外缘补 2 个弧段点，完整包住不规则蜡唇
    const endA = lineA[lineA.length - 1]
    const endB = lineB[lineB.length - 1]
    let angA = Math.atan2(endA[1], endA[0])
    let angB = Math.atan2(endB[1], endB[0])
    if (angB < angA) angB += TAU
    for (let k = 1; k <= 2; k++) {
      const aMid = angA + ((angB - angA) * k) / 3
      poly.push([Math.cos(aMid) * R * 1.09, Math.sin(aMid) * R * 1.09])
    }
    // 沿裂纹 B 从外边缘走回中心
    for (let j = lineB.length - 1; j >= 1; j--) {
      poly.push([lineB[j][0] * R, lineB[j][1] * R])
    }

    // 计算块体质心
    let cx = 0
    let cy = 0
    for (const [px, py] of poly) {
      cx += px
      cy += py
    }
    cx /= poly.length
    cy /= poly.length
    const len = Math.hypot(cx, cy) || 1
    const dirX = cx / len
    const dirY = cy / len

    // 质量差异：部分重块低速沉坠，少数核心块高速飞向镜头
    const mass = 0.75 + hash(i * 43 + 7) * 0.65
    const baseSpeed = (165 + hash(i * 31 + 3) * 235) / mass
    const towardCam = i === 1 || i === 5 || i === 8

    realChunks.push({
      poly,
      cx,
      cy,
      x: sealCx,
      y: sealCy,
      z: 0,
      vx: dirX * baseSpeed + (hash(i * 17) - 0.5) * 45,
      vy: dirY * baseSpeed - (85 + hash(i * 23) * 145),
      vz: towardCam ? 0.55 + hash(i * 59) * 0.45 : -(0.12 + hash(i * 67) * 0.22),
      rot: 0,
      vr: (hash(i * 47) - 0.5) * 11.5,
      pitch: 0,
      vpitch: (hash(i * 53) > 0.5 ? 1 : -1) * (4.5 + hash(i * 61) * 6.5),
      roll: 0,
      vroll: (hash(i * 71) - 0.5) * 7.5,
      dirX,
      dirY,
      thickness: 4.2 + hash(i * 79) * 2.0,
      alpha: 1,
      mass,
    })
  }
}

function spawnSecondaryDebris() {
  splinters = []
  sparks = []

  // 18 片尖锐次生脆蜡片（带浅粉哑光断面，模拟火漆受压崩飞的边角碎渣）
  const TOP_COLS = ['#c83420', '#9e2115', '#df4d34', '#85180f']
  const FRAC_COLS = ['#df725c', '#cf5c47', '#e78772', '#c04c38']
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * TAU + (hash(i * 19 + 4) - 0.5) * 0.35
    const ringR = 4 + hash(i * 23 + 2) * (sealRadius * 0.72)
    const speed = 260 + hash(i * 29 + 7) * 340
    const size = 4.5 + hash(i * 31 + 1) * 6.5
    const verts: Array<[number, number]> = [
      [-size * 0.9, -size * 0.32],
      [size * 0.4, -size * 0.58],
      [size * 1.1, size * 0.14],
      [-size * 0.25, size * 0.52],
    ]
    splinters.push({
      x: sealCx + Math.cos(ang) * ringR,
      y: sealCy + Math.sin(ang) * ringR,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - (110 + hash(i * 37) * 160),
      rot: hash(i * 41) * TAU,
      vr: (hash(i * 43) - 0.5) * 19,
      flip: hash(i * 47) * TAU,
      vflip: 8 + hash(i * 53) * 11,
      verts,
      topCol: TOP_COLS[i % TOP_COLS.length],
      fractureCol: FRAC_COLS[i % FRAC_COLS.length],
      alpha: 1,
      gravity: 1080 + hash(i * 61) * 320,
    })
  }

  // 36 颗微蜡尘 + 金箔星尘 + 樱花瓣
  const SPARK_COLS = ['#e6745c', '#b92d1b', '#ffe8a3', '#ffc857', '#f7b9c4']
  for (let i = 0; i < 52; i++) {
    const ang = hash(i * 17 + 9) * TAU
    const isCrumb = i < 24
    const isPetal = !isCrumb && i % 3 === 0
    const spd = isCrumb ? 140 + hash(i * 23 + 4) * 360 : 80 + hash(i * 23 + 4) * 340
    sparks.push({
      x: sealCx + (hash(i * 11) - 0.5) * 42,
      y: sealCy + (hash(i * 13) - 0.5) * 42,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (60 + hash(i * 31) * 130),
      r: isCrumb ? 1.2 + hash(i * 37) * 2.1 : isPetal ? 4.2 + hash(i * 37) * 3.5 : 1.4 + hash(i * 37) * 2.4,
      alpha: 0.95,
      decay: isCrumb ? 0.95 + hash(i * 41) * 0.5 : isPetal ? 0.55 + hash(i * 41) * 0.35 : 0.78 + hash(i * 41) * 0.45,
      petal: isPetal,
      crumb: isCrumb,
      rot: hash(i * 47) * TAU,
      vr: (hash(i * 53) - 0.5) * 11,
      color: isCrumb ? SPARK_COLS[i % 2] : SPARK_COLS[2 + (i % 3)],
    })
  }
}

function resize() {
  const cv = cvRef.value
  if (!cv) return
  fw = window.innerWidth
  fh = window.innerHeight
  dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  cv.width = Math.round(fw * dpr)
  cv.height = Math.round(fh * dpr)
  ctx = cv.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  measureSealCenter()
}

function onStageClick() {
  if (!st.active) return
  if (st.t < 0.76) {
    st.t = 0.76
  } else {
    fastFinish()
  }
}

function fastFinish() {
  if (!st.active) return
  st.active = false
  if (!st.bookOpenEmitted) {
    st.bookOpenEmitted = true
    emit('book-open')
  }
  if (!st.doneEmitted) {
    st.doneEmitted = true
    passing.value = true
    emit('done')
  }
  backdropOpacity.value = 0
  stageOpacity.value = 0
  sunBloom.value = 0
  if (raf) cancelAnimationFrame(raf)
  setTimeout(() => {
    gone.value = true
  }, 240)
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

  // 真实 4.5mm 哑光火漆断面偏移向量（随 3D 翻滚角度实时变化）
  const extrudeX = Math.sin(c.roll) * c.thickness * 0.9
  const extrudeY = (sinP >= 0 ? 1 : -1) * Math.max(1.8, Math.abs(sinP) * c.thickness + 1.9)

  k.save()
  k.translate(c.x + c.dirX * splitSpread, c.y + c.dirY * splitSpread)
  k.scale(zScale, zScale)
  k.rotate(c.rot)
  k.scale(tiltX, tiltY)
  k.globalAlpha = c.alpha

  // A. 3D 立体脆裂断面侧壁（真实火漆掰断后内部呈略浅的哑光粉红陶土色）
  k.beginPath()
  for (let j = 0; j < c.poly.length; j++) {
    const [px, py] = c.poly[j]
    if (j === 0) k.moveTo(px + extrudeX, py + extrudeY)
    else k.lineTo(px + extrudeX, py + extrudeY)
  }
  k.closePath()
  k.fillStyle = showBack ? '#5a0f09' : '#d5634d'
  k.fill()
  k.strokeStyle = '#6c160e'
  k.lineWidth = 0.8
  k.stroke()

  // B. 顶面（翻转朝前时裁切真实离屏火漆印章纹理，完整保留浮雕 G 与金环断口；翻至背面呈暗哑蜡底）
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
    // 随 3D 倾角扫过的真实蜡面光泽高光
    const glint = Math.pow(Math.max(0, Math.cos(c.pitch - 0.45)), 4) * 0.36
    if (glint > 0.02) {
      k.fillStyle = `rgba(255, 232, 214, ${glint.toFixed(3)})`
      k.fillRect(-sealRadius, -sealRadius, d, d)
    }
  } else {
    k.fillStyle = '#73160f'
    k.fillRect(-sealRadius, -sealRadius, sealRadius * 2, sealRadius * 2)
  }
  k.restore()

  // C. 脆裂棱边微亮描边（模拟刚断开的锐利蜡棱反光）
  k.beginPath()
  for (let j = 0; j < c.poly.length; j++) {
    const [px, py] = c.poly[j]
    if (j === 0) k.moveTo(px, py)
    else k.lineTo(px, py)
  }
  k.closePath()
  k.strokeStyle = showBack ? 'rgba(218, 108, 86, 0.35)' : 'rgba(255, 198, 172, 0.56)'
  k.lineWidth = 1.0
  k.stroke()

  k.restore()
}

function step(now: number) {
  if (!st.active || !ctx) return
  if (!lastTime) lastTime = now - 16.67
  const dt = safeDt(now, lastTime)
  lastTime = now
  st.t += dt

  const t = st.t
  const k = ctx
  k.clearRect(0, 0, fw, fh)

  // 1. 书本入场与 3D 姿态编排
  const introIn = easeOutCubic(clamp(t / 0.4, 0, 1))
  sheenX.value = -140 + clamp((t - 0.08) / 0.72, 0, 1) * 320

  // 蓄力微震与暖光扩张 (0.38s -> 0.88s)
  const charge = smoothstep(0.38, 0.86, t)
  sealAura.value = 0.12 + charge * 0.78
  if (t >= 0.42 && t < 0.88) {
    const amp = charge * 2.1
    sealJx.value = Math.sin(t * 84) * amp
    sealJy.value = Math.cos(t * 98) * amp * 0.75
  } else {
    sealJx.value = 0
    sealJy.value = 0
  }

  // 0.78s：进入「真实咬合裂块微张」阶段（SVG 无缝切换为 Canvas 10 块真实印章纹理块）
  if (t >= 0.78 && !st.preSplitSpawned) {
    st.preSplitSpawned = true
    sealSplitActive.value = true
    spawnInterlockingChunks()
  }

  // 0.88s：火漆轰然崩裂 + 丝带弹断 + 封面微震回弹
  if (t >= 0.88 && !st.shattered) {
    st.shattered = true
    sealBroken.value = true
    st.shockT = 0
    spawnSecondaryDebris()
  }

  // V37 0.88s：火漆崩裂瞬间即刻同步唤醒已预热完毕的 3D 首城，让书本炸开与樱谷立起零延迟合拍！
  if (t >= 0.88 && !st.bookOpenEmitted) {
    st.bookOpenEmitted = true
    emit('book-open')
  }

  if (st.shattered) {
    bandSnap.value = easeOutCubic(clamp((t - 0.88) / 0.32, 0, 1))
  }

  // 碎裂瞬间封面受冲击微震
  const impactRecoil = st.shattered
    ? Math.sin(clamp((t - 0.88) / 0.16, 0, 1) * Math.PI) * -2.4
    : 0

  // 0.90s -> 1.58s：精装硬壳封面 3D 轰然翻开，书身柔和俯仰对齐后方真实 3D 魔法书视角
  const openU = clamp((t - 0.9) / 0.68, 0, 1)
  const openEase = easeInOutCubic(openU)
  coverAngle.value = openEase * 168

  const diveU = clamp((t - 0.98) / 0.62, 0, 1)
  const diveEase = easeInOutCubic(diveU)

  // V37 居中匹配叠化：减小横向漂移与过度放大，让 2D 精装书与后方居中的 3D 魔法书严丝合缝同轴溶入！
  bookScale.value = 0.94 + introIn * 0.06 + openEase * 0.08 + diveEase * 0.1
  bookRotX.value = 14 - introIn * 2 + diveEase * 24 + impactRecoil
  bookRotY.value = -8 + introIn * 4 + openEase * 4
  bookShiftX.value = openEase * Math.min(42, fw * 0.045)
  bookShiftY.value = diveEase * 14

  // 3 层随封面翻动的半透棉纸页
  if (openU > 0.02) {
    leafOpacity.value = clamp(Math.sin(openU * Math.PI) * 1.35, 0, 0.95)
    leafAngles.value = [
      easeOutCubic(clamp((openU - 0.06) / 0.7, 0, 1)) * 154,
      easeOutCubic(clamp((openU - 0.14) / 0.7, 0, 1)) * 140,
      easeOutCubic(clamp((openU - 0.22) / 0.7, 0, 1)) * 124,
    ]
  } else {
    leafOpacity.value = 0
  }

  // 真正电影级空间叠化（彻底取消不透明纯色闪白断层！）：
  // 0.96s -> 1.56s 深胡桃暗背景柔和消融，直接显露出后方真实的春晨天空与 3D 摊开魔法书
  // 1.12s -> 1.54s 2D 精装壳体无缝叠化进真实 3D 书页，同时仅辅以 0.28 轻透暖金晨晕提亮衔接
  const bloomIn = smoothstep(0.88, 1.18, t)
  const bloomOut = 1 - smoothstep(1.18, 1.56, t)
  sunBloom.value = clamp(bloomIn * bloomOut * 0.24, 0, 0.24)
  portalGlow.value = clamp(smoothstep(0.88, 1.2, t), 0, 1)
  backdropOpacity.value = clamp(1 - smoothstep(0.88, 1.4, t), 0, 1)
  stageOpacity.value = clamp(1 - smoothstep(1.0, 1.38, t), 0, 1)
  shadowOpacity.value = clamp(0.85 * (1 - smoothstep(0.9, 1.28, t)), 0, 0.85)
  captionOpacity.value = clamp(smoothstep(0.14, 0.34, t) * (1 - smoothstep(0.94, 1.2, t)), 0, 1)

  // V37 1.44s 放行交互权并加速收束 2D 碎片画布，避免双画布长期重叠争抢 GPU
  if (t >= 1.44 && !st.doneEmitted) {
    st.doneEmitted = true
    passing.value = true
    emit('done')
  }

  // 2. 绘制 Canvas 2D：书案浮动微尘
  if (backdropOpacity.value > 0.02) {
    for (let i = 0; i < ambientMotes.length; i++) {
      const m = ambientMotes[i]
      m.y = (m.y + m.vy * dt + 1) % 1
      const mx = m.x * fw + Math.sin(t * 0.9 + m.ph) * 12
      const my = m.y * fh
      k.fillStyle = `rgba(255, 224, 152, ${(m.alpha * backdropOpacity.value).toFixed(3)})`
      k.beginPath()
      k.arc(mx, my, m.r, 0, TAU)
      k.fill()
    }
  }

  // 3. 真实物理脆裂纹蔓延 (0.38s -> 0.78s)：深暗裂沟 + 浅粉崩边高光 + 极克制的内部熔金透光 + 边缘剥落蜡屑
  if (t >= 0.38 && !st.preSplitSpawned) {
    measureSealCenter()
    const R = sealRadius
    k.save()
    k.translate(sealCx + sealJx.value, sealCy + sealJy.value)
    k.lineCap = 'round'
    k.lineJoin = 'miter'

    for (let i = 0; i < CRACK_LINES.length; i++) {
      const cl = CRACK_LINES[i]
      const rawP = clamp((t - 0.38 - cl.delay) / 0.32, 0, 1)
      if (rawP <= 0) continue
      // 脆性断裂特有的阶梯式顿挫感（不是匀速滑出）
      const snapP = clamp(rawP * 0.72 + Math.floor(rawP * 4) * 0.08, 0, 1)
      const segTotal = cl.pts.length - 1
      const fSeg = snapP * segTotal

      const drawPolyline = (ox: number, oy: number) => {
        k.beginPath()
        k.moveTo(cl.pts[0][0] * R + ox, cl.pts[0][1] * R + oy)
        for (let s = 1; s <= segTotal; s++) {
          if (fSeg >= s) {
            k.lineTo(cl.pts[s][0] * R + ox, cl.pts[s][1] * R + oy)
          } else if (fSeg > s - 1) {
            const frac = fSeg - (s - 1)
            const px = cl.pts[s - 1][0] + (cl.pts[s][0] - cl.pts[s - 1][0]) * frac
            const py = cl.pts[s - 1][1] + (cl.pts[s][1] - cl.pts[s - 1][1]) * frac
            k.lineTo(px * R + ox, py * R + oy)
            break
          }
        }
        k.stroke()
      }

      // Layer A: 浅粉哑光崩边高光（受光侧微偏 1px，真实脆蜡质感关键！）
      k.strokeStyle = `rgba(248, 168, 142, ${(0.58 * snapP).toFixed(3)})`
      k.lineWidth = cl.width * 1.15
      drawPolyline(0.9, 0.9)

      // Layer B: 深暗物理裂沟
      k.strokeStyle = `rgba(38, 6, 4, ${(0.88 * snapP).toFixed(3)})`
      k.lineWidth = cl.width * (0.95 + snapP * 0.55)
      drawPolyline(0, 0)

      // Layer C: 缝隙最深处的微弱暖金透光（接近崩裂时才亮起，不浮夸）
      if (t > 0.56) {
        const ember = smoothstep(0.56, 0.78, t)
        k.strokeStyle = `rgba(255, 212, 120, ${(0.68 * ember).toFixed(3)})`
        k.lineWidth = cl.width * 0.45
        drawPolyline(0, 0)
      }

      // 环向次生脆裂分支
      if (cl.ringBranch && snapP > 0.52) {
        const rbP = clamp((snapP - 0.52) / 0.48, 0, 1)
        const [p0, p1, p2] = cl.ringBranch
        const mx = p0[0] + (p1[0] - p0[0]) * clamp(rbP * 2, 0, 1)
        const my = p0[1] + (p1[1] - p0[1]) * clamp(rbP * 2, 0, 1)
        k.strokeStyle = `rgba(42, 7, 5, ${(0.82 * rbP).toFixed(3)})`
        k.lineWidth = cl.width * 0.72
        k.beginPath()
        k.moveTo(p0[0] * R, p0[1] * R)
        k.lineTo(mx * R, my * R)
        if (rbP > 0.5) {
          const f2 = (rbP - 0.5) * 2
          k.lineTo((p1[0] + (p2[0] - p1[0]) * f2) * R, (p1[1] + (p2[1] - p1[1]) * f2) * R)
        }
        k.stroke()
      }
    }
    k.restore()

    // 蓄力崩裂前零星剥落的细微蜡屑
    st.flakeCooldown -= dt
    if (t > 0.54 && st.flakeCooldown <= 0) {
      st.flakeCooldown = 0.045
      const ang = hash(Math.floor(t * 100) * 19) * TAU
      sparks.push({
        x: sealCx + Math.cos(ang) * (sealRadius * 0.35),
        y: sealCy + Math.sin(ang) * (sealRadius * 0.35),
        vx: Math.cos(ang) * (35 + hash(Math.floor(t * 130)) * 55),
        vy: Math.sin(ang) * 35 - 30,
        r: 1.4 + hash(Math.floor(t * 90)) * 1.4,
        alpha: 0.9,
        decay: 1.6,
        petal: false,
        crumb: true,
        rot: ang,
        vr: 6,
        color: '#d8664e',
      })
    }
  }

  // 4. 真实 10 块咬合蜡块：先微张透光 (0.78s -> 0.88s)，再物理抛射 3D 翻滚 (0.88s+)
  if (st.preSplitSpawned) {
    if (!st.shattered) {
      const splitU = easeOutCubic(clamp((t - 0.78) / 0.1, 0, 1))
      const spread = 1.2 + splitU * 4.8

      // 缝隙内部透出的暖金书内光芒
      k.save()
      const gapGlow = k.createRadialGradient(sealCx, sealCy, 2, sealCx, sealCy, sealRadius * 1.1)
      gapGlow.addColorStop(0, `rgba(255, 244, 200, ${(0.88 * splitU).toFixed(3)})`)
      gapGlow.addColorStop(0.55, `rgba(255, 192, 82, ${(0.45 * splitU).toFixed(3)})`)
      gapGlow.addColorStop(1, 'rgba(255, 160, 50, 0)')
      k.fillStyle = gapGlow
      k.beginPath()
      k.arc(sealCx, sealCy, sealRadius * 1.1, 0, TAU)
      k.fill()
      k.restore()

      for (let i = 0; i < realChunks.length; i++) {
        const c = realChunks[i]
        c.x = sealCx + sealJx.value * 0.6
        c.y = sealCy + sealJy.value * 0.6
        c.pitch = splitU * 0.14 * (i % 2 === 0 ? 1 : -1)
        c.roll = splitU * 0.12 * (i % 3 === 0 ? 1 : -1)
        drawRealChunk(k, c, spread)
      }
    } else {
      // 0.88s 以后：真实重力、空气阻力、3D 景深翻滚
      for (let i = 0; i < realChunks.length; i++) {
        const c = realChunks[i]
        if (c.alpha <= 0.01) continue
        c.vy += (1120 * c.mass) * dt
        c.vx *= 1 - 0.38 * dt
        c.x += c.vx * dt
        c.y += c.vy * dt
        c.z += c.vz * dt
        c.rot += c.vr * dt
        c.pitch += c.vpitch * dt
        c.roll += c.vroll * dt
        c.alpha = clamp(c.alpha - dt * 1.15, 0, 1)
        drawRealChunk(k, c, 6.0)
      }
    }
  }

  // 5. 碎裂瞬间克制而锐利的暖金气浪光环
  if (st.shockT >= 0 && st.shockT < 0.62) {
    st.shockT += dt
    const u = clamp(st.shockT / 0.58, 0, 1)
    const eu = easeOutCubic(u)
    const ringR = sealRadius * 0.7 + eu * Math.min(fw, fh) * 0.34
    const ringA = (1 - u) * 0.56

    k.save()
    k.strokeStyle = `rgba(255, 224, 146, ${ringA.toFixed(3)})`
    k.lineWidth = Math.max(1, 3.8 * (1 - eu))
    k.beginPath()
    k.arc(sealCx, sealCy, ringR, 0, TAU)
    k.stroke()

    const flashA = clamp(1 - st.shockT / 0.2, 0, 1) * 0.34
    if (flashA > 0.01) {
      const fg = k.createRadialGradient(sealCx, sealCy, 0, sealCx, sealCy, 190)
      fg.addColorStop(0, `rgba(255, 246, 214, ${flashA.toFixed(3)})`)
      fg.addColorStop(1, 'rgba(255, 210, 120, 0)')
      k.fillStyle = fg
      k.beginPath()
      k.arc(sealCx, sealCy, 190, 0, TAU)
      k.fill()
    }
    k.restore()
  }

  // 6. 18 片次生尖锐蜡片（高速崩飞 + 真实重力坠落）
  for (let i = 0; i < splinters.length; i++) {
    const s = splinters[i]
    if (s.alpha <= 0.01) continue
    s.vy += s.gravity * dt
    s.vx *= 1 - 0.55 * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.rot += s.vr * dt
    s.flip += s.vflip * dt
    s.alpha = clamp(s.alpha - dt * 0.96, 0, 1)

    const scaleY = 0.24 + Math.abs(Math.cos(s.flip)) * 0.76
    k.save()
    k.translate(s.x, s.y)
    k.rotate(s.rot)
    k.scale(1, scaleY)
    k.globalAlpha = s.alpha

    // 浅粉哑光断面底
    k.fillStyle = s.fractureCol
    k.beginPath()
    s.verts.forEach(([vx, vy], idx) => {
      if (idx === 0) k.moveTo(vx, vy + 2.2)
      else k.lineTo(vx, vy + 2.2)
    })
    k.closePath()
    k.fill()

    // 朱红釉面顶
    k.fillStyle = s.topCol
    k.beginPath()
    s.verts.forEach(([vx, vy], idx) => {
      if (idx === 0) k.moveTo(vx, vy)
      else k.lineTo(vx, vy)
    })
    k.closePath()
    k.fill()
    k.restore()
  }

  // 7. 微蜡尘、金箔星尘与樱花瓣
  for (let i = 0; i < sparks.length; i++) {
    const p = sparks[i]
    if (p.alpha <= 0.01) continue
    p.vy += (p.crumb ? 760 : p.petal ? 105 : 190) * dt
    p.vx *= 1 - (p.crumb ? 0.95 : p.petal ? 1.35 : 0.85) * dt
    p.x += p.vx * dt + (p.petal ? Math.sin(t * 4.5 + i) * 28 * dt : 0)
    p.y += p.vy * dt
    p.rot += p.vr * dt
    p.alpha = clamp(p.alpha - dt * p.decay, 0, 1)

    k.save()
    k.translate(p.x, p.y)
    k.rotate(p.rot)
    k.globalAlpha = p.alpha
    k.fillStyle = p.color
    if (p.petal) {
      k.beginPath()
      k.ellipse(0, 0, p.r, p.r * 0.56, 0, 0, TAU)
      k.fill()
    } else if (p.crumb) {
      k.fillRect(-p.r, -p.r * 0.7, p.r * 2, p.r * 1.4)
    } else {
      k.beginPath()
      k.arc(0, 0, p.r, 0, TAU)
      k.fill()
    }
    k.restore()
  }

  if (t >= 1.68) {
    st.active = false
    gone.value = true
    if (raf) cancelAnimationFrame(raf)
    return
  }

  raf = requestAnimationFrame(step)
}

onMounted(() => {
  if (prefersReduced()) {
    gone.value = true
    emit('book-open')
    emit('done')
    return
  }
  initCrackGeometry()
  buildWaxSealTexture()
  resize()
  window.addEventListener('resize', resize)
  raf = requestAnimationFrame(step)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  window.removeEventListener('resize', resize)
})
</script>

<style scoped>
.seal-intro {
  position: fixed;
  inset: 0;
  z-index: 9999;
  cursor: pointer;
  touch-action: none;
  user-select: none;
  overflow: hidden;
}
.seal-intro.is-passing {
  pointer-events: none;
}

/* 1. 深胡桃手工书坊暖光幕布 */
.si-backdrop {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 78% 72% at 50% 48%, #2b1d14 0%, #1a110c 58%, #0e0906 100%);
  pointer-events: none;
}
.si-desk-glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 46% 42%, rgba(232, 178, 86, 0.22), transparent 52%),
    radial-gradient(circle at 55% 58%, rgba(199, 69, 42, 0.12), transparent 56%);
}
.si-grain {
  position: absolute;
  inset: 0;
  opacity: 0.08;
  background-image: radial-gradient(rgba(255, 240, 210, 0.45) 0.7px, transparent 0.7px);
  background-size: 6px 6px;
}

/* 2. 3D 精装魔法书舞台 */
.si-stage {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  perspective: 1850px;
  pointer-events: none;
}

.magic-book {
  position: relative;
  width: min(336px, 72vw);
  aspect-ratio: 3 / 4.05;
  transform-style: preserve-3d;
  will-change: transform;
}

.book-shadow {
  position: absolute;
  inset: 14px -18px -28px -10px;
  border-radius: 26px;
  background: radial-gradient(ellipse at 50% 54%, rgba(6, 3, 1, 0.78), rgba(6, 3, 1, 0.32) 58%, transparent 78%);
  transform: translateZ(-26px);
}

/* 封底与书页底座 */
.book-back {
  position: absolute;
  inset: 0;
  border-radius: 6px 14px 14px 6px;
  background: linear-gradient(155deg, #432a1d 0%, #2b1910 100%);
  box-shadow:
    inset 0 0 0 1.5px rgba(224, 177, 83, 0.35),
    0 20px 55px rgba(0, 0, 0, 0.55);
  transform: translateZ(-14px);
  transform-style: preserve-3d;
}

.book-back-inner {
  position: absolute;
  inset: 7px 9px 7px 5px;
  border-radius: 3px 10px 10px 3px;
  background:
    radial-gradient(ellipse at 40% 45%, #fffaf0 0%, #f5ebd5 68%, #e6d6b5 100%);
  box-shadow: inset 14px 0 24px rgba(59, 36, 24, 0.22);
  overflow: hidden;
  display: grid;
  place-items: center;
}

.book-portal {
  position: absolute;
  inset: -12%;
  background: radial-gradient(circle at 46% 48%, rgba(255, 248, 224, 0.96) 0%, rgba(255, 214, 128, 0.68) 44%, rgba(255, 198, 120, 0) 76%);
  pointer-events: none;
}

.inner-page-grid {
  position: relative;
  z-index: 2;
  width: 82%;
  height: 84%;
  border: 1px dashed rgba(138, 114, 82, 0.32);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #5b4834;
}
.ip-kicker {
  font-size: 9.5px;
  letter-spacing: 0.16em;
  color: #c7452a;
}
.ip-title {
  font-size: 26px;
  color: #2f2318;
}
.ip-line {
  width: 44px;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, #d4a042, transparent);
}
.ip-sub {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: #8c785f;
}

/* 右侧阶梯式暖米棉纸厚边 */
.page-edge-right {
  position: absolute;
  top: 7px;
  bottom: 7px;
  right: -13px;
  width: 18px;
  transform-origin: left center;
  transform: rotateY(90deg);
  background: repeating-linear-gradient(
    90deg,
    #f6edd8 0px,
    #f6edd8 2px,
    #d6c3a1 2px,
    #d6c3a1 3.5px
  );
  border-radius: 0 2px 2px 0;
  box-shadow: inset 0 0 6px rgba(59, 36, 24, 0.25);
}

.page-edge-bottom {
  position: absolute;
  left: 6px;
  right: 9px;
  bottom: -12px;
  height: 18px;
  transform-origin: center top;
  transform: rotateX(-90deg);
  background: repeating-linear-gradient(
    0deg,
    #ede0c5 0px,
    #ede0c5 2px,
    #cbb692 2px,
    #cbb692 3.5px
  );
}

/* 左侧硬壳书脊 + 4 道古铜烫金装订环 */
.book-spine {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -13px;
  width: 24px;
  border-radius: 7px 0 0 7px;
  background: linear-gradient(90deg, #25150d 0%, #4a2e20 42%, #311d13 85%, #1d100a 100%);
  transform-origin: right center;
  transform: translateZ(-14px) rotateY(-88deg);
  box-shadow: inset -2px 0 6px rgba(0, 0, 0, 0.45);
}
.spine-rib {
  position: absolute;
  left: 1px;
  right: 1px;
  height: 5px;
  border-radius: 2px;
  background: linear-gradient(180deg, #f8e2a6 0%, #c99436 55%, #7a5416 100%);
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.45);
}

/* 3 层扇形翻过的棉纸薄页 */
.book-leaf {
  position: absolute;
  inset: 8px 10px 8px 4px;
  border-radius: 2px 10px 10px 2px;
  transform-origin: left center;
  background: linear-gradient(90deg, #e5d6b7 0%, #fbf5e6 14%, #fffaf0 88%, #ebdcb9 100%);
  border: 1px solid rgba(162, 136, 98, 0.25);
  box-shadow: 2px 0 12px rgba(40, 24, 14, 0.14);
  pointer-events: none;
}
.leaf-sheen {
  position: absolute;
  inset: 0;
  background: linear-gradient(108deg, transparent 35%, rgba(255, 255, 255, 0.55) 50%, transparent 65%);
}

/* 精装前封面（3D 旋转主体） */
.book-cover {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transform-style: preserve-3d;
  will-change: transform;
}

.cover-face {
  position: absolute;
  inset: 0;
  border-radius: 5px 15px 15px 5px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  overflow: hidden;
}

/* 封面正面：深胡桃棕手工皮面（与 Three.js buildMagicBook #3b2418 一致） */
.cover-front {
  background:
    radial-gradient(ellipse at 30% 22%, rgba(122, 78, 52, 0.42), transparent 58%),
    linear-gradient(152deg, #4b2f20 0%, #3b2418 46%, #28170f 100%);
  box-shadow:
    inset 10px 0 18px rgba(15, 8, 4, 0.55),
    inset 2px 0 0 rgba(232, 186, 96, 0.28),
    inset -2px -2px 6px rgba(0, 0, 0, 0.45),
    0 18px 48px rgba(0, 0, 0, 0.5);
}

.leather-grain {
  position: absolute;
  inset: 0;
  opacity: 0.14;
  background-image:
    radial-gradient(rgba(255, 232, 194, 0.35) 0.6px, transparent 0.6px),
    radial-gradient(rgba(15, 7, 3, 0.55) 0.6px, transparent 0.6px);
  background-size: 5px 5px, 7px 7px;
  background-position: 0 0, 2px 3px;
}

.cover-sheen {
  position: absolute;
  top: -20%;
  bottom: -20%;
  width: 42%;
  background: linear-gradient(90deg, transparent, rgba(255, 236, 184, 0.2), transparent);
  pointer-events: none;
}

/* 古铜烫金护角 */
.brass-corner {
  position: absolute;
  width: 28px;
  height: 28px;
  border: 3px solid #e0b153;
  box-shadow: inset 0 0 6px rgba(255, 240, 192, 0.45), 0 1px 4px rgba(0, 0, 0, 0.45);
  z-index: 3;
}
.bc-tl { top: 8px; left: 14px; border-right: 0; border-bottom: 0; border-top-left-radius: 4px; }
.bc-tr { top: 8px; right: 10px; border-left: 0; border-bottom: 0; border-top-right-radius: 10px; }
.bc-bl { bottom: 8px; left: 14px; border-right: 0; border-top: 0; border-bottom-left-radius: 4px; }
.bc-br { bottom: 8px; right: 10px; border-left: 0; border-top: 0; border-bottom-right-radius: 10px; }

/* 烫金双线框与版式 */
.gold-frame {
  position: absolute;
  inset: 18px 18px 18px 24px;
  border: 1.5px solid rgba(224, 177, 83, 0.68);
  border-radius: 4px 10px 10px 4px;
  padding: 6px;
}
.gold-frame-inner {
  width: 100%;
  height: 100%;
  border: 1px solid rgba(224, 177, 83, 0.34);
  border-radius: 2px 7px 7px 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 20px 16px 22px;
  text-align: center;
}

.cf-top {
  font-size: 9px;
  letter-spacing: 0.16em;
  color: rgba(242, 206, 128, 0.85);
}

.cf-head {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.cf-seal-spacer {
  flex: 1;
  min-height: 96px;
}
.cf-crest {
  position: relative;
  width: 88px;
  height: 88px;
  display: grid;
  place-items: center;
  margin-top: 2px;
}
.crest-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.cf-crest-logo {
  position: relative;
  z-index: 1;
  width: 58px;
  height: 58px;
  object-fit: contain;
  filter: drop-shadow(0 3px 8px rgba(14, 7, 3, 0.58));
  user-select: none;
  pointer-events: none;
}

.cf-titles {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: -6px;
}
.cf-main {
  margin: 0;
  font-size: 28px;
  letter-spacing: 0.1em;
  background: linear-gradient(180deg, #fff3cf 0%, #e6b85a 58%, #b9832a 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.cf-sub {
  margin: 0;
  font-size: 9.5px;
  letter-spacing: 0.22em;
  color: rgba(240, 208, 138, 0.78);
}

.cf-divider {
  width: 78%;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #e0b153;
  font-size: 10px;
}
.cf-divider span {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(224, 177, 83, 0.65), transparent);
}
.cf-divider i {
  font-style: normal;
}

.cf-motto {
  margin: 0;
  font-size: 11.5px;
  letter-spacing: 0.12em;
  color: rgba(248, 226, 176, 0.78);
}

/* 朱红金边丝带腰封 */
.belly-band {
  position: absolute;
  left: 0;
  right: 0;
  top: 68%;
  height: 34px;
  transform: translateY(-50%);
  display: flex;
  z-index: 4;
  pointer-events: none;
}
.band-half {
  flex: 1;
  height: 100%;
  background: linear-gradient(180deg, #a62619 0%, #c73c26 48%, #8f1d13 100%);
  border-top: 1.5px solid rgba(243, 206, 122, 0.8);
  border-bottom: 1.5px solid rgba(243, 206, 122, 0.8);
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
  will-change: transform, opacity;
}
.band-left {
  transform-origin: left center;
}
.band-right {
  transform-origin: right center;
}

/* 雕塑感朱红火漆印章 */
.wax-seal-wrap {
  position: absolute;
  left: 51%;
  top: 68%;
  width: 92px;
  height: 92px;
  z-index: 6;
  pointer-events: none;
}
.wax-seal-wrap.is-broken {
  opacity: 0;
  visibility: hidden;
}
.wax-aura {
  position: absolute;
  inset: -18px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 202, 88, 0.62) 0%, rgba(224, 92, 52, 0.28) 48%, transparent 74%);
}
.wax-svg {
  position: relative;
  width: 100%;
  height: 100%;
  display: block;
}

/* 封面背面：古典大理石纹鎏金环衬页 */
.cover-inside {
  transform: rotateY(180deg);
  background: linear-gradient(135deg, #f3e6cb 0%, #e7d4b0 55%, #d9c093 100%);
  box-shadow: inset -10px 0 22px rgba(59, 36, 24, 0.24);
  display: grid;
  place-items: center;
}
.endpaper-pattern {
  position: absolute;
  inset: 14px;
  border: 1px solid rgba(168, 126, 56, 0.42);
  border-radius: 8px;
  background-image:
    radial-gradient(circle at 24% 30%, rgba(212, 162, 72, 0.14) 0%, transparent 45%),
    radial-gradient(circle at 76% 72%, rgba(199, 69, 42, 0.09) 0%, transparent 48%);
}
.endpaper-plate {
  position: relative;
  padding: 16px 26px;
  border: 1.5px double rgba(140, 102, 48, 0.55);
  border-radius: 6px;
  background: rgba(255, 250, 238, 0.72);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: #5c4328;
}
.endpaper-plate span {
  font-size: 9px;
  letter-spacing: 0.2em;
  color: #a47939;
}
.endpaper-plate strong {
  font-size: 20px;
  color: #3a2717;
}

/* Canvas 2D 全屏特效画布 */
.fx-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 10;
}

/* 底部仪式感提示 */
.si-caption {
  position: fixed;
  left: 50%;
  bottom: 42px;
  transform: translateX(-50%);
  z-index: 12;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(34, 21, 14, 0.72);
  border: 1px solid rgba(224, 177, 83, 0.36);
  color: #f3ddb0;
  font-size: 11px;
  letter-spacing: 0.12em;
  white-space: nowrap;
}
.si-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #e8583e;
  box-shadow: 0 0 8px #ff8a5b;
}

.si-skip {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 15;
  pointer-events: auto;
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid rgba(240, 206, 134, 0.42);
  background: rgba(36, 22, 15, 0.72);
  color: #f4e2bc;
  font-size: 11px;
  font-weight: 700;
  transition: transform 0.2s ease, opacity 0.3s ease, background 0.2s ease;
}
.si-skip:hover {
  transform: translateY(-1.5px);
  background: rgba(54, 34, 22, 0.88);
}
.seal-intro.is-passing .si-skip {
  opacity: 0;
  pointer-events: none;
}

@media (max-width: 640px) {
  .cf-main {
    font-size: 24px;
  }
  .cf-crest {
    width: 78px;
    height: 78px;
  }
  .wax-seal-wrap {
    width: 82px;
    height: 82px;
  }
  .si-caption {
    bottom: 66px;
    font-size: 10px;
  }
}

.leather-stitch {
  position: absolute;
  inset: 11px 11px 11px 17px;
  border: 1px dashed rgba(240, 206, 134, 0.34);
  border-radius: 4px 12px 12px 4px;
  pointer-events: none;
  z-index: 2;
}
.brass-corner i {
  position: absolute;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #fff5d1, #c68e2d);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.55);
}
.bc-tl i { top: 4px; left: 4px; }
.bc-tr i { top: 4px; right: 4px; }
.bc-bl i { bottom: 4px; left: 4px; }
.bc-br i { bottom: 4px; right: 4px; }

.book-ribbon-tail {
  position: absolute;
  left: 34%;
  bottom: -44px;
  width: 18px;
  height: 46px;
  background: linear-gradient(180deg, #9f2014 0%, #cf3d28 65%, #a82417 100%);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.45);
  transform-origin: top center;
  animation: ribbonSway 2.4s ease-in-out infinite alternate;
}
@keyframes ribbonSway {
  from { transform: rotate(-2.5deg); }
  to { transform: rotate(3deg); }
}

.si-sun-bloom {
  position: fixed;
  inset: -10%;
  z-index: 9;
  pointer-events: none;
  background: radial-gradient(circle at 50% 50%, rgba(255, 246, 214, 0.92) 0%, rgba(255, 224, 152, 0.42) 44%, rgba(255, 208, 128, 0) 76%);
  will-change: opacity, transform;
}
</style>
