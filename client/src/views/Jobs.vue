<template>
  <div>
    <h1 class="text-2xl font-bold mb-4">Jobs</h1>

    <!-- Filter bar -->
    <div class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
      <div>
        <label class="block text-xs font-medium text-gray-500 mb-1">Company</label>
        <select v-model="filters.company" class="w-full px-3 py-1.5 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900">
          <option value="">All companies</option>
          <option v-for="c in companies" :key="c" :value="c">{{ c }}</option>
        </select>
      </div>

      <div>
        <label class="block text-xs font-medium text-gray-500 mb-1">Min Fit Score: {{ filters.minFitScore }}</label>
        <input v-model.number="filters.minFitScore" type="range" min="0" max="100" class="w-full" />
      </div>

      <div>
        <label class="block text-xs font-medium text-gray-500 mb-1">Status</label>
        <select v-model="filters.status" class="w-full px-3 py-1.5 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900">
          <option value="">All statuses</option>
          <option v-for="s in statuses" :key="s" :value="s">{{ s }}</option>
        </select>
      </div>

      <div>
        <label class="block text-xs font-medium text-gray-500 mb-1">Scraped From</label>
        <input v-model="filters.dateFrom" type="date" class="w-full px-3 py-1.5 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900" />
      </div>
    </div>

    <div v-if="loading" class="text-sm text-gray-500">Loading jobs…</div>
    <div v-else-if="!jobs.length" class="text-sm text-gray-500">No jobs match your filters.</div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <JobCard
        v-for="job in jobs"
        :key="job._id"
        :job="job"
        @select="openPanel"
        @approve="approve"
        @skip="skip"
      />
    </div>

    <!-- Side panel -->
    <transition name="fade">
      <div v-if="selectedJob" class="fixed inset-0 z-40 flex justify-end" @click.self="closePanel">
        <div class="absolute inset-0 bg-black/30"></div>
        <div class="relative w-full max-w-xl h-full bg-white dark:bg-gray-800 shadow-xl overflow-y-auto p-6">
          <button class="absolute top-4 right-4 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200" @click="closePanel">✕</button>

          <h2 class="text-xl font-bold mb-1">{{ selectedJob.title }}</h2>
          <p class="text-sm text-gray-500 mb-4">{{ selectedJob.company }} · {{ selectedJob.location }}</p>

          <FitScoreBadge :score="selectedJob.fitScore" />

          <div class="mt-4">
            <h3 class="font-semibold text-sm mb-1">Job Description</h3>
            <p class="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line max-h-48 overflow-y-auto">{{ selectedJob.description || 'No description available.' }}</p>
          </div>

          <div class="mt-4" v-if="selectedJob.fitAnalysis">
            <h3 class="font-semibold text-sm mb-1">Gemini Fit Analysis</h3>
            <p class="text-sm text-gray-600 dark:text-gray-300">{{ selectedJob.fitAnalysis }}</p>

            <div class="mt-2 flex flex-wrap gap-1">
              <span v-for="s in selectedJob.matchingSkills" :key="'m-' + s" class="px-2 py-0.5 rounded text-xs bg-green-50 text-green-700 dark:bg-green-900/40 dark:text-green-300">{{ s }}</span>
              <span v-for="s in selectedJob.missingSkills" :key="'x-' + s" class="px-2 py-0.5 rounded text-xs bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300">{{ s }}</span>
            </div>
          </div>

          <div class="mt-4" v-if="selectedJob.tailoredBullets && selectedJob.tailoredBullets.length">
            <h3 class="font-semibold text-sm mb-1">Tailored Resume Bullets</h3>
            <ul class="list-disc list-inside text-sm text-gray-600 dark:text-gray-300 space-y-1">
              <li v-for="(b, i) in selectedJob.tailoredBullets" :key="i">{{ b }}</li>
            </ul>
          </div>

          <div class="mt-6" v-if="application">
            <EmailPreview
              :subject="application.emailSubject"
              :body="application.emailBody"
              :recruiter-email="application.recruiterEmail"
              :sending="sendingEmail"
              :message="emailMessage"
              :error="emailError"
              @send="onSendEmail"
            />
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, watch } from 'vue'
import JobCard from '../components/JobCard.vue'
import FitScoreBadge from '../components/FitScoreBadge.vue'
import EmailPreview from '../components/EmailPreview.vue'
import { getJobs, getCompanies, approveJob, skipJob, getApplications, sendApplicationEmail } from '../services/api'

const jobs = ref([])
const companies = ref([])
const loading = ref(false)
const selectedJob = ref(null)
const application = ref(null)
const sendingEmail = ref(false)
const emailMessage = ref('')
const emailError = ref(false)

const statuses = ['scraped', 'analysing', 'apply_recommended', 'apply_skipped', 'applied', 'replied', 'interview', 'offer', 'rejected']

const filters = reactive({
  company: '',
  minFitScore: 0,
  status: '',
  dateFrom: ''
})

let refreshTimer = null

async function loadJobs() {
  loading.value = true
  try {
    const params = {}
    if (filters.company) params.company = filters.company
    if (filters.minFitScore > 0) params.minFitScore = filters.minFitScore
    if (filters.status) params.status = filters.status
    if (filters.dateFrom) params.dateFrom = filters.dateFrom

    const res = await getJobs(params)
    jobs.value = res.data || []
  } catch (e) {
    jobs.value = []
  } finally {
    loading.value = false
  }
}

async function loadCompanies() {
  try {
    const res = await getCompanies()
    companies.value = (res.data || []).map((c) => c.name)
  } catch (e) {
    companies.value = []
  }
}

async function openPanel(job) {
  selectedJob.value = job
  application.value = null
  emailMessage.value = ''
  emailError.value = false

  try {
    const res = await getApplications()
    const found = (res.data || []).find((a) => a.jobId && (a.jobId._id === job._id || a.jobId === job._id))
    application.value = found || null
  } catch (e) {
    application.value = null
  }
}

function closePanel() {
  selectedJob.value = null
  application.value = null
}

async function approve(job) {
  try {
    await approveJob(job._id)
    await loadJobs()
  } catch (e) {
    // surfaced via console by interceptor
  }
}

async function skip(job) {
  try {
    await skipJob(job._id)
    await loadJobs()
  } catch (e) {
    // surfaced via console by interceptor
  }
}

async function onSendEmail({ subject, body, recruiterEmail }) {
  if (!application.value) return
  sendingEmail.value = true
  emailMessage.value = ''
  emailError.value = false

  try {
    application.value.emailSubject = subject
    application.value.emailBody = body
    await sendApplicationEmail(application.value._id, { recruiterEmail })
    emailMessage.value = 'Email sent successfully.'
    emailError.value = false
    await loadJobs()
  } catch (e) {
    emailMessage.value = e.message || 'Failed to send email.'
    emailError.value = true
  } finally {
    sendingEmail.value = false
  }
}

watch(filters, () => {
  loadJobs()
}, { deep: true })

onMounted(() => {
  loadJobs()
  loadCompanies()
  refreshTimer = setInterval(loadJobs, 30 * 60 * 1000)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
