<template>
  <Teleport to="body">
    <Transition name="xm-modal-fade">
      <div
        v-if="open"
        class="xm-share-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="分享 2026 圣诞立体贺卡"
        @click.self="closeModal"
      >
        <div class="xm-share-sheet">
          <!-- Header -->
          <div class="xm-share-head">
            <div class="xm-share-head-left">
              <span class="xm-share-badge">2026 圣诞贺卡</span>
              <span class="xm-share-sub">NO.{{ String(localTreeIndex + 1).padStart(2, '0') }} / 24</span>
            </div>
            <button type="button" class="xm-share-close" @click="closeModal">× 关闭</button>
          </div>

          <!-- Body: Two-column on desktop, stacked on mobile -->
          <div class="xm-share-body">
            <!-- Left: Live Flippable Polaroid Preview -->
            <div class="xm-share-preview">
              <div class="xm-preview-stage">
                <ClientOnly>
                  <XmasPolaroidCard
                    ref="cardRef"
                    :tree-index="localTreeIndex"
                    :wish-text="effectiveWish"
                    :is-anonymous="previewSender ? previewSender.isAnonymous : undefined"
                    :sender-name="previewSender ? previewSender.senderName : null"
                    :sender-email="previewSender ? previewSender.senderEmail : null"
                    :show-hint="true"
                    :max-card-height="360"
                  />
                </ClientOnly>
              </div>
              <div class="xm-preview-tools">
                <button type="button" class="xm-tool-btn" @click="flipPreview">↻ 翻转贺卡</button>
                <button type="button" class="xm-tool-btn" @click="shuffleTree">🎲 换一棵树</button>
              </div>
            </div>

            <!-- Right: Auth / Send / Success Flow -->
            <div class="xm-share-form-col">
              <!-- STEP C: Sent Success -->
              <div v-if="sentResult" class="xm-step-card xm-success-box">
                <div class="xm-success-icon">✦</div>
                <h3 class="xm-step-title">贺卡邮件已寄出</h3>
                <p class="xm-step-desc">
                  贺卡邮件已发往 <strong>{{ sentRecipientEmail }}</strong>
                  <span v-if="sentResult.isAnonymous">（已开启匿名发送）</span>
                </p>

                <div class="xm-link-box">
                  <span class="xm-link-label">直达贺卡链接</span>
                  <div class="xm-link-val">{{ finalShareUrl }}</div>
                </div>

                <div class="xm-success-actions">
                  <button type="button" class="xm-primary-btn" @click="copyShareLink">
                    {{ copied ? '✓ 已复制链接' : '🔗 复制链接' }}
                  </button>
                  <button type="button" class="xm-ghost-btn" @click="closeModal">
                    ← 返回首页
                  </button>
                </div>

                <button type="button" class="xm-text-link" @click="resetToSendAnother">
                  再寄给另一位朋友
                </button>
              </div>

              <!-- STEP A: Register / Login (when not logged in) -->
              <form v-else-if="!isLoggedIn" class="xm-step-card" @submit.prevent="handleAuthSubmit">
                <h3 class="xm-step-title">验证邮箱，寄出立体贺卡</h3>
                <p class="xm-step-desc">首次使用将自动注册账号，验证后可随时寄送圣诞贺卡。</p>

                <label class="xm-field">
                  <span>你的邮箱</span>
                  <input
                    v-model.trim="authForm.email"
                    type="email"
                    required
                    autocomplete="email"
                    placeholder="name@example.com"
                  />
                </label>

                <label class="xm-field">
                  <span>你的昵称 / 姓名（1–20 字）</span>
                  <input
                    v-model.trim="authForm.name"
                    type="text"
                    required
                    minlength="1"
                    maxlength="20"
                    placeholder="对方将在贺卡背面看到你的署名"
                  />
                </label>

                <div class="xm-field">
                  <span>6 位邮箱验证码</span>
                  <div class="xm-code-row">
                    <input
                      v-model.trim="authForm.code"
                      type="text"
                      inputmode="numeric"
                      maxlength="6"
                      required
                      placeholder="输入 6 位验证码"
                    />
                    <button
                      type="button"
                      class="xm-code-btn"
                      :disabled="sendingCode || countdown > 0 || !isValidEmail(authForm.email)"
                      @click="handleSendCode"
                    >
                      {{ countdown > 0 ? `${countdown}s 后重试` : (sendingCode ? '发送中…' : '获取验证码') }}
                    </button>
                  </div>
                </div>

                <p v-if="errorMsg" class="xm-error">{{ errorMsg }}</p>

                <button type="submit" class="xm-primary-btn" :disabled="authSubmitting">
                  {{ authSubmitting ? '验证中…' : '验证并继续 ✦' }}
                </button>
              </form>

              <!-- STEP B: Logged in — Send Card Form -->
              <form v-else class="xm-step-card" @submit.prevent="handleCreateCard">
                <div class="xm-user-bar">
                  <div class="xm-user-meta">
                    <span class="xm-user-dot"></span>
                    <span class="xm-user-text">{{ user?.name }} · {{ user?.email }}</span>
                  </div>
                  <button type="button" class="xm-switch-btn" @click="handleSwitchAccount">切换账号</button>
                </div>

                <h3 class="xm-step-title">填写收件人与祝福</h3>

                <div class="xm-field">
                  <span>贺卡祝福语（最多 20 字）</span>
                  <input
                    v-model="localWish"
                    type="text"
                    maxlength="20"
                    placeholder="写下圣诞祝福或心愿…"
                  />
                </div>

                <div class="xm-field">
                  <span>收件人邮箱</span>
                  <div class="xm-code-row">
                    <input
                      v-model.trim="sendForm.recipientEmail"
                      type="email"
                      required
                      placeholder="friend@example.com"
                      @blur="handleLookupRecipient"
                    />
                    <button
                      type="button"
                      class="xm-code-btn"
                      :disabled="lookingUp || !isValidEmail(sendForm.recipientEmail)"
                      @click="handleLookupRecipient"
                    >
                      {{ lookingUp ? '查询中…' : '查询' }}
                    </button>
                  </div>
                  <p v-if="lookupStatus" class="xm-lookup-note" :class="{ 'is-found': lookupStatus.exists }">
                    {{ lookupStatus.exists ? `✦ 已找到站内用户：${lookupStatus.name}` : '未注册邮箱，也可直接发送贺卡邮件' }}
                  </p>
                </div>

                <div
                  class="xm-toggle-row"
                  @click="sendForm.isAnonymous = !sendForm.isAnonymous"
                >
                  <span class="xm-toggle-label">
                    <strong>匿名发送</strong>
                    <small>对方看不到我的姓名和邮箱</small>
                  </span>
                  <XmasSmearToggle
                    v-model="sendForm.isAnonymous"
                    aria-label="匿名发送开关"
                  />
                </div>

                <p v-if="errorMsg" class="xm-error">{{ errorMsg }}</p>

                <button type="submit" class="xm-primary-btn" :disabled="sendingCard">
                  {{ sendingCard ? '正在寄出贺卡…' : '发送圣诞贺卡邮件 ✦' }}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onBeforeUnmount } from 'vue'
