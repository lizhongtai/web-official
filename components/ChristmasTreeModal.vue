<template>
  <ClientOnly>
    <Teleport to="body">
      <div ref="rootRef">
        <div id="xmasModal" data-theme="gold" role="dialog" aria-modal="true" aria-label="2026 圣诞限定粒子圣诞树">
      <div id="xmasIntro" class="is-gone" aria-hidden="true">
        <canvas id="xmasIntroCanvas"></canvas>
      </div>

      <div class="xm-top">
        <div class="xm-top-grid">
          <div class="xm-brand">
            <span class="xm-logo">G课代表<span id="xmStar" style="color:var(--xm-ac);margin-left:4px">✦</span></span>
            <span id="xmBadge" class="xm-badge">2026 圣诞限定 · 金色许愿树</span>
          </div>
          <div class="xm-right">
            <span id="xmHud" class="xm-hud">TREE RISING · 0.00s</span>
            <NuxtLink to="/xmas" class="xm-act xm-card-link" @click="close">去写贺卡并邮件分享 ✦</NuxtLink>
            <button id="xmReplay" type="button" class="xm-act">↻ 重新升起</button>
            <button id="xmClose" type="button" class="xm-close">[ × 关闭 ]</button>
          </div>
        </div>
      </div>

      <div class="xm-body">
        <div id="xmStage">
          <canvas id="xmCanvas"></canvas>
          <div class="xm-tag">G课代表 · 2026 XMAS</div>
          <div id="xmBottomDecor" class="xm-bottom-decor" aria-hidden="true">
            <div class="xm-blessing-row">
              <span class="xm-blessing-line"></span>
              <span id="xmBlessingText" class="xm-blessing-text">愿冬日星河长明，所愿皆如期而至</span>
            </div>
            <div class="xm-countdown-pill">
              <i></i>
              <span id="xmCountdown">距 2026 圣诞节 · 00天 00:00:00</span>
            </div>
          </div>
        </div>

        <div class="xm-panel">
          <div class="xm-row">
            <label id="xmLbl" for="xmInput" class="xm-lbl">✦ 写下心愿</label>
            <div class="xm-in-wrap">
              <input
                id="xmInput"
                type="text"
                maxlength="20"
                autocomplete="off"
                placeholder="输入你的圣诞心愿（最多 20 字），按回车或点击发送…"
              />
              <span id="xmCnt">0/20</span>
            </div>
            <button id="xmSend" type="button" disabled>发送心愿 ↗</button>
          </div>
          <div class="xm-quick">
            <span class="xm-lbl" style="font-size:11px;opacity:.9">快捷许愿：</span>
            <button type="button" class="xm-chip" data-wish="桃李满园，岁岁平安">桃李满园，岁岁平安</button>
            <button type="button" class="xm-chip" data-wish="排课顺心，零冲突零遗漏">排课顺心，零冲突零遗漏</button>
            <button type="button" class="xm-chip" data-wish="学业进步，逢考必过">学业进步，逢考必过</button>
            <button type="button" class="xm-chip" data-wish="全家健康喜乐，顺遂无忧">全家健康喜乐，顺遂无忧</button>
            <button type="button" class="xm-chip" data-wish="所愿皆成真，圣诞快乐">所愿皆成真，圣诞快乐</button>
          </div>
        </div>
      </div>

      <div class="xm-foot">
        <span>提示：点击画面像素波换图（金色 ⇄ 冰霜） · 长按画布蓄满触发星云炸散与重组</span>
        <span>MIT (c) 2026 sadjjk (#1-220/#2-140/#2-141/#2-146) · Justin Finkelman (#1-270) · SimpleMkt (#2-143)</span>
      </div>
    </div>

    <div class="xm-toast" :class="{ 'is-show': !!toastMsg }">{{ toastMsg }}</div>
      </div>
    </Teleport>
  </ClientOnly>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { initXmasEngine } from '~/utils/xmasEngine.js'

const rootRef = ref<HTMLElement | null>(null)
const toastMsg = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null
let engine: { open: () => void; close: () => void; destroy: () => void } | null = null

function showToast(msg: string) {
  toastMsg.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastMsg.value = '' }, 2400)
}

function ensureEngine() {
  if (!engine && rootRef.value) {
    engine = initXmasEngine(rootRef.value, {
      onToast: showToast
    })
  }
  return engine
}

function open() {
  ensureEngine()?.open()
}

function close() {
  engine?.close()
}

defineExpose({ open, close })

onMounted(() => {
  nextTick(() => {
    ensureEngine()
  })
})

