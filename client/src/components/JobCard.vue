<template>
  <div
    class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow cursor-pointer"
    @click="$emit('select', job)"
  >
    <div class="flex items-start gap-3">
      <img
        :src="`https://logo.clearbit.com/${job.companyDomain}`"
        :alt="job.company"
        class="w-10 h-10 rounded object-contain bg-gray-100 dark:bg-gray-700"
        @error="onImgError"
      />
      <div class="flex-1 min-w-0">
        <h3 class="font-semibold text-sm truncate">{{ job.title }}</h3>
        <p class="text-xs text-gray-500 dark:text-gray-400 truncate">{{ job.company }} · {{ job.location || 'Unknown location' }}</p>
      </div>
      <FitScoreBadge :score="job.fitScore" />
    </div>

    <div v-if="job.matchingSkills && job.matchingSkills.length" class="mt-3 flex flex-wrap gap-1">
      <span
        v-for="skill in job.matchingSkills.slice(0, 5)"
        :key="skill"
        class="px-2 py-0.5 rounded text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
      >
        {{ skill }}
      </span>
    </div>

    <div class="mt-3 flex items-center justify-between">
      <span class="text-xs text-gray-400">{{ daysSinceScraped }} day(s) ago</span>
      <div class="flex gap-2" @click.stop>
        <button
          class="px-3 py-1 text-xs font-medium rounded bg-green-600 text-white hover:bg-green-700"
          @click="$emit('approve', job)"
        >
          Approve to Apply
        </button>
        <button
          class="px-3 py-1 text-xs font-medium rounded bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
          @click="$emit('skip', job)"
        >
          Skip
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import FitScoreBadge from './FitScoreBadge.vue'

const props = defineProps({
  job: { type: Object, required: true }
})

defineEmits(['select', 'approve', 'skip'])

const daysSinceScraped = computed(() => {
  if (!props.job.scrapedDate) return '—'
  const diffMs = Date.now() - new Date(props.job.scrapedDate).getTime()
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)))
})

function onImgError(e) {
  e.target.style.visibility = 'hidden'
}
</script>
