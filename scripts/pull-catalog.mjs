// Only public storefront data is downloaded. Keep a local snapshot for static builds.
import { apikey, url } from '../public/admin/config.js';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const res = await fetch(url + '/rest/v1/store_catalog?id=eq.1', {
  headers: { apikey },
  signal: AbortSignal.timeout(30000),
});
assert(res.ok, 'Cannot load Supabase catalogue: ' + res.status);
const [{ products, revision }] = await res.json();
assert(Number.isSafeInteger(revision) && revision > 0 && Array.isArray(products) && products.length);
const ids = new Set();
for (const item of products) {
  const { id, name, description, price, category, fit, color, photo } = item;
  assert(typeof id === 'string' && /^[a-z0-9-]{1,80}$/.test(id) && !ids.has(id));
  ids.add(id);
  for (const field of [name, description, color])
    assert(typeof field === 'string' && field.trim() && field.length <= 500);
  assert(['hats', 'tops', 'bikinis', 'dresses'].includes(category) && ['women', 'unisex'].includes(fit));
  assert(Number.isInteger(price) && price >= 7000 && price <= 80000);
  if (photo === undefined) {
    assert(existsSync('public/images/' + id + '.webp'));
    continue;
  }
  assert(typeof photo === 'string' && /^[a-z0-9-]+\.jpg$/.test(photo));
  const dest = 'public/images/' + photo;
  if (existsSync(dest)) continue;
  const image = await fetch(url + '/storage/v1/object/public/catalog/' + photo, {
    signal: AbortSignal.timeout(30000),
  });
  assert(image.ok);
  const bytes = Buffer.from(await image.arrayBuffer());
  assert(bytes.length <= 2097152);
  const meta = await sharp(bytes).metadata();
  assert(meta.format === 'jpeg' && meta.width === 1000 && meta.height === 1250);
  writeFileSync(dest, bytes);
}
const file = 'src/products.json';
const old = JSON.parse(readFileSync(file));
import { isDeepStrictEqual } from 'node:util';
if (!isDeepStrictEqual(old, products)) writeFileSync(file, JSON.stringify(products, null, 2) + '\n');
console.log('Catalogue revision', revision, 'with', products.length, 'products');
