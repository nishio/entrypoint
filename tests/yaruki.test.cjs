const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const dir = path.resolve(__dirname, '../docs/yaruki');
const read = name => fs.readFileSync(path.join(dir, name), 'utf8').replace(/^\uFEFF/, '');

// Loads the scripts a page really includes, with analytics replaced by an array.
function load(page, {search = '', random = () => 0} = {}) {
  const elements = {};
  const element = selector => elements[selector] ||= {
    classes: new Set(), content: '', handlers: {},
    addClass(c) { this.classes.add(c); return this; },
    removeClass(c) { this.classes.delete(c); return this; },
    hasClass(c) { return this.classes.has(c); },
    html(v) { this.content = v; return this; },
    text(v) { this.content = v; return this; },
    val() { return ''; },
    click(fn) { if (fn) this.handlers.click = fn; else this.handlers.click(); return this; },
    on() { return this; }, css() { return this; }, focus() { return this; },
    appendTo() { return this; }
  };
  const $ = arg => typeof arg === 'function' ? arg() : element(arg);
  const window = {};
  const context = vm.createContext({
    $, window, _gaq: [], location: {search}, console,
    Math: Object.assign(Object.create(Math), {floor: Math.floor, random})
  });
  for (const [, src] of read(page).matchAll(/<script src="(data\.js|main\.js)"/g))
    vm.runInContext(read(src), context, {filename: src});
  return {element, window, sent: context._gaq.map(args => args[1])};
}

test('F08: reading the explanation page records no answer and no exit', () => {
  const page = load('readme.html');
  assert.deepEqual(page.sent, []);
  assert.equal(page.window.onbeforeunload, undefined);
});

test('the question page still records the start and the exit', () => {
  const page = load('index.html');
  assert.equal(page.sent.length, 1);
  assert.match(page.sent[0], /\/q\//);
  assert.equal(typeof page.window.onbeforeunload, 'function');
});

for (const value of [0, 0.5, 0.999999]) {
  test(`F09: "another idea" always changes the idea (random = ${value})`, () => {
    const page = load('index.html', {search: '?oneclick', random: () => value});
    for (let i = 0; i < 30; i++) {
      const before = page.element('#message').content;
      page.element('#left').click();
      assert.notEqual(page.element('#message').content, before);
      assert.equal(typeof page.element('#message').content, 'string');
    }
  });
}
