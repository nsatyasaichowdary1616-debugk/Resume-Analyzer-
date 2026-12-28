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

## Resume guide and file checks

Use a text PDF or standard Word DOCX up to 5 MiB. DOCX import reads main-body text locally, skips headers and footers, and supports up to 3 MB of main XML. Review extracted text before analysis. Scans, encrypted documents, complex styles and unusual reading orders may need manual correction.

The 2026 ATS Resume Master Training Guide informed additional coaching on summary and skills headings, mixed dates, repeated mentions, LinkedIn profile links, filename conventions, Word tables or columns, and achievement writing. Suggestions flow into the email draft and exported improvements. The X–Y–Z workshop asks for an outcome, a real measure and the action taken. Use the manual checklist to review presentation and application strategy.

These are prompts for review. They cannot verify dates, profile accuracy, employer filters, hidden formatting or actual hiring outcomes. The guide supplies no universal scoring formula. Advice flags do not deduct points.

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

## Personal Gmail on Windows

Use the prebuilt package with Node.js 24. If starting from Git source, run the install and build commands first. Close any earlier local server on port 4173.

1. Enable [Google 2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification). In [App Passwords](https://myaccount.google.com/apppasswords), create an entry named Roleproof. This option may be unavailable with Advanced Protection, security-key-only verification or an organization policy.
2. Extract all files to a private folder and open **Start-Gmail.cmd**. Use the local browser form opened by the launcher. If necessary, open the exact 127.0.0.1 setup URL printed in the terminal. Enter the Gmail address for the account that issued the App Password and paste it into the masked field. Check for 16 / 16. Spaces are ignored. Never enter your regular password or share the App Password in chat.
3. Click **Send a test to my Gmail** to submit one example report to yourself. Look for Roleproof in Gmail, including All Mail and Spam. Only after seeing the test, click **I received it · Enable student emails**. No student records are created by the test.
4. Keep the terminal open. Copy its temporary instructor code into the app, or use your configured instructor code. Upload the resume first, then enter the student's email and confirm permission. Each authorized **Analyze resume** click submits a fresh email. Recheck the recipient before each submission. Check Sent and bounce notices before retrying an uncertain result.
5. Stop the server with Ctrl+C. The wizard keeps the App Password in process memory for this run. Keep it in a password manager for future launches or generate a new one. Revoke it from Google when no longer needed. The ordinary **Start-Roleproof.cmd** uses the previous .env settings, with preview as the default.

Gmail SMTP uses TLS on port 465 and sends the feedback text without a resume attachment. No Resend account, domain or Gemini key is needed. Gmail account limits apply. SMTP acceptance cannot confirm inbox placement. Use a private machine and follow student data and email consent requirements.

## Local student reports

Use Node.js 24 for built-in SQLite. In the Windows ZIP, extract **all** files to a private folder outside synced storage and run `Start-Roleproof.cmd`. The first launch copies `.env.example` to `.env`. Edit it with Notepad and restart after changes. Never paste tokens into chat, frontend code or version control.

1. Default preview costs ₹0. **Analyze resume** saves a local check. A blank email saves an anonymous preview. For named checks enter the student email and confirm permission. Loading a new file or editing resume text clears the address. Sample initialization, comparisons and resets never submit reports.
2. Set `REPORT_ACCESS_CODE` to a strong private random value of at least 20 characters or use the temporary code shown in the interactive terminal. Enter it under **Instructor code**. Clear the form with **Reset sample** before leaving a shared machine.
3. Under **Student reports · CSV**, leave the filter empty for all checks or enter one email for a student’s history. Excel opens these UTF-8 CSV files. No Google Sheets account is required.
4. For the alternative Resend provider, configure `RESEND_API_KEY`, `REPORT_FROM` on a verified domain and `EMAIL_MODE=live`. Test with your own mailbox first. In live mode an address, permission and instructor code are required. A new click creates a new submission even for identical results. Retries using the same analysis ID are blocked. Check the provider dashboard before repeating an unconfirmed submission.
5. Optional Gemini practice suggestions require a **new** Google AI Studio key in `GEMINI_API_KEY`, `GEMINI_ENABLED=true` and an available `GEMINI_MODEL`. Gemini receives the role and missing or weak skill labels. Keep personal details out of custom labels. Generated suggestions may be incorrect. A timeout or malformed result falls back to standard feedback. Check provider quotas and billing before enabling either integration.

The local database at `private/students.sqlite` stores email, UTC time, analysis ID, structured score inputs, optional practice idea and submission status. It excludes PDF files, resume text, quoted evidence, access codes and API keys. Database files and CSV exports contain private data in plain text. Restrict OS access, protect backups and remove records according to your retention policy. Browser history is separate. For a full local purge stop the server and remove the private database and any exported copies.

## Testing integrations privately

1. Install Node.js 24, extract the Windows package and start once to create `.env`. Close the server. Edit only `.env` locally. Keep `EMAIL_MODE=preview` and `GEMINI_ENABLED=false` during setup.
2. Replace any exposed credential using [Google AI Studio](https://aistudio.google.com/apikey). Set `GEMINI_API_KEY` and a currently supported model ID with suitable quota. For mail, use [Resend](https://resend.com/api-keys) and set `RESEND_API_KEY` and `REPORT_FROM`. Verify your sender domain for delivery to students.
3. Launch `Check-Services.cmd` or run `node --env-file=.env check-services.js`. Each live test requires explicit confirmation and can incur provider charges even in preview mode. Use your own inbox. Tests use synthetic data and do not write to the class database.
4. Confirm the AI suggestion and actual email receipt. If an email is accepted but missing, inspect spam and provider events. Enable only verified services with `GEMINI_ENABLED=true` and/or `EMAIL_MODE=live`, then restart.

## Separate Vercel demo

**Default · ₹0 API spend.** Every analysis creates a draft. Select **Email student after analysis** with the student’s permission, enter their address and click **Analyze resume**. Leaving the instructor code blank previews the report locally. Changing the resume file clears the selection. A comparison or reset never triggers email.

For Vercel, import this repository at its root. The included configuration builds `dist/` and serves `api/feedback.js` as a Node function. Static hosting alone supports analysis and manual drafts. Live delivery needs all four variables below in Vercel server settings for this hosted demo. Local SQLite reports are exclusive to the Node server.

| Variable | Value |
| --- | --- |
| `EMAIL_MODE` | Set to `live` only after configuring and checking provider costs |
| `RESEND_API_KEY` | Sending key for a Resend account |
| `REPORT_FROM` | Sender on your verified domain |
| `REPORT_ACCESS_CODE` | Private instructor secret of at least 20 characters. Generate a long random value and keep it separate from the provider key |

Restart or redeploy. Enter the instructor code only on localhost or HTTPS. Test with your own authorized mailbox first. The opt-in form submits the address, code, consent and structured findings to the same-origin endpoint. The server validates the code and rebuilds the message. Only the recipient and templated email go to Resend. Resume text, PDF, job posting and instructor code stay out of the provider request.

Identical submissions reuse a provider idempotency key within its supported window. Acceptance does not confirm inbox delivery. Check provider events before retrying. Review quotas, privacy and retention before enabling live mail. For wider institutional use, replace the shared code with instructor accounts and add rate limits. Client-supplied findings are self-review data and can be edited.

## Tests

`npm test` runs matcher, scoring and mocked delivery tests. Run `python tests/local.py` after building for the isolated local SQLite and export browser test. For a separate Chromium smoke test, install Python Playwright and Chromium, build the app and run `python tests/browser.py`. Set `CHROMIUM` to an installed Chromium executable if needed. The browser check covers sample import, invalid files, role comparison, manual job descriptions, history, CSV export, layout widths and opt-in mail with a mocked endpoint.

## Project background

The reference for this project was [kaushiksahoo28’s resume analyzer](https://github.com/kaushiksahoo28/resume-analyzer). Roleproof is an independent implementation with its own source, interface, synthetic fixture and tests. It focuses on candidate-controlled analysis, transparent evidence and local processing. The original project's Gemini, SMTP, Sheets and administrator workflows are outside this build.
