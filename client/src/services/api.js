import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:3000'
})

api.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.error || error.message || 'Request failed'
    console.error(`[API error] ${message}`)
    return Promise.reject(new Error(message))
  }
)

// Jobs
export const getJobs = (params) => api.get('/api/jobs', { params })
export const getNewJobs = () => api.get('/api/jobs/new')
export const getJob = (id) => api.get(`/api/jobs/${id}`)
export const analyseJob = (id) => api.post(`/api/jobs/${id}/analyse`)
export const approveJob = (id, payload) => api.post(`/api/jobs/${id}/approve`, payload)
export const skipJob = (id) => api.post(`/api/jobs/${id}/skip`)

// Applications
export const getApplications = () => api.get('/api/applications')
export const getPipeline = () => api.get('/api/applications/pipeline')
export const sendApplicationEmail = (id, payload) => api.post(`/api/applications/${id}/send`, payload)
export const updateApplication = (id, payload) => api.patch(`/api/applications/${id}`, payload)
export const sendFollowUp = (id) => api.post(`/api/applications/${id}/followup`)

// Companies
export const getCompanies = () => api.get('/api/companies')

// Analytics
export const getAnalyticsSummary = () => api.get('/api/analytics/summary')
export const getFitScoreDistribution = () => api.get('/api/analytics/fitscores')
export const getAnalyticsByCompany = () => api.get('/api/analytics/by-company')
export const getAnalyticsTimeline = () => api.get('/api/analytics/timeline')

// Chat
export const sendChatMessage = (payload) => api.post('/api/chat', payload)

export default api
