# Job Application Agent

A full-stack autonomous job application pipeline. It scrapes job listings from 50 company
career pages daily, scores each job description against a resume using the Gemini API,
drafts personalised cold emails, sends them via Gmail SMTP, tracks the entire pipeline in
MongoDB, watches the inbox for replies over IMAP, and visualises everything in a Vue.js
Kanban dashboard with analytics and a per-job Gemini chat assistant.

## Architecture Overview

```
job-application-agent/
├── server/            Express REST API
│   ├── config/        MongoDB connection (with retry)
│   ├── models/        Mongoose schemas: Job, Application, Company
│   ├── scrapers/      Puppeteer-based custom scraper + orchestrator
│   ├── services/      Gemini, email sender/reader, resume tailoring, follow-ups
│   ├── routes/        /api/jobs, /api/applications, /api/companies, /api/analytics, /api/chat
│   ├── scheduler/     node-cron jobs (daily scrape, reply checks, follow-up flagging)
│   └── middleware/    Centralised error handler
├── client/            Vue 3 + Vite + TailwindCSS dashboard
│   └── src/
│       ├── views/     Jobs, Pipeline (Kanban), Analytics, Chat
│       ├── components/Navbar, JobCard, KanbanColumn, FitScoreBadge, EmailPreview
│       └── services/  Centralised Axios API client
└── data/              resume.json (candidate profile) and companies.json (50 target companies)
```

### Pipeline flow

1. **Scrape** — `node-cron` triggers `runAllScrapers()` daily at 9am. Puppeteer visits each
   active company's career page, extracts job links matching keyword heuristics, opens each
   detail page, and stores new jobs (deduplicated by an md5 `jobId`) that pass a title keyword
   filter.
2. **Analyse** — Each new job is sent to Gemini (`analyseJobFit`) which returns a 0–100 fit
   score, matching/missing skills, a summary, and a recommendation.
3. **Draft** — Jobs scoring at or above `FIT_SCORE_THRESHOLD` (default 60) get a Gemini-written
   cold email saved as an `Application` document with `approvedByUser: false`.
4. **Approve & Send** — Nothing is ever sent automatically. A human reviews the draft in the
   dashboard, edits it if needed, supplies the recruiter's email, and clicks **Send Email**,
   which uses Nodemailer + Gmail SMTP.
5. **Track replies** — Every two hours, an IMAP job scans unseen inbox messages from the last
   30 days, matches senders against known recruiter emails, and appends replies to the
   relevant `Application`, flipping the job's status to `replied`.
6. **Follow up** — Applications with no reply after `FOLLOW_UP_DAYS` (default 7) are flagged.
   Sending the follow-up still requires `approvedByUser: true` and an explicit dashboard action.

## Prerequisites

- Node.js 18+
- MongoDB running locally or a connection string to a hosted instance
- A Gemini API key (free tier, `gemini-1.5-flash`)
- A Gmail account with an **App Password** (2FA must be enabled) for SMTP + IMAP

## Setup

### 1. Backend

```bash
npm install
cp .env.example .env
# then edit .env and fill in MONGODB_URI, GEMINI_API_KEY, GMAIL_USER, GMAIL_APP_PASSWORD, etc.
npm run seed     # one-time: seed the 50 companies into MongoDB
npm run dev      # starts the API server with nodemon on PORT (default 3000)
```

### 2. Your resume

`data/resume.json` ships with **placeholder** contact details. Edit it and replace `name`,
`email`, `phone`, and `linkedin` with your own before running the pipeline — these values are
sent to Gemini and embedded in the cold emails it drafts:

```jsonc
{
  "name": "Your Name",
  "email": "your.email@example.com",
  "phone": "00-0000000000",
  "linkedin": "https://www.linkedin.com/in/your-profile/",
  // skills / experience / projects / education / achievements follow
}
```

> Keep your filled-in copy out of version control if you fork this publicly — `data/resume.local.json`
> is already gitignored and makes a convenient private backup.

### 3. Frontend

```bash
cd client
npm install
npm run dev      # starts the Vite dev server on http://localhost:5173
```

### 4. Run a scrape manually (optional)

```bash
npm run scrape
```

By default the scraper also runs automatically every day at 9am via `node-cron`
(see `server/scheduler/cron.js`).

## Environment Variables

See `.env.example` for the full list:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Gemini API credentials and model name |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Gmail SMTP credentials for sending emails |
| `IMAP_HOST` / `IMAP_PORT` / `IMAP_USER` / `IMAP_PASSWORD` | IMAP credentials for reading replies |
| `PORT` | Express server port |
| `CLIENT_URL` | Allowed CORS origin (Vite dev server) |
| `FIT_SCORE_THRESHOLD` | Minimum fit score to recommend applying / draft an email |
| `FOLLOW_UP_DAYS` | Days of silence before an application is flagged for follow-up |

## Safety Rules Built Into the System

- **No email is ever sent automatically.** `approvedByUser` defaults to `false`, and sending —
  whether the initial cold email or a follow-up — requires an explicit click in the dashboard.
- **No duplicate applications.** Jobs are deduplicated by `jobId` (an md5 hash of company,
  title, and URL) before being stored, and an `Application` is only created once per job.
- **Scrapers are rate-limited.** A 3-second delay is enforced between companies, with one retry
  on navigation failure before skipping.
- **Gemini responses are defensively parsed.** Markdown code fences are stripped before
  `JSON.parse`, and any failure returns `null` so calling code can degrade gracefully.

## Screenshots

_Add screenshots of the Jobs, Pipeline, Analytics, and Chat views here._

- `docs/screenshot-jobs.png`
- `docs/screenshot-pipeline.png`
- `docs/screenshot-analytics.png`
- `docs/screenshot-chat.png`
