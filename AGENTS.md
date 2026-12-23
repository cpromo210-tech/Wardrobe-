# AGENTS.md: Wardrobe

Rules for every AI tool here: Claude Code, Codex and Antigravity (Gemini). Codex and Antigravity read this file automatically; Claude Code and Gemini also get a pointer in CLAUDE.md and GEMINI.md. Keep this file under 20 KB.

# Part 1: this app

## App notes (moved here from the old CLAUDE.md)

A menswear closet app. It reads a garment's colour with the camera, builds outfits that follow real style rules, and shows which purchase adds the most outfits.

- Live: https://cpromo210-tech.github.io/Wardrobe-/
- Owner: Nate (cpromo210-tech). He uses this app daily on his iPhone as a Home Screen web app, with his real closet in it.
- Read `HANDOFF.md` next for the current state, data model and what to build next, then `docs/DIRECTION.md` for where the app is going. DIRECTION wins where they differ.
- Long-term goal: turn this into a real app other people pay for (App Store and Google Play). Build every change to that standard.
- Market research: the owner's vault note `Projects/Software/App Research/Wardrobe.md`.

### Saved data: never break it
- localStorage prefix: `wd1`. Keys: `wd1_closet`, `wd1_wish`, `wd1_fav`, `wd1_meas`, `wd1_care`, `wd1_sess`, `wd1_season`, `wd1_shoeFilter`.
- Do not rename the prefix. Do not change field names without a migration that reads the old shape.
- Old saved outfits are keyed by piece ids (`top|bottom|shoe|layer|belt`). Keep `o.key` the same format.
- Photos live in IndexedDB: database `wd1_photos`, store `img`, one `{id, img}` record per piece id. In memory each piece still has `p.img`; `SVA()` saves the lists without it and `phSync()` writes the photos. Old data with `img` inside `wd1_closet` is moved by `phBoot()` on first open, and only after the photos are read back and match. If IndexedDB fails, photos stay in localStorage as before.
- Backup files carry photos inline (`img` on each piece), so old and new backups restore the same way.

### Test
```
npm install
npm test
```
`tests/photos.test.js` seeds old wd1 data with photos and proves the move to IndexedDB, backup and restore lose nothing. It uses `tests/fake-idb.js`, because jsdom has no IndexedDB.

`tests/app.test.js` loads `index.html` in jsdom with a sample closet and clicks through every tab, the add sheet, edit, delete and undo, wear logging, wishlist, Next buy, measurements, fit check, the colour matcher, care, backup, and the colour reader. It must end with `0 fail`.

The live camera scanner (`getUserMedia`) cannot run in jsdom. Test it on a real phone after any change to it.

### Hard rules (every change)
1. The app is `index.html` at the repo root, plus the Home Screen files beside it: `manifest.webmanifest`, `sw.js` (service worker, so it opens offline) and `icons/`. No build step, no external scripts except the Google Fonts link. It must work offline. If you add a file the app needs, add it to `CORE` in `sw.js` and bump `CACHE`.
2. Never rename the localStorage prefix (see "Saved data" below). The owner's real data lives under it on his iPhone. Changing it wipes his app.
3. Never use `confirm()`, `alert()` or `prompt()`. iOS home-screen apps block them. Use two-tap in-page confirms and the toast with Undo.
4. Save on every change. If a save fails (storage full), show a loud red toast. Never fail silently.
5. Dates are local: build `YYYY-MM-DD` from `getFullYear/getMonth/getDate`. Never `toISOString()` (it gives the wrong day at night in Texas).
6. Inputs are 16px or larger so iPhone does not zoom.
7. Copy: plain words, sentence case, short active sentences. No em dashes, no en dashes, no middle dots, no emoji icons. Icons are inline lucide SVG paths.
8. Click handling is delegated through `data-a="action"` attributes. No inline `onclick`.
9. Never remove a feature the app already has unless the owner says so.
10. Any change to how it looks: take 390x844 screenshots (Playwright, deviceScaleFactor 2) and show the owner BEFORE shipping.
11. Run the tests before saying something works. Add a test for every new feature.
12. Never touch anything ADMT (the ADMT vault, admt-* repos, ADMT data).
13. Ask the owner before anything that costs money, creates an account, or changes DNS or settings.

### How to work and ship
- Work on a branch. Commit to `main` only when the owner says "ship".
- Before shipping, tag the current live version so it can be restored: `git tag keep-YYYYMMDD && git push origin --tags`.
- GitHub Pages publishes `index.html` from `main` within about a minute. The URL never changes, so the owner's Home Screen icon keeps working.
- After every ship, give the owner the live link and tell him to pull down to refresh once.
- Commit messages: short, what changed and why.

