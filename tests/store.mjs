import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';

const items = JSON.parse(readFileSync('src/products.json', 'utf8'));
const groups = new Set(items.flatMap((p) => [p.category, p.fit, ...(p.fresh ? ['new-in'] : [])]));
const pricesInStore = items.map((p) => p.price);
const daisy =
  items.find((p) => p.id === 'daisy-set' && p.category !== 'hats') ||
  items.find((p) => p.category !== 'hats');
const ruby = items.find((p) => p.category === 'hats');
const money = (n) => '₦' + n.toLocaleString('en-NG');
const root = resolve('dist');
const base = new URL(process.env.SITE_URL || 'http://localhost').pathname.replace(/\/$/, '');
function relativePath(path) {
  assert(path.startsWith(base + '/'), 'Link outside project base: ' + path);
  return path.slice(base.length);
}
const types = {
  '.glb': 'model/gltf-binary',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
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
    'Content-Security-Policy': path.includes('/admin/')
      ? csp.replace(
          "default-src 'self'",
          "default-src 'self'; connect-src https://xwsivzqwxqiezojvhusa.supabase.co",
        )
      : csp,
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
  browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] });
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
  await p.route('https://*.supabase.co/**', (route) =>
    route.fulfill({ json: [{ revision: 1, products: items }] }),
  );
  await p.routeWebSocket(/supabase[.]co/, () => {});
  await p.goto(base + path);
  return p;
}
test('every sitemap page has accessible HTML, local links, metadata and structured data', async () => {
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  const urls = Array.from(sitemap.matchAll(/<loc>(.+?)<\/loc>/g), (m) => new URL(m[1]));
  const designs = readFileSync('dist/products.txt', 'utf8').trim().split('\n');
  assert.deepEqual(
    designs,
    urls.filter((url) => relativePath(url.pathname).startsWith('/products/')).map((url) => url.href),
  );
  const homepage = readFileSync('dist/index.html', 'utf8');
  for (const design of designs) assert(homepage.includes('href="' + new URL(design).pathname + '"'));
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
  { skip: !daisy || !ruby },
  async () => {
    const p = await pageAt(1280, '/', 'no-preference');
    assert.equal(
      await p
        .locator('.thread path')
        .evaluate((element) => getComputedStyle(element).animationIterationCount),
      'infinite',
    );
    if (daisy.id === 'daisy-set') await p.locator('.hotspot').first().click();
    else await p.goto(base + '/products/' + daisy.id + '/');
    assert(
      decodeURIComponent(await p.locator('.angle-request').getAttribute('href')).includes(daisy.name),
    );
    await p.locator('#purchase button[type=submit]').click();
    assert.equal(await p.locator('#bag').isVisible(), false);
    await p.locator('input[value=M]').check();
    await p.locator('#purchase').getByText('Add to bag').click();
    await p.locator('[data-change="1"]').click();
    assert.equal(await p.locator('#amount').textContent(), money(daisy.price * 2));
    await p.keyboard.press('Escape');
    await p.goto(base + '/products/' + ruby.id + '/');
    assert(
      decodeURIComponent(await p.locator('.angle-request').getAttribute('href')).includes(ruby.name),
    );
    await p.locator('#purchase').getByText('Add to bag').click();
    await p.reload();
    await p.locator('[data-open=bag]').click();
    const checkout = new URL(await p.locator('#checkout').getAttribute('href'));
    assert.equal(checkout.origin + checkout.pathname, 'https://wa.me/2347017669954');
    const message = checkout.searchParams.get('text');
    assert(message.includes('2 × ' + daisy.name + ' (M) — ' + money(daisy.price * 2)));
    assert(message.includes('1 × ' + ruby.name + ' (One size) — ' + money(ruby.price)));
    assert(message.includes('Subtotal: ' + money(daisy.price * 2 + ruby.price)));
    for (const item of [daisy, ruby])
      assert(message.includes(baseURL + base + '/images/' + (item.photo || item.id + '.webp')));
    const download = p.waitForEvent('download');
    await p.locator('#order-photo').click();
    assert(readFileSync(await (await download).path()).length > 10000);
    await p.locator('[data-change="-1"]').first().click();
    await p.locator('[data-change="0"]').first().click();
    assert.equal(await p.locator('#amount').textContent(), money(ruby.price));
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
  await p.locator('[data-wishlist].loaded').waitFor();
  assert.equal(await p.locator('.card:visible').count(), 1);
  await p.locator('.card:visible .save').click();
  assert(await p.locator('#no-saved').isVisible());
  await p.locator('[data-open=search]').click();
  await p.locator('input[type=search]').fill(items[0].name);
  assert((await p.locator('#results a').count()) > 0);
  await p.locator('#results a').first().click();
  await p.waitForLoadState('domcontentloaded');
  await p.locator('[data-open=navigation]').click();
  await p.locator('#navigation a[href$="/shop/"]').click();
  await p.waitForLoadState('domcontentloaded');
  await p.selectOption('#sort', '1');
  await p.waitForFunction(
    (price) => document.querySelector('.card')?.getAttribute('data-price') === price,
    String(Math.min(...pricesInStore)),
  );
  assert.equal(
    await p.locator('.card').first().getAttribute('data-price'),
    String(Math.min(...pricesInStore)),
  );
  await p.selectOption('#sort', '-1');
  await p.waitForFunction(
    (price) => document.querySelector('.card')?.getAttribute('data-price') === price,
    String(Math.max(...pricesInStore)),
  );
  assert.equal(
    await p.locator('.card').first().getAttribute('data-price'),
    String(Math.max(...pricesInStore)),
  );
  await p.locator('.filters a[href*="/collections/' + items[0].fit + '/"]').click();
  await p.waitForLoadState('domcontentloaded');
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
test('warm charcoal surfaces, quick add and size changes in the bag', { skip: !daisy }, async () => {
  const p = await pageAt(390, '/shop/');
  await p.locator('#theme-toggle').click();
  for (const tag of ['html', 'header', 'footer']) {
    assert.equal(
      await p.locator(tag).evaluate((e) => getComputedStyle(e).backgroundColor),
      'rgb(33, 27, 32)',
    );
  }
  for (const size of ['S', 'M']) {
    await p.locator('[data-quick="' + daisy.id + '"]').click();
    await p.locator('#quick input[value=' + size + ']').check();
    await p.locator('#quick button[type=submit]').click();
    await p.keyboard.press('Escape');
  }
  await p.locator('[data-open=bag]').click();
  await p.locator('#lines select').first().selectOption('M');
  assert.equal(await p.locator('#lines .line').count(), 1);
  const link = new URL(await p.locator('#checkout').getAttribute('href'));
  assert(
    link.searchParams.get('text').includes('2 × ' + daisy.name + ' (M) — ' + money(daisy.price * 2)),
  );
  await p.close();
});

test('mobile studio rejects other users, unlocks and publishes Supabase catalogue changes', async () => {
  const p = await browser.newPage({ baseURL, viewport: { width: 360, height: 780 } });
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => errors.push(e.message));
  let owner = false,
    updates = 0,
    products = items;
  const token = crypto.randomUUID(),
    password = crypto.randomUUID();
  let upload;
  await p.route('https://xwsivzqwxqiezojvhusa.supabase.co/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    let json = {};
    if (url.pathname.endsWith('/token')) {
      if (req.postDataJSON().password !== password) return route.fulfill({ status: 400, json: {} });
      json = { access_token: token };
    } else {
      assert.equal(req.headers().authorization, 'Bearer ' + token);
      if (url.pathname.includes('/store_owners')) json = owner ? [{ user_id: 'owner' }] : [];
      if (url.pathname.includes('/storage/')) upload = url.pathname.split('/').pop();
      if (url.pathname.includes('/store_catalog')) {
        if (req.method() === 'PATCH') {
          assert.equal(url.searchParams.get('revision'), 'eq.' + (updates + 1));
          products = req.postDataJSON().products;
          if (updates < 2) assert.equal(upload, products[0].photo);
          updates++;
        }
        json = [{ products, revision: updates + 1 }];
      }
    }
    await route.fulfill({ json });
  });
  await p.goto(base + '/admin/');
  const sign = async (key) => {
    await p.fill('[name=email]', 'studio@example.com');
    await p.fill('[name=password]', key);
    await p.click('#unlock button');
  };
  await sign(password);
  await p.getByText(/Only the store owner/).waitFor();
  assert.equal(updates, 0);
  owner = true;
  await sign(password);
  await p.click('#lock');
  await sign('wrong-password');
  await p.getByText(/Incorrect email/).waitFor();
  await sign(password);
  await p.click('#add');
  for (const [field, value] of Object.entries({
    name: 'Sample',
    color: 'Rose',
    description: 'Sample design',
    price: '11000',
  }))
    await p.fill('[name=' + field + ']', value);
  const save = async () => {
    await p.setInputFiles('[name=image]', 'public/images/' + (items[0].photo || items[0].id + '.webp'));
    await p.locator('#preview').waitFor();
    await p.click('#edit button');
    await p.getByText(/Saved\. Live/).waitFor();
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  };
  await save();
  const added = products[0];
  await p.locator('article button').first().click();
  await p.fill('[name=price]', '19000');
  await save();
  assert.equal(products[0].price, 19000);
  assert.equal(products[0].id, added.id);
  assert.notEqual(products[0].photo, added.photo);
  await p.locator('article button').first().click();
  p.on('dialog', (d) => d.accept());
  await p.click('#remove');
  await p.getByText(/Saved\. Live/).waitFor();
  assert.deepEqual(products, items);
  assert.equal(updates, 3);
  const storage = await p.evaluate(() => JSON.stringify(localStorage));
  assert(!storage.includes(token) && !storage.includes(password));
  await p.close();
});
test('open storefront sees new designs, price updates and removals before a build', async () => {
  const p = await browser.newPage({ baseURL, viewport: { width: 390, height: 840 } });
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e) => errors.push(e.message));
  let revision = 1;
  const sample = {
    ...items[0],
    name: 'Live Sample',
    id: 'live-sample',
    category: 'tops',
    photo: 'live.jpg',
    price: 16000,
    fresh: true,
  };
  let products = items;
  await p.routeWebSocket(/supabase[.]co/, () => {});
  await p.route('https://*.supabase.co/**', (route) =>
    route.request().url().includes('/storage/')
      ? route.fulfill({ path: 'public/images/studio.webp' })
      : route.fulfill({ json: [{ revision, products }] }),
  );
  const refresh = async () => {
    revision++;
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  };
  await p.goto(base + '/shop/');
  await p.selectOption('#sort', '1');
  products = [sample, ...items];
  await refresh();
  const added = p.locator('[data-id=live-sample]');
  await added.waitFor();
  const prices = await p
    .locator('.card')
    .evaluateAll((cards) => cards.map((c) => Number(c.dataset.price)));
  assert.deepEqual(
    prices,
    prices.toSorted((a, b) => a - b),
  );
  await p.selectOption('#sort', '0');
  assert.equal(await p.locator('.card').first().getAttribute('data-id'), sample.id);
  await p.locator('[data-open=search]').click();
  await p.locator('#search input').fill(sample.name);
  assert(await p.locator('#results a[href*="live-sample"]').isVisible());
  await p.locator('#search [data-close]').click();
  await added.locator('.quick-add').click();
  await p.locator('#quick input[value=M]').check();
  sample.price = 17000;
  await refresh();
  await p.locator('#quick-price', { hasText: '₦17,000' }).waitFor();
  assert(await p.locator('#quick input[value=M]').isChecked());
  await p.keyboard.press('Escape');
  await added.locator('a').click();
  await p.locator('.info h1', { hasText: 'Live Sample' }).waitFor();
  assert(await p.locator('#view-design').isHidden());
  await p.locator('#purchase input[value=M]').check();
  await p.locator('#purchase button[type=submit]').click();
  await p.locator('#amount', { hasText: '₦17,000' }).waitFor();
  sample.price = 21000;
  await refresh();
  await p.locator('#amount', { hasText: '₦21,000' }).waitFor();
  assert(await p.locator('#purchase input[value=M]').isChecked());
  assert(
    new URL(await p.locator('#checkout').getAttribute('href')).searchParams
      .get('text')
      .includes('₦21,000'),
  );
  // Newly uploaded photos come from another origin and must still export.
  const download = p.waitForEvent('download');
  await p.locator('#order-photo').click();
  assert.equal((await download).suggestedFilename(), 'GiggleKnit-order.jpg');
  products = items;
  await refresh();
  await p.locator('#empty-bag').waitFor();
  await p.keyboard.press('Escape');
  await p.getByText(/no longer available/).waitFor();
  assert(await p.locator('#purchase').isHidden());
  await p.close();
});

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
  if (
    items.some(
      (item) => item.id === 'dune-shirt' && item.fit === 'unisex' && item.name.includes('Shirt'),
    )
  ) {
    await input.fill('Men’s striped shirts');
    assert(await p.locator('#results a[href$="/dune-shirt/"]').isVisible());
  }
  await p.close();
});

