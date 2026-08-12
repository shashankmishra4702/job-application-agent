<template>
  <div class="bg-gray-100 dark:bg-gray-800 rounded-lg p-3 flex flex-col min-h-[400px] w-72 flex-shrink-0">
    <div class="flex items-center justify-between mb-3 px-1">
      <h3 class="font-semibold text-sm">{{ title }}</h3>
      <span class="px-2 py-0.5 rounded-full text-xs bg-gray-300 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
        {{ jobs.length }}
      </span>
    </div>

    <draggable
      :list="jobs"
      group="kanban"
      item-key="_id"
      class="flex-1 flex flex-col gap-2 min-h-[100px]"
      @change="onChange"
    >
      <template #item="{ element }">
        <div class="bg-white dark:bg-gray-700 rounded-md shadow-sm border border-gray-200 dark:border-gray-600 p-3 cursor-grab active:cursor-grabbing">
          <div class="flex items-start gap-2">
            <img
              :src="`https://logo.clearbit.com/${element.companyDomain}`"
              :alt="element.company"
              class="w-7 h-7 rounded object-contain bg-gray-100 dark:bg-gray-800"
              @error="(e) => (e.target.style.visibility = 'hidden')"
            />
            <div class="flex-1 min-w-0">
              <p class="text-xs font-semibold truncate">{{ element.title }}</p>
              <p class="text-xs text-gray-500 dark:text-gray-400 truncate">{{ element.company }}</p>
            </div>
            <FitScoreBadge :score="element.fitScore" />
          </div>
          <p class="mt-2 text-xs text-gray-400">{{ daysSince(element) }} day(s)</p>
        </div>
      </template>
    </draggable>
  </div>
</template>

<script setup>
import { VueDraggableNext as draggable } from 'vue-draggable-next'
import FitScoreBadge from './FitScoreBadge.vue'

const props = defineProps({
  title: { type: String, required: true },
  status: { type: String, required: true },
  jobs: { type: Array, required: true }
})

const emit = defineEmits(['moved'])

function daysSince(job) {
  const ref = job.appliedAt || job.scrapedDate
  if (!ref) return '—'
  const diffMs = Date.now() - new Date(ref).getTime()
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)))
}

function onChange(evt) {
  if (evt.added) {
    emit('moved', { job: evt.added.element, newStatus: props.status })
  }
}
</script>