import { PAPER_CATALOG } from '~/utils/xmas/polaroidRenderer.js'
import { useXmasApi, type XmasCreateCardResult, type XmasLookupResult } from '~/composables/useXmasApi'

const props = withDefaults(defineProps<{
  open: boolean
  wishText?: string
  treeIndex?: number
}>(), {
  open: false,
  wishText: '',
  treeIndex: 0
})

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'toast', msg: string): void
  (e: 'update:treeIndex', idx: number): void
}>()

const config = useRuntimeConfig()
const { token, user, sendCode, authLogin, fetchMe, lookupUser, createCard, logout } = useXmasApi()

const cardRef = ref<{ flip: () => boolean } | null>(null)
const localTreeIndex = ref(props.treeIndex || 0)
const localWish = ref(props.wishText || '')

const authForm = reactive({
  email: '',
  name: '',
  code: ''
})

const sendForm = reactive({
  recipientEmail: '',
  isAnonymous: false
})

const sendingCode = ref(false)
const countdown = ref(0)
let countdownTimer: ReturnType<typeof setInterval> | null = null

const authSubmitting = ref(false)
const lookingUp = ref(false)
const lookupStatus = ref<XmasLookupResult | null>(null)
const sendingCard = ref(false)
const errorMsg = ref('')

const sentResult = ref<XmasCreateCardResult | null>(null)
const sentRecipientEmail = ref('')
const copied = ref(false)

const isLoggedIn = computed(() => Boolean(token.value && user.value?.email))

const effectiveWish = computed(() => {
  const trimmed = localWish.value.trim()
  return trimmed || '圣诞快乐，愿你岁岁常欢愉，万事胜意'
})

const previewSender = computed(() => {
  if (!isLoggedIn.value) return null
  if (sendForm.isAnonymous) {
    return { isAnonymous: true, senderName: null, senderEmail: null }
  }
  return {
    isAnonymous: false,
    senderName: user.value?.name || null,
    senderEmail: user.value?.email || null
  }
})

