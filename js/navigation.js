(() => {
  'use strict';

  const { history, location } = window;
  const siteRoot = new URL('../', document.currentScript.src);
  const sectionEntry = document.documentElement.dataset.sectionEntry;
  const sectionParam = '_section';
  const isFile = location.protocol === 'file:';

  if (sectionEntry) {
    const landing = new URL(isFile ? 'index.htm' : './', siteRoot);
    landing.search = location.search;
    landing.searchParams.set(sectionParam, sectionEntry);
    location.replace(landing.href);
    return;
  }

  const sections = new Map([['', document.getElementById('inicio')]]);
  for (const link of document.querySelectorAll('a[data-site-section]')) {
    const slug = link.getAttribute('href');
    const section = document.getElementById(slug);
    if (section) sections.set(slug, section);
  }

  const sectionFromUrl = (url) => {
    const entry = url.searchParams.get(sectionParam);
    if (sections.has(entry)) return entry;
    if (url.hash) {
      const id = url.hash.slice(1);
      return id === 'inicio' ? '' : id;
    }
    return url.pathname.slice(siteRoot.pathname.length)
      .replace(/^index\.html?$/, '').replace(/\/$/, '');
  };

  const updateAddress = (slug, method) => {
    if (isFile) return;
    const current = new URL(location.href);
    const destination = new URL(slug, siteRoot);
    destination.search = current.search;
    if (sections.has(current.searchParams.get(sectionParam))) destination.searchParams.delete(sectionParam);
    if (destination.href !== current.href) history[method](history.state, '', destination.href);
  };

  const scrollToSection = (section, focus = false) => {
    if (focus) {
      section.setAttribute('tabindex', '-1');
      section.focus({ preventScroll: true });
    }
    section.scrollIntoView();
  };

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[data-site-section], a.skip-link');
    if (!link) return;
    const skip = link.classList.contains('skip-link');
    const slug = sectionFromUrl(new URL(link.href));
    const section = skip ? document.getElementById('conteudo') : sections.get(slug);
    if (!section) return;
    event.preventDefault();
    if (!skip) updateAddress(slug, 'pushState');
    scrollToSection(section, true);
  });

  window.addEventListener('popstate', () => {
    const slug = sectionFromUrl(new URL(location.href));
    const section = sections.get(slug);
    if (!section) return;
    updateAddress(slug, 'replaceState');
    const address = location.href;
    // O navegador pode restaurar a rolagem anterior depois de emitir popstate.
    requestAnimationFrame(() => {
      if (location.href === address) scrollToSection(section);
    });
  });

  const initialUrl = new URL(location.href);
  const initialSlug = sectionFromUrl(initialUrl);
  const initialSection = sections.get(initialSlug);
  if (!initialSection) return;
  updateAddress(initialSlug, 'replaceState');
  if (!initialSlug) return;

  const sectionUrl = location.href;
  // A cena fixada pelo ScrollTrigger acrescenta espaço acima de algumas seções.
  (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => {
    if (location.href === sectionUrl) scrollToSection(initialSection);
  }));
})();
