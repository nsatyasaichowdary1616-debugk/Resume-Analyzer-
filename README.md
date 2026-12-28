# Roleproof · Resume Analyzer

Compare a resume with a job description and inspect the line behind each skill match. Roleproof runs in your browser with no API key, account or inference charge.

![Roleproof showing the fictional Mira Rao resume and evidence for the AI Automation Engineer checklist](docs/workspace.png)

## Try the sample

1. Start with the fictional [Mira Rao PDF](samples/mira-rao.pdf). The same resume text is preloaded for a quick tour.
2. Choose **Missing**. The AI Automation Engineer checklist finds six of eight skills. Monitoring and LLM integration have no matching phrases.
3. Find **Compare role checklists** below the results and choose Data Analyst. Inspect the different requirements.
4. Paste a posting under **Job description**, select **Review detected skills** and review the checklist before analyzing. You can add terms the dictionary missed.
5. Try **Improve resume**, edit a project bullet and open **Interview practice**. Use **Email preview** to inspect the feedback.
6. Export the evidence to CSV, print to PDF or draft an email. Save keeps a summary for later comparison.

## Run locally

Use Node.js 24 with npm and a recent browser. From the repository root run

```sh
npm ci --omit=optional --ignore-scripts
npm test
npm start
```

Open [localhost:4173](http://localhost:4173). The Node server serves the local build and the feedback endpoint. Opening the HTML file directly can block browser modules.

## Scoring

Five editable postings cover AI automation, generative AI, analytics, forward deployment and full-stack development. Editing a posting updates the skill checklist automatically. Check the detected terms and add missing requirements manually. All checklist terms have equal weight.

| Signal | Calculation | Sample |
| --- | --- | --- |
| Job skills | 60 × share of skills mentioned, including aliases | 45/60 |
| Applied skills | 20 × share of all skills mentioned in a sentence or line with a recognized action verb | 15/20 |
| Resume basics | 5 each for an email, education, experience and a numeric outcome or scope pattern | 15/20 |
| ATS-style estimate | Sum of independently rounded components | 75/100 |

The sample also happens to have 75% keyword coverage. The two metrics can differ. Related phrases from a small rule dictionary appear as hints and earn no extra points. The optional bullet coach uses the browser LanguageModel API only when a local model is already available. Otherwise the workshop provides a template and role-specific practice prompts. Model responses never change the score.

This is a self-review tool. A mention can be incidental, negated or ambiguous. A missing term might reflect different wording. Short aliases like JS and TS can be ambiguous. A coverage score cannot establish proficiency or predict hiring decisions. The job description parser uses a curated dictionary and takes the first 30 detected terms in dictionary order. Review and edit the list for the actual position.

## Data flow and privacy

- The browser reads text PDFs up to 5 MiB, eight pages and 50,000 characters. Image-only PDFs need OCR elsewhere. Review extracted text for column ordering or partial extraction.
- The app has no resume upload endpoint. It uses a local PDF.js worker and a deterministic JavaScript matcher. Analysis runs locally. No account or remote AI key is required.
- Save keeps up to 25 summaries in browser storage with date, role label, score and counts. Custom lists are labeled Custom role. Delete removes individual summaries. Anyone sharing the browser profile can see them.
- Evidence CSV and printouts can contain personal information. Review them before sharing. The manual draft link shares the feedback text with your email app. Review custom skill labels for sensitive information before sharing.

## Student feedback and Vercel

**Default · ₹0 API spend.** Every analysis creates a draft. Select **Email student after analysis** with the student’s permission, enter their address and click **Analyze resume**. Leaving the instructor code blank previews the report locally. Changing the resume file clears the selection. A comparison or reset never triggers email.

For Vercel, import this repository at its root. The included configuration builds `dist/` and serves `api/feedback.js` as a Node function. Static hosting alone supports analysis and manual drafts. Live delivery needs all four variables below in Vercel server settings or a local ignored `.env` copied from `.env.example`.

| Variable | Value |
| --- | --- |
| `EMAIL_MODE` | Set to `live` only after configuring and checking provider costs |
| `RESEND_API_KEY` | Sending key for a Resend account |
| `REPORT_FROM` | Sender on your verified domain |
| `REPORT_ACCESS_CODE` | Private instructor secret of at least 20 characters. Generate a long random value and keep it separate from the provider key |

Restart or redeploy. Enter the instructor code only on localhost or HTTPS. Test with your own authorized mailbox first. The opt-in form submits the address, code, consent and structured findings to the same-origin endpoint. The server validates the code and rebuilds the message. Only the recipient and templated email go to Resend. Resume text, PDF, job posting and instructor code stay out of the provider request.

Identical submissions reuse a provider idempotency key within its supported window. Acceptance does not confirm inbox delivery. Check provider events before retrying. Review quotas, privacy and retention before enabling live mail. For wider institutional use, replace the shared code with instructor accounts and add rate limits. Client-supplied findings are self-review data and can be edited.

## Tests

`npm test` runs matcher, scoring and mocked delivery tests. For a separate Chromium smoke test, install Python Playwright and Chromium, build the app and run `python tests/browser.py`. Set `CHROMIUM` to an installed Chromium executable if needed. The browser check covers sample import, invalid files, role comparison, manual job descriptions, history, CSV export, layout widths and opt-in mail with a mocked endpoint.

## Project background

The reference for this project was [kaushiksahoo28’s resume analyzer](https://github.com/kaushiksahoo28/resume-analyzer). Roleproof is an independent implementation with its own source, interface, synthetic fixture and tests. It focuses on candidate-controlled analysis, transparent evidence and local processing. The original project's Gemini, SMTP, Sheets and administrator workflows are outside this build.
