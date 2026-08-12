const express = require('express')
const router = express.Router()

const Application = require('../models/Application')
const Job = require('../models/Job')
const { sendEmail } = require('../services/emailSender')
const { sendFollowUp } = require('../services/followUp')

const PIPELINE_STATUSES = ['scraped', 'apply_recommended', 'applied', 'replied', 'interview', 'offer', 'rejected']

// GET /api/applications - all applications, job details populated
router.get('/', async (req, res) => {
  try {
    const applications = await Application.find().populate('jobId').sort({ createdAt: -1 })
    res.json({ success: true, data: applications })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// GET /api/applications/pipeline - jobs grouped by status for Kanban
router.get('/pipeline', async (req, res) => {
  try {
    const jobs = await Job.find({ status: { $in: PIPELINE_STATUSES } }).sort({ scrapedDate: -1 })

    const grouped = {}
    PIPELINE_STATUSES.forEach((status) => { grouped[status] = [] })
    jobs.forEach((job) => {
      if (grouped[job.status]) grouped[job.status].push(job)
    })

    res.json({ success: true, data: grouped })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// POST /api/applications/:id/send - send the approved email via Gmail SMTP
router.post('/:id/send', async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).populate('jobId')
    if (!application) return res.status(404).json({ success: false, error: 'Application not found' })

    const { recruiterEmail, recruiterName } = req.body
    if (recruiterEmail) application.recruiterEmail = recruiterEmail
    if (recruiterName) application.recruiterName = recruiterName

    if (!application.recruiterEmail) {
      return res.status(400).json({ success: false, error: 'Recruiter email is required to send' })
    }

    const result = await sendEmail(application.recruiterEmail, application.emailSubject, application.emailBody)
    if (!result.success) {
      return res.status(502).json({ success: false, error: result.error })
    }

    application.sentAt = new Date()
    application.approvedByUser = true
    application.statusHistory.push({ status: 'sent', note: `Email sent, messageId: ${result.messageId}` })
    await application.save()

    if (application.jobId) {
      await Job.findByIdAndUpdate(application.jobId._id || application.jobId, { status: 'applied' })
    }

    res.json({ success: true, data: { application, messageId: result.messageId } })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// PATCH /api/applications/:id - update status, notes manually
router.patch('/:id', async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).populate('jobId')
    if (!application) return res.status(404).json({ success: false, error: 'Application not found' })

    const { status, notes } = req.body

    if (notes !== undefined) application.notes = notes

    if (status && PIPELINE_STATUSES.includes(status)) {
      application.statusHistory.push({ status, note: 'Status updated manually' })
      await application.save()
      if (application.jobId) {
        await Job.findByIdAndUpdate(application.jobId._id || application.jobId, { status })
      }
    } else {
      await application.save()
    }

    const updated = await Application.findById(req.params.id).populate('jobId')
    res.json({ success: true, data: updated })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// POST /api/applications/:id/followup - send follow-up email (requires approvedByUser)
router.post('/:id/followup', async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
    if (!application) return res.status(404).json({ success: false, error: 'Application not found' })

    if (!application.approvedByUser) {
      return res.status(403).json({ success: false, error: 'Follow-up requires manual approval (approvedByUser must be true)' })
    }

    const result = await sendFollowUp(application._id)
    if (!result.success) {
      return res.status(502).json({ success: false, error: result.error })
    }

    res.json({ success: true, data: result.data })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router
