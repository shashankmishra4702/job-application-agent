import { createRouter, createWebHistory } from 'vue-router'

import Jobs from '../views/Jobs.vue'
import Pipeline from '../views/Pipeline.vue'
import Analytics from '../views/Analytics.vue'
import Chat from '../views/Chat.vue'

const routes = [
  { path: '/', redirect: '/jobs' },
  { path: '/jobs', name: 'Jobs', component: Jobs },
  { path: '/pipeline', name: 'Pipeline', component: Pipeline },
  { path: '/analytics', name: 'Analytics', component: Analytics },
  { path: '/chat', name: 'Chat', component: Chat }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
