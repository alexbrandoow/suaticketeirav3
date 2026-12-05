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
  const windowListeners = new Map();
  const frames = [];
  const window = {
    innerHeight: 800,
    matchMedia: query => ({ matches: query.includes('reduced-motion') ? false : mobile, addEventListener() {} }),
    addEventListener: (name, callback) => windowListeners.set(name, callback)
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/solutions.js'), 'utf8'), {
    window,
    document: { querySelectorAll: () => [card], documentElement: { clientHeight: 800 } },
    requestAnimationFrame: callback => { frames.push(callback); return frames.length; },
    CustomEvent: class { constructor(type) { this.type = type; } }
  });
  const scroll = newTop => { card.top = newTop; windowListeners.get('scroll')?.(); while (frames.length) frames.shift()(); };
  while (frames.length) frames.shift()();
  return { card, button, copy, scroll };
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

test('on mobile the copy is revealed progressively as the card scrolls up', () => {
  const { card, copy, scroll } = fixture({ mobile: true, top: 900 });
  assert.ok(card.classes.has('is-scroll-reveal'));
  assert.equal(card.vars['--reveal'], '0.000');
  assert.equal(copy.attrs['aria-hidden'], 'false');
  scroll(520);
  const mid = Number(card.vars['--reveal']);
  assert.ok(mid > 0 && mid < 1);
  assert.ok(Number(card.vars['--reveal']) > Number(card.vars['--reveal-text']));
  scroll(300);
  assert.equal(card.vars['--reveal'], '1.000');
  assert.equal(card.vars['--reveal-text'], '1.000');
});
