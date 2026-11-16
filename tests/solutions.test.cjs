const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture() {
  const element = () => {
    const listeners = new Map();
    const classes = new Set();
    return {
      attrs: {}, classes, keyboard: false,
      classList: { add: name => classes.add(name), toggle: (name, state) => state ? classes.add(name) : classes.delete(name) },
      addEventListener: (name, callback) => listeners.set(name, callback),
      emit(name, event = {}) { listeners.get(name)?.(event); },
      setAttribute(name, value) { this.attrs[name] = value; },
      matches() { return this.keyboard; }
    };
  };
  const card = element(), button = element(), copy = element();
  card.querySelector = selector => selector === '.solution-toggle' ? button : copy;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/solutions.js'), 'utf8'), {
    document: { querySelectorAll: () => [card] }
  });
  return { card, button, copy };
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
