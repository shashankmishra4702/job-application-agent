const Application = require('../models/Application')
const { sendEmail } = require('./emailSender')

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`)
}

const FOLLOW_UP_DAYS = Number(process.env.FOLLOW_UP_DAYS) || 7

// Sends a follow-up email for an application. Requires approvedByUser === true
// (manual approval is enforced by the calling route — this function trusts the caller).
async function sendFollowUp(applicationId) {
  const application = await Application.findById(applicationId).populate('jobId')
  if (!application) return { success: false, error: 'Application not found' }

  if (!application.approvedByUser) {
    return { success: false, error: 'Follow-up requires manual approval (approvedByUser must be true)' }
  }

  if (application.followUpSent) {
    return { success: false, error: 'Follow-up already sent for this application' }
  }

  if (!application.recruiterEmail) {
    return { success: false, error: 'Recruiter email missing' }
  }

  const followUpBody = application.followUpBody ||
    `Hi ${application.recruiterName || 'there'},\n\nJust following up on my note from ${FOLLOW_UP_DAYS} days ago about the role. Still very interested — happy to share more about my background if useful.\n\nBest,\nShashank`

  const subject = `Following up: ${application.emailSubject || 'My application'}`

  const result = await sendEmail(application.recruiterEmail, subject, followUpBody)
  if (!result.success) return { success: false, error: result.error }

  application.followUpSent = true
  application.followUpSentAt = new Date()
  application.followUpBody = followUpBody
  application.statusHistory.push({ status: 'followup_sent', note: `Follow-up sent, messageId: ${result.messageId}` })
  await application.save()

  log(`Follow-up email sent for application ${application._id}`)
  return { success: true, data: application }
}

// Flags applications that are eligible for follow-up (no reply after FOLLOW_UP_DAYS, none sent yet)
async function flagFollowUpCandidates() {
  const cutoff = new Date(Date.now() - FOLLOW_UP_DAYS * 24 * 60 * 60 * 1000)

  const result = await Application.updateMany(
    { sentAt: { $lt: cutoff }, followUpSent: false, 'replies.0': { $exists: false } },
    { $set: { needsFollowUp: true } }
  )

  log(`Flagged ${result.modifiedCount || result.nModified || 0} applications as needing follow-up`)
  return result
}

module.exports = {
  sendFollowUp,
  flagFollowUpCandidates
}
