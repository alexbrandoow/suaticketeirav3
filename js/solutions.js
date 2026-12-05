(() => {
  'use strict';

  const cards = [...document.querySelectorAll('.solution-tile')];
  if (!cards.length) return;

  // Mobile / touch: o texto aparece quando o card chega ao CENTRO da tela
  // e some quando ele sai do centro. Sem calculo a cada quadro de rolagem.
  const scrollMode = window.matchMedia('(max-width: 680px), (hover: none)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const centered = new Set();

  // Faixa fina no meio da tela: o card "esta centralizado" enquanto cobre essa linha.
  const centerObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) centered.add(entry.target);
        else centered.delete(entry.target);
        entry.target.dispatchEvent(new CustomEvent('solution:center'));
      });
    }, { rootMargin: '-49% 0px -49% 0px', threshold: 0 })
    : null;

  const applyMode = () => {
    const scrolling = scrollMode.matches;
    cards.forEach(card => {
      card.classList.toggle('is-scroll-reveal', scrolling);
      if (scrolling) centerObserver?.observe(card);
      else {
        centerObserver?.unobserve(card);
        centered.delete(card);
      }
      card.dispatchEvent(new CustomEvent('solution:mode'));
    });
  };

  scrollMode.addEventListener?.('change', applyMode);

  // Quebra a descricao em palavras (uma vez) para entrarem uma a uma, com desfoque,
  // igual aos titulos das outras secoes. O texto lido por leitores de tela nao muda.
  const splitWords = paragraph => {
    if (typeof paragraph.textContent !== 'string' || paragraph.dataset?.split) return;
    const words = paragraph.textContent.trim().split(/ +/);
    paragraph.textContent = '';
    words.forEach((word, index) => {
      const span = document.createElement('span');
      span.className = 'solution-word';
      span.style.setProperty('--i', String(index));
      span.textContent = word;
      if (index) paragraph.append(' ');
      paragraph.append(span);
    });
    paragraph.dataset.split = '';
  };

  cards.forEach(card => {
    const button = card.querySelector('.solution-toggle');
    const copy = card.querySelector('.solution-copy p');
    if (!button || !copy) return;
    splitWords(copy);
    let pinned = false;
    let hovered = false;
    let keyboardFocus = false;
    const sync = () => {
      if (card.classList.contains('is-scroll-reveal')) {
        // Sem observer (navegador antigo) ou com movimento reduzido: texto sempre visivel.
        const open = !centerObserver || reducedMotion.matches || centered.has(card);
        card.classList.toggle('is-revealed', open);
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
    card.addEventListener('solution:center', sync);
    reducedMotion.addEventListener?.('change', sync);
    // Desktop: mantém a animação de hover / foco / clique.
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
