import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';

const items = JSON.parse(readFileSync('src/products.json', 'utf8'));
const groups = new Set(items.flatMap((p) => [p.category, p.fit, ...(p.fresh ? ['new-in'] : [])]));
const pricesInStore = items.map((p) => p.price);
const has = (id) => items.some((p) => p.id === id);
const root = resolve('dist');
const base = new URL(process.env.SITE_URL || 'http://localhost').pathname.replace(/\/$/, '');
function relativePath(path) {
  assert(path.startsWith(base + '/'), 'Link outside project base: ' + path);
  return path.slice(base.length);
}
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const csp = readFileSync('public/_headers', 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (!path.startsWith(base + '/')) {
    res.writeHead(404).end();
    return;
  }
  const file = resolve(root, '.' + relativePath(path) + (path.endsWith('/') ? 'index.html' : ''));
  if (!file.startsWith(root + sep) || !existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    'Content-Type': types[extname(file)] || 'text/plain',
    'Content-Security-Policy': csp,
  });
  res.end(readFileSync(file));
});
let browser, baseURL;
const errors = [];
before(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  baseURL = 'http://127.0.0.1:' + server.address().port;
  const executablePath =
    process.env.CHROMIUM_PATH ||
    [
      chromium.executablePath(),
      '/usr/bin/chromium',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find((path) => existsSync(path));
  browser = await chromium.launch({ executablePath });
});
after(async () => {
  await browser?.close();
  server.close();
  assert.deepEqual(errors, []);
});
async function pageAt(width, path = '/', reducedMotion = 'reduce') {
  const p = await browser.newPage({ baseURL, viewport: { width, height: 850 }, reducedMotion });
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await p.goto(base + path);
  return p;
}
test('every sitemap page has accessible HTML, local links, metadata and structured data', async () => {
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  const urls = Array.from(sitemap.matchAll(/<loc>(.+?)<\/loc>/g), (m) => new URL(m[1]));
  assert.equal(urls.length, 6 + groups.size + items.length);
  const prices = [];
  const titles = new Set();
  for (const url of urls) {
    const html = readFileSync('dist' + relativePath(url.pathname) + 'index.html', 'utf8');
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, url.pathname);
    const title = html.match(/<title>(.+?)<\/title>/)[1];
    assert(!titles.has(title));
    titles.add(title);
    assert.match(html, /<meta name="description" content="[^"]+"/);
    assert(!html.includes('noindex'));
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
    assert.equal(new URL(canonical, url).href, url.href);
    if (process.env.SITE_URL) assert.equal(canonical, new URL(url.pathname, process.env.SITE_URL).href);
    for (const [, link] of html.matchAll(/(?:href|src)="(\/[^"#]*)/g)) {
      assert(existsSync('dist' + relativePath(link) + (link.endsWith('/') ? 'index.html' : '')), link);
    }
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    if (relativePath(url.pathname).startsWith('/products/')) {
      const item = json['@graph'].find((x) => x['@type'] === 'Product');
      prices.push(item.offers.price);
      assert.equal(item.offers.priceCurrency, 'NGN');
      assert.equal(item.offers.url, canonical);
      assert(html.includes('₦' + item.offers.price.toLocaleString('en-NG')));
    }
  }
  assert.equal(prices.length, items.length);
  assert(Math.min(...prices) >= 7000);
  assert(Math.max(...prices) <= 80000);
  assert.equal(sitemap.match(/<image:loc>/g)?.length, items.length);
});
test(
  'hero, size validation, bag persistence and WhatsApp checkout',
  { skip: !has('daisy-set') || !has('ruby-beanie') },
  async () => {
    const p = await pageAt(1280, '/', 'no-preference');
    assert.equal(
      await p.evaluate(() =>
        document.getAnimations().some((a) => a.effect?.getTiming().iterations === Infinity),
      ),
      false,
    );
    await p.locator('.hotspot').first().click();
    await p.locator('#purchase button[type=submit]').click();
    assert.equal(await p.locator('#bag').isVisible(), false);
    await p.locator('input[value=M]').check();
    await p.locator('#purchase').getByText('Add to bag').click();
    await p.locator('[data-change="1"]').click();
    assert.equal(await p.locator('#amount').textContent(), '₦130,000');
    await p.keyboard.press('Escape');
    await p.goto(base + '/products/ruby-beanie/');
    await p.locator('#purchase').getByText('Add to bag').click();
    await p.reload();
    await p.locator('[data-open=bag]').click();
    const checkout = new URL(await p.locator('#checkout').getAttribute('href'));
    assert.equal(checkout.origin + checkout.pathname, 'https://wa.me/2347017669954');
    const message = checkout.searchParams.get('text');
    assert.match(message, /2 × Daisy Crochet Set \(M\) — ₦130,000/);
    assert.match(message, /1 × Ruby Ribbed Beanie \(One size\) — ₦7,000/);
    assert.match(message, /Subtotal: ₦137,000/);
    for (const id of ['daisy-set', 'ruby-beanie'])
      assert(message.includes(baseURL + base + '/images/' + id + '.webp'));
    const download = p.waitForEvent('download');
    await p.locator('#order-photo').click();
    assert(readFileSync(await (await download).path()).length > 10000);
    await p.locator('[data-change="-1"]').first().click();
    await p.locator('[data-change="0"]').first().click();
    assert.equal(await p.locator('#amount').textContent(), '₦7,000');
    await p.locator('[data-change="0"]').click();
    assert(await p.locator('#empty-bag').isVisible());
    await p.close();
  },
);
test('mobile wishlist, search, categories and sorting with reduced motion', async () => {
  const p = await pageAt(375);
  assert.equal(
    await p.locator('.campaign img').evaluate((e) => getComputedStyle(e).animationName),
    'none',
  );
  await p.locator('.card .save').first().click();
  await p.locator('#wishlist').click();
  assert.equal(await p.locator('.card:visible').count(), 1);
  await p.locator('.card:visible .save').click();
  assert(await p.locator('#no-saved').isVisible());
  await p.locator('[data-open=search]').click();
  await p.locator('input[type=search]').fill(items[0].name);
  assert((await p.locator('#results a').count()) > 0);
  await p.locator('#results a').first().click();
  await p.locator('[data-open=navigation]').click();
  await p.locator('#navigation a[href$="/shop/"]').click();
  await p.selectOption('#sort', '1');
  assert.equal(
    await p.locator('.card').first().getAttribute('data-price'),
    String(Math.min(...pricesInStore)),
  );
  await p.selectOption('#sort', '-1');
  assert.equal(
    await p.locator('.card').first().getAttribute('data-price'),
    String(Math.max(...pricesInStore)),
  );
  await p.locator('.filters a[href*="/collections/' + items[0].fit + '/"]').click();
  assert.equal(await p.locator('.card').count(), items.filter((p) => p.fit === items[0].fit).length);
  assert.equal(await p.locator('#sort').inputValue(), '-1');
  await p.reload();
  assert.equal(await p.locator('#sort').inputValue(), '-1');
  await p.selectOption('#sort', '0');
  assert.equal(new URL(p.url()).search, '');
  await p.close();
});
test('no horizontal page overflow at narrow, tablet and desktop widths', async () => {
  const p = await pageAt(320);
  for (const path of [
    '/',
    '/shop/',
    '/products/' + items[0].id + '/',
    '/help/',
    '/wishlist/',
    ...Array.from(groups, (key) => '/collections/' + key + '/'),
  ]) {
    await p.goto(base + path);
    await p.evaluate(() => document.fonts.ready);
    if (path.startsWith('/collections/')) await p.selectOption('#sort', '1');
    for (const width of [320, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 850 });
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + ' ' + width,
      );
    }
  }
  await p.close();
});
test('dark mode persists when shopping and can be turned off', async () => {
  const p = await pageAt(375);
  const button = p.locator('#theme-toggle');
  await button.click();
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  await p.goto(base + '/shop/');
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'dark');
  await button.click();
  await p.reload();
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'light');
  await p.close();
});
test(
  'warm charcoal surfaces, quick add and size changes in the bag',
  { skip: !has('daisy-set') },
  async () => {
    const p = await pageAt(390, '/shop/');
    await p.locator('#theme-toggle').click();
    for (const tag of ['html', 'header', 'footer']) {
      assert.equal(
        await p.locator(tag).evaluate((e) => getComputedStyle(e).backgroundColor),
        'rgb(33, 27, 32)',
      );
    }
    for (const size of ['S', 'M']) {
      await p.locator('[data-quick="daisy-set"]').click();
      await p.locator('#quick input[value=' + size + ']').check();
      await p.locator('#quick button[type=submit]').click();
      await p.keyboard.press('Escape');
    }
    await p.locator('[data-open=bag]').click();
    await p.locator('#lines select').first().selectOption('M');
    assert.equal(await p.locator('#lines .line').count(), 1);
    const link = new URL(await p.locator('#checkout').getAttribute('href'));
    assert.match(link.searchParams.get('text'), /2 × Daisy Crochet Set \(M\) — ₦130,000/);
    await p.close();
  },
);

