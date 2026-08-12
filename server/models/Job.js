const mongoose = require('mongoose')

const jobSchema = new mongoose.Schema({
  jobId: { type: String, unique: true },
  title: String,
  company: String,
  companyDomain: String,
  location: String,
  jobType: String,
  description: String,
  url: String,
  source: String,
  postedDate: Date,
  scrapedDate: { type: Date, default: Date.now },
  employeeCount: Number,
  fitScore: { type: Number, default: null },
  fitAnalysis: String,
  matchingSkills: [String],
  missingSkills: [String],
  shouldApply: Boolean,
  tailoredBullets: [String],
  status: {
    type: String,
    enum: ['scraped', 'analysing', 'apply_recommended',
      'apply_skipped', 'applied', 'replied',
      'interview', 'offer', 'rejected'],
    default: 'scraped'
  },
  isNew: { type: Boolean, default: true }
}, { timestamps: true, suppressReservedKeysWarning: true })

module.exports = mongoose.model('Job', jobSchema)
