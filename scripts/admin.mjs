import { createServer } from 'node:http';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import sharp from 'sharp';

const host = '127.0.0.1:4322';
const file = 'src/products.json';
const catalog = () => JSON.parse(readFileSync(file, 'utf8'));
const photo = (id) => 'public/images/' + id + '.webp';
let busy = false;
function check(valid, message) {
  if (!valid) throw Error(message);
}
async function update(action, data) {
  const items = catalog();
  if (action === '/remove') {
    const index = items.findIndex((p) => p.id === data.id);
    check(index >= 0 && items.length > 1, 'Keep at least one design in the store.');
    items.splice(index, 1);
  } else {
    const { name, color, description, category, fit, price, fresh, image } = data;
    for (const [value, limit] of [
      [name, 60],
      [color, 60],
      [description, 500],
    ]) {
      check(
        typeof value === 'string' && value.trim() && value.length <= limit,
        'Check the product text.',
      );
    }
    check(
      ['hats', 'dresses', 'tops', 'bikinis'].includes(category) && ['women', 'unisex'].includes(fit),
      'Choose a category and fit.',
    );
    check(Number.isInteger(price) && price >= 7000 && price <= 80000, 'Check the price.');
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    check(
      slug && !items.some((p) => p.name.toLowerCase() === name.toLowerCase()),
      'Use a unique name with letters or digits.',
    );
    let id = slug;
    for (let i = 2; existsSync(photo(id)) || items.some((p) => p.id === id); i++) id = slug + '-' + i;
    check(typeof image === 'string', 'Choose a photo.');
    const bytes = Buffer.from(image, 'base64');
    check(bytes.length <= 10000000, 'Choose an image up to 10 MB.');
    const input = sharp(bytes, { limitInputPixels: 50000000 });
    check(
      ['jpeg', 'png', 'webp'].includes((await input.metadata()).format),
      'Choose JPEG, PNG or WebP.',
    );
    const output = await input.rotate().resize(1000, 1250).webp({ quality: 85 }).toBuffer();
    writeFileSync(photo(id), output, { flag: 'wx' });
    items.unshift({ id, name, color, description, category, fit, price, fresh: !!fresh });
  }
  writeFileSync(file + '.tmp', JSON.stringify(items, null, 2) + '\n');
  renameSync(file + '.tmp', file);
  return items;
}
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'",
  );
  const send = (code, body = '', type = 'text/plain') => {
    res.writeHead(code, { 'Content-Type': type });
    res.end(body);
  };
  if (req.headers.host !== host) return send(403);
  const path = req.url;
  try {
    if (req.method === 'GET') {
      if (path === '/') return send(200, readFileSync('scripts/admin.html'), 'text/html; charset=utf-8');
      if (path === '/products') return send(200, JSON.stringify(catalog()), 'application/json');
      if (/^\/images\/[a-z0-9-]+\.(webp|jpg)$/.test(path) && existsSync('public' + path))
        return send(
          200,
          readFileSync('public' + path),
          path.endsWith('.jpg') ? 'image/jpeg' : 'image/webp',
        );
      return send(404);
    }
    if (
      req.method !== 'POST' ||
      req.headers.origin !== 'http://' + host ||
      req.headers['content-type'] !== 'application/json' ||
      !['/add', '/remove'].includes(path)
    )
      return send(403);
    if (busy) return send(409, 'Another change is in progress.');
    busy = true;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        check(size < 14500000, 'Choose an image up to 10 MB.');
        chunks.push(chunk);
      }
      const items = await update(path, JSON.parse(Buffer.concat(chunks).toString()));
      send(200, JSON.stringify(items), 'application/json');
    } finally {
      busy = false;
    }
  } catch (error) {
    send(400, error.message);
  }
}).listen(4322, '127.0.0.1', () => console.log('GiggleKnit editor at http://' + host));
