require('dotenv').config()

const connectDB = require('../config/db')
const { seedCompanies } = require('../scrapers/index')

async function run() {
  await connectDB()
  await seedCompanies()
  process.exit(0)
}

run().catch((err) => {
  console.error(`[${new Date().toISOString()}] Seed failed: ${err.message}`)
  process.exit(1)
})
