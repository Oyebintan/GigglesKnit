if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const selector =
    '.card, .groups a, .home-steps, .home-story, .section .intro, .collection-intro, .help-hero, .how-grid > div, .story-values > div';
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('motion-in');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px 36px 0px' },
  );
  function prepare(root: ParentNode) {
    root.querySelectorAll<HTMLElement>(selector).forEach((item, index) => {
      if (item.classList.contains('motion-ready')) return;
      item.style.setProperty('--reveal-delay', `${Math.min(index % 4, 3) * 55}ms`);
      item.classList.add('motion-ready');
      observer.observe(item);
    });
  }
  prepare(document);
  document.querySelectorAll('.products').forEach((grid) => {
    new MutationObserver(() => prepare(grid)).observe(grid, { childList: true });
  });
}
