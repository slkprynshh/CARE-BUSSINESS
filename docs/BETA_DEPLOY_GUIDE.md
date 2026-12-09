# STYLIQ Beta Deployment Guide (Cloudflare Pages + Render + Supabase + Expo APK)

## 1. Supabase (PostgreSQL + Auth)
1. Create a new Supabase project.
2. Open **SQL Editor** and run the two migration files in order:
   - `supabase/migrations/202612090001_initial_schema.sql`
   - `supabase/migrations/202612090002_knowledge_schema.sql`
3. Copy your `Project URL` and `anon` key for client configuration (keep `service_role` server-side only).

## 2. Render (Backend API)
1. Connect your GitHub repo to **Render** as a Web Service (or use `render.yaml`).
2. Set environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `API_ONLY=true`
   - `GEMINI_API_KEY=<your-gemini-key>`
   - `ALLOWED_ORIGINS=https://<your-pages-domain>.pages.dev`
3. Verify `https://<your-render-service>.onrender.com/api/v1/health` returns `{"status":"ok"}`.

## 3. Cloudflare Pages (Web Frontend)
1. Connect your GitHub repo to **Cloudflare Pages**.
2. Build settings:
   - **Build command:** `npm install --legacy-peer-deps && npm run build`
   - **Build output directory:** `dist`
3. Set environment variable in Cloudflare Pages:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
4. `public/_redirects` (`/* /index.html 200`) is already included for SPA routing.

## 4. Android Beta App (Expo Go Preview + Standalone `.apk`)
1. In `apps/mobile`:
   ```bash
   cd apps/mobile
   npm install
   ```
2. Set `EXPO_PUBLIC_API_BASE_URL=https://<your-render-service>.onrender.com` in `apps/mobile/.env` (never commit `.env`).
3. **Preview in Expo Go:**
   ```bash
   npx expo start
   ```
   Scan the QR code with the **Expo Go** app on Android.
4. **Build Installable `.apk` for Beta Testers:**
   ```bash
   npx eas-cli login
   npx eas-cli build --platform android --profile preview
   ```
   Download the generated `.apk` link from EAS to share with beta testers.