const finalShareUrl = computed(() => {
  if (!sentResult.value) return ''
  if (sentResult.value.shareUrl) return sentResult.value.shareUrl
  const siteBase = String(config.public.siteBase || 'https://www.grettway.com').replace(/\/+$/, '')
  return `${siteBase}/card/${sentResult.value.code}`
})

function isValidEmail(val: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())
}

function flipPreview() {
  cardRef.value?.flip()
}

function shuffleTree() {
  const count = PAPER_CATALOG.length
  const next = (localTreeIndex.value + 1 + Math.floor(Math.random() * (count - 1))) % count
  localTreeIndex.value = next
  emit('update:treeIndex', next)
}

function startCountdown() {
  countdown.value = 60
  if (countdownTimer) clearInterval(countdownTimer)
  countdownTimer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0 && countdownTimer) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
  }, 1000)
}

async function handleSendCode() {
  errorMsg.value = ''
  if (!isValidEmail(authForm.email)) {
    errorMsg.value = '请输入有效的邮箱地址'
    return
  }
  sendingCode.value = true
  try {
    await sendCode(authForm.email)
    startCountdown()
    emit('toast', '✦ 验证码已发送至你的邮箱')
  } catch (err: any) {
    errorMsg.value = err?.message || '验证码发送失败，请稍后重试'
  } finally {
    sendingCode.value = false
  }
}

async function handleAuthSubmit() {
  errorMsg.value = ''
  if (!isValidEmail(authForm.email)) {
    errorMsg.value = '请输入有效的邮箱地址'
    return
  }
  const nameLen = Array.from(authForm.name.trim()).length
  if (nameLen < 1 || nameLen > 20) {
    errorMsg.value = '请输入 1–20 字的昵称或姓名'
    return
  }
  if (!/^\d{6}$/.test(authForm.code.trim())) {
    errorMsg.value = '请输入 6 位数字验证码'
    return
  }
  authSubmitting.value = true
  try {
    await authLogin(authForm.email, authForm.name, authForm.code)
    emit('toast', '✦ 登录成功，可以寄出贺卡啦')
  } catch (err: any) {
    errorMsg.value = err?.message || '验证失败，请检查验证码'
  } finally {
    authSubmitting.value = false
  }
}

function isSelfRecipientEmail(val: string) {
  const selfEmail = (user.value?.email || '').trim().toLowerCase()
  const targetEmail = val.trim().toLowerCase()
  return Boolean(selfEmail && targetEmail && selfEmail === targetEmail)
}

async function handleLookupRecipient() {
  const email = sendForm.recipientEmail.trim()
  if (!isValidEmail(email)) {
    lookupStatus.value = null
    return
  }
  if (isSelfRecipientEmail(email)) {
    lookupStatus.value = null
    errorMsg.value = '不能将圣诞贺卡分享给自己，请填写好友的邮箱'
    return
  }
  if (errorMsg.value === '不能将圣诞贺卡分享给自己，请填写好友的邮箱') {
    errorMsg.value = ''
  }
  lookingUp.value = true
  try {
    lookupStatus.value = await lookupUser(email)
  } catch {
    lookupStatus.value = null
  } finally {
    lookingUp.value = false
  }
}

async function handleCreateCard() {
  errorMsg.value = ''
  if (!isValidEmail(sendForm.recipientEmail)) {
    errorMsg.value = '请输入有效的收件人邮箱'
    return
  }
  if (isSelfRecipientEmail(sendForm.recipientEmail)) {
    errorMsg.value = '不能将圣诞贺卡分享给自己，请填写好友的邮箱'
    return
  }
  const wish = Array.from(effectiveWish.value).slice(0, 20).join('')
  sendingCard.value = true
  try {
    const res = await createCard({
      recipientEmail: sendForm.recipientEmail,
      treeIndex: localTreeIndex.value,
      wishText: wish,
      isAnonymous: sendForm.isAnonymous
    })
    sentRecipientEmail.value = sendForm.recipientEmail.trim()
    sentResult.value = res
    copied.value = false
    emit('toast', '✦ 圣诞贺卡邮件已寄出')
  } catch (err: any) {
    errorMsg.value = err?.message || '发送失败，请稍后重试'
  } finally {
    sendingCard.value = false
  }
}

function handleSwitchAccount() {
  logout()
  errorMsg.value = ''
  lookupStatus.value = null
}

function resetToSendAnother() {
  sentResult.value = null
  sendForm.recipientEmail = ''
  lookupStatus.value = null
  errorMsg.value = ''
  copied.value = false
}

