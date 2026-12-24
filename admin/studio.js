import { url, apikey } from './config.js';
const $ = (s) => document.querySelector(s),
  login = $('#unlock'),
  edit = $('#edit'),
  out = $('output'),
  search = $('[type=search]');
let token = '',
  revision,
  items = [],
  selected,
  photo,
  timeout,
  busy = false;
try {
  localStorage.removeItem('giggle:studio:v1');
} catch {}
const previews = new Map();
if (window.top !== window.self) throw Error('Open the studio directly');

function lock() {
  if (token) request('/auth/v1/logout?scope=local', 'POST', {}, true).catch(() => {});
  token = '';
  login.reset();
  edit.reset();
  $('main').hidden = true;
  location.reload();
}
$('#lock').onclick = lock;
function active() {
  clearTimeout(timeout);
  if (token) timeout = setTimeout(lock, 15 * 60000);
}
for (const event of ['pointerdown', 'keydown']) document.addEventListener(event, active);
window.addEventListener('pageshow', (e) => {
  if (e.persisted) lock();
});

async function request(path, method = 'GET', body, keepalive = false) {
  const headers = { apikey };
  if (token) headers.Authorization = 'Bearer ' + token;
  const binary = body instanceof Blob;
  if (body) headers['Content-Type'] = binary ? 'image/jpeg' : 'application/json';
  if (method === 'PATCH') headers.Prefer = 'return=representation';
  const response = await fetch(url + path, {
    method,
    headers,
    body: binary ? body : JSON.stringify(body),
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    keepalive,
  });
  if (!response.ok) {
    if (path.startsWith('/auth/v1/token'))
      throw Error(
        response.status === 429
          ? 'Too many attempts. Try later.'
          : 'Incorrect email or password, or account unconfirmed.',
      );
    if (response.status === 401 || response.status === 403)
      throw Error('Access denied or session expired. Sign in again.');
    throw Error('Save or connection failed. Try again (' + response.status + ').');
  }
  return response.status === 204 ? null : response.json();
}
async function run(task) {
  if (busy) return;
  busy = true;
  $('main').inert = login.inert = true;
  out.textContent = 'Working…';
  try {
    await task();
  } catch (e) {
    out.textContent = e.message || 'Try again.';
  } finally {
    busy = false;
    $('main').inert = login.inert = false;
  }
}

