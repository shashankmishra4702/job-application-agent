const express = require('express')
const router = express.Router()

const Company = require('../models/Company')

// GET /api/companies - all companies
router.get('/', async (req, res) => {
  try {
    const companies = await Company.find().sort({ name: 1 })
    res.json({ success: true, data: companies })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// GET /api/companies/:id - single company
router.get('/:id', async (req, res) => {
  try {
    const company = await Company.findById(req.params.id)
    if (!company) return res.status(404).json({ success: false, error: 'Company not found' })
    res.json({ success: true, data: company })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// PATCH /api/companies/:id - update isActive etc.
router.patch('/:id', async (req, res) => {
  try {
    const { isActive } = req.body
    const update = {}
    if (isActive !== undefined) update.isActive = isActive

    const company = await Company.findByIdAndUpdate(req.params.id, update, { new: true })
    if (!company) return res.status(404).json({ success: false, error: 'Company not found' })

    res.json({ success: true, data: company })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router
