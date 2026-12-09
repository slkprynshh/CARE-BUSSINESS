# Phase 0 Research & Validation Template (Zero Invented Data)

- **Status:** Competitor web matrix populated (`7 / 8` web-verified `2026-12-09`, hands-on app tests pending); `0 / 30` interviews completed.
- **Rule:** Never populate pricing, feature ticks, or quotes from memory. Record official URL + capture date (UTC) + hands-on test notes.

## 1. Competitor Verification Matrix (`P0-02`)

| Competitor | Official URL | Verified Date | Core Positioning | Actual Pricing (Official / Web-Verified) | Grooming Included? | India Climate / Occasions? | Wardrobe-First Strict Budget? | Key UX Gaps (Web-Verified / Hands-On Pending) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Style DNA | `https://www.styledna.ai` | `2026-12-09` | AI personal stylist & color/body diagnostic app | Freemium; individual guides ~$14.99 ($19.99 combined); subs ~$7.99–$39.99 depending on tier/region | No (clothing/color focus) | Not India-first | No strict incremental closet budget | Paywalled diagnostics; *hands-on test pending* |
| Alta (Alta Daily) | `https://altadaily.com` | `2026-12-09` | Digital closet, AI outfit generator, calendar & avatar try-on | Currently free core (terms note potential future paid upgrades) | No (outfit/avatar focus) | Global/US-oriented | No strict incremental closet budget | Requires closet digitization; *hands-on test pending* |
| StyleBuddy | `https://stylebuddy.in` | `2026-12-09` | India-based AI stylist (Maya), Style Coins try-on & human stylists | Freemium app + Style Coins; human styling ~₹2,000 trial, ~₹5,000 consultation, ~₹15,000 makeover | Limited / consultation-based | Yes (India-focused) | Human/try-on focused, not deterministic closet-first | High-ticket human services; *hands-on test pending* |
| Acloset | `https://www.acloset.app` | `2026-12-09` | AI digital closet, receipt/photo import & OOTD calendar | Free up to 100 items; Basic ~$3.99/mo ($27.99/yr), Premium ~$9.99/mo ($59.99/yr), Expert ~$24.99/mo ($147.99/yr) | No (wardrobe/OOTD focus) | Global | No strict incremental purchase filter | 100-item free cap pauses creation; *hands-on test pending* |
| Whering | `https://www.whering.co.uk` | `2026-12-09` | Free unlimited digital wardrobe, social styling & cost-per-wear | Free core (unlimited items); optional IAP/credit packs for advanced AI try-ons | No | Global/UK-oriented | Cost-per-wear analytics, not strict budget-capped looks | Photo-heavy onboarding; *hands-on test pending* |
| Cladwell | `https://cladwell.com` | `2026-12-09` | Capsule wardrobe planner & daily outfit tracker | Free closet/tracking; Web sub $9.99/mo or $79.99/yr (app ~$39.99/yr) | No | Global | Capsule-focused, not India budget-filtered | Web sub has no free trial; *hands-on test pending* |
| Indyx | `https://www.myindyx.com` | `2026-12-09` | Analytical digital closet, drag-and-drop studio & human stylists | Free unlimited items/outfits; Insider $12.99/mo ($74.99/yr); human stylists $60–$150+ | No | Global | Analytics-focused, manual canvas | Manual outfit canvas; *hands-on test pending* |
| General AI Assistants | Various | `2026-12-09` | Open-ended text/image chat | Free / $20/mo tiers | Ad-hoc only | Generic unless prompted | No persistent closet or deterministic budget math | Hallucinated prices/URLs, no structured wardrobe state |

## 2. 30-Interview Guide (`P0-03` — Adults 18–30 Only)

**Consent Script (read aloud before recording notes):**
> "This is a 15-minute research conversation for a student startup exploring personal styling and grooming tools. Participation is optional, you must be 18 or older, we won't record your name or photos in our repo, and you can skip any question."

**Core Questions (Non-Leading, Past-Behavior First):**
1. Tell me about the *last time* you had an important occasion (interview, presentation, festive event, date, wedding). How did you decide what to wear and how to groom?
2. How much time did that decision take, and what felt most frustrating or uncertain?
3. Did you buy anything new for it? Roughly how much did you spend vs. what you planned to spend?
4. How many items already in your closet did you consider or reject — and why?
5. Have you tried any styling apps, YouTube/Instagram creators, Pinterest, friends, or AI chat tools? What broke down?
6. When deciding on clothing, do you also coordinate hairstyle, beard/grooming, accessories, or fragrance at the same time?
7. What makes style advice feel *uncomfortable* or untrustworthy to you (e.g., uploading photos, pushy shopping links, rating looks)?
8. If an app suggested 3 complete looks using your own clothes first plus exact cost for any missing piece under your strict budget, when would you actually open it?
9. What monthly price in ₹ would feel: (a) too cheap to trust, (b) a bargain, (c) getting expensive, (d) too expensive?
10. Would you manually add 8–10 core clothes you own during setup if it didn't require taking photos?

## 3. PIERC Grant Eligibility Checklist (`P0-04`)
- [ ] Request current official scheme guidelines (SSIP / Parul Innovation & Entrepreneurship Research Centre / student startup grant) in writing.
- [ ] Confirm maximum grant cap (e.g., ₹1,00,000), tranche release milestones, and equity/IP terms.
- [ ] Get written list of **allowable** vs **disallowed** expense categories (specifically verify cloud hosting, AI API credits, domain, Play Store fee, legal/trademark fees, and whether marketing/ads are allowed).
- [ ] Confirm invoice/GST format and dedicated bank/ledger requirements.

## 4. Phase 0 Risk Register Seed (`P0-08`)
- `R-01` Trademark conflict on working name `STYLIQ` (High impact — clear via IP India before buying branding).
- `R-02` Wardrobe logging drop-off (High likelihood — mitigate with guest instant look + 1-click capsule starter).
- `R-03` Low willingness to pay among students (High likelihood — test student vs early-career segment in interviews).
- `R-04` AI API cost spikes (Medium — deterministic ranking + strict per-user quotas + low-cost model).
- `R-05` Unsafe / shaming LLM wording (High impact — hard system rules + deterministic safety validator + zero attractiveness scoring).
- `R-06` Affiliate link rot or stale prices (Medium — never claim live prices; label estimates; manual verification flag).
- `R-07` Privacy / DPDP Act 2023 non-compliance (High impact — data minimization, explicit consent, export/deletion, legal review pre-launch).
- `R-08` Solo founder scope creep / academic schedule clash (High likelihood — strict phase exit gates & MVP non-goals).
