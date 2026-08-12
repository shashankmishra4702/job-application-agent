const express = require('express')
const router = express.Router()

const Job = require('../models/Job')
const Application = require('../models/Application')

// GET /api/analytics/summary
router.get('/summary', async (req, res) => {
  try {
    const [totalScraped, totalApplied, totalInterviews, totalOffers] = await Promise.all([
      Job.countDocuments(),
      Job.countDocuments({ status: 'applied' }),
      Job.countDocuments({ status: 'interview' }),
      Job.countDocuments({ status: 'offer' })
    ])

    const totalReplied = await Application.countDocuments({ 'replies.0': { $exists: true } })
    const totalSent = await Application.countDocuments({ sentAt: { $ne: null } })

    const responseRate = totalSent > 0 ? Number(((totalReplied / totalSent) * 100).toFixed(1)) : 0

    res.json({
      success: true,
      data: {
        totalScraped,
        totalApplied,
        totalReplied,
        totalInterviews,
        totalOffers,
        responseRate
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// GET /api/analytics/fitscores
router.get('/fitscores', async (req, res) => {
  try {
    const jobs = await Job.find({ fitScore: { $ne: null } }, 'fitScore')

    const distribution = { high: 0, medium: 0, low: 0 }
    jobs.forEach((job) => {
      if (job.fitScore >= 80) distribution.high++
      else if (job.fitScore >= 60) distribution.medium++
      else distribution.low++
    })

    res.json({ success: true, data: distribution })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// GET /api/analytics/by-company
router.get('/by-company', async (req, res) => {
  try {
    const result = await Job.aggregate([
      {
        $group: {
          _id: '$company',
          jobsFound: { $sum: 1 },
          avgFitScore: { $avg: '$fitScore' },
          applicationsSent: {
            $sum: { $cond: [{ $eq: ['$status', 'applied'] }, 1, 0] }
          }
        }
      },
      { $sort: { avgFitScore: -1 } }
    ])

    const data = result.map((r) => ({
      company: r._id,
      jobsFound: r.jobsFound,
      applicationsSent: r.applicationsSent,
      avgFitScore: r.avgFitScore ? Number(r.avgFitScore.toFixed(1)) : null
    }))

    res.json({ success: true, data })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// GET /api/analytics/timeline
router.get('/timeline', async (req, res) => {
  try {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

    const result = await Job.aggregate([
      { $match: { scrapedDate: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$scrapedDate' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ])

    const data = result.map((r) => ({ date: r._id, count: r.count }))

    res.json({ success: true, data })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router
