<template>
  <div class="xmas-page" :class="{ 'pre-gift': preGift }" :data-theme="treeMode">
    <!-- Opening Cursive + Alpine Village + Santa Sleigh + 2-Bone IK Rainbow Star Toss -->
    <div v-if="!introGone" ref="giftIntroRef" class="xm-gift-intro" aria-label="2026 圣诞开场动画">
      <canvas ref="giftCanvasRef" class="xm-gift-canvas"></canvas>
    </div>

    <main class="xm-app">
      <header class="xm-top">
        <div class="xm-top-in">
          <div class="xm-brand">
            <NuxtLink to="/" class="xm-back-link">← 返回官网</NuxtLink>
            <span class="xm-logo">XMAS<span class="xm-star">{{ treeMode === 'frost' ? '❄' : '✦' }}</span></span>
            <span class="xm-badge">{{ treeMode === 'frost' ? '2026 冰霜松针树' : '2026 金色许愿树' }}</span>
          </div>
          <div class="xm-acts">
            <span class="xm-hud">{{ hudText }}</span>
            <button type="button" class="xm-btn" @click="handleSwitchMode">
              {{ treeMode === 'frost' ? '✦ 金色树' : '❄ 切换树型' }}
            </button>
            <button type="button" class="xm-btn" @click="handleReplay">↻ 重升</button>
          </div>
        </div>
      </header>

      <section class="xm-main">
        <div ref="stageRef" class="xm-stage">
          <canvas ref="canvasRef" class="xm-canvas"></canvas>
          <!-- Cinematic Christmas Atmosphere: Aurora, Floor Reflection, f/1.4 Bokeh, Snowfall & Gold-Foil Title -->
          <div class="xm-sky-decor" aria-hidden="true">
            <!-- 1. Soft breathing top aurora curtain -->
            <div class="xm-aurora"></div>

            <!-- 2. Soft floor reflection glow under the tree -->
            <div class="xm-tree-reflection"></div>

            <!-- 3. f/1.4 depth-of-field bokeh light orbs -->
            <div class="xm-bokeh-layer">
              <span class="xm-bokeh xm-bk-1"></span>
              <span class="xm-bokeh xm-bk-2"></span>
              <span class="xm-bokeh xm-bk-3"></span>
              <span class="xm-bokeh xm-bk-4"></span>
              <span class="xm-bokeh xm-bk-5"></span>
              <span class="xm-bokeh xm-bk-6"></span>
              <span class="xm-bokeh xm-bk-7"></span>
              <span class="xm-bokeh xm-bk-8"></span>
            </div>

            <!-- 4. Gentle drifting snow dust -->
            <div class="xm-snow-layer">
              <span class="xm-flake xm-flk-1"></span>
              <span class="xm-flake xm-flk-2"></span>
              <span class="xm-flake xm-flk-3"></span>
              <span class="xm-flake xm-flk-4"></span>
              <span class="xm-flake xm-flk-5"></span>
              <span class="xm-flake xm-flk-6"></span>
              <span class="xm-flake xm-flk-7"></span>
              <span class="xm-flake xm-flk-8"></span>
              <span class="xm-flake xm-flk-9"></span>
              <span class="xm-flake xm-flk-10"></span>
            </div>

            <!-- 5. Luxury Gold-Foil Shimmer Editorial Title -->
            <div class="xm-sky-crest">
              <div class="xm-sky-eyebrow">
                <span class="xm-sky-dot"></span>
                <span>2026 · WINTER EDITION</span>
                <span class="xm-sky-dot"></span>
              </div>
              <div class="xm-sky-script">Merry Christmas</div>
              <div class="xm-sky-wish">星河长明 · 愿此刻所念皆如愿</div>
            </div>
          </div>
          <div class="xm-tag">2026 MERRY XMAS</div>
          <div class="xm-count-pill"><i></i><span>已许愿 {{ wishCount }} 次</span></div>
          <div class="xm-stage-hint">轻点画面像素波换树 · 长按蓄力触发星云绽放</div>
        </div>

        <div class="xm-panel">
          <div class="xm-row">
            <label for="xmWishInput" class="xm-lbl xm-lbl-main">{{ treeMode === 'frost' ? '❄ 写下心愿' : '✦ 写下心愿' }}</label>
            <div class="xm-in-wrap">
              <input
                id="xmWishInput"
                ref="inputRef"
                v-model="wishInput"
                type="text"
                maxlength="20"
                enterkeyhint="send"
                autocomplete="off"
                placeholder="写下圣诞祝福或心愿…"
                @input="clampWishInput"
                @keydown.enter.prevent="onEnterKey"
              />
              <span class="xm-cnt">{{ wishCharCount }}/20</span>
            </div>
            <button
              type="button"
              class="xm-send-btn"
              :disabled="isLocked || !wishInput.trim()"
              @click="handleLaunchWish(wishInput)"
            >
              许愿 ↗
            </button>
            <button type="button" class="xm-share-btn" @click="openShareModal">分享 ✦</button>
          </div>

          <div class="xm-quick" aria-label="快捷许愿">
            <span class="xm-lbl xm-quick-lbl">快捷：</span>
            <button
              v-for="chip in quickWishes"
              :key="chip"
              type="button"
              class="xm-chip"
              :disabled="isLocked"
              @click="handleLaunchWish(chip)"
            >
              {{ chip }}
            </button>
          </div>
        </div>
      </section>
    </main>

    <!-- Luxury Share Modal with Live Flippable Polaroid Preview -->
    <XmasShareModal
      :open="shareOpen"
      :wish-text="shareWishText"
      :tree-index="shareTreeIndex"
      @update:tree-index="shareTreeIndex = $event"
      @close="shareOpen = false"
      @toast="showToast"
    />

    <div class="xm-toast" :class="{ on: Boolean(toastMsg) }" role="status" aria-live="polite">
      {{ toastMsg }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { mountWishTreeEngine } from '~/utils/xmas/treeEngine.js'
import { PAPER_CATALOG } from '~/utils/xmas/polaroidRenderer.js'

useHead({
  title: '2026 圣诞许愿树 · 写下你的圣诞心愿 ✦',
  meta: [
    { name: 'theme-color', content: '#050B18' },
    { name: 'description', content: '2026 圣诞许愿树与立体拍立得贺卡：写下心愿点亮双模式 3D 圣诞树，寄出可翻转的专属圣诞贺卡。' }
  ],
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Alex+Brush&family=Archivo:wght@700;900&family=Dancing+Script:wght@600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Martian+Mono:wght@500;700&family=Noto+Sans+SC:wght@400;500;700;900&family=Noto+Serif+SC:wght@500;600;700&display=swap'
    }
  ]
})

