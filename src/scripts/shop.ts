import { products, money, whatsapp } from '../catalog';

const el = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
const all = (selector: string) => document.querySelectorAll<HTMLElement>(selector);
const byId = (id: string) => products.find((p) => p.id === id);
type Line = { id: string; size: string; qty: number };
function stored(key: string): any[] {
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
all('[data-open]').forEach(
  (b) => (b.onclick = () => el<HTMLDialogElement>('#' + b.dataset.open).showModal()),
);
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
    b.setAttribute('aria-label', (active ? 'Unsave ' : 'Save ') + byId(b.dataset.save!)!.name);
  });
  document.querySelector('[data-wishlist]')?.classList.add('loaded');
  el('#wishlist').classList.toggle('has-saved', !!saved.length);
  all('[data-wishlist] .card').forEach((card) => (card.hidden = !saved.includes(card.dataset.id!)));
  all('#no-saved').forEach((box) => (box.hidden = !!saved.length));
}
all('[data-save]').forEach(
  (b) =>
    (b.onclick = () => {
      const id = b.dataset.save!;
      const active = saved.includes(id);
      saved = active ? saved.filter((k) => k !== id) : [...saved, id];
      announce(active ? 'Removed from wishlist' : 'Saved to wishlist');
      b.classList.toggle('popped', !active);
      record('saved', saved);
      refreshSaved();
    }),
);
const bag = el<HTMLDialogElement>('#bag');
function renderBag() {
  const lines = el('#lines');
  lines.replaceChildren();
  let sum = 0,
    count = 0;
  const message = ['Hi GiggleKnit! I’d like to order:'];
  cart.forEach((line, index) => {
    const p = byId(line.id)!;
    const amount = p.price * line.qty;
    sum += amount;
    count += line.qty;
    message.push(line.qty + ' × ' + p.name + ' (' + line.size + ') — ' + money(amount));
    const row = el<HTMLTemplateElement>('#cart-line').content.cloneNode(true) as DocumentFragment;
    row.querySelectorAll('a').forEach((link) => (link.href = p.path));
    el<HTMLImageElement>('img', row).src = p.image;
    el('.name', row).textContent = p.name;
    el<HTMLImageElement>('img', row).alt = p.name;
    const sizes = el<HTMLSelectElement>('select', row);
    sizes.setAttribute('aria-label', 'Size for ' + p.name);
    sizes.replaceChildren(...p.sizes.map((size) => new Option(size, size, false, size === line.size)));
    sizes.onchange = () => {
      const existing = cart.find(
        (item) => item.id === p.id && item.size === sizes.value && item !== line,
      );
      if (existing) {
        existing.qty += line.qty;
        cart.splice(index, 1);
      } else line.size = sizes.value;
      record('cart', cart);
      renderBag();
      lines.children[cart.indexOf(existing || line)]?.querySelector('select')?.focus();
    };
    el('span', row).textContent = String(line.qty);
    el('b', row).textContent = money(amount);
    row.querySelectorAll('button').forEach((b) => {
      const change = Number(b.dataset.change);
      b.disabled = change === -1 && line.qty === 1;
      b.onclick = () => {
        if (change) line.qty += change;
        else cart.splice(index, 1);
        record('cart', cart);
        renderBag();
        const focus = lines.children[Math.min(index, cart.length - 1)]?.querySelector<HTMLButtonElement>(
          '[data-change="' + change + '"]',
        );
        if (focus && !focus.disabled) focus.focus();
        else el('[data-close]', bag).focus();
      };
    });
    lines.append(row);
  });
  el('#count').textContent = String(count);
  el('[data-open="bag"]').setAttribute('aria-label', 'Shopping bag, ' + count + ' items');
  el('#amount').textContent = money(sum);
  el('#empty-bag').hidden = !!count;
  el('#total').hidden = !count;
  message.push(
    '',
    'Subtotal: ' + money(sum),
    'Please confirm sizing, delivery cost and timing. Thank you!',
  );
  el<HTMLAnchorElement>('#checkout').href = whatsapp(message.join('\n'));
}
const quick = el<HTMLDialogElement>('#quick');
const quickForm = el<HTMLFormElement>('#quick-form');
all('[data-quick]').forEach(
  (button) =>
    (button.onclick = () => {
      const p = byId(button.dataset.quick!)!;
      quickForm.dataset.product = p.id;
      el('#quick-name').textContent = p.name;
      el('#quick-price').textContent = money(p.price);
      el<HTMLAnchorElement>('#quick-details').href = p.path;
      el<HTMLImageElement>('img', quick).src = p.image;
      el('#quick-sizes').replaceChildren(
        ...p.sizes.map((size) => {
          const label = document.createElement('label');
          const input = document.createElement('input');
          input.type = 'radio';
          input.name = 'size';
          input.required = true;
          input.value = size;
          input.checked = size === 'One size';
          label.append(input, size);
          return label;
        }),
      );
      quick.showModal();
    }),
);
document.querySelectorAll<HTMLFormElement>('#purchase,#quick-form').forEach((form) =>
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const size = String(new FormData(form).get('size'));
    const id = form.dataset.product!;
    if (!byId(id)?.sizes.includes(size)) return;
    const line = cart.find((item) => item.id === id && item.size === size);
    if (line) line.qty++;
    else cart.push({ id, size, qty: 1 });
    record('cart', cart);
    renderBag();
    if (quick.open) quick.close();
    bag.showModal();
  }),
);
function restore() {
  saved = stored('saved').filter((id) => byId(id));
  cart = stored('cart').filter(
    (l) => l && byId(l.id)?.sizes.includes(l.size) && Number.isSafeInteger(l.qty) && l.qty > 0,
  );
  refreshSaved();
  renderBag();
}
restore();
window.addEventListener('storage', restore);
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
  'ruby-beanie': 'red cap',
  'ivory-maxi': 'white long beachwear',
  'indigo-vest': 'blue sweater',
  'sorbet-mini': 'orange yellow pink striped short',
  'bloom-cardigan': 'purple floral sweater',
  'shell-bikini': 'swimwear beachwear set',
};
const input = el<HTMLInputElement>('#search input');
function search() {
  const query = input.value.trim().toLowerCase();
  const results = el('#results');
  results.replaceChildren();
  const matches = query
    ? products.filter((p) => {
        const text = [
          p.name,
          p.color,
          p.fit === 'unisex' ? 'men unisex' : 'women',
          p.category,
          keywords[p.id],
          p.id === 'ruby-beanie' ? 'knit' : 'crochet knit',
          p.fresh ? 'new in' : '',
        ]
          .join(' ')
          .toLowerCase();
        return query.split(/\s+/).every((word) => {
          const term = word.replace(/(?:'s|’s)$/, '');
          if (term === 'men') return p.fit === 'unisex';
          return (
            text.includes(term) ||
            (term.length > 3 && term.endsWith('s') && text.includes(term.slice(0, -1)))
          );
        });
      })
    : products.slice(0, 4);
  el('#result-title').textContent = query
    ? matches.length + ' result' + (matches.length === 1 ? '' : 's')
    : 'New in';
  if (!matches.length) results.textContent = 'Try another style, colour or category.';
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

el('[data-open="search"]').addEventListener('click', search);

const motionButton = document.querySelector<HTMLButtonElement>('[data-motion]');
motionButton?.addEventListener('click', () => {
  const paused = document.documentElement.classList.toggle('paused');
  motionButton.setAttribute('aria-pressed', String(paused));
  motionButton.setAttribute('aria-label', paused ? 'Resume animations' : 'Pause animations');
});

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!document.documentElement.classList.contains('paused')) entry.target.classList.add('reveal');
      observer.unobserve(entry.target);
    }
  });
  all('.card,.groups a,.note').forEach((item) => observer.observe(item));
}