login.onsubmit = (e) => {
  e.preventDefault();
  const email = login.elements.email.value.trim(),
    password = login.elements.password.value;
  login.elements.password.value = '';
  run(async () => {
    try {
      const session = await request('/auth/v1/token?grant_type=password', 'POST', { email, password });
      token = session.access_token;
      if (!token || !(await request('/rest/v1/store_owners?select=user_id')).length)
        throw Error('Only the store owner may sign in.');
      const [catalog] = await request('/rest/v1/store_catalog?id=eq.1');
      revision = catalog.revision;
      items = catalog.products;
      render();
      active();
      login.hidden = true;
      $('main').hidden = false;
      out.textContent = '';
    } catch (error) {
      token = '';
      throw error;
    }
  });
};
function source(p) {
  return (
    previews.get(p.id) ||
    (p.photo ? url + '/storage/v1/object/public/catalog/' + p.photo : '../images/' + p.id + '.webp')
  );
}
function render() {
  const list = $('#list');
  list.replaceChildren();
  $('section h2').textContent = 'Designs · ' + items.length;
  for (const p of items.filter((p) =>
    (p.name + ' ' + p.color).toLowerCase().includes(search.value.trim().toLowerCase()),
  )) {
    const row = document.createElement('article'),
      img = new Image(),
      name = document.createElement('strong'),
      price = document.createElement('small'),
      button = document.createElement('button');
    img.alt = p.color;
    img.src = source(p);
    name.textContent = p.name;
    price.textContent = '₦' + p.price.toLocaleString('en-NG') + ' · ' + p.fit;
    name.append(price);
    button.textContent = 'Edit';
    button.onclick = () => openEditor(p);
    row.append(img, name, button);
    list.append(row);
  }
  if (!list.children.length) list.textContent = 'No matching designs';
}
search.oninput = render;
function openEditor(p) {
  selected = p;
  photo = null;
  edit.reset();
  out.textContent = '';
  $('#remove').hidden = !p || items.length === 1;
  edit.elements.image.required = !p;
  $('#preview').hidden = !p;
  if (p) {
    for (const field of ['name', 'color', 'category', 'price', 'description', 'fit'])
      edit.elements[field].value = p[field];
    edit.elements.fresh.checked = !!p.fresh;
    $('#preview').src = source(p);
  }
  $('#edit h2').textContent = p ? 'Edit design' : 'Add design';
  $('section').hidden = true;
  edit.hidden = false;
  scrollTo(0, 0);
}
$('#add').onclick = () => openEditor();
function closeEditor() {
  edit.hidden = true;
  $('section').hidden = false;
  search.value = '';
  render();
  scrollTo(0, 0);
}
$('#cancel').onclick = () => {
  out.textContent = '';
  closeEditor();
};
edit.elements.image.onchange = () =>
  run(async () => {
    const file = edit.elements.image.files[0];
    photo = null;
    if (!file) {
      out.textContent = '';
      return;
    }
    try {
      if (file.size > 20000000) throw Error();
      const img = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1250;
      const scale = Math.max(1000 / img.width, 1250 / img.height);
      const w = img.width * scale,
        h = img.height * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 1000, 1250);
      ctx.drawImage(img, (1000 - w) / 2, (1250 - h) / 2, w, h);
      img.close();
      photo = canvas.toDataURL('image/jpeg', 0.86);
      $('#preview').src = photo;
      $('#preview').hidden = false;
      out.textContent = '';
    } catch {
      edit.elements.image.value = '';
      throw Error('Choose a readable image under 20 MB.');
    }
  });
async function publish(next, p) {
  if (photo && p) {
    const data = Uint8Array.from(atob(photo.split(',')[1]), (c) => c.charCodeAt(0));
    await request(
      '/storage/v1/object/catalog/' + p.photo,
      'POST',
      new Blob([data], { type: 'image/jpeg' }),
    );
  }
  const rows = await request('/rest/v1/store_catalog?id=eq.1&revision=eq.' + revision, 'PATCH', {
    revision: revision + 1,
    products: next,
  });
  if (rows.length !== 1) throw Error('Catalogue changed on another device. Reload and try again.');
  revision = rows[0].revision;
  items = next;
  if (photo && p) previews.set(p.id, photo);
  closeEditor();
  out.textContent = 'Saved. Publishing automatically. Sync runs every 10 minutes and can be delayed.';
}
edit.onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const data = new FormData(edit);
    const p = { ...selected };
    for (const field of ['name', 'color', 'description', 'fit', 'category']) {
      p[field] = data.get(field).trim();
      if (!p[field]) throw Error('Complete all fields.');
    }
    if (items.some((x) => x !== selected && x.name.toLowerCase() === p.name.toLowerCase()))
      throw Error('That name is already in use.');
    p.price = Number(data.get('price'));
    p.fresh = data.has('fresh');
    p.id ??=
      (p.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'design') +
      '-' +
      crypto.randomUUID().slice(0, 8);
    if (photo) p.photo = p.id + '-' + crypto.randomUUID().slice(0, 10) + '.jpg';
    if (!selected && !photo) throw Error('Choose a photo.');
    await publish(selected ? items.map((x) => (x === selected ? p : x)) : [p, ...items], p);
  });
};
$('#remove').onclick = () => {
  if (
    selected &&
    items.length > 1 &&
    confirm('Remove ' + selected.name + ' from the live shop? The photo file will remain.')
  )
    run(() => publish(items.filter((x) => x !== selected)));
};
