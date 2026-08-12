const cron = require('node-cron')

const { runAllScrapers } = require('../scrapers/index')
const { checkEmailReplies } = require('../services/emailReader')
const { flagFollowUpCandidates } = require('../services/followUp')

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`)
}

function startScheduler() {
  // Job 1: Run full scraper pipeline daily at 9am
  cron.schedule('0 9 * * *', async () => {
    log('[CRON] Starting daily scrape...')
    try {
      await runAllScrapers()
    } catch (err) {
      log(`[CRON] Scrape run failed: ${err.message}`)
    }
  })

  // Job 2: Check for email replies every 2 hours
  cron.schedule('0 */2 * * *', async () => {
    log('[CRON] Checking for email replies...')
    try {
      await checkEmailReplies()
    } catch (err) {
      log(`[CRON] Email reply check failed: ${err.message}`)
    }
  })

  // Job 3: Flag applications needing follow-up daily at 10am
  cron.schedule('0 10 * * *', async () => {
    log('[CRON] Checking for follow-up candidates...')
    try {
      await flagFollowUpCandidates()
    } catch (err) {
      log(`[CRON] Follow-up flagging failed: ${err.message}`)
    }
  })

  log('[CRON] Scheduler started: scrape@9am daily, replies@every 2h, followup-flag@10am daily')
}

module.exports = { startScheduler }
