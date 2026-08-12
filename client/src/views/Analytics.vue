<template>
  <div>
    <h1 class="text-2xl font-bold mb-4">Analytics</h1>

    <!-- Summary cards -->
    <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <div v-for="card in summaryCards" :key="card.label" class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 text-center">
        <p class="text-2xl font-bold">{{ card.value }}</p>
        <p class="text-xs text-gray-500 mt-1">{{ card.label }}</p>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
        <h3 class="font-semibold text-sm mb-3">Jobs Scraped Per Day (Last 30 Days)</h3>
        <canvas ref="timelineCanvas" height="220"></canvas>
      </div>

      <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
        <h3 class="font-semibold text-sm mb-3">Fit Score Distribution</h3>
        <canvas ref="fitScoreCanvas" height="220"></canvas>
      </div>
    </div>

    <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
      <h3 class="font-semibold text-sm mb-3">Top 10 Companies by Fit Score</h3>
      <table class="w-full text-sm">
        <thead>
          <tr class="text-left text-gray-500 border-b border-gray-200 dark:border-gray-700">
            <th class="py-2">Company</th>
            <th class="py-2">Avg Fit Score</th>
            <th class="py-2">Jobs Found</th>
            <th class="py-2">Applications Sent</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in topCompanies" :key="row.company" class="border-b border-gray-100 dark:border-gray-800">
            <td class="py-2">{{ row.company }}</td>
            <td class="py-2">{{ row.avgFitScore ?? '—' }}</td>
            <td class="py-2">{{ row.jobsFound }}</td>
            <td class="py-2">{{ row.applicationsSent }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import Chart from 'chart.js/auto'
import { getAnalyticsSummary, getFitScoreDistribution, getAnalyticsByCompany, getAnalyticsTimeline } from '../services/api'

const summary = ref({})
const fitScores = ref({ high: 0, medium: 0, low: 0 })
const byCompany = ref([])
const timeline = ref([])

const timelineCanvas = ref(null)
const fitScoreCanvas = ref(null)
let timelineChart = null
let fitScoreChart = null

const summaryCards = computed(() => [
  { label: 'Total Scraped', value: summary.value.totalScraped ?? 0 },
  { label: 'Applied', value: summary.value.totalApplied ?? 0 },
  { label: 'Replies', value: summary.value.totalReplied ?? 0 },
  { label: 'Interviews', value: summary.value.totalInterviews ?? 0 },
  { label: 'Response Rate', value: `${summary.value.responseRate ?? 0}%` }
])

const topCompanies = computed(() => byCompany.value.slice(0, 10))

function renderTimelineChart() {
  if (!timelineCanvas.value) return
  if (timelineChart) timelineChart.destroy()

  timelineChart = new Chart(timelineCanvas.value, {
    type: 'bar',
    data: {
      labels: timeline.value.map((t) => t.date),
      datasets: [{
        label: 'Jobs scraped',
        data: timeline.value.map((t) => t.count),
        backgroundColor: '#3b82f6'
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  })
}

function renderFitScoreChart() {
  if (!fitScoreCanvas.value) return
  if (fitScoreChart) fitScoreChart.destroy()

  fitScoreChart = new Chart(fitScoreCanvas.value, {
    type: 'doughnut',
    data: {
      labels: ['High (80+)', 'Medium (60-79)', 'Low (<60)'],
      datasets: [{
        data: [fitScores.value.high, fitScores.value.medium, fitScores.value.low],
        backgroundColor: ['#22c55e', '#eab308', '#ef4444']
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom' } }
    }
  })
}

async function loadAll() {
  try {
    const [summaryRes, fitRes, companyRes, timelineRes] = await Promise.all([
      getAnalyticsSummary(),
      getFitScoreDistribution(),
      getAnalyticsByCompany(),
      getAnalyticsTimeline()
    ])

    summary.value = summaryRes.data || {}
    fitScores.value = fitRes.data || { high: 0, medium: 0, low: 0 }
    byCompany.value = companyRes.data || []
    timeline.value = timelineRes.data || []

    await nextTick()
    renderTimelineChart()
    renderFitScoreChart()
  } catch (e) {
    // handled by interceptor logging
  }
}

onMounted(loadAll)
</script>
