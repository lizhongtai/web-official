<template>
  <div v-if="enabled" class="sk-cur-root" aria-hidden="true">
    <div ref="ringRef" class="sk-cur-ring" :class="{ 'has-label': !!label, 'is-down': down }">
      <span v-if="label" class="sk-cur-label">{{ label }}</span>
    </div>
    <div ref="dotRef" class="sk-cur-dot" :class="{ 'is-down': down }"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { isFinePointer, lerp, prefersReduced } from '~/utils/fx'
import { useRaf } from '~/composables/useRaf'

const enabled = ref(false)
const ringRef = ref<HTMLElement | null>(null)
const dotRef = ref<HTMLElement | null>(null)
const label = ref('')
const down = ref(false)

let tx = -100
let ty = -100
let rx = -100
let ry = -100
let active = false

function onMove(e: PointerEvent) {
  tx = e.clientX
  ty = e.clientY
  if (!active) {
    rx = tx
    ry = ty
    active = true
  }
  const el = (e.target as HTMLElement | null)?.closest?.('[data-cursor]') as HTMLElement | null
  label.value = el?.dataset.cursor || ''
}
function onDown() {
  down.value = true
}
function onUp() {
  down.value = false
}

useRaf(() => {
  if (!enabled.value || !active) return
  rx = lerp(rx, tx, 0.2)
  ry = lerp(ry, ty, 0.2)
  if (ringRef.value) {
    const offset = label.value ? 'translate(16px, 20px)' : 'translate(-50%, -50%)'
    ringRef.value.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) ${offset}`
  }
  if (dotRef.value) {
    dotRef.value.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) translate(-50%, -50%)`
  }
})

onMounted(() => {
  if (isFinePointer() && !prefersReduced()) {
    enabled.value = true
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onMove)
  window.removeEventListener('pointerdown', onDown)
  window.removeEventListener('pointerup', onUp)
})
</script>

<style scoped>
.sk-cur-root {
  position: fixed;
  inset: 0;
  z-index: 1600;
  pointer-events: none;
}
.sk-cur-ring {
  position: fixed;
  top: 0;
  left: 0;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 1.5px solid var(--red);
  background: rgba(199, 69, 42, 0.05);
  display: grid;
  place-items: center;
  transition: width 0.22s var(--spring), height 0.22s var(--spring), background-color 0.2s, border-color 0.2s;
  will-change: transform;
}
.sk-cur-ring.has-label {
  width: auto;
  min-width: 74px;
  height: 30px;
  padding: 0 12px;
  background: var(--ink);
  border-color: var(--ink);
  box-shadow: 2px 3px 0 var(--sk-line);
}
.sk-cur-ring.is-down {
  background: rgba(199, 69, 42, 0.18);
}
.sk-cur-label {
  font-family: var(--kai);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--sk-on-ink);
  white-space: nowrap;
}
.sk-cur-dot {
  position: fixed;
  top: 0;
  left: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--red);
  will-change: transform;
}
.sk-cur-dot.is-down {
  background: var(--ink);
}
</style>

<style>
body.xmas-active .sk-cur-root {
  display: none !important;
}
</style>
