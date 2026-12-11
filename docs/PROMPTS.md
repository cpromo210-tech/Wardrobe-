# Starter prompts for Claude Code: Wardrobe

Paste these one at a time into Claude Code on your laptop. Each one ends with you approving. Nothing ships until you say "ship".

Live link: https://cpromo210-tech.github.io/Wardrobe-/

## 1. Get set up (no changes)
```
Clone cpromo210-tech/Wardrobe- into ~/repos/Wardrobe- (or git pull if it is already there). Read CLAUDE.md and HANDOFF.md all the way through. Run npm install and npm test and show me the result. Open index.html in the browser at 390x844, screenshot all five tabs and the Add sheet, and check the live link https://cpromo210-tech.github.io/Wardrobe-/ matches main. Then tell me in five lines what state the app is in and anything that looks broken. Do not change any files.
```

## 2. Make the data safe and app-like
```
Work on a branch. 1) Move piece photos out of localStorage into IndexedDB with a one-time migration that keeps every existing wd1 piece, photo, wear and saved outfit. Keep localStorage for the small data. 2) Add a web app manifest, a proper Home Screen icon and splash, and a service worker so it opens offline. 3) Update Backup so it still saves and restores photos. Add tests for the migration (seed old wd1 data with photos and prove nothing is lost). Run npm test. Show me screenshots and the test output. Do not ship until I say ship.
```

## 3. Close the biggest gaps vs paid apps
```
Read the vault note Projects/Software/App Research/Wardrobe.md first. Work on a branch. Add: 1) Real weather for Today's pick using Open-Meteo (free, no key): ask for location once, fall back to the hot and cool switch if denied. 2) Bulk add: pick several photos at once, read each colour automatically, and let me confirm them in one list. 3) A first-run setup for a new user (empty closet) that gets them to their first outfit in under two minutes. Follow every rule in CLAUDE.md, add tests, take 390px screenshots, show me before shipping.
```

