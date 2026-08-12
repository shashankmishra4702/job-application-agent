<template>
  <div class="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800">
    <h4 class="font-semibold text-sm mb-2">Email Preview</h4>

    <div class="mb-3">
      <label class="block text-xs font-medium text-gray-500 mb-1">Recruiter Email</label>
      <input
        v-model="recruiterEmailLocal"
        type="email"
        placeholder="recruiter@company.com"
        class="w-full px-3 py-1.5 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900"
      />
    </div>

    <div class="mb-2">
      <label class="block text-xs font-medium text-gray-500 mb-1">Subject</label>
      <input
        v-model="subjectLocal"
        type="text"
        class="w-full px-3 py-1.5 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900"
      />
    </div>

    <div class="mb-3">
      <label class="block text-xs font-medium text-gray-500 mb-1">Body</label>
      <textarea
        v-model="bodyLocal"
        rows="8"
        class="w-full px-3 py-1.5 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900"
      ></textarea>
    </div>

    <button
      class="w-full px-4 py-2 text-sm font-medium rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
      :disabled="sending || !recruiterEmailLocal"
      @click="onSend"
    >
      {{ sending ? 'Sending…' : 'Send Email' }}
    </button>

    <p v-if="message" class="mt-2 text-xs" :class="error ? 'text-red-600' : 'text-green-600'">
      {{ message }}
    </p>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  subject: { type: String, default: '' },
  body: { type: String, default: '' },
  recruiterEmail: { type: String, default: '' },
  sending: { type: Boolean, default: false },
  message: { type: String, default: '' },
  error: { type: Boolean, default: false }
})

const emit = defineEmits(['send'])

const subjectLocal = ref(props.subject)
const bodyLocal = ref(props.body)
const recruiterEmailLocal = ref(props.recruiterEmail)

watch(() => props.subject, (v) => { subjectLocal.value = v })
watch(() => props.body, (v) => { bodyLocal.value = v })
watch(() => props.recruiterEmail, (v) => { recruiterEmailLocal.value = v })

function onSend() {
  emit('send', {
    subject: subjectLocal.value,
    body: bodyLocal.value,
    recruiterEmail: recruiterEmailLocal.value
  })
}
</script>
