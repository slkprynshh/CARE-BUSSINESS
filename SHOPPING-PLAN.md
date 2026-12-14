# STYLIQ shopping plan

## 1. Working local release
After capture and on Shop, present a complete outfit or an individually affordable alternative. Use occasion, preferences, budget and category gaps. A full-body scan provides an additional proportion signal for relaxed styling. A face scan uses preferences only. The scanner never infers clothing sizes. Owned-only mode hides offers.

The local Vite server refreshes 11 selected menswear listings from Veirdo, Campus and Snitch on demand with a 15-minute cache. It filters unavailable variants, flags partial updates and returns a dated snapshot on total failure. Product photos load from the retailer CDN. No personal images or profile data are sent to the retailer catalog. Prices exclude shipping and retailer discounts at checkout. Purchases take place on retailer sites. AI preview is optional, separately consented and needs a configured image service. The native client uses the snapshot until a deployed backend is configured.

## 2. Catalog expansion
Secure approved feeds and image-use rights before distribution. Add multiple fashion preferences, womenswear, accessories, additional brands and partner catalogs. Normalize color, material, size charts and equivalent SKUs. Validate currency, product URL and variant availability before showing an offer.

## 3. Better decisions
Add user-confirmed size profiles, outfit filters, saved shopping lists, price alerts and verified delivery estimates. Rank reusable items above duplicates. Measure outfit saves, helpfulness, product availability and budget compliance.

## 4. Production
Move refresh jobs and image service to an authenticated backend. Add retailer health checks, rate limits, expiry, disclosure for any affiliate links, and native integration tests. Keep checkout external until inventory and fulfillment agreements are in place.
