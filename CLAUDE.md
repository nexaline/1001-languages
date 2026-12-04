# 1001 Languages — project notes (read this first)

Owner: Mohammad Reza Samadian, company **MAGI Labs** (formerly Astrolab — do not use that name). He does not code; he talks in Farsi.
App: Android (Capacitor 8 shell + plain-JS web app). Opens PDF/EPUB, translates page by page, reads aloud offline (Piper voices).

## Where things are
- `src/main.js` screens (library, reader, downloads, settings, AI keys, guides). `src/i18n.js` fa/en text.
- `src/ai.js` online AI: user's own keys, several at once, provider detected from key prefix (AIza Gemini, sk-ant- Claude, xai- Grok, sk- OpenAI); auto model pick + optional manual model; retries, model and provider fallback; splits a page in two when the answer is cut off.
- `src/offline.js` offline translation: NLLB-200 (`src/nllb.js` + `src/nllb-worker.js`, transformers.js, ~900 MB, downloaded from release `models-v1`) first, Google ML Kit packs as the light fallback.
- `src/tts.js`, `src/voices.js` Piper voices (release `voices-v1`). `src/updater.js` silent live updates from `releases/latest/download/web.json`.
- Build: every push to main → `.github/workflows/build.yml` → release `v0.1.N` (APK + web bundle). Raise `native-version.txt` to the next run's version when native plugins or appId change.

## Known decisions
- No server, no paid keys of ours. Everything optional is downloaded by the user inside the app.
- NLLB license is CC-BY-NC (non-commercial): fine while free; revisit before any paid version.
- No Hindi/Indian languages; Urdu is allowed. Farsi pairs free if pricing is added later.
- Test keystore in `signing/` — replace with secrets before Google Play.