const quickWishes = [
  '万事胜意，岁岁平安',
  '所愿皆成真，圣诞快乐',
  '全家健康喜乐，顺遂无忧',
  '暴富自由，平安喜乐',
  '学业进步，逢考必过',
  '代码零Bug，项目顺利上线'
]

const giftIntroRef = ref<HTMLElement | null>(null)
const giftCanvasRef = ref<HTMLCanvasElement | null>(null)
const stageRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)

const preGift = ref(true)
const introGone = ref(false)
const treeMode = ref<'gold' | 'frost'>('gold')
const hudText = ref('TREE RISING · 0.00s')
const wishCount = ref(0)
const isLocked = ref(false)
const wishInput = ref('')
const lastLaunchedWish = ref('')

const shareOpen = ref(false)
const shareTreeIndex = ref(0)

const toastMsg = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null
let introCleanupTimer: ReturnType<typeof setTimeout> | null = null
let engine: ReturnType<typeof mountWishTreeEngine> | null = null

const wishCharCount = computed(() => Array.from(wishInput.value).length)
const shareWishText = computed(() => wishInput.value.trim() || lastLaunchedWish.value || '圣诞快乐，愿你岁岁常欢愉，万事胜意')

function showToast(msg: string) {
  toastMsg.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMsg.value = ''
  }, 2400)
}

function clampWishInput() {
  const chars = Array.from(wishInput.value)
  if (chars.length > 20) {
    wishInput.value = chars.slice(0, 20).join('')
  }
}

function handleLaunchWish(raw: string) {
  const text = Array.from((raw || '').trim()).slice(0, 20).join('')
  if (!text || !engine) return
  if (engine.setWish(text)) {
    lastLaunchedWish.value = text
    wishInput.value = ''
    inputRef.value?.blur()
  }
}

function onEnterKey(e: KeyboardEvent) {
  if (e.isComposing) return
  handleLaunchWish(wishInput.value)
}

