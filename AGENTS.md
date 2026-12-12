# AGENTS.md: 1001 Languages

Guide for AI coding assistants. Read `CLAUDE.md` in this repo first (project notes and decisions),
then `README.md`. Main guide: `nexaline/nexa-ai-guide`.

## In short
Android app by MAGI Labs: opens PDF and EPUB books, translates page by page with the reader's own AI key
(Gemini, Claude, ChatGPT or Grok, chosen by the user) or offline (NLLB-200, Google ML Kit), and reads aloud
offline with Piper voices. Capacitor 8 shell + plain JavaScript in `src/`, bundled into `www/`.
Every push to `main` builds and signs an APK and publishes release `v0.1.N`; installed apps update themselves.

## How to work here
- Raise `native-version.txt` when native plugins or the app ID change.
- `signing/` holds a test keystore only; real keys go in repository secrets before Google Play.
- No server and no paid keys of our own. NLLB is non-commercial (CC-BY-NC): revisit before any paid version.
- Ask Mohammad before pushing to `main` (it publishes a release to users).
