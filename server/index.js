require('dotenv').config()

const express = require('express')
const cors = require('cors')

const connectDB = require('./config/db')
const errorHandler = require('./middleware/errorHandler')
const { startScheduler } = require('./scheduler/cron')
const { seedCompanies } = require('./scrapers/index')

const jobsRoutes = require('./routes/jobs')
const applicationsRoutes = require('./routes/applications')
const companiesRoutes = require('./routes/companies')
const analyticsRoutes = require('./routes/analytics')
const chatRoutes = require('./routes/chat')

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`)
}

async function start() {
  // 1. dotenv config (done above)

  // 2. Connect to MongoDB
  await connectDB()

  const app = express()

  // 3. CORS
  app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))

  // 4. express.json() middleware
  app.use(express.json())

  // 5. Mount all routes under /api
  app.use('/api/jobs', jobsRoutes)
  app.use('/api/applications', applicationsRoutes)
  app.use('/api/companies', companiesRoutes)
  app.use('/api/analytics', analyticsRoutes)
  app.use('/api/chat', chatRoutes)

  app.get('/api/health', (req, res) => {
    res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } })
  })

  // 6. Error handler middleware
  app.use(errorHandler)

  // 7. Start scheduler (cron jobs)
  startScheduler()

  // 8. Seed companies from data/companies.json on startup
  try {
    await seedCompanies()
  } catch (err) {
    log(`Company seeding failed: ${err.message}`)
  }

  // 9. Listen on PORT from .env
  const PORT = process.env.PORT || 3000
  app.listen(PORT, () => {
    log(`Server listening on port ${PORT}`)
  })
}

start().catch((err) => {
  log(`Fatal startup error: ${err.message}`)
  process.exit(1)
})