async function copyShareLink() {
  const url = finalShareUrl.value
  if (!url) return
  let ok = false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url)
      ok = true
    }
  } catch {}
  if (!ok) {
    try {
      const ta = document.createElement('textarea')
      ta.value = url
      ta.style.cssText = 'position:fixed;opacity:0'
      document.body.appendChild(ta)
      ta.select()
      ok = document.execCommand('copy')
      ta.remove()
    } catch {}
  }
  if (ok) {
    copied.value = true
    emit('toast', '✦ 已复制圣诞贺卡分享链接')
  }
}

function closeModal() {
  emit('close')
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      localTreeIndex.value = props.treeIndex || 0
      if (props.wishText && props.wishText.trim()) {
        localWish.value = Array.from(props.wishText.trim()).slice(0, 20).join('')
      }
      errorMsg.value = ''
      if (token.value && !user.value) {
        await fetchMe()
      }
    }
  }
)

onBeforeUnmount(() => {
  if (countdownTimer) clearInterval(countdownTimer)
})
</script>

<style scoped>
.xm-share-backdrop {
  position: fixed;
  inset: 0;
  z-index: 3500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(12px, env(safe-area-inset-top)) 14px max(14px, env(safe-area-inset-bottom));
  background: radial-gradient(circle at 50% 32%, rgba(20, 38, 74, 0.92), rgba(5, 10, 22, 0.96) 72%);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  overflow-y: auto;
}

.xm-share-sheet {
  width: 100%;
  max-width: 860px;
  max-height: 92dvh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(160deg, rgba(16, 26, 46, 0.96), rgba(8, 14, 28, 0.98));
  border: 1px solid rgba(242, 208, 134, 0.3);
  border-radius: 20px;
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.65), 0 0 40px rgba(255, 196, 80, 0.12);
  color: #f4efe3;
  overflow: hidden;
  font-family: "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;
}

.xm-share-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid rgba(242, 208, 134, 0.16);
  background: rgba(5, 10, 22, 0.55);
  flex-shrink: 0;
}

.xm-share-head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.xm-share-badge {
  font-family: "Martian Mono", ui-monospace, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  color: #ffe299;
  background: rgba(255, 196, 80, 0.14);
  border: 1px solid rgba(255, 196, 80, 0.44);
  padding: 4px 11px;
  border-radius: 999px;
}

.xm-share-sub {
  font-family: "Martian Mono", ui-monospace, Consolas, monospace;
  font-size: 10.5px;
  color: rgba(242, 208, 134, 0.65);
}

.xm-share-close {
  font-family: "Martian Mono", ui-monospace, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  color: #eae8e3;
  border: 1px solid rgba(234, 232, 227, 0.24);
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
  cursor: pointer;
}

.xm-share-close:hover {
  border-color: rgba(255, 196, 80, 0.55);
  color: #ffe299;
}

.xm-share-body {
  display: grid;
  grid-template-columns: 1fr 1.05fr;
  gap: 18px;
  padding: 18px;
  overflow-y: auto;
  min-height: 0;
}

.xm-share-preview {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.xm-preview-stage {
  height: 390px;
  border-radius: 16px;
  background: radial-gradient(circle at 50% 42%, rgba(24, 44, 86, 0.58), rgba(6, 12, 24, 0.92));
  border: 1px solid rgba(242, 208, 134, 0.2);
  overflow: hidden;
}

.xm-preview-tools {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.xm-tool-btn {
  padding: 9px 10px;
  border-radius: 11px;
  border: 1px solid rgba(242, 208, 134, 0.26);
  background: rgba(255, 255, 255, 0.04);
  color: #f5ebd4;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s, transform 0.15s;
}

.xm-tool-btn:hover {
  background: rgba(255, 196, 80, 0.14);
  border-color: rgba(255, 196, 80, 0.55);
}

.xm-tool-btn:active {
  transform: scale(0.97);
}

.xm-share-form-col {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.xm-step-card {
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 18px;
  border-radius: 16px;
  background: rgba(7, 13, 26, 0.78);
  border: 1px solid rgba(242, 208, 134, 0.2);
}

.xm-step-title {
  font-size: 17px;
  font-weight: 700;
  color: #fff3d2;
  margin: 0;
}

.xm-step-desc {
  font-size: 12.5px;
  line-height: 1.55;
  color: rgba(234, 232, 227, 0.7);
  margin: 0;
}

.xm-user-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  border-radius: 10px;
  background: rgba(255, 196, 80, 0.08);
  border: 1px solid rgba(255, 196, 80, 0.22);
}

.xm-user-meta {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.xm-user-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ffc450;
  box-shadow: 0 0 8px #ffc450;
  flex-shrink: 0;
}

.xm-user-text {
  font-size: 12px;
  color: #f8e3a8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.xm-switch-btn {
  font-size: 11.5px;
  color: rgba(234, 232, 227, 0.68);
  background: transparent;
  border: 0;
  text-decoration: underline;
  cursor: pointer;
  flex-shrink: 0;
}

.xm-switch-btn:hover {
  color: #ffe299;
}

.xm-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.xm-field > span {
  font-size: 12px;
  font-weight: 600;
  color: rgba(248, 227, 168, 0.88);
}

.xm-field input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(234, 232, 227, 0.18);
  background: #0b1324;
  color: #f5f2ea;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.xm-field input:focus {
  border-color: #ffc450;
}

.xm-code-row {
  display: flex;
  gap: 8px;
}

.xm-code-row input {
  flex: 1;
  min-width: 0;
}

.xm-code-btn {
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid rgba(255, 196, 80, 0.45);
  background: rgba(255, 196, 80, 0.14);
  color: #ffe299;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
}

.xm-code-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.xm-lookup-note {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: rgba(234, 232, 227, 0.65);
}

.xm-lookup-note.is-found {
  color: #9be8b8;
}

.xm-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(234, 232, 227, 0.12);
  cursor: pointer;
}

