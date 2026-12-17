<template>
  <div class="xmas-polaroid-wrap" @click="flip">
    <canvas ref="canvasRef" class="xmas-polaroid-canvas" aria-label="2026 圣诞拍立得立体贺卡，轻触翻转"></canvas>
    <div v-if="showHint" class="xmas-polaroid-hint">
      {{ isBack ? '✦ 背面祝福已展开 · 再点一下翻回纸片圣诞树' : '✦ 轻点拍立得卡片翻转查看背面祝福' }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { createPolaroidFlipEngine } from '~/utils/xmas/polaroidRenderer.js'

const props = withDefaults(defineProps<{
  treeIndex: number
  wishText: string
  isAnonymous?: boolean
  senderName?: string | null
  senderEmail?: string | null
  showHint?: boolean
  maxCardHeight?: number
}>(), {
  treeIndex: 0,
  wishText: '',
  isAnonymous: undefined,
  senderName: null,
  senderEmail: null,
  showHint: true,
  maxCardHeight: 420
})

const emit = defineEmits<{
  (e: 'flip', toBack: boolean): void
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const isBack = ref(false)
let engine: ReturnType<typeof createPolaroidFlipEngine> | null = null

const senderInfo = computed(() => {
  if (props.isAnonymous === undefined && !props.senderName && !props.senderEmail) {
    return null
  }
  return {
    isAnonymous: Boolean(props.isAnonymous),
    senderName: props.isAnonymous ? null : (props.senderName || null),
    senderEmail: props.isAnonymous ? null : (props.senderEmail || null)
  }
})

function flip() {
  if (!engine) return false
  const toBack = engine.flip()
  isBack.value = toBack
  return toBack
}

defineExpose({ flip, isBack })

onMounted(() => {
  if (!canvasRef.value) return
  engine = createPolaroidFlipEngine(canvasRef.value, {
    treeIndex: props.treeIndex,
    wishText: props.wishText,
    senderInfo: senderInfo.value,
    maxCardHeight: props.maxCardHeight,
    onFlipChange: (toBack: boolean) => {
      isBack.value = toBack
      emit('flip', toBack)
    }
  })
})

watch(
  () => [props.treeIndex, props.wishText, props.isAnonymous, props.senderName, props.senderEmail] as const,
  ([nextTree], [prevTree]) => {
    if (!engine) return
    engine.updateCard({
      treeIndex: nextTree,
      wishText: props.wishText,
      senderInfo: senderInfo.value,
      spark: nextTree !== prevTree
    })
  }
)

onBeforeUnmount(() => {
  engine?.destroy()
  engine = null
})
</script>

<style scoped>
.xmas-polaroid-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 280px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.xmas-polaroid-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

.xmas-polaroid-hint {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
  font-family: "Martian Mono", ui-monospace, Consolas, monospace;
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: rgba(255, 244, 214, 0.78);
  background: rgba(5, 11, 24, 0.68);
  border: 1px solid rgba(255, 196, 80, 0.3);
  padding: 4px 12px;
  border-radius: 999px;
  white-space: nowrap;
}
</style>
