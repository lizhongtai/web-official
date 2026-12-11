<template>
  <div class="sk-app-root">
    <!-- AIV3 小程序原味手账纸底：四角水彩晕染 + 26px 淡方格 + 细微噪点 -->
    <div class="sk-paper-bg" aria-hidden="true"></div>
    <UiSketchCursor />
    <NuxtPage />
  </div>
</template>

<script setup lang="ts">
import { ref, provide, onMounted } from 'vue'

const theme = ref<'light' | 'night'>('light')

function applyTheme(next: 'light' | 'night') {
  theme.value = next
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', next === 'night' ? 'night' : 'light')
  }
  try {
    localStorage.setItem('g-sketchbook-v2-theme', next)
  } catch {}
}

function toggleTheme() {
  applyTheme(theme.value === 'light' ? 'night' : 'light')
}

provide('skTheme', theme)
provide('skToggleTheme', toggleTheme)

onMounted(() => {
  let saved: 'light' | 'night' = 'light'
  try {
    const raw = localStorage.getItem('g-sketchbook-v2-theme')
    if (raw === 'night' || raw === 'light') saved = raw
  } catch {}
  applyTheme(saved)
})
</script>

<style>
.sk-app-root {
  position: relative;
  min-height: 100vh;
}
.sk-paper-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  transform: translateZ(0);
  backface-visibility: hidden;
  background-color: var(--paper);
  background-image:
    radial-gradient(115% 50% at 2% -8%, var(--sk-wash-warm), transparent 56%),
    radial-gradient(88% 48% at 106% 6%, var(--sk-wash-red), transparent 62%),
    radial-gradient(96% 52% at 106% 98%, var(--sk-wash-blue), transparent 62%),
    radial-gradient(86% 48% at -8% 92%, var(--sk-wash-green), transparent 62%),
    repeating-linear-gradient(0deg, var(--sk-rule) 0 1px, transparent 1px 26px),
    repeating-linear-gradient(90deg, var(--sk-rule-soft) 0 1px, transparent 1px 26px);
  transition: background-color 0.85s var(--ease);
}
</style>
