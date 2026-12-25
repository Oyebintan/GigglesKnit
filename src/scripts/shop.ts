import { watchCatalogue, updateSizes } from './live';
import { products, money, whatsapp, selection, type Product } from '../catalog';

const el = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
const all = (selector: string) => document.querySelectorAll<HTMLElement>(selector);
const indexProducts = () => new Map(products.map((p) => [p.id, p]));
let productMap = indexProducts();
const byId = (id: string) => productMap.get(id);
type Line = { id: string; size: string; qty: number; fit?: string };
function isLine(value: unknown): value is Line {
  if (!value || typeof value !== 'object') return false;
  const { id, size, qty, fit } = value as Partial<Line>;
  return (
    typeof id === 'string' &&
    typeof size === 'string' &&
    !!byId(id)?.sizes.includes(size) &&
    (fit === undefined || (typeof fit === 'string' && fit.length <= 360)) &&
    typeof qty === 'number' &&
    Number.isSafeInteger(qty) &&
    qty > 0
  );
}
function stored(key: string): unknown[] {
  try {
    const value = JSON.parse(localStorage.getItem('giggle:' + key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
function record(key: string, value: unknown) {
  try {
    localStorage.setItem('giggle:' + key, JSON.stringify(value));
  } catch {
    announce('Storage unavailable. Keep this page open.');
  }
}
let timer: number;
function announce(text: string) {
  el('#feedback').textContent = text;
  clearTimeout(timer);
  timer = window.setTimeout(() => (el('#feedback').textContent = ''), 2300);
}
const menu = el<HTMLDetailsElement>('#shop-menu');
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target as Node)) menu.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.open) {
    menu.open = false;
    el('summary', menu).focus();
  }
});
menu.addEventListener('focusout', (event) => {
  if (event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget)) menu.open = false;
});
all('[data-open]').forEach((button) => {
  button.onclick = () => {
    const dialog = el<HTMLDialogElement>('#' + button.dataset.open);
    dialog.showModal();
    dialog.scrollTop = 0;
  };
});
all('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog')!.close()));
document.querySelectorAll('dialog').forEach(
  (d) =>
    (d.onclick = (e) => {
      if (e.target === d) d.close();
    }),
);

