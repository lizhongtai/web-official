<template>
  <div class="card-page">
    <!-- Top Bar -->
    <header class="card-top">
      <NuxtLink to="/" class="card-top-link">← G课代表</NuxtLink>
      <span class="card-badge">2026 圣诞贺卡</span>
      <NuxtLink to="/xmas" class="card-top-link card-top-cta">许愿树 ✦</NuxtLink>
    </header>

    <!-- Loading State -->
    <main v-if="pending" class="card-center-state">
      <div class="card-spinner" aria-hidden="true">✦</div>
      <p class="card-state-text">正在展开你的 2026 圣诞立体贺卡…</p>
    </main>

    <!-- 404 / Invalid Code Fallback -->
    <main v-else-if="error || !card" class="card-center-state">
      <div class="card-notfound-box">
        <div class="card-notfound-icon">❄</div>
        <h1 class="card-notfound-title">未找到这张圣诞贺卡</h1>
        <p class="card-notfound-desc">
          链接可能已失效或输入有误，你可以前往 2026 圣诞许愿树制作一张属于自己的立体贺卡。
        </p>
        <NuxtLink to="/xmas" class="card-primary-btn">我也做一张贺卡 →</NuxtLink>
      </div>
    </main>

    <!-- Valid Card Stage -->
    <main v-else class="card-main">
      <!-- Sender Attribution Pill -->
      <div class="card-sender-pill">
        <span class="card-sender-dot"></span>
        <span v-if="card.isAnonymous">来自 一位神秘朋友</span>
        <span v-else>
          来自 {{ card.senderName || '朋友' }}<template v-if="card.senderEmail"> ({{ card.senderEmail }})</template>
        </span>
      </div>

      <!-- Centered Flippable Polaroid Card -->
      <div class="card-stage">
        <ClientOnly>
          <XmasPolaroidCard
            ref="polaroidRef"
            :tree-index="card.treeIndex"
            :wish-text="card.wishText"
            :is-anonymous="card.isAnonymous"
            :sender-name="card.isAnonymous ? null : card.senderName"
            :sender-email="card.isAnonymous ? null : card.senderEmail"
            :show-hint="true"
            :max-card-height="430"
          />
          <template #fallback>
            <div class="card-ssr-placeholder">
              <span>✦ 轻触翻开 2026 圣诞立体贺卡</span>
            </div>
          </template>
        </ClientOnly>
      </div>

      <!-- Bottom Action Buttons -->
      <div class="card-actions">
        <button type="button" class="card-flip-btn" @click="flipCard">翻转贺卡 ✦</button>
        <NuxtLink to="/xmas" class="card-primary-btn">我也做一张贺卡 →</NuxtLink>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useXmasApi, type XmasCardDetail } from '~/composables/useXmasApi'

const route = useRoute()
const code = computed(() => String(route.params.code || '').trim())
const { fetchCard } = useXmasApi()

const { data: card, pending, error } = await useAsyncData<XmasCardDetail | null>(
  () => `xmas-card-${code.value}`,
  async () => {
    if (!code.value) return null
    return await fetchCard(code.value)
  },
  { watch: [code] }
)

useHead({
  meta: [{ name: 'theme-color', content: '#050B18' }],
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Alex+Brush&family=Dancing+Script:wght@600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Martian+Mono:wght@500;700&family=Noto+Sans+SC:wght@400;500;700;900&family=Noto+Serif+SC:wght@500;600;700&display=swap'
    }
  ]
})

useSeoMeta({
  title: () => {
    if (!card.value) return '2026 圣诞立体贺卡 ✦'
    return card.value.isAnonymous
      ? '你收到了一份神秘的 2026 圣诞贺卡 ✦'
      : `你收到了一份来自 ${card.value.senderName} 的 2026 圣诞贺卡 ✦`
  },
  ogTitle: () => {
    if (!card.value) return '2026 圣诞立体贺卡 ✦'
    return card.value.isAnonymous
      ? '你收到了一份神秘的 2026 圣诞贺卡 ✦'
      : `你收到了一份来自 ${card.value.senderName} 的 2026 圣诞贺卡 ✦`
  },
  description: '轻触翻开属于你的 2026 圣诞立体贺卡，查看暖心祝福。',
  ogDescription: '轻触翻开属于你的 2026 圣诞立体贺卡，查看暖心祝福。'
})

