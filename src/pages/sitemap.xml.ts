import type { APIRoute } from 'astro';
import { indexable } from '../catalog';
export const GET: APIRoute = ({ site, url }) => {
  const links = indexable.map(
    (path) => '<url><loc>' + new URL(path, site || url.origin) + '</loc></url>',
  );
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      links.join('') +
      '</urlset>',
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