let saved: string[] = [];
let cart: Line[] = [];
function refreshSaved() {
  all('[data-save]').forEach((b) => {
    const active = saved.includes(b.dataset.save!);
    b.setAttribute('aria-pressed', String(active));
    b.setAttribute('aria-label', (active ? 'Unsave ' : 'Save ') + (byId(b.dataset.save!)?.name ?? ''));
  });
  document.querySelector('[data-wishlist]')?.classList.add('loaded');
  el('#wishlist').classList.toggle('has-saved', !!saved.length);
  all('[data-wishlist] .card').forEach((card) => (card.hidden = !saved.includes(card.dataset.id!)));
  all('#no-saved').forEach((box) => (box.hidden = !!saved.length));
}
document.addEventListener('click', (event) => {
  const b = event.target instanceof Element && event.target.closest<HTMLElement>('[data-save]');
  if (!b) return;
  const id = b.dataset.save!;
  const active = saved.includes(id);
  saved = active ? saved.filter((k) => k !== id) : [...saved, id];
  announce(active ? 'Removed from wishlist' : 'Saved to wishlist');
  b.classList.toggle('popped', !active);
  record('saved', saved);
  const visible = [...all('[data-wishlist] .card:not([hidden]) [data-save]')];
  const index = visible.indexOf(b);
  refreshSaved();
  if (index !== -1) (visible[index + 1] ?? visible[index - 1] ?? el('#no-saved a')).focus();
});
const bag = el<HTMLDialogElement>('#bag');
const undoButton = el<HTMLButtonElement>('#bag-undo button');
let removed: { line: Line; index: number } | undefined;
function offerUndo(next?: typeof removed) {
  removed = next;
  el('#bag-undo span').textContent = next ? (byId(next.line.id)?.name ?? 'Item') + ' removed' : '';
  undoButton.hidden = !next;
}
undoButton.onclick = () => {
  if (!removed) return;
  const { line, index } = removed;
  offerUndo();
  if (!isLine(line)) return;
  const same = cart.find((item) => item.id === line.id && item.size === line.size && item.fit === line.fit);
  if (same) same.qty += line.qty;
  else cart.splice(index, 0, line);
  record('cart', cart);
  renderBag();
  el('#lines').children[cart.indexOf(same ?? line)]?.querySelector<HTMLElement>('.name')?.focus();
};
bag.addEventListener('close', () => offerUndo());
function renderBag() {
  el('#photo-status').textContent = '';
  const lines = el('#lines');
  lines.replaceChildren();
  let sum = 0,
    count = 0;
  cart.forEach((line, index) => {
    const p = byId(line.id)!;
    const amount = p.price * line.qty;
    sum += amount;
    count += line.qty;
    const row = el<HTMLTemplateElement>('#cart-line').content.cloneNode(true) as DocumentFragment;
    row.querySelectorAll('a').forEach((link) => (link.href = p.path));
    const image = el<HTMLImageElement>('img', row);
    image.src = p.image;
    image.alt = p.name;
    el('.line', row).setAttribute('aria-label', p.name + ', ' + line.size);
    el('.name', row).textContent = p.name;
    const sizes = el<HTMLSelectElement>('select', row);
    sizes.setAttribute('aria-label', 'Size for ' + p.name);
    sizes.replaceChildren(...p.sizes.map((size) => new Option(size, size, false, size === line.size)));
    sizes.onchange = () => {
      const existing = cart.find(
        (item) =>
          item.id === p.id && item.size === sizes.value && item.fit === line.fit && item !== line,
      );
      if (existing) {
        existing.qty += line.qty;
        cart.splice(index, 1);
      } else line.size = sizes.value;
      record('cart', cart);
      renderBag();
      lines.children[cart.indexOf(existing || line)]?.querySelector('select')?.focus();
    };
    const fit = el<HTMLTextAreaElement>('.bag-fit textarea', row);
    const summary = el('.bag-fit summary span', row);
    const showFit = () => {
      summary.textContent = line.fit ? 'Fit · ' + line.fit : 'Add measurements';
    };
    fit.value = line.fit ?? '';
    showFit();
    fit.oninput = () => {
      line.fit = fit.value.replace(/\s+/g, ' ').trim() || undefined;
      showFit();
      record('cart', cart);
      updateCheckout(sum);
    };
    el('.qty span', row).textContent = String(line.qty);
    el('b', row).textContent = money(amount);
    row.querySelectorAll('button').forEach((b) => {
      const change = Number(b.dataset.change);
      b.disabled = change === -1 && line.qty === 1;
      b.onclick = () => {
        if (change) line.qty += change;
        else cart.splice(index, 1);
        offerUndo(change ? undefined : { line, index });
        record('cart', cart);
        renderBag();
        const focus = lines.children[Math.min(index, cart.length - 1)]?.querySelector<HTMLButtonElement>(
          '[data-change="' + change + '"]',
        );
        if (focus && !focus.disabled) focus.focus();
        else if (cart.length) el('[data-change="1"]', lines.children[index]).focus();
        else el('#empty-bag a').focus();
      };
    });
    lines.append(row);
  });
  el('#count').hidden = count === 0;
  el('#count').textContent = count > 99 ? '99+' : String(count);
  el('[data-open="bag"]').setAttribute(
    'aria-label',
    'Shopping bag, ' + count + (count === 1 ? ' item' : ' items'),
  );
  el('#amount').textContent = money(sum);
  el('#empty-bag').hidden = !!count;
  el('#total').hidden = !count;
  el('#bag-next').hidden = !count;
  updateCheckout(sum);
}
function updateCheckout(sum: number) {
  const message = ['Hi GiggleKnit! I’d like to order:'];
  for (const line of cart) {
    const p = byId(line.id)!;
    const amount = p.price * line.qty;

    message.push(line.qty + ' × ' + p.name + ' (' + line.size + ') — ' + money(amount));
    if (line.fit) message.push('Measurements: ' + line.fit);
    message.push('Photo: ' + new URL(p.image, location.origin).href);
  }
  message.push(
    '',
    'Subtotal: ' + money(sum),
    'Please confirm sizing, delivery cost and timing. Thank you!',
  );
  el<HTMLAnchorElement>('#checkout').href = whatsapp(message.join('\n'));
}
const fieldsByCategory = {
  hats: ['Head circumference'],
  tops: ['Chest / bust', 'Waist', 'Length'],
  dresses: ['Chest / bust', 'Waist', 'Hips', 'Length'],
  bikinis: ['Chest / bust', 'Underbust', 'Waist', 'Hips'],
};
function configureFit(form: HTMLFormElement, product: Product) {
  const details = el<HTMLDetailsElement>('.fit-fields', form);
  const key = product.id + '/' + product.category;
  if (details.dataset.fit === key) return;
  details.dataset.fit = key;
  details.open = false;
  const unit = el<HTMLSelectElement>('[data-unit]', details);
  unit.value = 'cm';
  const notes = el<HTMLTextAreaElement>('[data-fit-notes]', details);
  notes.value = '';
  notes.placeholder =
    product.category === 'hats'
      ? 'e.g. Snug fit'
      : product.category === 'bikinis'
        ? 'e.g. Top M, bottom L'
        : 'e.g. UK 12, relaxed fit';
  for (const input of details.querySelectorAll<HTMLInputElement>('[data-measure]')) {
    input.value = '';
    input.disabled = !fieldsByCategory[product.category].includes(input.dataset.measure!);
    input.closest('label')!.hidden = input.disabled;
    input.oninvalid = () => {
      details.open = true;
    };
  }
}
function readFit(form: HTMLFormElement) {
  const unit = el<HTMLSelectElement>('[data-unit]', form).value;
  const measurements = [...form.querySelectorAll<HTMLInputElement>('[data-measure]:enabled')]
    .filter((input) => input.value)
    .map((input) => input.dataset.measure + ' ' + input.valueAsNumber + ' ' + unit);
  const note = el<HTMLTextAreaElement>('[data-fit-notes]', form).value.trim();
  if (note) measurements.push(note);
  return measurements.join(', ').replace(/\s+/g, ' ').slice(0, 360);
}