### Design system: Graphite (approved Nov 2026)
True black, graphite cards, one sand accent. Hanken Grotesk (Google Fonts, system fallback).
```
--bg:#000; --card:#131313; --card2:#1C1C1C; --line:#1F1F1F; --line2:#2E2E2E;
--txt:#F4F2EE; --mid:#8F8B84; --dim:#55524D; --sand:#DCC7A3; --ink:#16130E;
--warn:#E0A458; --bad:#E5675B
```
Cards: radius 22px, 1px border. Header: a small muted line, then a 28px sentence headline with a muted second line. Floating pill tab bar at the bottom (active tab is a light pill with icon and label; others icon only). Segmented pill controls. Minimum font 12px. Safe-area insets, theme-color and apple-mobile-web-app metas, `prefers-reduced-motion`, `:focus-visible`.
The owner's taste: professional, not cartoony, not "AI looking", likes black. Look at popular real apps for reference, not templates.

Where these app notes say "commit to main when the owner says ship", read it as: merge to `main` only on Nate's OK, after review.

# Part 2: rules shared by every repo

## Hard rules (these win over anything else in this file)
- **Security and Apple check on every change (Nate, 2026-12-22).** This applies now, also in the middle of a task. Before you hand work over, check it against two notes in the NIWSOL vault, `Continuity/Runbooks/`: "Runbook - Launch and security checklist for any app" and "Runbook - Apple design checklist for any app". Fix what your change broke. List anything else you find in `HANDOFF.md`, worst first. A look Nate already approved stays: if it clashes with Apple's list, say so and ask. Sign-in, server and saved-data changes still need Nate's yes.
- No secrets in code. Keys, tokens and passwords live in Cloudflare or GitHub secrets, or in a local `.env` that git ignores. `.env.example` lists names only.
- Never commit to `main`. Work on a branch.
- Never deploy, publish or merge without Nate's OK.
- No real personal or patient data in files, tests or screenshots. Use made-up sample data.
- Don't delete files you didn't create without asking.
- Don't upgrade or add dependencies without saying why.
- Never force-push, and never rewrite history on a branch someone else uses.
- Plain words and short sentences in anything Nate reads. No em dashes.

## Session protocol
Claude Code, Codex and Antigravity (Gemini) all open this same folder and work on the same branch, one at a time. Use your own name below: `claude`, `codex` or `gemini`. Reading and reviewing need no turn. Run the commands from the top folder of this project.

Start, before any edit:
1. `node ../../Documents/Codex/SharedTools/project-turn.mjs start <your name>`. Your name is `claude`, `codex` or `gemini` (Antigravity uses `gemini`). If it is refused, stop and tell Nate who has the turn. Never break a lock.
2. `git status`, then `git pull`. Unfinished changes you did not make belong to the last tool. Ask Nate before touching them.
3. Read the top entry of `HANDOFF.md`, and the brief in `docs/briefs/` if there is one.
4. Stay on the branch that is checked out, and do not make a second copy of the folder. Only if it is on `main`, make `work/<task>` and leave the folder on it.

Finish, every time, even if usage is about to run out:
1. Run the tests. Say so plainly if something fails.
2. Add a `HANDOFF.md` entry on top: date, tool, branch, what got done, what is half-done, exact next step, anything broken, commands to verify.
3. Commit only your own files, in small commits with clear messages. Push the branch. Never push `main`.
4. `node ../../Documents/Codex/SharedTools/project-turn.mjs finish <your name>`

If a tool stopped without finishing, Nate reopens that tool and asks it to finish its turn. Cloud tools cannot see the turn: there, use your own branch and open a pull request.

## Who does what
- **Claude Code:** plans, architecture, tricky bugs, security, writes the briefs, reviews and merges.
- **Codex:** well-defined coding tasks from a brief, plus tests and refactors.
- **Antigravity / Gemini:** bulk work from a brief: screens built from a spec, copy, docs, research, simple fixes.
- Every non-Claude change gets reviewed before it merges to `main`, by Claude Code or by a different tool than the one that wrote it.
- Whoever reviews another tool's work reads its brief in `docs/briefs/` and runs the tests first. Briefs use the template in `docs/briefs/README.md`.

## Versions and rollback
- `main` is the version that works. Work merges only after review, and only on Nate's OK.
- Before each merge to `main`, tag it: `git tag -a vYYYY.MM.DD-<short-name> -m "<what changed>"`, then push the tag.
- `v0-original` marks the starting point (2026-12-14).
- Undo a bad merge with `git revert <commit>` (safe, keeps history). Look at any saved version with `git checkout <tag>`.
- This laptop blocks pushes to `main` (a pre-push hook in each repo). When Nate has OK'd a merge: `ALLOW_MAIN_PUSH=1 git push origin main`. Never use that for anything else.
- Cloud tools are not covered by the laptop block, so in the cloud: push your branch and open a pull request. Never push to `main`.

## Two GitHub repos (Nate, 2026-12-22)

- `origin` is **public** and runs the live page. Only finished work goes there, on `main`, after Nate's yes.
- The remote named `backup` is the **private** repo `cpromo210-tech/wardrobe-backup`. Push every work branch there: `git push backup <branch>`. On this laptop a plain `git push` goes there too.
- Never push a work branch to `origin`. Automatic jobs are off in the private copy.