test('size help preserves the selected size in quick add and product details', async () => {
  const p = await pageAt(320, '/shop/');
  await p.locator('.quick-add').first().click();
  for (const form of ['#quick', '#purchase']) {
    if (form === '#purchase') await p.goto(base + '/products/' + items[0].id + '/');
    const root = p.locator(form);
    const size = root.locator('[value=Custom]');
    await size.check();
    assert(await root.locator('.custom').isVisible());
    const guide = root.locator('[data-open=sizing]');
    await guide.click();
    assert(await p.locator('#sizing').isVisible());
    await p.keyboard.press('Escape');
    assert(await guide.evaluate((el) => el === document.activeElement));
    assert(await size.isChecked());
    await root.locator('button[type=submit]').click();
    assert.equal(await p.locator('#lines select').inputValue(), 'Custom');
    assert(await p.locator('#bag').evaluate((el) => el.scrollWidth <= el.clientWidth));
    await p.keyboard.press('Escape');
  }
  await p.close();
});

test('search recovers from no results and suggests actual arrivals', async () => {
  const p = await pageAt(390);
  await p.locator('[data-open=search]').click();
  const input = p.locator('#search input');
  await input.fill('nonexistent-item-123456');
  assert(await p.locator('#no-results').isVisible());
  await p.locator('#clear-search').click();
  assert.equal(await input.inputValue(), '');
  assert(await input.evaluate((el) => el === document.activeElement));
  const arrivals = items.filter((item) => item.fresh);
  const expected = (arrivals.length ? arrivals : items).slice(0, 4);
  assert.deepEqual(
    await p.locator('#results a').evaluateAll((links) => links.map((link) => link.pathname)),
    expected.map((item) => base + '/products/' + item.id + '/'),
  );
  if (has('dune-shirt')) {
    await input.fill('Men’s striped shirts');
    assert(await p.locator('#results a[href$="/dune-shirt/"]').isVisible());
  }
  await p.close();
});
