<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import TrajectoryNode from './TrajectoryNode.vue'
import { timelineSteps, trajectoryPath, type TimelineStep, type TimelineStepId } from '@/data/timeline'

const props = defineProps<{ activeId: TimelineStepId; selectedId: TimelineStepId | null; emerging?: boolean; concluding?: boolean }>()
const emit = defineEmits<{ preview: [step: TimelineStep | null]; select: [step: TimelineStep]; 'conclusion-complete': [] }>()
const progressStep = computed(() => timelineSteps.find((step) => step.id === props.selectedId) ?? timelineSteps[0]!)
const progressPath = ref<SVGPathElement | null>(null)
const measuredLengths = ref<Partial<Record<TimelineStepId, number>>>({})
const totalPathLength = ref(1)
const drawReady = ref(!props.emerging)
const activeLength = computed(() => measuredLengths.value[progressStep.value.id] ?? 0)
const renderedLength = ref(0)
let firstFrame = 0
let secondFrame = 0
let progressFrame = 0
let progressStartTimer: number | undefined
let progressInitialized = false
const progressStyle = computed(() => ({
  '--trajectory-clip': `${drawReady.value ? 1280 : 0}px`,
}))

function clearProgressStart() {
  if (progressStartTimer !== undefined) window.clearTimeout(progressStartTimer)
  progressStartTimer = undefined
}

function animateProgress(target: number, duration = 620, onComplete?: () => void) {
  window.cancelAnimationFrame(progressFrame)
  const start = renderedLength.value
  const startedAt = performance.now()
  const tick = (now: number) => {
    const progress = Math.min(1, (now - startedAt) / duration)
    const easedProgress = 1 - (1 - progress) ** 4
    renderedLength.value = start + (target - start) * easedProgress
    if (progress < 1) progressFrame = window.requestAnimationFrame(tick)
    else {
      renderedLength.value = target
      onComplete?.()
    }
  }
  progressFrame = window.requestAnimationFrame(tick)
}

watch(activeLength, (target) => {
  if (target <= 0 || props.concluding) return
  if (!progressInitialized) {
    progressInitialized = true
    if (props.emerging) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      progressStartTimer = window.setTimeout(() => {
        progressStartTimer = undefined
        animateProgress(target, reducedMotion ? 100 : 1200)
      }, reducedMotion ? 235 : 4450)
    }
    else renderedLength.value = target
    return
  }
  clearProgressStart()
  animateProgress(target)
})

watch(() => props.concluding, (concluding) => {
  if (!concluding) {
    window.cancelAnimationFrame(progressFrame)
    if (activeLength.value > 0) renderedLength.value = activeLength.value
    return
  }

  const finalLength = progressPath.value?.getTotalLength()
  if (finalLength === undefined) return
  clearProgressStart()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  animateProgress(finalLength, reducedMotion ? 120 : 900, () => emit('conclusion-complete'))
})

function measureProgress() {
  const path = progressPath.value
  if (!path) return
  const totalLength = path.getTotalLength()
  totalPathLength.value = totalLength
  measuredLengths.value = Object.fromEntries(
    timelineSteps.map((step) => [step.id, totalLength * step.progress / 100]),
  )
}

onMounted(() => {
  measureProgress()
  if (!props.emerging) return
  firstFrame = window.requestAnimationFrame(() => {
    secondFrame = window.requestAnimationFrame(() => { drawReady.value = true })
  })
})

onBeforeUnmount(() => {
  window.cancelAnimationFrame(firstFrame)
  window.cancelAnimationFrame(secondFrame)
  window.cancelAnimationFrame(progressFrame)
  clearProgressStart()
})
</script>

