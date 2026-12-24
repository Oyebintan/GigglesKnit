import type { APIRoute } from 'astro';
import { products } from '../catalog';

// A plain-text sitemap for monitoring product discovery independently of the image sitemap.
export const GET: APIRoute = ({ site, url }) =>
  new Response(products.map((p) => new URL(p.path, site || url.origin).href).join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
