<script setup lang="ts">
defineProps<{ label: string }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <button class="close-button" type="button" :aria-label="label" @click="$emit('close')">
    <span aria-hidden="true">×</span>
  </button>
</template>

<style scoped>
.close-button { display: grid; width: 2.5rem; height: 2.5rem; flex: none; padding: 0; place-items: center; border: 0; color: inherit; background: transparent; font: inherit; font-size: 1.75rem; cursor: pointer; transition: transform 240ms ease; }
.close-button:hover { transform: rotate(90deg); }
.close-button:focus-visible { outline: 1px solid var(--color-accent); outline-offset: -2px; }
@media (max-width: 700px) { .close-button { width: 2.75rem; height: 2.75rem; } }
@media (prefers-reduced-motion: reduce) { .close-button { transition: none; } .close-button:hover { transform: none; } }
</style>