const polaroidRef = ref<{ flip: () => boolean } | null>(null)

function flipCard() {
  polaroidRef.value?.flip()
}
</script>

<style scoped>
.card-page {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
  background: radial-gradient(circle at 50% 34%, rgba(22, 44, 88, 0.92), #050b18 72%);
  color: #f4efe3;
  font-family: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;
  padding: max(12px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom));
}

.card-top {
  max-width: 620px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
}

.card-top-link {
  font-size: 12px;
  font-weight: 600;
  color: rgba(234, 232, 227, 0.78);
  text-decoration: none;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid rgba(234, 232, 227, 0.18);
  background: rgba(255, 255, 255, 0.04);
  white-space: nowrap;
}

.card-top-cta {
  color: #ffe299;
  border-color: rgba(255, 196, 80, 0.42);
  background: rgba(255, 196, 80, 0.12);
}

.card-badge {
  font-family: "Martian Mono", ui-monospace, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  color: #ffe299;
  background: rgba(255, 196, 80, 0.14);
  border: 1px solid rgba(255, 196, 80, 0.42);
  padding: 5px 12px;
  border-radius: 999px;
  white-space: nowrap;
}

.card-main {
  flex: 1;
  min-height: 0;
  max-width: 620px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  gap: 10px;
}

.card-sender-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(9, 16, 32, 0.78);
  border: 1px solid rgba(242, 208, 134, 0.32);
  color: #f8e3a8;
  font-size: 12.5px;
  font-weight: 500;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex-shrink: 0;
}

.card-sender-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ffc450;
  box-shadow: 0 0 10px #ffc450;
  flex-shrink: 0;
}

.card-stage {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-ssr-placeholder {
  padding: 28px 20px;
  border-radius: 16px;
  border: 1px dashed rgba(242, 208, 134, 0.35);
  color: rgba(255, 244, 214, 0.8);
  font-size: 13px;
}

.card-actions {
  width: 100%;
  max-width: 460px;
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 10px;
  flex-shrink: 0;
}

.card-flip-btn {
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid rgba(242, 208, 134, 0.36);
  background: rgba(255, 255, 255, 0.06);
  color: #fff3d2;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s, transform 0.15s;
}

.card-flip-btn:hover {
  background: rgba(255, 196, 80, 0.15);
}

.card-flip-btn:active {
  transform: scale(0.97);
}

.card-primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #ffd672, #f0a426);
  color: #0b0e16;
  font-size: 13.5px;
  font-weight: 800;
  text-decoration: none;
  transition: filter 0.2s, transform 0.15s;
}

.card-primary-btn:hover {
  filter: brightness(1.06);
}

.card-primary-btn:active {
  transform: scale(0.97);
}

.card-center-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  text-align: center;
  padding: 20px;
}

.card-spinner {
  font-size: 30px;
  color: #ffc450;
  animation: xm-spin 2.2s linear infinite;
}

@keyframes xm-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.card-state-text {
  font-size: 14px;
  color: rgba(255, 244, 214, 0.8);
}

.card-notfound-box {
  max-width: 380px;
  padding: 28px 22px;
  border-radius: 18px;
  background: rgba(10, 18, 36, 0.86);
  border: 1px solid rgba(242, 208, 134, 0.28);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.card-notfound-icon {
  font-size: 32px;
  color: #7fd8ff;
}

.card-notfound-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #fff3d2;
}

.card-notfound-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: rgba(234, 232, 227, 0.72);
}
</style>