function handleSwitchMode() {
  engine?.switchMode()
}

function handleReplay() {
  engine?.replay()
}

function openShareModal() {
  shareTreeIndex.value = Math.floor(Math.random() * PAPER_CATALOG.length)
  shareOpen.value = true
}

onMounted(() => {
  if (!canvasRef.value) return
  engine = mountWishTreeEngine(canvasRef.value, {
    stageEl: stageRef.value || undefined,
    giftCanvas: giftCanvasRef.value || undefined,
    giftIntroEl: giftIntroRef.value || undefined,
    onIntroPhaseChange: (isPre: boolean) => {
      preGift.value = isPre
    },
    onIntroDone: () => {
      preGift.value = false
      if (introCleanupTimer) clearTimeout(introCleanupTimer)
      introCleanupTimer = setTimeout(() => {
        introGone.value = true
      }, 500)
    },
    onThemeChange: (mode: 'gold' | 'frost') => {
      treeMode.value = mode
    },
    onHudChange: (hud: string) => {
      hudText.value = hud
    },
    onWishCountChange: (count: number) => {
      wishCount.value = count
    },
    onLockChange: (locked: boolean) => {
      isLocked.value = locked
    },
    onToast: showToast,
    onFocusInput: () => {
      inputRef.value?.focus()
    }
  })
})

onBeforeUnmount(() => {
  if (toastTimer) clearTimeout(toastTimer)
  if (introCleanupTimer) clearTimeout(introCleanupTimer)
  engine?.destroy()
  engine = null
})
</script>

<style scoped>
.xmas-page {
  --xm-ac: #ffc450;
  --xm-soft: rgba(255, 196, 80, 0.15);
  --xm-bd: rgba(255, 196, 80, 0.48);
  --xm-glow: rgba(255, 196, 80, 0.22);
  --disp: "Archivo", "Noto Sans SC", sans-serif;
  --cn: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif;
  --mono: "Martian Mono", ui-monospace, Consolas, monospace;
  --e-out: cubic-bezier(0.16, 1, 0.3, 1);
  --e-spring: cubic-bezier(0.34, 1.56, 0.64, 1);

  position: fixed;
  inset: 0;
  z-index: 50;
  width: 100%;
  height: 100%;
  height: 100dvh;
  overflow: hidden;
  background: #050b18;
  color: #eae8e3;
  font-family: var(--cn);
  -webkit-font-smoothing: antialiased;
  overscroll-behavior: none;
}

.xmas-page[data-theme="frost"] {
  --xm-ac: #7fd8ff;
  --xm-soft: rgba(127, 216, 255, 0.15);
  --xm-bd: rgba(127, 216, 255, 0.52);
  --xm-glow: rgba(127, 216, 255, 0.24);
}

.xm-gift-intro {
  position: fixed;
  inset: 0;
  z-index: 2000;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  transition: opacity 0.45s var(--e-out), visibility 0s 0.45s;
}

.xm-gift-intro.is-gone {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}

.xm-gift-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}

