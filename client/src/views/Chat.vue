<template>
  <div>
    <h1 class="text-2xl font-bold mb-4">Chat</h1>

    <div class="mb-4">
      <label class="block text-xs font-medium text-gray-500 mb-1">Select a job</label>
      <select v-model="selectedJobId" class="w-full md:w-96 px-3 py-2 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900">
        <option value="">— Choose a job —</option>
        <option v-for="job in jobs" :key="job._id" :value="job._id">{{ job.company }} — {{ job.title }}</option>
      </select>
    </div>

    <div v-if="selectedJobId" class="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-col h-[60vh]">
      <div class="flex-1 overflow-y-auto p-4 space-y-3" ref="messagesEl">
        <div v-if="!messages.length" class="text-sm text-gray-400 text-center mt-8">
          Ask the career coach anything about this job.
        </div>

        <div
          v-for="(msg, i) in messages"
          :key="i"
          class="flex"
          :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
        >
          <div
            class="max-w-[75%] px-4 py-2 rounded-lg text-sm whitespace-pre-line"
            :class="msg.role === 'user'
              ? 'bg-blue-600 text-white rounded-br-none'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded-bl-none'"
          >
            {{ msg.content }}
          </div>
        </div>

        <div v-if="loading" class="flex justify-start">
          <div class="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-sm text-gray-500">
            <span class="animate-pulse">Thinking…</span>
          </div>
        </div>
      </div>

      <div class="border-t border-gray-200 dark:border-gray-700 p-3">
        <div class="flex flex-wrap gap-2 mb-3">
          <button
            v-for="suggestion in suggestions"
            :key="suggestion"
            class="px-3 py-1 text-xs rounded-full border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
            @click="sendMessage(suggestion)"
          >
            {{ suggestion }}
          </button>
        </div>

        <form class="flex gap-2" @submit.prevent="sendMessage(inputText)">
          <input
            v-model="inputText"
            type="text"
            placeholder="Type a message…"
            class="flex-1 px-3 py-2 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900"
          />
          <button
            type="submit"
            class="px-4 py-2 text-sm font-medium rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
            :disabled="loading || !inputText.trim()"
          >
            Send
          </button>
        </form>
      </div>
    </div>

    <div v-else class="text-sm text-gray-500">Select a job to start chatting with the Gemini career coach.</div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { getJobs, sendChatMessage } from '../services/api'

const jobs = ref([])
const selectedJobId = ref('')
const inputText = ref('')
const loading = ref(false)
const messagesEl = ref(null)

// Conversation history maintained per job in component state
const conversations = ref({})

const suggestions = [
  'What should I prepare?',
  "What's missing from my resume?",
  'Write a cover letter',
  'What salary should I expect?'
]

const messages = ref([])

watch(selectedJobId, (id) => {
  if (!conversations.value[id]) conversations.value[id] = []
  messages.value = conversations.value[id]
})

async function loadJobs() {
  try {
    const res = await getJobs()
    jobs.value = res.data || []
  } catch (e) {
    jobs.value = []
  }
}

async function scrollToBottom() {
  await nextTick()
  if (messagesEl.value) messagesEl.value.scrollTop = messagesEl.value.scrollHeight
}

async function sendMessage(text) {
  const trimmed = (text || '').trim()
  if (!trimmed || !selectedJobId.value || loading.value) return

  const history = conversations.value[selectedJobId.value]
  history.push({ role: 'user', content: trimmed })
  inputText.value = ''
  await scrollToBottom()

  loading.value = true
  try {
    const res = await sendChatMessage({
      jobId: selectedJobId.value,
      message: trimmed,
      history: history.map((m) => ({ role: m.role, content: m.content }))
    })
    history.push({ role: 'assistant', content: res.data.reply })
  } catch (e) {
    history.push({ role: 'assistant', content: `Sorry, something went wrong: ${e.message}` })
  } finally {
    loading.value = false
    await scrollToBottom()
  }
}

loadJobs()
</script>
