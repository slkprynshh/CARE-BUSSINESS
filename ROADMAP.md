# STYLIQ | Full release scope

The original 53 screen IDs remain product requirements. A partial row means the listed working subset is available in the local preview. Remaining work is unimplemented.

| IDs | Preview | Remaining work |
|---|---|---|
| 01–05 | Guest entry | Splash, welcome, adult eligibility, granular consent ledger, OTP, Google/Apple, recovery and guest migration |
| 06–13 | Name, two style presets, manual climate, strict budget, owned-only | Size and fit, style photography and multiple aesthetics, colors, city, lifestyle, preference questionnaire, category budgets and Style DNA report |
| 14 | Home, date, manual climate, occasion shortcuts | Live weather, upcoming events, personalized feed, recent looks and daily tips |
| 15–20 | Closet, single photo, manual edit, filters, price, wears, availability, basic insights | Batch capture, URL import, background removal, vision labels with review, extended metadata, laundry states, duplicates, donation and seasonal reports |
| 21–26 | Rule-based ranking, locking, swaps, wear log, schedule | Weighted compatibility, color harmony, fit, event details, undo, feedback, grounded explanations and personalization |
| 27–29 | Static coordinated grooming tips | Hair, beard, accessory, fragrance and care profiles, products, imagery, preparation checklist |
| 30–34 | Side-by-side item comparison | Consent, photo validation, mannequin, asynchronous virtual try-on, simulation labels, comparison slider, retry, deletion, download and share |
| 35–40 | Sample shop, wishlist flags, budget, purchase recording | Gap ranking, licensed catalogs, affiliate disclosure, offer freshness, variants, size charts, price comparison, alerts and purchase assistant |
| 41 | Pending | AI chat with wardrobe tools, budget validation, grounded product cards and conversation controls |
| 42–44 | Dated plans, seven-day fill and temporary packing checklist | Calendar views, reminders, weather, destination, baggage rules and trip persistence |
| 45–47 | Saved snapshots, restyle and wear history | Collections, sharing, ratings and retained preview history |
| 48–53 | Local profile, preferences, JSON export and deletion | Account sessions, consent withdrawal, notifications, Free/Plus/Pro billing and restoration, support, reporting and policies |

## Delivery order

1. Split views, routing and repositories. Move photos out of localStorage. Add transactional migrations, deduplicated references and deletion tests. Build FastAPI, PostgreSQL migrations, object storage and authenticated per-user access. Test guest migration and cross-account isolation before real uploads.
2. Add identity, consent, export and full deletion. Implement all 30 planned data entities across profiles, wardrobe, outfits, shopping, chat, scheduling, usage, subscription and audit domains. Add role-based Next.js administration for users, catalog, categories, archetypes, grooming, affiliates, subscriptions, AI configuration, campaigns, tickets, analytics, privacy requests, flags, costs and settings.
3. Evaluate vision and stylist providers using an annotated wardrobe. Introduce queues, retries, caching, embeddings, weather and quality evaluation. Keep hard constraints in code. Reject unknown IDs and unavailable offers. Track acceptance and actual wears.
4. Validate try-on quality, latency, retention and unit cost. Integrate approved retailers, billing sandbox, usage caps, notifications and support. Test cancellation, stale offers, duplicate transactions, provider failure and deletion.
5. Complete all visual states, dark mode, reduced motion, localization, accessibility, offline recovery and native navigation. Test real devices, photo permissions, exports, screen readers, large text and cold launches. Add CI, staging, monitoring, backups, privacy review, signing and release gates.

Launch targets from plan include zero strict-budget or ownership violations, under 3s cold launch, under 5s basic outfit generation, 30s try-on goal, 99.5% crash-free sessions and WCAG 2.2 AA. These have not been measured.

Expansion backlog includes screenshot matching, capsule wardrobes, advanced color analysis, community, human stylists, regional languages, 3D avatars, connected mirrors and expanded fashion categories.
