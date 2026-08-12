const mongoose = require('mongoose')

const applicationSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  recruiterName: String,
  recruiterEmail: String,
  emailSubject: String,
  emailBody: String,
  sentAt: Date,
  followUpSent: { type: Boolean, default: false },
  followUpSentAt: Date,
  followUpBody: String,
  needsFollowUp: { type: Boolean, default: false },
  replies: [{
    receivedAt: Date,
    subject: String,
    body: String,
    fromEmail: String
  }],
  lastReplyAt: Date,
  statusHistory: [{
    status: String,
    changedAt: { type: Date, default: Date.now },
    note: String
  }],
  notes: String,
  approvedByUser: { type: Boolean, default: false }
}, { timestamps: true })

module.exports = mongoose.model('Application', applicationSchema)