onBeforeUnmount(() => {
  if (toastTimer) clearTimeout(toastTimer)
  engine?.destroy()
  engine = null
})
</script>

<style>
/* 高帧率双模式 2026 圣诞限定粒子圣诞树模态框样式（原汁原味保留） */
#xmasModal {
  --xm-ac: #ffc450;
  --xm-soft: rgba(255, 196, 80, .15);
  --xm-bd: rgba(255, 196, 80, .48);
  --xm-glow: rgba(255, 196, 80, .2);
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: #07080f;
  color: #eae8e3;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow-y: auto;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: scale(.985);
  transition: opacity .26s ease, transform .32s cubic-bezier(.16, 1, .3, 1), visibility 0s .26s;
}

#xmasModal.is-open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: none;
  transition: opacity .26s ease, transform .32s cubic-bezier(.16, 1, .3, 1), visibility 0s;
}

#xmasModal[data-theme="frost"] {
  --xm-ac: #7fd8ff;
  --xm-soft: rgba(127, 216, 255, .15);
  --xm-bd: rgba(127, 216, 255, .5);
  --xm-glow: rgba(127, 216, 255, .22);
}

#xmasIntro {
  position: fixed;
  inset: 0;
  z-index: 3020;
  pointer-events: none;
  overflow: hidden;
  opacity: 1;
  visibility: visible;
  transition: opacity .45s cubic-bezier(.16, 1, .3, 1), visibility 0s;
}

#xmasIntro.is-gone {
  opacity: 0;
  visibility: hidden;
  transition: opacity .45s cubic-bezier(.16, 1, .3, 1), visibility 0s .45s;
}

#xmasIntroCanvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}

#xmasModal.pre-xmas-intro .xm-panel,
#xmasModal.pre-xmas-intro .xm-foot {
  opacity: 0;
  transform: translateY(14px);
  pointer-events: none;
}

.xm-top {
  position: sticky;
  top: 0;
  z-index: 3040;
  background: #090a12;
  border-bottom: 1px solid rgba(234, 232, 227, .12);
  padding: 12px 22px;
  flex-shrink: 0;
}

.xm-top-grid {
  max-width: 1180px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.xm-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.xm-logo {
  font-family: var(--sk-kai);
  font-weight: 700;
  font-size: 20px;
}

.xm-badge {
  font-family: var(--sk-mono);
  font-size: 10.5px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--xm-soft);
  border: 1px solid var(--xm-bd);
  color: var(--xm-ac);
  white-space: nowrap;
}

.xm-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.xm-hud {
  width: 220px;
  flex-shrink: 0;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
  font-family: var(--sk-mono);
  font-size: 11px;
  color: var(--xm-ac);
  background: #12131c;
  border: 1px solid rgba(234, 232, 227, .12);
  padding: 6px 10px;
  border-radius: 999px;
}

.xm-act,
.xm-close {
  font-family: var(--sk-mono);
  font-size: 11px;
  font-weight: 700;
  padding: 7px 12px;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
  transition: background .2s, color .2s, border-color .2s;
}

.xm-act {
  border: 1px solid var(--xm-bd);
  color: var(--xm-ac);
}

.xm-card-link {
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  background: var(--xm-soft);
}

.xm-card-link:hover {
  background: var(--xm-ac);
  color: #090a12;
}

.xm-act:hover {
  background: var(--xm-ac);
  color: #090a0d;
}

.xm-close {
  border: 1px solid rgba(234, 232, 227, .22);
  color: #eae8e3;
}

.xm-close:hover {
  border-color: #ff4a1c;
  color: #ff4a1c;
}

.xm-body {
  flex: 1;
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 16px 22px 18px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
}

#xmStage {
  position: relative;
  width: 100%;
  aspect-ratio: 539 / 208;
  min-height: 210px;
  max-height: 54vh;
  background: #050b18;
  border: 1px solid rgba(234, 232, 227, .12);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 0 56px var(--xm-glow);
  touch-action: none;
  user-select: none;
  cursor: pointer;
}

#xmCanvas {
  display: block;
  width: 100%;
  height: 100%;
}

.xm-tag {
  position: absolute;
  top: 10px;
  left: 12px;
  pointer-events: none;
  font-family: var(--sk-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .12em;
  color: var(--xm-ac);
  background: rgba(5, 11, 24, .75);
  border: 1px solid rgba(234, 232, 227, .12);
  padding: 3px 9px;
  border-radius: 999px;
}

.xm-bottom-decor {
  display: none;
  position: absolute;
  left: 24px;
  pointer-events: none;
  z-index: 3;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 10px;
  transition: opacity .55s cubic-bezier(.16, 1, .3, 1), transform .55s cubic-bezier(.16, 1, .3, 1);
}

#xmasModal.pre-xmas-intro .xm-bottom-decor {
  opacity: 0;
  transform: translateY(8px);
}

