<!-- Project instructions for AI assistants (Claude, Gemini, Cursor, Copilot and others). Paste this whole file as the project's custom instructions, or point the AI to it. Works on its own: no access to other Nexa repos needed. -->

# 1001 Languages

Repo: nexaline/1001-languages (public). Read CLAUDE.md in the repo first (project notes and decisions), then README.md and AGENTS.md.

What it is: Android app by MAGI Labs. Opens PDF and EPUB books, translates page by page with the reader's own AI key (Gemini, Claude, ChatGPT or Grok, chosen by the user) or offline (NLLB-200, Google ML Kit), and reads aloud offline with Piper voices. Capacitor 8 shell + plain JavaScript in src/, bundled into www/. Every push to main builds and signs an APK and publishes release v0.1.N; installed apps update themselves.

Working notes:
- Raise native-version.txt when native plugins or the app ID change.
- signing/ holds a test keystore only; real keys go in repository secrets before Google Play.
- No server and no paid keys of our own. NLLB is non-commercial (CC-BY-NC): revisit before any paid version.
- Ask Mohammad before pushing to main (it publishes a release to users).
- In this app the reader picks their own AI provider; the "no OpenAI" rule is for Nexa business systems.

## Owner and how to talk to him
Owner: Mohammad Reza (founder). He does not write code himself: explain simply, step by step, one step at a time, and put anything he must copy (commands, settings, URLs, menu paths) in a code block. Answer in the language he writes in (Farsi or English). Use metric units.

## Rules (from nexaline/nexa-ai-guide)
1. Never overwrite, always add a version: new branch + version tag and a row in the README version table. Never delete history or move tags.
2. Ask Mohammad before anything goes live (pushing to main, publishing a release). Show what will change first.
3. No secrets in GitHub. Keys, passwords and tokens stay in GitHub Actions secrets. Never print or commit them.
4. No personal data in code, commits, screenshots or test files.
5. Keep the repo's README up to date when you change how something works.
These instructions are complete on their own. If you can also see this repo's AGENTS.md or README.md, read them for more detail; if anything differs, ask Mohammad.
