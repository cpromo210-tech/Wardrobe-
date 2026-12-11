# Where Wardrobe is going (owner's direction, Dec 10, 2026)

Read this with `CLAUDE.md` and `HANDOFF.md`. Where an older note disagrees, this file wins.

## The goal
Turn the owner's closet app into an app anyone can use and pay for. Competition (Alta, Whering, Acloset, Indyx) is not a reason to stop. Win on what their bad reviews keep asking for: accurate colours, outfits that make sense, fast setup, no item caps, and no lost data.

## The pitch
"Shop smarter," not "organize your closet."
- Next buy ranked by outfits unlocked per $100.
- "Should I buy it?" in the store.
- Cost per wear.

No rival ranks purchases this way. Lead with menswear, where every big rival is built women-first. Women's pieces (dresses, skirts, heels) come later as their own rule set.

## The interview (first run)
Short, plain, every answer editable later:
1. Style and dress code (casual, smart casual, dressy days per week).
2. Climate or city, for real weather.
3. Measurements, or skip.
4. Budget per month.
5. Quick start: scan 10 to 15 pieces in batch mode, with the camera staying open and each colour read automatically. They see their first outfit within two minutes.

The owner's own data stays exactly as it is.

## Build order
1. Photos to IndexedDB, plus a manifest and service worker (starter prompt 2).
2. Real weather (Open-Meteo, free, no key), bulk and batch add, and the first-run interview (starter prompt 3).
3. Background removal. On iPhone, use Apple Vision on the device once the app is wrapped with Capacitor; it costs nothing per photo.
4. Import from a product link, packing lists, and planning on a calendar.
5. Optional sign-in and sync (reuse Getby's Cloudflare setup), then the App Store and Google Play.

## Rules for selling it
- Never cap the number of items.
- Never lock data behind a new paywall.
- Pricing idea from the research: free core, then Pro at $3.99 a month, $24.99 a year or $49.99 lifetime. Ask the owner before setting prices.
- No face or body try-on until a lawyer checks the biometric laws.
- Affiliate links need a clear disclosure.

Research: owner's vault, `Projects/Software/App Research/Wardrobe.md`.