.xm-bottom-decor.is-visible {
  display: flex;
}

.xm-bottom-decor.is-dimmed {
  opacity: 0 !important;
}

.xm-bottom-decor.is-compact .xm-blessing-row {
  display: none;
}

.xm-blessing-row {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  max-width: 100%;
}

.xm-blessing-line {
  width: 16px;
  height: 1px;
  flex-shrink: 0;
  background: linear-gradient(90deg, transparent, var(--xm-bd));
}

.xm-blessing-text {
  font-family: var(--sk-kai);
  font-size: 13.5px;
  letter-spacing: .08em;
  color: rgba(246, 240, 224, .86);
  text-shadow: 0 1px 8px rgba(5, 11, 24, .85);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: opacity .45s ease;
}

.xm-blessing-text.is-fading {
  opacity: .12;
}

.xm-countdown-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--sk-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .03em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--xm-ac);
  background: rgba(7, 14, 30, .72);
  border: 1px solid var(--xm-bd);
  padding: 5px 14px;
  border-radius: 999px;
  box-shadow: 0 4px 18px rgba(0, 0, 0, .35), inset 0 1px 0 rgba(255, 255, 255, .06);
  backdrop-filter: blur(6px);
}

.xm-countdown-pill i {
  display: inline-block;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--xm-ac);
  box-shadow: 0 0 8px var(--xm-ac);
}

.xm-panel {
  background: #12131b;
  border: 1px solid rgba(234, 232, 227, .12);
  border-radius: 14px;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.xm-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.xm-lbl {
  font-family: var(--sk-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--xm-ac);
  white-space: nowrap;
}

.xm-in-wrap {
  flex: 1;
  min-width: 210px;
  display: flex;
  align-items: center;
  background: #090a10;
  border: 1px solid rgba(234, 232, 227, .14);
  border-radius: 10px;
  padding: 0 12px;
  transition: border-color .2s;
}

.xm-in-wrap:focus-within {
  border-color: var(--xm-ac);
}

#xmInput {
  flex: 1;
  background: transparent;
  border: 0;
  outline: 0;
  color: #eae8e3;
  font-family: var(--sk-sans);
  font-size: 14px;
  padding: 10px 0;
}

#xmInput::placeholder {
  color: rgba(234, 232, 227, .36);
}

#xmCnt {
  font-family: var(--sk-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: rgba(234, 232, 227, .5);
  margin-left: 8px;
}

#xmSend {
  background: var(--xm-ac);
  color: #090a0d;
  border: none;
  cursor: pointer;
  font-family: var(--sk-mono);
  font-size: 12px;
  font-weight: 700;
  padding: 10px 18px;
  border-radius: 10px;
  white-space: nowrap;
  transition: filter .2s, transform .2s;
}

#xmSend:hover:not(:disabled) {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

#xmSend:disabled {
  opacity: .38;
  cursor: not-allowed;
}

.xm-quick {
  padding-top: 11px;
  border-top: 1px solid rgba(234, 232, 227, .1);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.xm-chip {
  background: #090a10;
  color: rgba(234, 232, 227, .82);
  border: 1px solid rgba(234, 232, 227, .13);
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
  transition: border-color .2s, color .2s, background .2s;
}

.xm-chip:hover:not(:disabled) {
  border-color: var(--xm-ac);
  color: var(--xm-ac);
  background: var(--xm-soft);
}

.xm-chip:disabled {
  opacity: .35;
  cursor: not-allowed;
}

.xm-foot {
  border-top: 1px solid rgba(234, 232, 227, .1);
  padding: 10px 22px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  font-family: var(--sk-mono);
  font-size: 10px;
  color: rgba(234, 232, 227, .42);
}

.xm-toast {
  position: fixed;
  top: auto;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%) translateY(16px);
  z-index: 2000;
  padding: 8px 18px;
  border-radius: 999px;
  background: #1b1d28;
  border: 1px solid rgba(255, 196, 80, .45);
  color: #ffc450;
  font-size: 13px;
  font-weight: 700;
  opacity: 0;
  pointer-events: none;
  transition: opacity .25s ease, transform .3s cubic-bezier(.16, 1, .3, 1);
}

.xm-toast.is-show {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}
</style>
