(() => {
  'use strict';

  const cards = [...document.querySelectorAll('.solution-tile')];
  if (!cards.length) return;

  // Mobile / touch: o texto aparece progressivamente conforme o card sobe na tela.
  const scrollMode = window.matchMedia('(max-width: 680px), (hover: none)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.min(1, Math.max(0, value));

  // So mede os cards quando a secao esta perto da tela.
  let near = !('IntersectionObserver' in window);
  let frame = 0;
  const updateScrollReveal = () => {
    frame = 0;
    if (!scrollMode.matches || !near) return;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const start = vh * 0.9; // topo do card entra por baixo da tela: começa a revelar
    const end = vh * 0.4;   // topo do card chega a 40% da tela: texto completo
    cards.forEach(card => {
      const top = card.getBoundingClientRect().top;
      const progress = reducedMotion.matches ? 1 : clamp((start - top) / (start - end));
      card.style.setProperty('--reveal', progress.toFixed(3));
      card.style.setProperty('--reveal-text', clamp((progress - 0.2) / 0.8).toFixed(3));
      const copy = card.querySelector('.solution-copy p');
      if (copy) copy.setAttribute('aria-hidden', 'false');
    });
  };
  const requestUpdate = () => {
    if (!frame) frame = requestAnimationFrame(updateScrollReveal);
  };

  const applyMode = () => {
    const scrolling = scrollMode.matches;
    cards.forEach(card => {
      card.classList.toggle('is-scroll-reveal', scrolling);
      if (!scrolling) {
        card.style.removeProperty('--reveal');
        card.style.removeProperty('--reveal-text');
      }
      card.dispatchEvent(new CustomEvent('solution:mode'));
    });
    if (scrolling) requestUpdate();
  };

  if (!near) {
    const grid = cards[0].parentElement;
    new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) requestUpdate();
    }, { rootMargin: '50% 0px' }).observe(grid);
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  scrollMode.addEventListener?.('change', applyMode);
  reducedMotion.addEventListener?.('change', requestUpdate);

  // Desktop: mantém a animação de hover / foco / clique.
  cards.forEach(card => {
    const button = card.querySelector('.solution-toggle');
    const copy = card.querySelector('.solution-copy p');
    if (!button || !copy) return;
    let pinned = false;
    let hovered = false;
    let keyboardFocus = false;
    const sync = () => {
      if (card.classList.contains('is-scroll-reveal')) {
        card.classList.remove('is-revealed');
        button.setAttribute('aria-expanded', 'true');
        copy.setAttribute('aria-hidden', 'false');
        return;
      }
      const open = pinned || hovered || keyboardFocus;
      card.classList.toggle('is-revealed', open);
      button.setAttribute('aria-expanded', String(open));
      copy.setAttribute('aria-hidden', String(!open));
    };
    const reset = () => {
      pinned = hovered = keyboardFocus = false;
      sync();
    };
    card.addEventListener('solution:mode', reset);
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      hovered = true;
      sync();
    });
    card.addEventListener('pointerleave', () => { hovered = false; sync(); });
    button.addEventListener('focus', () => {
      keyboardFocus = button.matches(':focus-visible');
      sync();
    });
    button.addEventListener('blur', reset);
    button.addEventListener('click', () => {
      pinned = !pinned;
      keyboardFocus = false;
      hovered = false;
      sync();
    });
    button.addEventListener('keydown', event => {
      if (event.key === 'Escape') reset();
    });
    card.classList.add('is-interactive');
  });

  applyMode();
})();
