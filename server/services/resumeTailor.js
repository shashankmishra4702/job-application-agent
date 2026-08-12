const Job = require('../models/Job')
const { generateTailoredBullets } = require('./gemini')
const resume = require('../../data/resume.json')

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`)
}

async function tailorBulletsForJob(jobId) {
  const job = await Job.findById(jobId)
  if (!job) return { success: false, error: 'Job not found' }

  const result = await generateTailoredBullets(job.description, resume)
  if (!result || !result.tailoredBullets) {
    log(`Failed to generate tailored bullets for "${job.title}" at ${job.company}`)
    return { success: false, error: 'Gemini tailoring failed' }
  }

  job.tailoredBullets = result.tailoredBullets
  await job.save()

  log(`Generated tailored bullets for "${job.title}" at ${job.company}`)
  return { success: true, data: job.tailoredBullets }
}

module.exports = {
  tailorBulletsForJob
}
