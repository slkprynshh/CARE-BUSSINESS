/**
 * Central API URL helper for STYLIQ web frontend.
 * - Locally with Vite dev proxy: VITE_API_BASE_URL is empty -> relative `/api/v1/...`
 * - On Cloudflare Pages: set VITE_API_BASE_URL=https://<your-render-service>.onrender.com
 */
export function apiUrl(path: string): string {
  const rawBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
  const base = rawBase.trim().replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${normalizedPath}` : normalizedPath;
}