test('Instagram and WhatsApp are both reachable from customer care and the footer', async () => {
  const p = await pageAt(320, '/help/');
  for (const section of ['footer', '#contact']) {
    const contacts = p.locator(section);
    const instagram = contacts.getByRole('link', { name: 'Instagram @_sheisiteoluwa_' });
    assert(await instagram.isVisible());
    assert.equal(await instagram.getAttribute('href'), 'https://www.instagram.com/_sheisiteoluwa_/');
    assert(await contacts.locator('a[href^="https://wa.me/2347017669954"]').first().isVisible());
  }
  await p.close();
});

const previewItem = items.find((item) => !item.photo && existsSync('public/models/' + item.id + '.glb'));
test(
  'mobile 3D preview loads on demand and preserves the size and photo controls',
  {
    skip: !previewItem,
  },
  async () => {
    const p = await pageAt(390, '/products/' + previewItem.id + '/');
    assert.equal(
      await p.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .some((r) => r.name.includes('model-viewer') || r.name.endsWith('.glb')),
      ),
      false,
    );
    await p.locator('#theme-toggle').click();
    const size = p.locator('#purchase input').first();
    await size.check();
    await p.locator('#view-design').click();
    const panel = p.locator('#design-viewer');
    await panel.locator('[data-angle="0"]:enabled').waitFor({ timeout: 30000 });
    const model = panel.locator('model-viewer');
    assert.equal(await model.evaluate((m) => m.ar && m.cameraControls), true);
    assert.equal(
      await model.evaluate((m) => new URL(m.src, location.href).pathname),
      base + '/models/' + previewItem.id + '.glb',
    );
    assert.equal(
      await panel.locator('.request').getAttribute('href'),
      await p.locator('.angle-request').getAttribute('href'),
    );
    await panel.locator('.compare').click();
    assert(await panel.locator('.original img').isVisible());
    assert.equal(
      await panel.locator('.original img').getAttribute('src'),
      await p.locator('.art img').evaluate((img) => img.src),
    );
    for (const angle of [90, 180, 270, 0]) {
      await panel.locator('[data-angle="' + angle + '"]').click();
      await panel.locator('[data-angle="' + angle + '"][aria-pressed=true]').waitFor();
    }
    assert(await panel.evaluate((d) => d.scrollWidth <= d.clientWidth));
    await p.keyboard.press('Escape');
    await model.waitFor({ state: 'detached' });
    assert(await size.isChecked());
    await p.locator('.art').click();
    assert(await p.locator('#zoom').isVisible());
    await p.keyboard.press('Escape');
    await p.locator('#view-design').click();
    await panel.locator('[data-angle="0"]:enabled').waitFor({ timeout: 30000 });
    await p.locator('.art img').evaluate((img) => {
      img.src = img.src.replace(/[^/]+$/, 'studio.webp');
    });
    await panel.waitFor({ state: 'hidden' });
    assert(await p.locator('#view-design').isHidden());
    assert(await p.locator('.angle-request').isVisible());
    await p.close();
  },
);

