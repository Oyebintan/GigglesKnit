import { local } from '../path';
import type { APIRoute } from 'astro';
export const GET: APIRoute = ({ site }) =>
  new Response(
    'User-agent: *\nAllow: /\n' +
      (site ? 'Sitemap: ' + new URL(local('/sitemap.xml'), site) + '\n' : ''),
  );
