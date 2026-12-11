<template>
  <button
    type="button"
    class="theme-orb"
    :class="{ 'is-night': theme === 'night' }"
    :title="theme === 'night' ? '切换至日间模式' : '切换至暗色模式'"
    :aria-label="theme === 'night' ? '切换至日间模式' : '切换至暗色模式'"
    :aria-pressed="theme === 'night'"
    @click="emit('toggle')"
  >
    <!-- 暗色模式下显示太阳（点击切回日间） -->
    <svg v-if="theme === 'night'" class="to-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2.2M12 19v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.8 12H5M19 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56" />
    </svg>
    <!-- 日间模式下显示弯月（点击切入暗色） -->
    <svg v-else class="to-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20.2 14.4A8.2 8.2 0 0 1 9.6 3.8a8.2 8.2 0 1 0 10.6 10.6Z" />
    </svg>
  </button>
</template>

<script setup lang="ts">
defineProps<{
  theme: 'light' | 'night'
}>()

const emit = defineEmits<{
  toggle: []
}>()
</script>

<style scoped>
.theme-orb {
  position: fixed;
  top: 20px;
  right: 26px;
  z-index: 900;
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  border: 1.5px solid rgba(58, 52, 44, 0.24);
  background: rgba(255, 253, 248, 0.86);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: #3a342c;
  box-shadow: 0 6px 18px rgba(24, 18, 12, 0.1);
  cursor: pointer;
  user-select: none;
  transition:
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    background-color 0.35s ease,
    border-color 0.35s ease,
    color 0.35s ease,
    box-shadow 0.3s ease;
}

.theme-orb:hover {
  transform: translateY(-1.5px);
  border-color: rgba(199, 69, 42, 0.42);
  color: #c7452a;
}

.theme-orb:active {
  transform: scale(0.93);
}

.theme-orb.is-night {
  background: rgba(16, 20, 38, 0.82);
  border-color: rgba(255, 224, 158, 0.36);
  color: #ffc450;
  box-shadow: 0 8px 22px rgba(0, 4, 14, 0.38);
}

.theme-orb.is-night:hover {
  border-color: rgba(255, 224, 158, 0.62);
  color: #ffe08a;
}

.to-ico {
  width: 17px;
  height: 17px;
  display: block;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

.theme-orb:hover .to-ico {
  transform: rotate(-14deg);
}

@media (max-width: 720px) {
  .theme-orb {
    top: 14px;
    right: 14px;
    width: 34px;
    height: 34px;
  }
}
</style>
