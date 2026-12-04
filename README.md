# 1001 Languages · هزار و یک زبان

An Android app by **MAGI Labs** (developer: Mohammad Reza Samadian) that opens PDF and EPUB books in any language, translates each page with the reader's own AI key (Gemini, Claude, ChatGPT or Grok) and reads it aloud offline with Piper voices.

## How it is built
- `src/` – the app (plain JavaScript), bundled by `scripts/build.mjs` into `www/`.
- The Android shell is made by Capacitor during the GitHub build, so there is no `android/` folder here.
- Every push to `main` runs `.github/workflows/build.yml`, which:
  1. copies the voices listed in `voices/mirror.txt` to the `voices-v1` release (once),
  2. builds the web app and a live-update bundle,
  3. builds and signs the APK,
  4. publishes a release `v0.1.N` with the APK, the update bundle and `web.json`.
- Installed apps check `releases/latest/download/web.json` on start and update themselves silently.
  If a change needs a new APK (new native plugin), raise `native-version.txt`; the app then shows a "new version" note with the APK link.

## Signing
Until a private key is added, APKs are signed with `signing/test-release.keystore` (test only — anyone can see it).
Before Google Play: create a private key and add `KEYSTORE_B64`, `KEYSTORE_PASS`, `KEY_ALIAS` as repository secrets.

## Run in a browser
`npm install && npm run build && npm run serve`, then open http://localhost:8765.
