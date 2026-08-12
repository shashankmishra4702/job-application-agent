const nodemailer = require('nodemailer')

const Application = require('../models/Application')
const Job = require('../models/Job')

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
})

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`)
}

async function sendEmail(to, subject, body) {
  try {
    const info = await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to,
      subject,
      text: body
    })

    log(`Email sent to ${to} (messageId: ${info.messageId})`)
    return { success: true, messageId: info.messageId }
  } catch (err) {
    log(`Failed to send email to ${to}: ${err.message}`)
    return { success: false, error: err.message }
  }
}

// Convenience wrapper that also updates Application + Job records (used outside the route's manual flow)
async function sendApplicationEmail(applicationId) {
  const application = await Application.findById(applicationId).populate('jobId')
  if (!application) return { success: false, error: 'Application not found' }
  if (!application.recruiterEmail) return { success: false, error: 'Recruiter email missing' }

  const result = await sendEmail(application.recruiterEmail, application.emailSubject, application.emailBody)
  if (!result.success) return result

  application.sentAt = new Date()
  application.approvedByUser = true
  application.statusHistory.push({ status: 'sent', note: `Email sent, messageId: ${result.messageId}` })
  await application.save()

  if (application.jobId) {
    await Job.findByIdAndUpdate(application.jobId._id || application.jobId, { status: 'applied' })
  }

  return { success: true, messageId: result.messageId, data: application }
}

module.exports = {
  transporter,
  sendEmail,
  sendApplicationEmail
}
