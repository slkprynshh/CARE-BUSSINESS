# STYLIQ | Local fitting and shopping build

Run Start-STYLIQ.cmd and leave the terminal open. The project uses Node 24, React, TypeScript, Vite and Capacitor. If an older development server is running, close its terminal before starting the new build. Use http://localhost:5173 consistently for your guest profile.

## Without an image key
Choose a collection and enter the sizes printed on your labels. The preferred cut changes ranking. Label filters are exact, not brand size conversions. Browse the collection, select Shop and use Browse pieces to search and save products. The app compares the current lowest matching price with the one saved when you revisit. This is not a background alert. A wishlist item outside the current budget or sizes will be hidden until the filters are relaxed.

Start a fitting, choose Full body or Face, accept local analysis and upload a front-facing photo. Full body uses shoulder and hip geometry for styling. Face mode supports hair and eyewear. Select each retailer variant before applying a complete outfit. Download outfit board saves a JPG containing your original and the product images separately. This requires the product images to load, but no paid API or upload of your photo.

The saved catalog contains 49 product references (27 men, 22 women) from Campus, Veirdo, Snitch, ONLY, Freakins and Blissclub. The local server checks availability on demand with a 15-minute cache. There may be fewer products live. Myntra, Amazon India, Flipkart and AJIO are external searches under Find similar items. Product images are retrieved from retailer CDNs. Review rights and provider terms before public distribution. Check final prices, sizes and availability at the retailer. No purchase is made by STYLIQ.

## Testing and boundaries
In mobile use npm ci on clean setup, npm run build, npm test, npm run check:ui, npx cap sync and npm run check:native. Browser tests use Chrome and local fixtures in ../.state, and depend on retailer availability. They simulate the camera and provider. Native checks compare build assets and camera declarations, not device performance. Android requires the Android SDK including API 37 and a compatible JDK. iOS needs Xcode on a Mac.

Accounts, cloud recovery, production subscriptions, remote notification delivery and admin services are not deployed. Guest data and wardrobe photos are unencrypted local browser data. Saved looks and history may retain copies of wardrobe photos after individual changes. Export or delete guest data in Account & privacy. Fitting photos stay in memory until leaving the studio unless downloaded or explicitly submitted for generation. See mobile/FITTING.md for the optional provider configuration. Never share keys in chat.
