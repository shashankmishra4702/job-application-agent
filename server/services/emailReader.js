const Imap = require('imap')
const { simpleParser } = require('mailparser')

const Application = require('../models/Application')
const Job = require('../models/Job')

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`)
}

function extractEmailAddress(fromField) {
  if (!fromField) return ''
  const match = fromField.match(/<([^>]+)>/)
  return (match ? match[1] : fromField).trim().toLowerCase()
}

function openInbox(imap) {
  return new Promise((resolve, reject) => {
    imap.openBox('INBOX', false, (err, box) => {
      if (err) return reject(err)
      resolve(box)
    })
  })
}

function searchUnseen(imap, since) {
  return new Promise((resolve, reject) => {
    imap.search(['UNSEEN', ['SINCE', since]], (err, results) => {
      if (err) return reject(err)
      resolve(results || [])
    })
  })
}

function fetchMessages(imap, uids) {
  return new Promise((resolve, reject) => {
    if (!uids.length) return resolve([])

    const messages = []
    const fetch = imap.fetch(uids, { bodies: '' })

    fetch.on('message', (msg) => {
      msg.on('body', (stream) => {
        simpleParser(stream, (err, parsed) => {
          if (!err) messages.push(parsed)
        })
      })
    })

    fetch.once('error', (err) => reject(err))
    fetch.once('end', () => {
      // give parsers a tick to finish
      setTimeout(() => resolve(messages), 1000)
    })
  })
}

async function processMessage(parsed) {
  const fromEmail = extractEmailAddress(parsed.from && parsed.from.text)
  if (!fromEmail) return

  const application = await Application.findOne({ recruiterEmail: fromEmail })
  if (!application) return

  application.replies.push({
    receivedAt: parsed.date || new Date(),
    subject: parsed.subject || '',
    body: parsed.text || '',
    fromEmail
  })
  application.lastReplyAt = parsed.date || new Date()
  application.statusHistory.push({ status: 'replied', note: `Reply received from ${fromEmail}` })
  await application.save()

  if (application.jobId) {
    const job = await Job.findById(application.jobId)
    if (job) {
      job.status = 'replied'
      await job.save()
      log(`Reply detected from ${fromEmail} for ${job.company}`)
    } else {
      log(`Reply detected from ${fromEmail}`)
    }
  }
}

async function checkEmailReplies() {
  return new Promise((resolve) => {
    const imap = new Imap({
      user: process.env.IMAP_USER,
      password: process.env.IMAP_PASSWORD,
      host: process.env.IMAP_HOST,
      port: Number(process.env.IMAP_PORT) || 993,
      tls: true,
      tlsOptions: { rejectUnauthorized: false }
    })

    imap.once('ready', async () => {
      try {
        await openInbox(imap)

        const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        const uids = await searchUnseen(imap, since)
        log(`Found ${uids.length} unseen emails from last 30 days`)

        const messages = await fetchMessages(imap, uids)
        for (const parsed of messages) {
          await processMessage(parsed)
        }
      } catch (err) {
        log(`Error checking email replies: ${err.message}`)
      } finally {
        imap.end()
      }
    })

    imap.once('error', (err) => {
      log(`IMAP connection error: ${err.message}`)
      resolve()
    })

    imap.once('end', () => {
      resolve()
    })

    imap.connect()
  })
}

module.exports = {
  checkEmailReplies
}
