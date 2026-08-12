require('dotenv').config()

const connectDB = require('../config/db')
const { runAllScrapers } = require('../scrapers/index')

async function run() {
  await connectDB()
  await runAllScrapers()
  process.exit(0)
}

run().catch((err) => {
  console.error(`[${new Date().toISOString()}] Scrape run failed: ${err.message}`)
  process.exit(1)
})