.xm-app {
  position: relative;
  width: 100%;
  height: 100%;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: radial-gradient(circle at 50% 28%, rgba(22, 40, 78, 0.36), #050b18 72%);
}

.xmas-page.pre-gift .xm-top,
.xmas-page.pre-gift .xm-panel,
.xmas-page.pre-gift .xm-sky-decor {
  opacity: 0;
  transform: translateY(14px);
}

.xm-top,
.xm-panel {
  transition: opacity 0.7s var(--e-out), transform 0.7s var(--e-out);
}

.xm-top {
  flex-shrink: 0;
  z-index: 10;
  padding: max(10px, env(safe-area-inset-top)) 14px 10px;
  background: rgba(7, 10, 20, 0.86);
  border-bottom: 1px solid rgba(234, 232, 227, 0.1);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.xm-top-in {
  max-width: 1080px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.xm-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.xm-back-link {
  font-size: 11.5px;
  font-weight: 600;
  color: rgba(234, 232, 227, 0.72);
  text-decoration: none;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid rgba(234, 232, 227, 0.16);
  background: rgba(255, 255, 255, 0.03);
  white-space: nowrap;
  transition: color 0.2s, border-color 0.2s, background 0.2s;
}

.xm-back-link:hover {
  color: var(--xm-ac);
  border-color: var(--xm-bd);
  background: var(--xm-soft);
}

.xm-logo {
  font-family: var(--disp);
  font-weight: 900;
  font-size: 18px;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.xm-star {
  color: var(--xm-ac);
  margin-left: 3px;
}

.xm-badge {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--xm-soft);
  border: 1px solid var(--xm-bd);
  color: var(--xm-ac);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.xm-acts {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.xm-hud {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 176px;
  text-align: center;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  font-family: var(--mono);
  font-size: 10.5px;
  color: var(--xm-ac);
  background: #101422;
  border: 1px solid rgba(234, 232, 227, 0.12);
  padding: 5px 10px;
  border-radius: 999px;
}

.xm-btn {
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  padding: 6px 11px;
  border-radius: 999px;
  border: 1px solid var(--xm-bd);
  color: var(--xm-ac);
  background: rgba(255, 255, 255, 0.02);
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, transform 0.18s var(--e-spring);
}

.xm-btn:active {
  transform: scale(0.95);
}

.xm-btn:hover {
  background: var(--xm-ac);
  color: #090a0d;
}

.xm-main {
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 10px 14px max(10px, env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.xm-stage {
  position: relative;
  flex: 1;
  min-height: 220px;
  width: 100%;
  background: #050b18;
  border: 1px solid rgba(234, 232, 227, 0.14);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 0 48px var(--xm-glow);
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  cursor: pointer;
}

.xm-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.xm-sky-decor {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  overflow: hidden;
  color: var(--xm-ac);
  transition: opacity 0.85s var(--e-out), color 0.45s ease;
}

/* 1. 顶部流动极光幕（暖金 / 冰蓝双主题） */
.xm-aurora {
  position: absolute;
  top: -28%;
  left: -10%;
  right: -10%;
  height: 58%;
  background:
    radial-gradient(52% 85% at 24% 25%, rgba(255, 198, 92, 0.16) 0%, rgba(255, 174, 70, 0.05) 48%, transparent 78%),
    radial-gradient(46% 90% at 76% 18%, rgba(255, 214, 130, 0.14) 0%, rgba(196, 128, 62, 0.04) 52%, transparent 80%);
  filter: blur(22px);
  animation: xmAuroraDrift 11s ease-in-out infinite alternate;
}

.xmas-page[data-theme="frost"] .xm-aurora {
  background:
    radial-gradient(52% 85% at 24% 25%, rgba(124, 214, 255, 0.18) 0%, rgba(68, 152, 232, 0.06) 48%, transparent 78%),
    radial-gradient(46% 90% at 76% 18%, rgba(182, 238, 255, 0.16) 0%, rgba(86, 170, 228, 0.05) 52%, transparent 80%);
}

@keyframes xmAuroraDrift {
  0% { transform: translate3d(-2%, 0, 0) scale(1); opacity: 0.78; }
  50% { transform: translate3d(2%, 3%, 0) scale(1.04); opacity: 1; }
  100% { transform: translate3d(-1%, -2%, 0) scale(0.98); opacity: 0.84; }
}

/* 2. 圣诞树底座柔光雪面倒影 */
.xm-tree-reflection {
  position: absolute;
  bottom: -14px;
  left: 50%;
  width: 58%;
  height: 54px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(255, 206, 108, 0.24) 0%, rgba(255, 186, 82, 0.08) 46%, transparent 74%);
  filter: blur(12px);
  animation: xmFloorPulse 6s ease-in-out infinite;
}

.xmas-page[data-theme="frost"] .xm-tree-reflection {
  background: radial-gradient(ellipse at center, rgba(146, 224, 255, 0.24) 0%, rgba(92, 184, 240, 0.09) 46%, transparent 74%);
}

@keyframes xmFloorPulse {
  0%, 100% { opacity: 0.72; transform: translateX(-50%) scaleX(0.96); }
  50% { opacity: 1; transform: translateX(-50%) scaleX(1.05); }
}

/* 3. f/1.4 电影级景深散景光斑 */
.xm-bokeh-layer,
.xm-snow-layer {
  position: absolute;
  inset: 0;
}

.xm-bokeh {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle at 38% 36%, rgba(255, 250, 232, 0.85) 0%, rgba(255, 208, 108, 0.42) 38%, rgba(255, 182, 74, 0.08) 72%, transparent 100%);
  mix-blend-mode: screen;
  animation: xmBokehFloat 7.5s ease-in-out infinite;
}

.xmas-page[data-theme="frost"] .xm-bokeh {
  background: radial-gradient(circle at 38% 36%, rgba(242, 252, 255, 0.88) 0%, rgba(138, 220, 255, 0.44) 38%, rgba(84, 174, 240, 0.08) 72%, transparent 100%);
}

.xm-bk-1 { top: 14%; left: 10%; width: 34px; height: 34px; filter: blur(6px); opacity: 0.42; animation-duration: 9s; }
.xm-bk-2 { top: 10%; left: 46%; width: 18px; height: 18px; filter: blur(2.5px); opacity: 0.52; animation-duration: 6.8s; animation-delay: 1.2s; }
.xm-bk-3 { top: 18%; right: 10%; width: 42px; height: 42px; filter: blur(9px); opacity: 0.38; animation-duration: 10.5s; animation-delay: 0.6s; }
.xm-bk-4 { top: 38%; right: 5%; width: 14px; height: 14px; filter: blur(1.5px); opacity: 0.58; animation-duration: 6.2s; animation-delay: 2.4s; }
.xm-bk-5 { bottom: 26%; right: 12%; width: 28px; height: 28px; filter: blur(5px); opacity: 0.36; animation-duration: 8.6s; animation-delay: 1.8s; }
.xm-bk-6 { top: 56%; left: 48%; width: 22px; height: 22px; filter: blur(4px); opacity: 0.34; animation-duration: 7.8s; animation-delay: 3.1s; }
.xm-bk-7 { bottom: 18%; left: 6%; width: 26px; height: 26px; filter: blur(6px); opacity: 0.32; animation-duration: 9.4s; animation-delay: 0.9s; }
.xm-bk-8 { top: 26%; right: 24%; width: 12px; height: 12px; filter: blur(1.2px); opacity: 0.62; animation-duration: 5.8s; animation-delay: 2.1s; }

@keyframes xmBokehFloat {
  0%, 100% { transform: translate3d(0, 0, 0) scale(0.92); opacity: 0.28; }
  50% { transform: translate3d(5px, -10px, 0) scale(1.12); opacity: 0.62; }
}

/* 4. 轻盈飘落景深细雪 */
.xm-flake {
  position: absolute;
  top: -10px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 253, 245, 0.95) 0%, rgba(255, 242, 210, 0.35) 55%, transparent 100%);
  animation: xmSnowFall linear infinite;
}

.xmas-page[data-theme="frost"] .xm-flake {
  background: radial-gradient(circle, rgba(246, 253, 255, 0.98) 0%, rgba(176, 232, 255, 0.42) 55%, transparent 100%);
}

.xm-flk-1  { left: 8%;  width: 4px; height: 4px; opacity: 0.72; animation-duration: 11s; animation-delay: -2s; }
.xm-flk-2  { left: 19%; width: 6px; height: 6px; filter: blur(1px); opacity: 0.48; animation-duration: 15s; animation-delay: -7s; }
.xm-flk-3  { left: 31%; width: 3.5px; height: 3.5px; opacity: 0.78; animation-duration: 9.5s; animation-delay: -4s; }
.xm-flk-4  { left: 44%; width: 5px; height: 5px; filter: blur(0.6px); opacity: 0.6; animation-duration: 13s; animation-delay: -1s; }
.xm-flk-5  { left: 56%; width: 3px; height: 3px; opacity: 0.75; animation-duration: 10.5s; animation-delay: -6s; }
.xm-flk-6  { left: 66%; width: 6.5px; height: 6.5px; filter: blur(1.4px); opacity: 0.42; animation-duration: 16s; animation-delay: -9s; }
.xm-flk-7  { left: 76%; width: 3.5px; height: 3.5px; opacity: 0.76; animation-duration: 10s; animation-delay: -3s; }
.xm-flk-8  { left: 84%; width: 5px; height: 5px; filter: blur(0.8px); opacity: 0.56; animation-duration: 12.5s; animation-delay: -8s; }
.xm-flk-9  { left: 91%; width: 4px; height: 4px; opacity: 0.7; animation-duration: 11.5s; animation-delay: -5s; }
.xm-flk-10 { left: 96%; width: 3px; height: 3px; opacity: 0.65; animation-duration: 14s; animation-delay: -11s; }

@keyframes xmSnowFall {
  0% { transform: translate3d(0, 0, 0); opacity: 0; }
  12% { opacity: 0.78; }
  88% { opacity: 0.65; }
  100% { transform: translate3d(-24px, 420px, 0); opacity: 0; }
}

/* 5. 高定流动金箔 / 冰晶圣诞刊头（精准留在左侧上方安全区，远离底部许愿条） */
.xm-sky-crest {
  position: absolute;
  top: 50px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  user-select: none;
}

.xm-sky-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--mono);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.30em;
  color: rgba(255, 224, 154, 0.78);
}

.xmas-page[data-theme="frost"] .xm-sky-eyebrow {
  color: rgba(188, 236, 255, 0.82);
}

.xm-sky-dot {
  width: 3.5px;
  height: 3.5px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 8px currentColor;
}

.xm-sky-script {
  font-family: "Alex Brush", "Dancing Script", Georgia, serif;
  font-size: 38px;
  line-height: 1.08;
  padding: 2px 6px;
  background: linear-gradient(
    110deg,
    #d4a24c 0%,
    #fff4d2 26%,
    #f6c968 48%,
    #fffaf0 66%,
    #d4a24c 100%
  );
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 2px 14px rgba(255, 196, 80, 0.32));
  animation: xmFoilShimmer 6.5s ease-in-out infinite;
}