<template>
  <div class="trajectory-map" :class="{ 'trajectory-map--emerging': emerging, 'trajectory-map--concluding': concluding }" :style="progressStyle" aria-label="Trajectoire de Nicolas">
    <div class="trajectory-map__plot">
      <svg class="trajectory-map__line" viewBox="0 0 1200 500" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="trajectory-glow" x1="0" x2="1"><stop stop-color="#9bdef8" stop-opacity="0"/><stop offset=".48" stop-color="#d9f4ff" stop-opacity=".72"/><stop offset="1" stop-color="#9bdef8" stop-opacity=".08"/></linearGradient>
          <clipPath id="trajectory-reveal-clip"><rect class="trajectory-map__clip" x="-40" y="-180" height="720" /></clipPath>
        </defs>
        <path class="trajectory-map__shadow" :d="trajectoryPath" />
        <path class="trajectory-map__path" :d="trajectoryPath" />
        <path ref="progressPath" class="trajectory-map__progress" :d="trajectoryPath" :stroke-dasharray="`${renderedLength} ${totalPathLength}`" stroke-dashoffset="0" />
      </svg>
      <div class="trajectory-map__nodes">
        <TrajectoryNode v-for="(step, index) in timelineSteps" :key="step.id" :step="step" :index="index" :active="activeId === step.id" :selected="selectedId === step.id" :concluding="concluding" @preview="emit('preview', $event)" @select="emit('select', $event)" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.trajectory-map { position: relative; width: 100%; min-width: 0; height: 100%; min-height: 19rem; }
.trajectory-map__plot { position: absolute; inset: 0; }
.trajectory-map__line { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.trajectory-map__shadow, .trajectory-map__path, .trajectory-map__progress { fill: none; }
.trajectory-map__shadow, .trajectory-map__path { stroke-linecap: round; vector-effect: non-scaling-stroke; }
.trajectory-map__shadow { stroke: rgb(80 154 183 / 10%); stroke-width: 12; filter: blur(9px); }
.trajectory-map__path { stroke: url(#trajectory-glow); stroke-width: 1.25; stroke-dasharray: 3 5; animation: trajectory-drift 18s linear infinite; }
.trajectory-map__progress { stroke: rgb(204 240 253 / 88%); stroke-width: 2; stroke-linecap: butt; filter: drop-shadow(0 0 5px rgb(155 222 248 / 68%)); transition: stroke 240ms ease, filter 240ms ease; }
.trajectory-map--concluding { pointer-events: none; }
.trajectory-map--concluding .trajectory-map__progress { stroke: #fff4d5; filter: drop-shadow(0 0 8px rgb(255 244 211 / 88%)) drop-shadow(0 0 18px rgb(255 226 151 / 42%)); }
.trajectory-map__clip { width: var(--trajectory-clip); transition: width 2300ms linear 2050ms; }
.trajectory-map--emerging .trajectory-map__shadow, .trajectory-map--emerging .trajectory-map__path { clip-path: url('#trajectory-reveal-clip'); }
.trajectory-map--emerging .trajectory-node { visibility: hidden; opacity: 0; }
.trajectory-map--emerging .trajectory-node:nth-child(1) { animation: node-arrival 350ms ease 2400ms forwards; }
.trajectory-map--emerging .trajectory-node:nth-child(2) { animation: node-arrival 350ms ease 2830ms forwards; }
.trajectory-map--emerging .trajectory-node:nth-child(3) { animation: node-arrival 350ms ease 3220ms forwards; }
.trajectory-map--emerging .trajectory-node:nth-child(4) { animation: node-arrival 350ms ease 3700ms forwards; }
.trajectory-map--emerging .trajectory-node:nth-child(5) { animation: node-arrival 350ms ease 4070ms forwards; }
.trajectory-map__nodes { position: absolute; z-index: 5; inset: 0; pointer-events: none; transform-style: preserve-3d; }
.trajectory-map__nodes :deep(.trajectory-node) { pointer-events: auto; }
@keyframes trajectory-drift { to { stroke-dashoffset: -80; } }
@keyframes node-arrival { from { visibility: hidden; opacity: 0; } to { visibility: visible; opacity: 1; } }
@media (max-width: 700px) {
  .trajectory-map { height: 9.5rem; min-height: 0; }
  /* The desktop path has negative Y coordinates. Keep those stops inside the mobile map. */
  .trajectory-map__plot { inset: 32% 0 4%; }
  .trajectory-map__progress { stroke-width: 7; }
}
@media (prefers-reduced-motion: reduce) { .trajectory-map__path { animation: none; } .trajectory-map__line { transform: none; } .trajectory-map__clip { transition-duration: 235ms; transition-delay: 0ms; } .trajectory-map--emerging .trajectory-node { animation-delay: 120ms; animation-duration: 100ms; } }
</style>
