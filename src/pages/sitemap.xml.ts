import type { APIRoute } from 'astro';
import { indexable, products } from '../catalog';
export const GET: APIRoute = ({ site, url }) => {
  const absolute = (path: string) => new URL(path, site || url.origin).href;
  const photos = new Map(products.map((p) => [p.path, p.image]));
  const links = indexable.map((path) => {
    const image = photos.get(path);
    const photo = image ? `<image:image><image:loc>${absolute(image)}</image:loc></image:image>` : '';
    return `<url><loc>${absolute(path)}</loc>${photo}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${links.join('\n')}
</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
