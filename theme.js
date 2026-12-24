// Set the palette before the first paint, including on back/forward navigation.
(() => {
  const key = 'giggle:theme';
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  function apply(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('#theme-toggle')?.setAttribute('aria-pressed', String(dark));
    document.querySelector('meta[name="theme-color"]').content = dark ? '#000000' : '#fffcfa';
  }
  function restoreTheme() {
    let saved;
    try {
      saved = localStorage.getItem(key);
    } catch {}
    apply(saved ? saved === 'dark' : system.matches);
  }
  restoreTheme();
  window.addEventListener('pageshow', restoreTheme);
  system.addEventListener('change', restoreTheme);
  window.addEventListener('storage', (e) => {
    if (e.key === key) restoreTheme();
  });
  document.addEventListener('DOMContentLoaded', () => {
    restoreTheme();
    document.querySelector('#theme-toggle').addEventListener('click', () => {
      apply(root.dataset.theme !== 'dark');
      try {
        localStorage.setItem(key, root.dataset.theme);
      } catch {}
    });
  });
})();
