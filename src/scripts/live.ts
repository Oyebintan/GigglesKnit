import {
  products,
  makeProduct,
  money,
  selection,
  collections,
  whatsapp,
  type Collection,
  type Item,
  type Product,
} from '../catalog';
import { local } from '../path';
import { apikey, url } from '../../public/admin/config.js';

const baked = new Map(products.map((p) => [p.id, p]));
const get = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
const detail = get('.detail');
const requested =
  detail?.dataset.liveView === 'yes'
    ? new URLSearchParams(location.search).get('id')
    : get('#purchase')?.dataset.product;
const find = (id?: string | null) => products.find((p) => p.id === id);
function card(p: Product, i: number) {
  const node = get<HTMLTemplateElement>('#card-template').content.firstElementChild!.cloneNode(
    true,
  ) as HTMLElement;
  node.dataset.id = p.id;
  node.dataset.price = String(p.price);
  get<HTMLAnchorElement>('a', node).href = p.path;
  const img = get<HTMLImageElement>('img', node);
  img.loading = i < 4 ? 'eager' : 'lazy';
  img.src = p.image;
  img.alt = p.name + ' in ' + p.color;
  get('h3', node).textContent = p.name;
  get('a span', node).textContent = money(p.price);
  get('.save', node).dataset.save = p.id;
  const quick = get('.quick-add', node);
  quick.dataset.quick = p.id;
  quick.setAttribute('aria-label', 'Quick add ' + p.name);
  return node;
}
function showDetail(p?: Product) {
  const status = get('#availability');
  detail.hidden = !p;
  status.hidden = !!p;
  get<HTMLDialogElement>('#zoom').close();
  if (!p) {
    status.textContent = 'This design is no longer available. ';
    const link = document.createElement('a');
    link.href = local('/shop/');
    link.textContent = 'Browse the shop →';
    status.append(link);
    document.title = 'Design unavailable | GiggleKnit';
    return;
  }
  document.title = p.name + ' – ' + money(p.price) + ' | GiggleKnit Nigeria';
  get('.info h1').textContent = get('.crumbs span').textContent = p.name;
  const category = get<HTMLAnchorElement>('.crumbs a:nth-of-type(2)');
  category.href = local('/collections/' + p.category + '/');
  category.textContent = collections[p.category][0];
  for (const img of document.querySelectorAll<HTMLImageElement>('.art img,#zoom img')) {
    img.src = p.image;
    img.alt = p.name + ' in ' + p.color;
  }
  get('#zoom').setAttribute('aria-label', p.name);
  get('.info .eyebrow').textContent = collections[p.fit][0] + ' · Made to order';
  get('.info .price').textContent = money(p.price);
  get('.info > p').textContent = p.description;
  get('.colour').replaceChildren(get('.colour strong'), ' ' + p.color);
  get<HTMLAnchorElement>('.ask').href = whatsapp(
    'Hi GiggleKnit! I have a question about the ' + p.name + ' in ' + p.color + '.',
  );
  get('#purchase').dataset.product = p.id;
  get('#purchase .save').dataset.save = p.id;
  const chosen = get<HTMLInputElement>('#purchase input:checked')?.value;
  const template = get('#purchase .sizes label');
  get('#purchase .sizes').replaceChildren(
    ...p.sizes.map((size) => {
      const label = template.cloneNode(true) as HTMLElement;
      const input = get<HTMLInputElement>('input', label);
      input.value = size;
      input.checked = chosen && p.sizes.includes(chosen) ? chosen === size : size === 'One size';
      get('span', label).textContent = size;
      return label;
    }),
  );
}
function draw() {
  const current = find(requested);
  if (detail) showDetail(current);
  const grid = get('.products');
  if (grid) {
    let list = products;
    const category = get('[data-collection]')?.dataset.collection as Collection | undefined;
    if (category) list = selection(category);
    if (detail)
      list = products
        .filter((p) => p !== current)
        .sort(
          (a, b) => Number(b.category === current?.category) - Number(a.category === current?.category),
        )
        .slice(0, 4);
    if (get('.fresh'))
      list = products
        .filter((p) => p.fresh)
        .concat(products.filter((p) => !p.fresh))
        .slice(0, 4);
    grid.replaceChildren(...list.map(card));
    if (get('#sort')) {
      get('.tools span').textContent = list.length + (list.length === 1 ? ' piece' : ' pieces');
      get('.intro p').textContent = list.length
        ? get('.intro').dataset.description!
        : 'No pieces in this collection right now.';
      get('#sort').dispatchEvent(new Event('change'));
    }
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-feature]')) {
    const p = find(node.dataset.feature);
    node.hidden = !p;
    if (p) {
      node.setAttribute('aria-label', 'Shop ' + p.name);
      get('span', node).replaceChildren(p.name, get('b', node));
      get('b', node).textContent = money(p.price);
    }
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-group]')) {
    const list = selection(node.dataset.group as Collection);
    const img = get<HTMLImageElement>('img', node);
    const p = list.find((x) => baked.get(x.id)?.image === img.getAttribute('src')) ?? list[0];
    node.hidden = !p;
    if (p) img.src = p.image;
  }
}
export function watchCatalogue(changed: () => void) {
  let revision = 0;
  function apply(row: { revision: number; products: Item[] }) {
    if (!row || !Number.isSafeInteger(row.revision) || row.revision <= revision || !row.products?.length)
      return;
    const next = row.products.map((item) => {
      const p = makeProduct(item),
        old = baked.get(item.id);
      if (!old) p.path = local('/products/view/?id=' + encodeURIComponent(p.id));
      if (p.photo && p.photo !== old?.photo)
        p.image = url + '/storage/v1/object/public/catalog/' + encodeURIComponent(p.photo);
      return p;
    });
    revision = row.revision;
    // Postgres JSONB fields may arrive in a different order from the static snapshot.
    const same =
      next.length === products.length &&
      next.every((p, i) => {
        const old = products[i];
        return (
          p.id === old.id &&
          p.price === old.price &&
          p.name === old.name &&
          p.description === old.description &&
          p.color === old.color &&
          p.category === old.category &&
          p.fit === old.fit &&
          p.fresh === old.fresh &&
          p.image === old.image
        );
      });
    if (detail?.dataset.liveView !== 'yes' && same) return;
    products.splice(0, products.length, ...next);
    draw();
    changed();
  }
  async function refresh() {
    try {
      const res = await fetch(url + '/rest/v1/store_catalog?id=eq.1', {
        headers: { apikey },
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw Error();
      apply((await res.json())[0]);
    } catch {
      if (!revision && detail?.dataset.liveView === 'yes')
        get('#availability').textContent = 'Unable to load this design. Please refresh to retry.';
    }
  }
  void refresh();
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) void refresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refresh();
  });
  let connected = false;
  setInterval(() => {
    if (!connected && !document.hidden) void refresh();
  }, 30000);
  void import('@supabase/realtime-js')
    .then(({ RealtimeClient }) => {
      const client = new RealtimeClient(url.replace('https:', 'wss:') + '/realtime/v1', {
        params: { apikey },
      });
      client
        .channel('public-catalog')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'store_catalog' },
          ({ new: row }) => {
            if ('products' in row && Array.isArray(row.products))
              apply(row as { revision: number; products: Item[] });
            else void refresh();
          },
        )
        .subscribe((state) => {
          connected = state === 'SUBSCRIBED';
          if (connected) void refresh();
        });
    })
    .catch(() => {
      connected = false;
    });
}