.xmas-page[data-theme="frost"] .xm-sky-script {
  background: linear-gradient(
    110deg,
    #78c8f5 0%,
    #f2fbff 28%,
    #a8e2ff 52%,
    #ffffff 70%,
    #78c8f5 100%
  );
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  filter: drop-shadow(0 2px 14px rgba(130, 214, 255, 0.36));
}

@keyframes xmFoilShimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.xm-sky-wish {
  font-family: var(--cn);
  font-size: 11px;
  letter-spacing: 0.24em;
  color: rgba(238, 234, 224, 0.58);
  text-shadow: 0 1px 6px rgba(5, 11, 24, 0.8);
}

.xm-twinkle {
  transform-box: fill-box;
  transform-origin: center;
  animation: xmSkyTwinkle 3.4s ease-in-out infinite;
}

.xm-tw1 { animation-delay: 0s; }
.xm-tw2 { animation-delay: 0.85s; }
.xm-tw3 { animation-delay: 1.7s; }
.xm-tw4 { animation-delay: 2.55s; }

@keyframes xmSkyTwinkle {
  0%, 100% { opacity: 0.48; transform: scale(0.92); }
  50% { opacity: 1; transform: scale(1.08); }
}

.xm-tag {
  position: absolute;
  top: 10px;
  left: 12px;
  z-index: 5;
  pointer-events: none;
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--xm-ac);
  background: rgba(5, 11, 24, 0.72);
  border: 1px solid rgba(234, 232, 227, 0.14);
  padding: 3px 9px;
  border-radius: 999px;
}

