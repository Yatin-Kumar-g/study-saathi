# Study Saathi

An offline-friendly study companion for students in Classes 1–12. Select a class, subject, chapter, topic, difficulty and question count; upload study material (PDF, DOCX, TXT, Markdown, CSV or JSON) or paste notes to generate practice questions. Includes instant feedback, scores, and quiz history stored locally.

## Run locally

This is a static HTML/CSS/JavaScript application with no API keys or build step. From the repository root:

```bash
python -m http.server 8000 --directory dist
```

Open http://localhost:8000 in your browser. Serve the app over HTTPS (or localhost) to enable the service worker and offline caching. The first visit must be online; a complete offline test has not yet been performed.

## Project structure

- `dist/index.html` – user interface
- `dist/style.css` – responsive layout and styling
- `dist/app.js` – quiz generation, upload processing, history and local storage
- `dist/sw.js` – offline caching
- `dist/pdf.min.mjs`, `dist/pdf.worker.min.mjs`, `dist/PDFJS-LICENSE.txt` – bundled PDF.js parser and license

## Current scope

This prototype uses rule-based quiz generation and a limited built-in question bank, not an LLM or a complete NCERT syllabus. Scanned PDFs require OCR before use. Materials and quiz history are stored on the current device, not synced to a server.
