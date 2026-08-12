<template>
  <nav class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
    <div class="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
      <div class="flex items-center gap-2">
        <span class="text-2xl">🤖</span>
        <span class="font-bold text-lg">Job Agent</span>
      </div>

      <div class="flex items-center gap-6">
        <router-link
          v-for="link in links"
          :key="link.path"
          :to="link.path"
          class="relative text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          active-class="text-blue-600 dark:text-blue-400"
        >
          {{ link.label }}
          <span
            v-if="link.path === '/jobs' && newJobsCount > 0"
            class="ml-1 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold rounded-full bg-red-500 text-white"
          >
            {{ newJobsCount }}
          </span>
        </router-link>
      </div>

      <button
        class="px-3 py-1.5 rounded-md border border-gray-300 dark:border-gray-600 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
        @click="toggleDarkMode"
      >
        {{ isDark ? '☀️ Light' : '🌙 Dark' }}
      </button>
    </div>
  </nav>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getNewJobs } from '../services/api'

const links = [
  { path: '/jobs', label: 'Jobs' },
  { path: '/pipeline', label: 'Pipeline' },
  { path: '/analytics', label: 'Analytics' },
  { path: '/chat', label: 'Chat' }
]

const isDark = ref(false)
const newJobsCount = ref(0)

function toggleDarkMode() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
  localStorage.setItem('darkMode', isDark.value ? '1' : '0')
}

async function loadNewJobsCount() {
  try {
    const res = await getNewJobs()
    newJobsCount.value = (res.data || []).length
  } catch (e) {
    newJobsCount.value = 0
  }
}

onMounted(() => {
  isDark.value = localStorage.getItem('darkMode') === '1'
  document.documentElement.classList.toggle('dark', isDark.value)
  loadNewJobsCount()
})
</script>