.xm-count-pill {
  position: absolute;
  top: 10px;
  right: 12px;
  z-index: 5;
  pointer-events: none;
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  color: #eae8e3;
  background: rgba(5, 11, 24, 0.72);
  border: 1px solid rgba(234, 232, 227, 0.14);
  padding: 3px 9px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.xm-count-pill i {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--xm-ac);
  box-shadow: 0 0 8px var(--xm-ac);
}

.xm-stage-hint {
  position: absolute;
  left: 50%;
  bottom: 3px;
  z-index: 5;
  transform: translateX(-50%);
  pointer-events: none;
  font-family: var(--mono);
  font-size: 9px;
  color: rgba(234, 232, 227, 0.58);
  background: rgba(5, 11, 24, 0.56);
  padding: 2px 10px;
  border-radius: 999px;
  white-space: nowrap;
}

.xm-panel {
  flex-shrink: 0;
  background: rgba(16, 19, 31, 0.92);
  border: 1px solid rgba(234, 232, 227, 0.13);
  border-radius: 16px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.xm-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.xm-lbl {
  font-family: var(--mono);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--xm-ac);
  white-space: nowrap;
}

.xm-quick-lbl {
  font-size: 10.5px;
  opacity: 0.9;
}

.xm-in-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  background: #090c16;
  border: 1px solid rgba(234, 232, 227, 0.16);
  border-radius: 12px;
  padding: 0 12px;
  transition: border-color 0.2s;
}

