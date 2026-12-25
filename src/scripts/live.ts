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
  get('.product-name', node).textContent = p.name;
  get('.product-colour', node).textContent = p.color + (p.fit === 'unisex' ? ' · Unisex' : '');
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
  get('.description').textContent = p.description;
  const fit = get('.colour span');
  fit.textContent = ' · ' + collections[p.fit][0];
  get('.colour').replaceChildren(get('.colour strong'), ' ' + p.color, fit);
  get<HTMLAnchorElement>('.ask').href = whatsapp(
    'Hi GiggleKnit! I have a question about the ' + p.name + ' in ' + p.color + '.',
  );
  get<HTMLAnchorElement>('.angle-request').href = whatsapp(
    'Hi GiggleKnit! Could you share back and side photos of the ' + p.name + ' before I order?',
  );
  get('#purchase').dataset.product = p.id;
  get('#purchase .save').dataset.save = p.id;
  updateSizes(get('#purchase .sizes'), p.sizes, true);
}
export function updateSizes(group: HTMLElement, sizes: string[], preserve: boolean) {
  const inputs = [...group.querySelectorAll('input')];
  if (preserve && inputs.length === sizes.length && inputs.every((input, i) => input.value === sizes[i]))
    return;
  const chosen = preserve ? inputs.find((input) => input.checked)?.value : undefined;
  group.replaceChildren(
    ...sizes.map((size) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'size';
      input.required = true;
      input.value = size;
      input.checked = chosen && sizes.includes(chosen) ? chosen === size : size === 'One size';
      label.append(input, size);
      return label;
    }),
  );
}
function draw() {
  get('#design-index').replaceChildren(
    ...products.map((p) => {
      const link = document.createElement('a');
      link.href = p.path;
      link.textContent = p.name;
      return link;
    }),
  );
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
    if (get('.fresh')) {
      const arrivals = selection('new-in');
      list = (arrivals.length ? arrivals : products).slice(0, 4);
      get('[data-arrivals]').textContent = arrivals.length ? 'Fresh off the hook' : 'Shop our pieces';
      get<HTMLAnchorElement>('.fresh .under').href = local(
        arrivals.length ? '/collections/new-in/' : '/shop/',
      );
    }
    if (get('#sort')) {
      get('[data-count]').textContent = list.length + (list.length === 1 ? ' piece' : ' pieces');
      get('[data-empty-collection]').hidden = !!list.length;
      if (!list.length) list = products;
      for (const link of document.querySelectorAll<HTMLElement>('[data-filter]')) {
        link.hidden = !selection(link.dataset.filter as Collection).length;
      }
    }
    if (detail) get('[data-related]').hidden = !list.length;
    grid.replaceChildren(...list.map(card));
    grid.dispatchEvent(new Event('cataloguechange'));
  }
  const moreGrid = document.querySelector<HTMLElement>('.more-pieces .products');
  if (moreGrid) {
    const arrivals = selection('new-in');
    const featured = (arrivals.length ? arrivals : products).slice(0, 4);
    const remaining = products.filter((p) => !featured.some((shown) => shown.id === p.id));
    get('.more-pieces').hidden = !remaining.length;
    moreGrid.replaceChildren(...remaining.map(card));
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
