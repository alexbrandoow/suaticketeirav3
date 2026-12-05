const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture({ mobile = false, top = 1000 } = {}) {
  const element = () => {
    const listeners = new Map();
    const classes = new Set();
    return {
      attrs: {}, classes, keyboard: false, vars: {}, top,
      classList: {
        add: name => classes.add(name),
        remove: name => classes.delete(name),
        contains: name => classes.has(name),
        toggle: (name, state) => state ? classes.add(name) : classes.delete(name)
      },
      style: {
        setProperty(name, value) { this.owner.vars[name] = value; },
        removeProperty(name) { delete this.owner.vars[name]; }
      },
      addEventListener: (name, callback) => listeners.set(name, callback),
      dispatchEvent(event) { listeners.get(event.type)?.(event); },
      emit(name, event = {}) { listeners.get(name)?.(event); },
      setAttribute(name, value) { this.attrs[name] = value; },
      getBoundingClientRect() { return { top: this.top }; },
      matches() { return this.keyboard; }
    };
  };
  const card = element(), button = element(), copy = element();
  card.style.owner = card;
  card.querySelector = selector => selector === '.solution-toggle' ? button : copy;
  let observerCallback = null;
  let observerOptions = null;
  const observed = new Set();
  const window = {
    matchMedia: query => ({ matches: query.includes('reduced-motion') ? false : mobile, addEventListener() {} }),
    addEventListener() {},
    IntersectionObserver: class {
      constructor(callback, options) { observerCallback = callback; observerOptions = options; }
      observe(target) { observed.add(target); }
      unobserve(target) { observed.delete(target); }
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/solutions.js'), 'utf8'), {
    window,
    IntersectionObserver: window.IntersectionObserver,
    document: { querySelectorAll: () => [card] },
    CustomEvent: class { constructor(type) { this.type = type; } }
  });
  const center = isIntersecting => observerCallback([{ target: card, isIntersecting }]);
  return { card, button, copy, center, observed, options: () => observerOptions };
}

test('solution details follow hover and keyboard focus and close with Escape or blur', () => {
  const { card, button, copy } = fixture();
  assert.equal(button.attrs['aria-expanded'], 'false');
  card.emit('pointerenter', { pointerType: 'mouse' });
  assert.equal(button.attrs['aria-expanded'], 'true');
  assert.equal(copy.attrs['aria-hidden'], 'false');
  card.emit('pointerleave');
  assert.equal(button.attrs['aria-expanded'], 'false');
  button.keyboard = true;
  button.emit('focus');
  assert.ok(card.classes.has('is-revealed'));
  button.emit('keydown', { key: 'Escape' });
  assert.equal(button.attrs['aria-expanded'], 'false');
  button.emit('focus');
  button.emit('blur');
  assert.equal(button.attrs['aria-expanded'], 'false');
});

test('touch toggles details without relying on hover, and focus exit clears the selection', () => {
  const { card, button } = fixture();
  card.emit('pointerenter', { pointerType: 'touch' });
  assert.equal(button.attrs['aria-expanded'], 'false');
  button.emit('click');
  card.emit('pointerleave');
  assert.equal(button.attrs['aria-expanded'], 'true');
  button.emit('click');
  assert.equal(button.attrs['aria-expanded'], 'false');
  button.emit('click');
  button.emit('blur');
  assert.equal(button.attrs['aria-expanded'], 'false');
});

test('on mobile the copy is revealed while the card sits at the center of the screen', () => {
  const { card, copy, center, observed, options } = fixture({ mobile: true });
  assert.ok(card.classes.has('is-scroll-reveal'));
  assert.ok(observed.has(card));
  assert.equal(options().rootMargin, '-49% 0px -49% 0px', 'observa uma faixa fina no meio da tela');
  assert.ok(!card.classes.has('is-revealed'));
  assert.equal(copy.attrs['aria-hidden'], 'false', 'texto continua acessivel a leitores de tela');
  center(true);
  assert.ok(card.classes.has('is-revealed'));
  center(false);
  assert.ok(!card.classes.has('is-revealed'));
});

test('on desktop the cards are not observed for the center reveal', () => {
  const { card, observed } = fixture();
  assert.ok(!card.classes.has('is-scroll-reveal'));
  assert.ok(!observed.has(card));
});