.xm-in-wrap:focus-within {
  border-color: var(--xm-ac);
}

.xm-in-wrap input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: 0;
  outline: 0;
  color: #eae8e3;
  font-family: var(--cn);
  font-size: 16px;
  padding: 10px 0;
}

.xm-in-wrap input::placeholder {
  color: rgba(234, 232, 227, 0.38);
  font-size: 13.5px;
}

.xm-cnt {
  font-family: var(--mono);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  color: rgba(234, 232, 227, 0.48);
  margin-left: 6px;
  flex-shrink: 0;
}

.xm-send-btn {
  background: var(--xm-ac);
  color: #090a0d;
  border: 0;
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 800;
  padding: 11px 16px;
  border-radius: 12px;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: filter 0.2s, transform 0.18s var(--e-spring);
}

.xm-send-btn:active:not(:disabled) {
  transform: scale(0.96);
}

.xm-send-btn:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.xm-share-btn {
  background: rgba(255, 196, 80, 0.14);
  color: var(--xm-ac);
  border: 1px solid var(--xm-bd);
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 700;
  padding: 10px 13px;
  border-radius: 10px;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, transform 0.18s var(--e-spring);
}

.xm-share-btn:active {
  transform: scale(0.95);
}

.xm-share-btn:hover {
  background: var(--xm-ac);
  color: #090a0d;
}

.xm-quick {
  display: flex;
  align-items: center;
  gap: 7px;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  padding-top: 9px;
  border-top: 1px solid rgba(234, 232, 227, 0.09);
}

.xm-quick::-webkit-scrollbar {
  display: none;
}

.xm-chip {
  flex-shrink: 0;
  background: #090c16;
  color: rgba(234, 232, 227, 0.86);
  border: 1px solid rgba(234, 232, 227, 0.14);
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s, background 0.2s, transform 0.15s;
}

.xm-chip:hover:not(:disabled),
.xm-chip:active:not(:disabled) {
  border-color: var(--xm-ac);
  color: var(--xm-ac);
  background: var(--xm-soft);
}

.xm-chip:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.xm-toast {
  position: fixed;
  left: 50%;
  top: max(64px, calc(env(safe-area-inset-top) + 54px));
  z-index: 4000;
  transform: translate(-50%, -12px);
  opacity: 0;
  pointer-events: none;
  background: var(--xm-ac);
  color: #090a0d;
  padding: 8px 16px;
  border-radius: 999px;
  font-family: var(--cn);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
  transition: opacity 0.26s ease, transform 0.32s var(--e-out);
}

.xm-toast.on {
  opacity: 1;
  transform: translate(-50%, 0);
}

@media (max-width: 680px) {
  .xm-hud,
  .xm-lbl-main,
  .xm-logo {
    display: none;
  }

  .xm-badge {
    font-size: 9.5px;
    padding: 3px 8px;
  }

  .xm-btn {
    font-size: 10px;
    padding: 5px 9px;
  }

  .xm-main {
    padding: 8px 10px max(10px, env(safe-area-inset-bottom));
    gap: 8px;
  }

  .xm-panel {
    padding: 10px 11px;
    border-radius: 14px;
    gap: 8px;
  }

  .xm-send-btn,
  .xm-share-btn {
    padding: 9px 10px;
    font-size: 11px;
  }

  .xm-stage-hint {
    font-size: 9px;
  }
}

@media (min-width: 681px) {
  .xm-tree-reflection {
    left: 72.5%;
    width: 34%;
  }

  .xm-sky-crest {
    top: 39%;
    left: 28%;
    transform: translate(-50%, -50%);
  }

  .xm-sky-script {
    font-size: clamp(28px, 3.4vw, 40px);
  }

  .xm-main {
    padding: 14px 22px 18px;
    gap: 14px;
    justify-content: center;
  }

  .xm-stage {
    flex: 0 1 auto;
    aspect-ratio: 539 / 208;
    max-height: 58dvh;
  }

  .xm-quick {
    flex-wrap: wrap;
    overflow-x: visible;
  }
}

@media (prefers-reduced-motion: reduce) {
  .xm-gift-intro {
    display: none !important;
  }

  .xm-twinkle {
    animation: none;
    opacity: 0.85;
  }
}
</style>