test(
  'mobile sizes and individual measurements survive checkout edits and reloads',
  { skip: !daisy || !ruby },
  async () => {
    const p = await pageAt(360, '/products/' + ruby.id + '/');
    const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'];
    assert.deepEqual(
      await p.locator('#purchase .sizes input').evaluateAll((nodes) => nodes.map((n) => n.value)),
      ['One size', ...sizes],
    );
    await p.locator('#purchase [value=Custom]').check();
    const head = p.locator('#purchase [data-measure]:visible');
    assert.equal(await head.getAttribute('data-measure'), 'Head circumference');
    await head.fill('56.5');
    await p.locator('#purchase [type=submit]').click();
    const message = async () =>
      new URL(await p.locator('#checkout').getAttribute('href')).searchParams.get('text');
    assert((await message()).includes('Head circumference 56.5 cm'));
    await p.keyboard.press('Escape');
    await p.goto(base + '/shop/');
    await p.locator('[data-quick="' + daisy.id + '"]').click();
    assert.deepEqual(
      await p.locator('#quick .sizes input').evaluateAll((nodes) => nodes.map((n) => n.value)),
      sizes,
    );
    await p.locator('#quick [value=M]').check();
    await p.locator('#quick .fit-fields summary').click();
    await p.locator('#quick [data-unit]').selectOption('in');
    await p.locator('#quick [data-measure="Chest / bust"]').fill('37.5');
    await p.locator('#quick [data-fit-notes]').fill('UK 12 & relaxed');
    await p.locator('#quick [type=submit]').click();
    assert((await message()).includes('Chest / bust 37.5 in, UK 12 & relaxed'));
    await p.keyboard.press('Escape');
    await p.locator('[data-quick="' + daisy.id + '"]').click();
    assert.equal(await p.locator('#quick [data-fit-notes]').inputValue(), '');
    await p.locator('#quick [value=M]').check();
    await p.locator('#quick [type=submit]').click();
    assert.equal(await p.locator('#lines .line').count(), 3);
    await p.locator('.bag-fit summary').nth(1).click();
    await p.locator('.bag-fit textarea').nth(1).fill('Waist 30 in');
    await p.reload();
    await p.locator('[data-open=bag]').click();
    const order = await message();
    assert(order.includes('Head circumference 56.5 cm'));
    assert(order.includes('Waist 30 in'));
    assert(!order.includes('UK 12'));
    assert(await p.locator('#bag').evaluate((d) => d.scrollWidth <= d.clientWidth));
    await p.close();
  },
);

