import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

const env = loadEnv(process.env.NODE_ENV || 'production', process.cwd(), '');
const site =
  env.SITE_URL ||
  (env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL) ||
  env.URL ||
  env.CF_PAGES_URL;
const preview = process.env.CODEX_PREVIEW_HOST;
export default defineConfig({
  site: site ? new URL(site).origin : undefined,
  base: site ? new URL(site).pathname : '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: {
    build: { assetsInlineLimit: 0 },
    preview: { allowedHosts: preview ? [preview] : [] },
    server: { allowedHosts: preview ? [preview] : [] },
  },
});
