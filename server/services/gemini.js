const { GoogleGenerativeAI } = require('@google/generative-ai')

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

function getModel(systemInstruction) {
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    systemInstruction
  })
}

// Strip markdown code fences before parsing
function cleanJson(text) {
  return text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
}

async function callGeminiJson(systemPrompt, userPrompt) {
  try {
    const model = getModel(systemPrompt)
    const result = await model.generateContent(userPrompt)
    const text = result.response.text()
    const clean = cleanJson(text)
    return JSON.parse(clean)
  } catch (err) {
    console.error(`[${new Date().toISOString()}] Gemini call failed: ${err.message}`)
    return null
  }
}

async function analyseJobFit(jobDescription, resume) {
  const systemPrompt = `You are an expert technical recruiter analysing job fit.
Always respond with valid JSON only. No markdown, no explanation outside JSON.`

  const userPrompt = `Analyse this job description against this candidate's resume.
Job Description: ${jobDescription}
Resume: ${JSON.stringify(resume)}

Return exactly this JSON structure:
{
  "fitScore": <number 0-100>,
  "matchingSkills": [<array of matching skills>],
  "missingSkills": [<array of missing/weak skills>],
  "fitSummary": "<2-3 sentence explanation>",
  "shouldApply": <true if fitScore >= 60, else false>,
  "keyTalkingPoints": [<2-3 specific things candidate should mention>]
}`

  return callGeminiJson(systemPrompt, userPrompt)
}

async function generateColdEmail(job, resume, recruiterName) {
  const systemPrompt = `You are an expert at writing concise, personalised cold emails for job applications.
Always respond with valid JSON only. No markdown, no explanation outside JSON.`

  const userPrompt = `Write a cold email for this job application.
Job Title: ${job.title}
Company: ${job.company}
Job Description (first 500 chars): ${(job.description || '').substring(0, 500)}
Candidate Name: ${resume.name}
Candidate Summary: ${resume.summary}
Most Relevant Experience: ${resume.experience[0].bullets.slice(0, 3).join(', ')}
Recruiter Name: ${recruiterName || 'Hiring Manager'}

Rules:
- Maximum 120 words in body
- Mention 1-2 specific things from the job description
- Reference the most relevant experience bullet
- Do NOT sound templated or use phrases like 'I am writing to express my interest'
- Be direct, confident, and specific
- End with a clear call to action

Return exactly this JSON:
{
  "subject": "<email subject line>",
  "body": "<email body text>"
}`

  return callGeminiJson(systemPrompt, userPrompt)
}

async function generateTailoredBullets(jobDescription, resume) {
  const systemPrompt = `You are an expert technical resume writer.
Always respond with valid JSON only. No markdown, no explanation outside JSON.`

  const userPrompt = `Rewrite 2-3 of these resume bullets to better match this job description.
Use the same factual information but emphasise keywords from the JD.
Job Description: ${(jobDescription || '').substring(0, 800)}
Current Bullets: ${resume.experience[0].bullets.join('\n')}

Return exactly this JSON:
{
  "tailoredBullets": ["<bullet 1>", "<bullet 2>", "<bullet 3>"]
}`

  return callGeminiJson(systemPrompt, userPrompt)
}

async function chatAboutJob(job, resume, userMessage, conversationHistory) {
  try {
    const systemPrompt = `You are a career coach helping a software engineer prepare for job applications.
You have context about both the job and the candidate's background.
Job: ${JSON.stringify({ title: job.title, company: job.company, description: (job.description || '').substring(0, 1000) })}
Candidate Resume Summary: ${resume.summary}
Candidate Skills: ${JSON.stringify(resume.skills)}

Respond as a helpful career coach. Be specific, actionable, and concise.`

    const model = getModel(systemPrompt)

    const history = (conversationHistory || []).map((entry) => ({
      role: entry.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: entry.content || entry.text || '' }]
    }))

    const chat = model.startChat({ history })
    const result = await chat.sendMessage(userMessage)
    return result.response.text()
  } catch (err) {
    console.error(`[${new Date().toISOString()}] Gemini chat call failed: ${err.message}`)
    return null
  }
}

module.exports = {
  analyseJobFit,
  generateColdEmail,
  generateTailoredBullets,
  chatAboutJob,
  cleanJson
}