const quick = el<HTMLDialogElement>('#quick');
const quickForm = el<HTMLFormElement>('#quick-form');
function fillQuick(p: Product) {
  if (!quick.open) {
    delete el('.fit-fields', quickForm).dataset.fit;
    el('.size-error', quickForm).textContent = '';
  }
  configureFit(quickForm, p);
  quickForm.dataset.product = p.id;
  el('#quick-name').textContent = p.name;
  el('#quick-price').textContent = money(p.price);
  el<HTMLAnchorElement>('#quick-details').href = p.path;
  el<HTMLImageElement>('img', quick).src = p.image;
  updateSizes(el('.sizes', quick), p.sizes, quick.open);
}
document.addEventListener('click', (event) => {
  const button = event.target instanceof Element && event.target.closest<HTMLElement>('[data-quick]');
  if (!button) return;
  fillQuick(byId(button.dataset.quick!)!);
  quick.showModal();
  quick.scrollTop = 0;
});
const purchase = document.querySelector<HTMLFormElement>('#purchase');
function focusSizes(form: HTMLFormElement) {
  const sizes = el('.sizes', form);
  el('input', sizes).focus({ preventScroll: true });
  sizes.scrollIntoView({ block: 'center' });
}
const buyBar = document.querySelector<HTMLElement>('#buy-bar');
function refreshBuyBar() {
  const product = byId(purchase?.dataset.product ?? '');
  if (!buyBar || !purchase || !product) return;
  el('strong', buyBar).textContent = product.name;
  el('span', buyBar).textContent = money(product.price);
  el('button', buyBar).textContent = new FormData(purchase).get('size') ? 'Add to bag' : 'Choose size';
}
if (buyBar && purchase) {
  // Mobile only (see the page styles): stand in for the main button while it is off screen.
  const covered = new Set<Element>();
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) covered.add(target);
      else covered.delete(target);
    }
    buyBar.hidden = covered.size > 0;
  });
  observer.observe(el('.buy', purchase));
  observer.observe(el('body > footer'));
  purchase.addEventListener('change', refreshBuyBar);
  window.addEventListener('pageshow', refreshBuyBar);
  el('button', buyBar).onclick = () => {
    if (new FormData(purchase).get('size')) purchase.requestSubmit();
    else focusSizes(purchase);
  };
  refreshBuyBar();
}
function refreshFit() {
  if (!purchase) return;
  const product = byId(purchase.dataset.product!);
  if (product) configureFit(purchase, product);
}
refreshFit();
document.querySelectorAll<HTMLFormElement>('#purchase,#quick-form').forEach((form) => {
  // Replace the browser's size popup with a message beside the choices.
  form.addEventListener(
    'invalid',
    (event) => {
      if (!(event.target instanceof HTMLInputElement) || event.target.name !== 'size') return;
      event.preventDefault();
      const error = el('.size-error', form);
      if (!error.textContent) error.textContent = 'Choose a size to add this piece.';
      focusSizes(form);
    },
    true,
  );
  form.addEventListener('change', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.name === 'size')
      el('.size-error', form).textContent = '';
    if (
      event.target instanceof HTMLInputElement &&
      event.target.name === 'size' &&
      event.target.value === 'Custom'
    ) {
      el<HTMLDetailsElement>('.fit-fields', form).open = true;
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const size = String(new FormData(form).get('size'));
    const id = form.dataset.product!;
    if (!byId(id)?.sizes.includes(size)) return;
    const fit = readFit(form) || undefined;
    let added = cart.findIndex((item) => item.id === id && item.size === size && item.fit === fit);
    if (added !== -1) cart[added].qty++;
    else added = cart.push({ id, size, qty: 1, fit }) - 1;
    record('cart', cart);
    renderBag();
    if (quick.open) quick.close();
    bag.showModal();
    el('#lines').children[added]?.scrollIntoView({ block: 'nearest' });
  });
});
function restore() {
  saved = stored('saved').filter((id): id is string => typeof id === 'string' && productMap.has(id));
  cart = stored('cart').filter(isLine);
  refreshSaved();
  renderBag();
}
restore();
window.addEventListener('storage', ({ key }) => {
  if (!key || key === 'giggle:cart' || key === 'giggle:saved') restore();
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) restore();
});