test('custom orders link to the shop inboxes on mobile', async () => {
  const p = await pageAt(350, '/collections/hats/');
  const links = p.locator('#custom-order a');
  assert.equal(await links.first().getAttribute('href'), 'https://ig.me/m/_sheisiteoluwa_');
  const request = new URL(await links.last().getAttribute('href'));
  assert.equal(request.origin + request.pathname, 'https://wa.me/2347017669954');
  assert.match(request.searchParams.get('text'), /custom design/);
  assert(await p.locator('#custom-order').evaluate((d) => d.scrollWidth <= d.clientWidth));
  await p.close();
});

test('mobile buy bar guides sizing and hides beside the main button', { skip: !daisy }, async () => {
  const p = await pageAt(390, '/products/' + daisy.id + '/');
  const bar = p.locator('#buy-bar');
  await bar.waitFor();
  assert.equal((await bar.locator('button').textContent()).trim(), 'Choose size');
  await bar.locator('button').click();
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('name')), 'size');
  assert.equal(await p.locator('#bag').isVisible(), false);
  await p.locator('#purchase .buy').scrollIntoViewIfNeeded();
  await bar.waitFor({ state: 'hidden' });
  await p.locator('#purchase [type=submit]').click();
  const error = p.locator('#purchase .size-error');
  assert.match(await error.textContent(), /Choose a size/);
  await p.locator('#purchase input[value=M]').check();
  assert.equal(await error.textContent(), '');
  await p.evaluate(() => scrollTo(0, 0));
  await bar.waitFor();
  assert.equal(await bar.locator('button').textContent(), 'Add to bag');
  await bar.locator('button').click();
  assert.equal(await p.locator('#lines .line').count(), 1);
  assert.equal(await p.locator('#lines select').inputValue(), 'M');
  await p.keyboard.press('Escape');
  await p.setViewportSize({ width: 1280, height: 850 });
  assert.equal(await bar.isVisible(), false);
  await p.close();
});

