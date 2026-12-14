# Fitting flow audit | 13 December 2026

Run from mobile with Node 24. Use npm.cmd run build, node --test engine.test.mjs fitting.test.mjs catalog.test.mjs, node smoke.mjs, node scan-test.mjs and node body-check.mjs. The last two depend on Chrome, local image fixtures in ../.state and current product availability. The price regression uses the observed ₹5,896 selection and may require adjustment if prices change.

| Stage | Evidence and limits |
| --- | --- |
| Capture | Chrome simulated camera, cancel, manual and automatic capture, stream shutdown, photo download and upload passed. No physical camera tested. |
| Analysis | MediaPipe ran locally on a face and a full-length sample. An unsuitable pose was rejected. Face mode styles hair and eyewear. Body mode uses proportions for suggestions. Neither predicts clothing size. |
| Preferences | Fitting-specific style, occasion and maximum spend can change without losing the image. Limits tested at ₹0, ₹700, ₹5,500 and ₹8,000. |
| Products | 11 products across Veirdo, Snitch and Campus refreshed. One variant per listing was present on each HTTP 200 product page. Tested sold-out filtering, partial feed errors and dated fallback. Cached images still require internet. |
| Generation | Confirmed consent gate, selected clothing references, hairstyle, simulated failure, retry and before/after flow. No API key configured. Mock returned the input for UI testing only. Realism, identity and garment fidelity are unverified. |
| Purchase | Size selectors start unselected. One variant per garment must be chosen to apply a retailer outfit. Preview links preserve those choices. No purchase, checkout or payment tested. |

Android and iOS projects synced. No native device verification. Remote generation requires a configured service. The web preview uses the local Vite server. Never put a provider key in client code.
## Update after initial fitting audit

The catalog now contains 49 product records across six stores and supports women’s and men’s shopping. Exact label filtering, preferred-cut ranking, saved product comparisons and variant-aware photos are enabled. Go Colors was excluded after a rate limit. Four additional marketplace options are search links only. The outfit board exports original and product images together without remote generation. The generated-image slider and sharing UI are present. Live identity and garment fidelity tests still require access to the image service, authorized test photos and human evaluation.

Tested collection switching, size filters, retailer item to wardrobe, saved price persistence, saved look folders and ratings, laundry, and widths of 320, 375, 430 and 768 CSS pixels. The camera and AI calls in automation are simulated. Native camera declarations and hashes passed on both platforms. This does not establish native build or physical device success.
