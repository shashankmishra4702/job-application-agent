<template>
  <div>
    <h1 class="text-2xl font-bold mb-4">Pipeline</h1>
    <p class="text-sm text-gray-500 mb-4">Drag a card to a new column to update its status.</p>

    <div v-if="loading" class="text-sm text-gray-500">Loading pipeline…</div>

    <div v-else class="flex gap-4 overflow-x-auto pb-4">
      <KanbanColumn
        v-for="col in columns"
        :key="col.status"
        :title="col.title"
        :status="col.status"
        :jobs="grouped[col.status] || []"
        @moved="onMoved"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import KanbanColumn from '../components/KanbanColumn.vue'
import { getPipeline, getApplications, updateApplication } from '../services/api'

const columns = [
  { status: 'scraped', title: 'Scraped' },
  { status: 'apply_recommended', title: 'Apply Recommended' },
  { status: 'applied', title: 'Applied' },
  { status: 'replied', title: 'Replied' },
  { status: 'interview', title: 'Interview' },
  { status: 'offer', title: 'Offer' },
  { status: 'rejected', title: 'Rejected' }
]

const loading = ref(false)
const grouped = reactive({})
let applicationsByJobId = {}

async function loadPipeline() {
  loading.value = true
  try {
    const [pipelineRes, applicationsRes] = await Promise.all([getPipeline(), getApplications()])

    Object.keys(pipelineRes.data || {}).forEach((status) => {
      grouped[status] = pipelineRes.data[status]
    })

    applicationsByJobId = {}
    ;(applicationsRes.data || []).forEach((app) => {
      const jobId = app.jobId && (app.jobId._id || app.jobId)
      if (jobId) applicationsByJobId[jobId] = app
    })
  } catch (e) {
    // handled by interceptor logging
  } finally {
    loading.value = false
  }
}

async function onMoved({ job, newStatus }) {
  const application = applicationsByJobId[job._id]
  if (!application) {
    await loadPipeline()
    return
  }

  try {
    await updateApplication(application._id, { status: newStatus })
  } catch (e) {
    // revert by reloading
  } finally {
    await loadPipeline()
  }
}

onMounted(loadPipeline)
</script>
