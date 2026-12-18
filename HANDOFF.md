Whose turn it is: run the turn command in AGENTS.md with `status`.

# HANDOFF (newest entry on top)

Each entry: date, tool, branch, what got done, what is half-done, exact next step, anything broken, commands to verify.

## 2026-12-18 Claude Code, branch claude/expo-rebuild (Phase 5 of the Expo rebuild: Add sheet, camera, colour reading, edit)
- Done: `app/src/engine/draft.ts` holds the sheet's rules (basics, kinds, fit, colour by hand or from a photo, the live +N box, duplicate warning, names, edit save, spot reading). `app/src/screens/AddSheet.tsx` is the Add / Edit / "Should I buy it?" sheet, opened with openAdd() or openEdit() from any tab. `Scanner.tsx` is the live camera: it reads the colour under the circle about every 0.7 s, and the shutter keeps the photo.
- Photos: `app/src/data/photo.ts` picks a photo, squeezes a copy to 140x140 to read the colour (jpeg-js decodes it), and saves a 600px JPEG at 0.7, the same as the web app.
- Packages: expo-camera, expo-image-picker and expo-image-manipulator (official Expo), plus jpeg-js (small, pure JavaScript, because phones have no built-in way to read a photo's pixels). Permission text is in app.json.
- Entry points: a floating + button on Closet and Outfits, "Add your first piece" on an empty closet, a tap on a piece (Edit), and "Should I buy it?" in Shop. The sheet scrolls; only its top bar drags it closed.
- Tests: `app/tests/draft.test.ts` (6) drives the web sheet in jsdom with a fake canvas, so the web app's own photo reader runs on the same pixels. Eight deliberate breaks, all caught after adding two missing cases. Root `npm test`: 47 + 51 pass.
- Checked in the web build at 390x844, with a made-up navy test photo: the photo reads Navy, a tap on its white corner reads White, add saves the photo (22 KB) and colour, and Edit saves.
- Fixed along the way: the spot tap had no position on web, and web showed a false "Photo not saved" warning.
- Not checked: the live camera (the browser pane has no camera) and anything on a real iPhone. Next step: Nate tries it in Expo Go, then Phase 6 on his OK.

## 2026-12-18 Claude Code, branch claude/expo-rebuild (Phase 4 of the Expo rebuild: the five tabs at parity)
- Done: `app/src/engine/content.ts` (basics, care, sales, brands, sizes, measurements, stores, rules) is generated from index.html by `app/scripts/gen-content.cjs`; rerun it if the web app's content changes. `app/src/engine/wardrobe.ts` holds every screen rule and action as plain functions (today's pick, cost per wear, next buy, gains, bought, wishlist, fit check, sizes, colour verdict, care status).
- Screens: Closet (today's pick, Wore it with Undo, shuffle, save, stats, slot filters, wear lines, see a piece's outfits, delete with Undo), Outfits (formality, saved, weather and piece filters, 40 at a time), Shop (next buy, wishlist, basics, sales, stores), Fit (measurements, fit check, sizes by brand, colour guide), More (care log, rules, backup, shopping log).
- Safety: links open only http(s). Restore now also drops unsafe wishlist shop links.
- Tests: `app/tests/parity.test.ts` (12) taps through index.html in jsdom and requires the same saved data and text. Five deliberate breaks, all caught. Root `npm test`: 47 + 44 pass.
- Checked in the web build at 390x844: every tab, I bought it (18 to 26 outfits, toast, log saved), colour guide verdict.
- Waits for phase 5 (the Add sheet): edit piece, Add your first piece, and the in-store scan. The UI says so.
- Not checked: Expo Go on a real iPhone. Next step: Nate tries it, then Phase 5 on his OK.

