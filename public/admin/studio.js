const $ = (s) => document.querySelector(s),
  login = $('#unlock'),
  edit = $('#edit'),
  out = $('output'),
  search = $('[type=search]');
const vault = 'giggle:studio:v1',
  repo = '/repos/Oyebintan/GigglesKnit',
  path = 'src/products.json';
const encoder = new TextEncoder(),
  decoder = new TextDecoder();
const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
const base64 = (b) => btoa(Array.from(new Uint8Array(b), (v) => String.fromCharCode(v)).join(''));
let token = '',
  head,
  tree,
  items = [],
  selected,
  photo,
  timeout,
  busy = false;
const previews = new Map();
if (window.top !== window.self) throw Error('Open the studio directly');
const saved = localStorage.getItem(vault);
$('#setup').hidden = !!saved;
login.elements.token.disabled = !!saved;
$('#forget').hidden = !saved;
$('#forget').onclick = () => {
  if (confirm('Clear the encrypted token from this browser?')) {
    localStorage.removeItem(vault);
    location.reload();
  }
};
function lock() {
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
async function key(password, salt) {
  const raw = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
async function api(route, body, method = 'POST') {
  const response = await fetch('https://api.github.com' + route, {
    method: body ? method : 'GET',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    redirect: 'error',
    credentials: 'omit',
  });
  if (!response.ok)
    throw Error(
      [409, 422].includes(response.status)
        ? 'Catalogue changed or update rejected. Reload before trying again.'
        : 'GitHub returned ' + response.status + '. Check the token, permissions and connection.',
    );
  return response.json();
}
const git = (route, body, method) => api(repo + '/git/' + route, body, method);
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
  const password = login.elements.password.value,
    input = login.elements.token.value.trim();
  login.reset();
  run(async () => {
    try {
      const box = saved ? JSON.parse(saved) : null;
      const salt = box ? bytes(box.salt) : crypto.getRandomValues(new Uint8Array(16));
      const iv = box ? bytes(box.iv) : crypto.getRandomValues(new Uint8Array(12));
      const k = await key(password, salt);
      if (box) {
        try {
          token = decoder.decode(
            await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, bytes(box.data)),
          );
        } catch {
          throw Error('Incorrect password or damaged local credentials.');
        }
      } else token = input;
      if ((await api('/user')).id !== 133121642) throw Error('Only the store owner may sign in.');
      const commit = await api(repo + '/commits/main');
      head = commit.sha;
      tree = commit.commit.tree.sha;
      items = JSON.parse(
        decoder.decode(bytes((await api(repo + '/contents/' + path + '?ref=' + head)).content)),
      );
      if (!box) {
        const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, encoder.encode(token));
        localStorage.setItem(
          vault,
          JSON.stringify({ salt: base64(salt), iv: base64(iv), data: base64(data) }),
        );
      }
      active();
      render();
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
  return previews.get(p.id) || '../images/' + (p.photo || p.id + '.webp');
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
    img.onerror = async () => {
      img.onerror = null;
      if (!p.photo) return;
      try {
        const file = await api(repo + '/contents/public/images/' + p.photo + '?ref=' + head);
        img.src = 'data:image/jpeg;base64,' + file.content;
      } catch {
        img.alt = 'Publishing…';
      }
    };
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
  const files = [{ path, mode: '100644', type: 'blob', content: JSON.stringify(next, null, 2) + '\n' }];
  if (photo && p) {
    const blob = await git('blobs', { encoding: 'base64', content: photo.split(',')[1] });
    files.push({ path: 'public/images/' + p.photo, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const updated = await git('trees', { base_tree: tree, tree: files });
  const commit = await git('commits', {
    message: 'Update store catalogue',
    tree: updated.sha,
    parents: [head],
  });
  await git('refs/heads/main', { sha: commit.sha, force: false }, 'PATCH');
  tree = updated.sha;
  head = commit.sha;
  items = next;
  if (photo && p) previews.set(p.id, photo);
  closeEditor();
  out.textContent = 'Saved. Publishing automatically. Check Publishing for progress.';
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
