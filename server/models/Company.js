const mongoose = require('mongoose')

const companySchema = new mongoose.Schema({
  name: String,
  domain: String,
  careerPageUrl: String,
  logoUrl: String,
  employeeCount: Number,
  isActive: { type: Boolean, default: true },
  lastScrapedAt: Date,
  totalJobsFound: { type: Number, default: 0 }
}, { timestamps: true })

module.exports = mongoose.model('Company', companySchema)
