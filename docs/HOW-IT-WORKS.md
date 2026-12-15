# How Wardrobe works (plain English)

For Nate. Updated whenever the way the app works changes.

Wardrobe is a web app that runs on your iPhone as a Home Screen app. It reads a garment's colour with the camera and builds outfits from style rules.

- **Where your data lives:** only on your phone. Lists are in the browser's storage under names that start with `wd1`; photos are in the browser's photo storage (IndexedDB). Nothing is sent anywhere.
- **How it goes live:** when `main` changes on GitHub, GitHub Pages publishes it at https://cpromo210-tech.github.io/Wardrobe-/ within about a minute. `sw.js` lets it work offline.
- **What each folder does:** `index.html` is the app. `icons/` and `manifest.webmanifest` make it installable. `tests/` checks it. `docs/` holds the plans.

## How the AIs share this repo
- Three tools can work here: Claude Code, Codex and Antigravity (Gemini). Each one reads `AGENTS.md` first.
- `HANDOFF.md` is the baton. Its first line says whether someone is working (`STATUS: IN USE ...`) or not (`STATUS: FREE`). The newest note is on top and always says the exact next step.
- Each tool works on its own branch (`claude/...`, `codex/...`, `gemini/...`). `main` only changes when you say OK.
- Every saved version before a merge gets a tag like `v2026.12.14-short-name`. `v0-original` is where everything started.