## 2026-12-18 Claude Code, branch claude/expo-rebuild (Phase 3 of the Expo rebuild: component kit and tab shell)
- Done: `app/src/ui/` kit. Press (spring scale 0.97 plus haptic, fades when reduced motion is on), T (text from tokens), Button, Card, Chip, Segmented (instant, no slide), Tile, Swatch (outlined, so black shows on black), Header, Loading/Empty/ErrorState, Sheet (drag or flick down to close, friction when dragged up, fades with reduced motion), toast() with Undo and red errors, and the floating glass TabBar (active tab is a light pill with label, it springs to size).
- Shell: `app/src/app/(tabs)/` with Closet (grid, piece sheet, remove with Undo), Outfits (season control, saved), Shop and Fit (marked as coming in phase 4), More (Backup save and restore). `ClosetContext` saves on every change and shows a red toast if a save fails. `screens/Screen.tsx` gives every tab its loading and error states.
- Packages: reanimated, worklets, gesture handler (v3 hooks API: usePanGesture), haptics, blur, and react-native-svg (added to draw the web app's lucide icons; not on the first approved list).
- Tests: `style.test.ts` fails on any hardcoded colour or size outside tokens.ts, any tab without the Screen frame, and any bare Pressable. `kit.test.ts` checks the season filter and kind names against the web app. Root `npm test`: 47 + 32 pass.
- Checked in the web build at 390x844: empty state, grid, sheet, remove then Undo (order and save restored), season saved, More.
- Not checked: Expo Go on a real iPhone (haptics, blur and drag feel only show there). Sheet content does not scroll yet; phase 4 adds that where a sheet gets long.
- Next step: Nate tries it in Expo Go, then Phase 4 (the five screens at full feature parity, using tests/app.test.js as the checklist).

## 2026-12-18 Claude Code, branch claude/expo-rebuild (Phase 2 of the Expo rebuild: data)
- Done: `app/src/data/`. Same wd1 keys and shapes as the web app (`model.ts`). `store.ts` loads and saves: lists without photos, photos in a photo store by piece id. A photo leaves the saved list only after the store reads it back identical; if not, it stays inline and nothing is lost. Photos of deleted pieces are removed on the next open (so Undo works), and never when a saved list failed to read.
- Phone: `backend.ts` saves each key as a JSON file (temp file, then swap) and photos as image files. Web: `backend.web.ts` uses the live app's localStorage keys.
- Backup: `backup.ts` makes the exact web app file (same key order, photos inline) and checks restores: 80 MB file cap, 4 MB photo cap, only jpeg/png/webp data photos, only http(s) links, repairs missing or repeated ids. `backupFile.ts` saves through the share sheet and restores from Files.
- Temporary home screen shows counts plus Backup save and restore, with loading, empty and error states. Phase 3 replaces it.
- Tests: `app/tests/data.test.ts` (17), including golden tests that trade backup files both ways with index.html in jsdom, and the new app's backup file is byte-for-byte the web app's. Seven deliberate breaks were all caught.
- Half-done (by design): the web build keeps photos inline (`shortcut:` in backend.web.ts), and web Backup buttons are untested. Both are phase 6, before the web version could replace the live link.
- Not checked: restore on a real iPhone in Expo Go. Next step: Nate tries Restore with a real backup file, then Phase 3 (component kit and tab shell) on his OK.
- Verify: `npm test` at the root (47 + 26 pass). In app/: `npx tsc --noEmit`, `npx expo start`.

## 2026-12-16 Claude Code, branch claude/expo-rebuild: one folder, one branch, take turns
- Done: Nate wants Claude Code, Codex and Antigravity to take turns in this folder, like Sunrush. `AGENTS.md` now uses one shared turn command in place of the STATUS line and separate branches. Not pushed yet: waits for Nate, like the Phase 1 work below.
- No app code changed. Older notes below may still mention the STATUS line. Ignore that part.
- Exact next step: the same as in the entry below.

## 2026-12-16 Claude Code, branch claude/expo-rebuild (Phase 1 of the Expo rebuild)
- Decision: Nate chose to rebuild in Expo + React Native (TypeScript, Expo Router). The web app at the repo root stays live and untouched until the Expo app matches every feature. His closet moves over through the Backup file.
- Done: Expo SDK 58 app in `app/` (routes in `app/src/app`). Design tokens in `app/src/theme/tokens.ts` (the only place for colours, type, spacing, radius, springs). Engine moved to `app/src/engine/color.ts` and `outfits.ts`, same logic.
- Tests: `app/tests/golden.test.ts` runs index.html's own engine in jsdom next to the TypeScript one (300 random closets, every colour pair, RGB cube, 80 tinted photos) and requires identical answers. `tokens.test.ts` checks contrast, type and tap sizes. Root `npm test` runs both suites.
- Found: the white balance caps (0.75, 1.35) in readColor can never be reached, so they are dead code. Kept as is to match the web app.
- Not done: nothing pushed. Phase 2 (data layer, photos as files, Backup import/export) waits for Nate's OK.
- Verify: `npm test` at the root (47 + 9 pass). In app/: `npx tsc --noEmit`, `npx expo start` (open in Expo Go).

## 2026-12-14 Claude Code, branch setup/multi-agent
- Done: shared setup so Claude Code, Codex and Gemini can each continue this app: AGENTS.md (rules for all three), CLAUDE.md and GEMINI.md pointers, this lock line, docs/HOW-IT-WORKS.md, docs/DECISIONS.md, docs/briefs/, wider .gitignore and .env.example (names only). The old CLAUDE.md app notes now live in AGENTS.md Part 1, unchanged.
- Half-done: the local pre-push hook that blocks pushes to `main` comes in the next setup step.
- Exact next step: Nate reviews this branch. Merge to `main` only on his OK, then tag it.
- Broken: nothing known.
- Verify: `npm install && npm test`

---

# Earlier notes (before the shared setup)

Read `CLAUDE.md` first.

### How it ships
- `index.html` on `main` is the live app. GitHub Pages serves it at https://cpromo210-tech.github.io/Wardrobe-/ about a minute after a push.
- `.github/workflows/test.yml` runs the tests on every push and pull request.
- The last ship was the Graphite redesign on Nov 28, 2026 (commit "Redesign wardrobe app: Graphite interface, live colour scanner, new features"). Before that, the live app was the older Bebas Neue / DM Mono design from July 2026 (commit eafd5f9). Both are in git history.

### What it does today
Five tabs on the floating bar:
- **Closet.** Headline outfit count. "Today's pick" favours the pieces worn least, with Wore it, Shuffle and Save. Stats: outfits, invested, wears, idle 60 days. Piece grid with photo or colour tile, wears and cost per wear. Filter by slot.
- **Outfits.** Every valid outfit, with filters: saved, casual, smart casual, dressy, plus weather (any, hot with no layers, cool and layered). It can also show every outfit that uses one piece.
- **Shop.** Sub-tabs:
  - Next buy: basics ranked by outfits unlocked per $100, with "I bought it" and "Add to wishlist".
  - "Should I buy it?": a scan-in-store check.
  - Wishlist, Basics (13 pieces with why, tip and buy links), Sales (sale watch) and Stores (online shops, San Antonio tailors and stores).
- **Fit.** Six body measurements, a garment fit check (chest ease, shoulder), your size by brand, and a colour guide with a two-row "Does it match?" picker, your closet matches and the full pairing chart.
- **More.** Care reminders with due dates, the style rules, and Backup: a storage meter, save or restore a JSON file, and a shopping log.

The add and edit sheet:
- Scan with the camera: a live reading in a reticle, then "Use this colour".
- Or choose a photo: the colour is read automatically, and you can tap any spot to re-read it.
- Up to three ranked colour guesses with percentages.
- Start from a basic, then fill in name, slot, shoe kind, bottom kind, fit, colour and price.
- A live verdict shows how many outfits the piece adds, how many pieces it goes with, cost per outfit and a duplicate warning.
- Edit, delete (with Undo in the toast), and "See its outfits".

### The engine (do not change the rules without the owner)
- `CO` is a 21-colour palette with hex, warm or cool, and pairing lists. `cmatch(a,b)` tests a pair.
- `SHOES` has 10 shoe types, each with a formality range and the bottoms it is allowed with. `BOTTOMS` has trouser, chino, jean and short.
- `valid(o)`:
  - every pair of colours must match;
  - the shoe type must allow the bottom kind;
  - the belt matches the boot colour;
  - a wide bottom needs a slim top;
  - the formality ranges must overlap.
- `gen(closet)` builds every valid outfit. `o.key` = ids joined by `|`.
- Colour reading:
  1. White balance from bright near-neutral pixels, with gains clamped 0.75 to 1.35.
  2. Each pixel is bucketed to its nearest palette colour in CIELAB.
  3. The biggest bucket wins.
  - `readColor`, `detectFromImage(im, fx, fy)`.
- Photos are shrunk to 600px JPEG at quality 0.7, about 50 KB each. Since Dec 2026 they are stored in IndexedDB (`wd1_photos`), not localStorage, so they no longer hit the 5 MB cap. See CLAUDE.md, "Saved data".

### Piece shape
`{id, base, n, slot, c, hex?, form:[1..3], fit, price, img?, wears:[dates], added, stype?, bk?}`. Wishlist items may also carry `links:[{store,label,price,url}]`.

### Known gaps and risks
- Everything lives in one browser's localStorage. There is no account and no sync, so clearing Safari data erases the closet. Backup is manual.
- Photos are in IndexedDB now. Cloud storage comes with sign-in later.
- The app has a manifest, Home Screen icon, iPhone splash screens and a service worker, so it opens offline. The service worker fetches the page fresh when online, so new versions still arrive on the next open.
- The camera scanner has not been tested on many phones.
- Menswear only. Women's pieces (dresses, skirts, heels) are not modelled.
- No background removal on photos.
- No weather or calendar link. Season is picked by hand.

### Next steps
See `docs/PROMPTS.md` for the three starter prompts, and the vault note `Projects/Software/App Research/Wardrobe.md` for the market research, gap list and phased build plan.