const keywords: Record<string, string> = {
  'cocoa-halter': 'crop top striped brown flower',
  'sunny-bucket-hat': 'striped cap ruffle',
  'moss-camp-shirt': 'green button down checkered',
  'cherry-bikini': 'pink swimwear beachwear set',
  'daisy-set': 'two piece halter top skirt red flower co-ord',
  'dune-shirt': 'brown striped button down',
  'onyx-beanie': 'plain black rib knit hat cap',
  'petal-beanie': 'decorated flower floral pink hat cap',
  'nova-beanie': 'decorated star pompom blue hat cap',
  'ruby-beanie': 'red cap',
  'ivory-maxi': 'white long beachwear',
  'indigo-vest': 'blue sweater',
  'sorbet-mini': 'orange yellow pink striped short',
  'bloom-cardigan': 'purple floral sweater',
  'shell-bikini': 'swimwear beachwear set',
};
const input = el<HTMLInputElement>('#search input');
const normalise = (value: string) =>
  value
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const indexSearch = () =>
  products.map((p) => ({
    product: p,
    text: normalise(
      [
        p.name,
        p.color,
        p.fit,
        p.category,
        keywords[p.id],
        p.description,
        p.id === 'ruby-beanie' ? 'knit' : 'crochet knit',
        p.fresh ? 'new in' : '',
      ].join(' '),
    ),
  }));
