(() => {
  'use strict';

  document.querySelectorAll('.solution-card--animated').forEach(card => {
    const button = card.querySelector('.solution-toggle');
    const copy = card.querySelector('.solution-copy');
    if (!button || !copy) return;
    let pinned = false;
    let hovered = false;
    let keyboardFocus = false;
    const sync = () => {
      const open = pinned || hovered || keyboardFocus;
      card.classList.toggle('is-revealed', open);
      button.setAttribute('aria-expanded', String(open));
      copy.setAttribute('aria-hidden', String(!open));
    };
    const reset = () => {
      pinned = hovered = keyboardFocus = false;
      sync();
    };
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
    sync();
  });
})();
