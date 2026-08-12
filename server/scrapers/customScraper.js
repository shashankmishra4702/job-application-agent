const puppeteer = require('puppeteer')
const crypto = require('crypto')
const Job = require('../models/Job')

const JOB_KEYWORDS = ['job', 'career', 'opening', 'position', 'role', 'vacancy']
const TITLE_KEYWORDS = ['software', 'backend', 'sde', 'developer', 'engineer', 'node', 'fullstack', 'full-stack', 'full stack']

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`)
}

function makeJobId(companyName, title, url) {
  return crypto.createHash('md5').update(`${companyName}${title}${url}`).digest('hex')
}

function passesTitleFilter(title) {
  const lower = (title || '').toLowerCase()
  return TITLE_KEYWORDS.some((kw) => lower.includes(kw))
}

async function extractJobLinks(page, baseUrl) {
  return page.evaluate((keywords, baseUrl) => {
    const results = []
    const seen = new Set()

    const isJobRelated = (text) => {
      const lower = (text || '').toLowerCase()
      return keywords.some((kw) => lower.includes(kw))
    }

    // Links containing keywords in href or text
    document.querySelectorAll('a').forEach((a) => {
      const href = a.getAttribute('href') || ''
      const text = a.textContent || ''
      const className = a.className || ''
      if (isJobRelated(href) || isJobRelated(text) || isJobRelated(className)) {
        try {
          const absolute = new URL(href, baseUrl).href
          if (!seen.has(absolute)) {
            seen.add(absolute)
            results.push({ title: text.trim(), url: absolute })
          }
        } catch (e) {
          // ignore invalid URLs
        }
      }
    })

    // Elements with class names containing job-related keywords that wrap links
    const classKeywords = ['job', 'career', 'position', 'opening', 'role']
    document.querySelectorAll('[class]').forEach((el) => {
      const className = (el.className && el.className.toString) ? el.className.toString().toLowerCase() : ''
      if (classKeywords.some((kw) => className.includes(kw))) {
        const link = el.tagName === 'A' ? el : el.querySelector('a')
        if (link) {
          const href = link.getAttribute('href') || ''
          const text = link.textContent || el.textContent || ''
          try {
            const absolute = new URL(href, baseUrl).href
            if (href && !seen.has(absolute)) {
              seen.add(absolute)
              results.push({ title: text.trim(), url: absolute })
            }
          } catch (e) {
            // ignore invalid URLs
          }
        }
      }
    })

    return results
  }, JOB_KEYWORDS, baseUrl)
}

async function extractJobDetail(page) {
  return page.evaluate(() => {
    const getText = (selectors) => {
      for (const sel of selectors) {
        const el = document.querySelector(sel)
        if (el && el.textContent.trim()) return el.textContent.trim()
      }
      return ''
    }

    const title = getText(['h1', '.job-title', '.title', '[class*="title"]'])
    const location = getText(['.location', '[class*="location"]', '.job-location'])
    const description = getText(['.job-description', '[class*="description"]', 'main', 'article', 'body'])

    return { title, location, description }
  })
}

async function navigateWithRetry(page, url) {
  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 })
    return true
  } catch (err) {
    log(`Navigation failed for ${url}: ${err.message}. Retrying in 5s...`)
    await new Promise((r) => setTimeout(r, 5000))
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 })
      return true
    } catch (retryErr) {
      log(`Retry failed for ${url}: ${retryErr.message}. Skipping.`)
      return false
    }
  }
}

async function scrapeCompany(company, browser) {
  log(`Scraping ${company.name}...`)
  const savedJobs = []
  const page = await browser.newPage()

  try {
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36')

    const loaded = await navigateWithRetry(page, company.careerPageUrl)
    if (!loaded) return savedJobs

    const links = await extractJobLinks(page, company.careerPageUrl)
    log(`Found ${links.length} candidate job links for ${company.name}`)

    for (const link of links) {
      const jobId = makeJobId(company.name, link.title, link.url)

      const existing = await Job.findOne({ jobId })
      if (existing) continue

      if (!passesTitleFilter(link.title)) continue

      const detailPage = await browser.newPage()
      let detail = { title: link.title, location: '', description: '' }
      try {
        const detailLoaded = await navigateWithRetry(detailPage, link.url)
        if (detailLoaded) {
          detail = await extractJobDetail(detailPage)
          if (!detail.title) detail.title = link.title
        }
      } catch (err) {
        log(`Failed to extract detail for ${link.url}: ${err.message}`)
      } finally {
        await detailPage.close()
      }

      if (!passesTitleFilter(detail.title)) continue

      const job = new Job({
        jobId,
        title: detail.title,
        company: company.name,
        companyDomain: company.domain,
        location: detail.location,
        description: detail.description,
        url: link.url,
        source: 'custom',
        scrapedDate: new Date(),
        employeeCount: company.employeeCount,
        status: 'scraped'
      })

      await job.save()
      savedJobs.push(job)
      log(`Saved job "${job.title}" at ${company.name}`)
    }
  } catch (err) {
    log(`Error scraping ${company.name}: ${err.message}`)
  } finally {
    await page.close()
  }

  return savedJobs
}

module.exports = {
  scrapeCompany,
  makeJobId,
  passesTitleFilter,
  log
}
