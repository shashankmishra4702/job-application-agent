const express = require('express')
const router = express.Router()

const Job = require('../models/Job')
const { chatAboutJob } = require('../services/gemini')
const resume = require('../../data/resume.json')

// POST /api/chat - body: { jobId, message, history[] }
router.post('/', async (req, res) => {
  try {
    const { jobId, message, history } = req.body

    if (!jobId || !message) {
      return res.status(400).json({ success: false, error: 'jobId and message are required' })
    }

    const job = await Job.findById(jobId)
    if (!job) return res.status(404).json({ success: false, error: 'Job not found' })

    const reply = await chatAboutJob(job, resume, message, history || [])
    if (reply === null) {
      return res.status(502).json({ success: false, error: 'Gemini chat failed' })
    }

    res.json({ success: true, data: { reply } })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router