let searchIndex = indexSearch();
function search() {
  const arrivals = selection('new-in');
  const query = normalise(input.value);
  const terms = query.split(' ');
  const results = el('#results');
  results.replaceChildren();
  const matches = query
    ? searchIndex
        .filter(({ product, text }) =>
          terms.every((term) => {
            if (term === 'men' || term === 'mens') return product.fit === 'unisex';
            if (term === 'women' || term === 'womens') return product.fit === 'women';
            return (
              text.includes(term) ||
              (term.length > 3 && term.endsWith('s') && text.includes(term.slice(0, -1)))
            );
          }),
        )
        .map(({ product }) => product)
    : (arrivals.length ? arrivals : products).slice(0, 4);
  el('#result-title').textContent = query
    ? matches.length + ' result' + (matches.length === 1 ? '' : 's')
    : arrivals.length
      ? 'New in'
      : 'Featured';
  el('#no-results').hidden = matches.length > 0;
  for (const p of matches) {
    const link = document.createElement('a');
    link.className = 'line';
    link.href = p.path;
    const img = new Image();
    img.src = p.image;
    img.alt = '';
    const name = document.createElement('div');
    name.textContent = p.name;
    const price = document.createElement('small');
    price.textContent = money(p.price);
    name.append(price);
    link.append(img, name);
    results.append(link);
  }
}
input.oninput = search;

all('[data-open="search"]').forEach((button) => button.addEventListener('click', search));

el('#clear-search').onclick = () => {
  input.value = '';
  search();
  input.focus();
};

// A wa.me draft only accepts text. Customers can attach this image separately.
const photoButton = el<HTMLButtonElement>('#order-photo');
photoButton.onclick = async () => {
  const status = el('#photo-status');
  photoButton.disabled = true;
  status.textContent = 'Preparing photos…';
  try {
    const rows = cart.map(({ id, qty, size }, i) => ({
      p: byId(id)!,
      qty,
      size,
      img: el<HTMLImageElement>('#lines .line:nth-child(' + (i + 1) + ') img'),
    }));
    // Drawing a cross-origin <img> blocks export, so read each photo as data instead.
    const photos = await Promise.all(
      rows.map(async ({ img }) => {
        const response = await fetch(img.src);
        if (!response.ok) throw Error();
        return createImageBitmap(await response.blob());
      }),
    );
    const canvas = document.createElement('canvas');
    const height = 220 + rows.length * 206;
    const scale = Math.min(1, 8000 / height);
    canvas.width = 900 * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.fillStyle = '#fffaf6';
    ctx.fillRect(0, 0, 900, height);
    ctx.fillStyle = '#922044';
    ctx.font = 'bold 50px Georgia';
    ctx.fillText('GiggleKnit', 40, 74);
    ctx.font = '25px sans-serif';
    ctx.fillText('Order request', 690, 70);
    let sum = 0;
    rows.forEach(({ p, qty, size }, i) => {
      const y = 115 + i * 206;
      ctx.drawImage(photos[i], 40, y, 148, 185);
      photos[i].close();
      ctx.fillStyle = '#321926';
      ctx.font = 'bold 36px Georgia';
      ctx.fillText(p.name, 220, y + 52, 636);
      ctx.font = '26px sans-serif';
      ctx.fillText(qty + ' × ' + size + '  ·  ' + p.color, 220, y + 105, 636);
      ctx.fillStyle = '#922044';
      ctx.fillText(money(p.price * qty), 220, y + 151);
      sum += p.price * qty;
    });
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('Subtotal   ' + money(sum), 40, height - 48);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    if (!blob) throw Error();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'GiggleKnit-order.jpg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    status.textContent =
      'Attach GiggleKnit-order.jpg in WhatsApp. Your message also includes photo links.';
  } catch {
    status.textContent = 'Couldn’t save the image. Checkout still includes photo links.';
  } finally {
    photoButton.disabled = false;
  }
};

watchCatalogue(() => {
  productMap = indexProducts();
  refreshFit();
  refreshBuyBar();
  searchIndex = indexSearch();
  if (quick.open) {
    const product = byId(quickForm.dataset.product!);
    if (product) fillQuick(product);
    else {
      if (el<HTMLDialogElement>('#sizing').open) el<HTMLDialogElement>('#sizing').close();
      quick.close();
      announce('This design is no longer available.');
    }
  }
  restore();
  if (el<HTMLDialogElement>('#search').open) search();
});