.xm-toggle-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.xm-toggle-label strong {
  font-size: 13px;
  color: #fff3d2;
}

.xm-toggle-label small {
  font-size: 11px;
  color: rgba(234, 232, 227, 0.6);
}

.xm-toggle-input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.xm-toggle-track {
  position: relative;
  width: 42px;
  height: 24px;
  border-radius: 999px;
  background: rgba(234, 232, 227, 0.22);
  transition: background 0.22s;
  flex-shrink: 0;
}

.xm-toggle-track::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff8e6;
  transition: transform 0.22s;
}

.xm-toggle-input:checked + .xm-toggle-track {
  background: linear-gradient(135deg, #ffd672, #e59d28);
}

.xm-toggle-input:checked + .xm-toggle-track::after {
  transform: translateX(18px);
}

.xm-error {
  margin: 0;
  padding: 8px 11px;
  border-radius: 9px;
  background: rgba(232, 76, 85, 0.16);
  border: 1px solid rgba(232, 76, 85, 0.4);
  color: #ffb4b8;
  font-size: 12px;
}

.xm-primary-btn {
  width: 100%;
  padding: 12px 16px;
  border-radius: 12px;
  border: 0;
  background: linear-gradient(135deg, #ffd672, #f0a426);
  color: #0b0e16;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  transition: filter 0.2s, transform 0.15s;
}

.xm-primary-btn:hover:not(:disabled) {
  filter: brightness(1.06);
}

.xm-primary-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.xm-primary-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.xm-success-box {
  align-items: center;
  text-align: center;
}

.xm-success-icon {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #0b0e16;
  background: linear-gradient(135deg, #ffe399, #eca124);
  box-shadow: 0 0 24px rgba(255, 196, 80, 0.45);
}

.xm-link-box {
  width: 100%;
  padding: 10px 12px;
  border-radius: 11px;
  background: #0a1222;
  border: 1px solid rgba(242, 208, 134, 0.25);
  text-align: left;
}

.xm-link-label {
  display: block;
  font-size: 10.5px;
  color: rgba(242, 208, 134, 0.7);
  margin-bottom: 4px;
}

.xm-link-val {
  font-family: "Martian Mono", ui-monospace, Consolas, monospace;
  font-size: 11.5px;
  color: #fff3d2;
  word-break: break-all;
}

.xm-success-actions {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.xm-ghost-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px solid rgba(242, 208, 134, 0.36);
  background: rgba(255, 255, 255, 0.05);
  color: #ffe299;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
}

.xm-ghost-btn:hover {
  background: rgba(255, 196, 80, 0.14);
}

.xm-text-link {
  background: transparent;
  border: 0;
  color: rgba(234, 232, 227, 0.68);
  font-size: 12px;
  text-decoration: underline;
  cursor: pointer;
}

.xm-modal-fade-enter-active,
.xm-modal-fade-leave-active {
  transition: opacity 0.25s ease;
}

.xm-modal-fade-enter-from,
.xm-modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 720px) {
  .xm-share-body {
    grid-template-columns: 1fr;
    padding: 12px;
    gap: 12px;
  }

  .xm-preview-stage {
    height: 310px;
  }

  .xm-success-actions {
    grid-template-columns: 1fr;
  }
}
</style>
