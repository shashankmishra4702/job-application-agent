<template>
  <span
    class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold"
    :class="colorClass"
  >
    {{ score ?? '—' }}
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  score: { type: Number, default: null }
})

const colorClass = computed(() => {
  if (props.score === null || props.score === undefined) return 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
  if (props.score >= 80) return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
  if (props.score >= 60) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
  return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
})
</script>
