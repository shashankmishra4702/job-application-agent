const mongoose = require('mongoose')

const MAX_RETRIES = 3
const RETRY_DELAY_MS = 5000

async function connectDB(retriesLeft = MAX_RETRIES) {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log(`[${new Date().toISOString()}] MongoDB connected: ${process.env.MONGODB_URI}`)
  } catch (err) {
    console.error(`[${new Date().toISOString()}] MongoDB connection error: ${err.message}`)
    if (retriesLeft > 0) {
      console.log(`[${new Date().toISOString()}] Retrying MongoDB connection in ${RETRY_DELAY_MS / 1000}s... (${retriesLeft} retries left)`)
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
      return connectDB(retriesLeft - 1)
    }
    console.error(`[${new Date().toISOString()}] MongoDB connection failed after ${MAX_RETRIES} retries. Exiting.`)
    process.exit(1)
  }
}

module.exports = connectDB