test('removing a bag item can be undone with its size, quantity and fit', { skip: !daisy }, async () => {
  const p = await pageAt(360, '/shop/');
  const line = { id: daisy.id, size: 'L', qty: 3, fit: 'Waist 30 in' };
  await p.evaluate((cart) => localStorage.setItem('giggle:cart', JSON.stringify(cart)), [line]);
  await p.reload();
  await p.locator('[data-open=bag]').click();
  await p.locator('[data-change="0"]').click();
  assert(await p.locator('#empty-bag').isVisible());
  await p.locator('#bag-undo button').click();
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('giggle:cart'))), [line]);
  assert.equal(await p.locator('#amount').textContent(), money(daisy.price * 3));
  assert.equal(await p.locator('#bag-undo button').isVisible(), false);
  await p.close();
});

test('dark mode text stays readable on the message strip, notice and skip link', async () => {
  const p = await pageAt(390);
  await p.locator('#theme-toggle').click();
  for (const selector of ['.moving-note', '.notice span', '.skip']) {
    const ratio = await p.locator(selector).first().evaluate((element) => {
      const parse = (value) => value.match(/[\d.]+/g).map(Number);
      const light = (rgb) => {
        const [r, g, b] = rgb
          .slice(0, 3)
          .map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      let node = element;
      let style = getComputedStyle(node);
      while (style.backgroundImage === 'none' && style.backgroundColor === 'rgba(0, 0, 0, 0)') {
        node = node.parentElement;
        style = getComputedStyle(node);
      }
      const surfaces =
        style.backgroundImage === 'none'
          ? [style.backgroundColor]
          : style.backgroundImage.match(/rgba?\([^)]*\)/g);
      const text = light(parse(getComputedStyle(element).color));
      return Math.min(
        ...surfaces.map((surface) => {
          const back = light(parse(surface));
          return (Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05);
        }),
      );
    });
    assert(ratio >= 4.5, selector + ' ' + ratio);
  }
  await p.close();
});
