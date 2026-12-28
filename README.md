# Roleproof · Resume Analyzer

Compare a resume with a job description and inspect the line behind each skill match. Roleproof runs in your browser with no API key, account or inference charge.

![Roleproof showing the fictional Mira Rao resume and evidence for the AI Automation Engineer checklist](docs/workspace.png)

## Try the sample

1. Start with the fictional [Mira Rao PDF](samples/mira-rao.pdf). The same resume text is preloaded for a quick tour.
2. Choose **Missing**. The AI Automation Engineer checklist finds six of eight skills. Monitoring and LLM integration have no matching phrases.
3. Find **Compare role checklists** below the results and choose Data Analyst. Inspect the different requirements.
4. Paste a posting under **Use a job description**, select **Find skills in description** and review the checklist before analyzing. You can add terms the dictionary missed.
5. Export the evidence to CSV, print to PDF or draft an email. Save keeps a summary for later comparison.

## Run locally

Use Node.js 24 with npm, Python 3 and a recent browser. From the repository root run

```sh
npm ci --omit=optional --ignore-scripts
npm test
npm start
```

Open [localhost:4173](http://localhost:4173). If Windows uses the Python launcher, run `npm run build` and then `py -m http.server 4173 -b 127.0.0.1 -d dist`. Opening the HTML file directly can block browser modules.

For static hosting, run `npm run build` and serve **dist/** over HTTPS. No server routes or secrets are required. The build copies PDF.js, its worker and the Manrope font with their licenses.

## How the score works

The score is the rounded percentage of distinct checklist items with at least one matching phrase. Each item has equal weight. The matcher normalizes Unicode in resume text, recognizes common aliases, escapes custom terms and checks word boundaries. Repeating a skill never increases its weight.

This is a self-review tool. A mention can be incidental, negated or ambiguous. A missing term might reflect different wording. Short aliases like JS and TS can be ambiguous. A coverage score cannot establish proficiency or predict hiring decisions. The job description parser uses a curated dictionary and takes the first 30 detected terms in dictionary order. Review and edit the list for the actual position.

## Data flow and privacy

- The browser reads text PDFs up to 5 MiB, eight pages and 50,000 characters. Image-only PDFs need OCR elsewhere. Review extracted text for column ordering or partial extraction.
- The app has no resume upload endpoint. It uses a local PDF.js worker and a deterministic JavaScript matcher. No remote AI, analytics, automatic email or shared applicant database is configured.
- Save keeps up to 25 summaries in browser storage with date, role label and counts. Custom lists are labeled Custom role. Delete removes individual summaries. Anyone sharing the browser profile can see them.
- Evidence CSV and printouts can contain personal information. Review them before sharing. The email link passes the role, coverage and missing terms to your default mail app. You decide whether to send.

## Tests

`npm test` runs the matcher suite. For a separate Chromium smoke test, install Python Playwright and Chromium, build the app and run `python tests/browser.py`. Set `CHROMIUM` to an installed Chromium executable if needed. The browser check covers sample import, invalid files, role comparison, manual job descriptions, history, CSV export, layout widths and requests leaving the local origin.

## Project background

The reference for this project was [kaushiksahoo28’s resume analyzer](https://github.com/kaushiksahoo28/resume-analyzer). Roleproof is an independent implementation with its own source, interface, synthetic fixture and tests. It focuses on candidate-controlled analysis, transparent evidence and local processing. The original project's Gemini, SMTP, Sheets and administrator workflows are outside this build.
