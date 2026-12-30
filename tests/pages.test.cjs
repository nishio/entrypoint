const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const docs = path.resolve(__dirname, '../docs');
const read = name => fs.readFileSync(path.join(docs, name), 'utf8');

// URLs the browser fetches by itself: scripts, frames, images and stylesheets.
function resources(html) {
  const found = [];
  for (const [tag] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|iframe|img|link)\b[^>]*>/gi)) {
    if (/^<link/i.test(tag) && !/rel=["']?stylesheet/i.test(tag)) continue;
    const url = tag.match(/\b(?:src|href)\s*=\s*["']([^"']+)["']/i);
    if (url) found.push(url[1]);
  }
  return found;
}

const demos = [
  'learn_language/FORTH-on-browser.html',
  'learn_language/LISP-on-browser.html',
  'learn_language/Parser-on-browser.html',
  'learn_language/repos/EDSAC-on-browser/index.html'
];

for (const page of demos) {
  test(`F01: every local file used by ${page} exists`, () => {
    const local = resources(read(page)).filter(url => !/^(?:https?:)?\/\//.test(url));
    assert.ok(local.length > 5);
    for (const url of local)
      assert.ok(fs.existsSync(path.join(docs, path.dirname(page), url)), url);
  });
}

test('F01: the FORTH sample program exists', () => {
  const samples = JSON.parse(read('learn_language/repos/FORTH-on-browser/sample/sample.json'));
  assert.equal(typeof samples[0].code, 'string');
});

for (const page of demos.slice(0, 3)) {
  test(`F01: ${page} loads jQuery once, before the Sphinx helpers`, () => {
    const urls = resources(read(page));
    const jquery = urls.filter(url => /\/jquery(?:-[\d.]+\.min)?\.js$/.test(url));
    assert.equal(jquery.length, 1);
    assert.ok(urls.indexOf(jquery[0]) < urls.indexOf('static/doctools.js'));
  });
}

for (const page of [...demos, 'langbook/index.html']) {
  test(`F15: ${page} fetches nothing over plain http`, () => {
    assert.deepEqual(resources(read(page)).filter(url => url.startsWith('http://')), []);
  });
}

test('F13: the Amazon link has a valid scheme', () => {
  assert.doesNotMatch(read('intellitech/index.html'), /hhttps:/);
});

for (const page of ['kuds2013', 'kuds2014']) {
  test(`F14: ${page} does not ask for a stylesheet that is not there`, () => {
    for (const url of resources(read(`${page}/index.html`)).filter(url => /\.css$/.test(url)))
      assert.ok(fs.existsSync(path.join(docs, page, url)), url);
  });
}

for (const page of ['coderunner', 'edsac']) {
  test(`F16: ${page} has no broken reST links`, () => {
    assert.doesNotMatch(read(`learn_language/${page}.html`), /class="problematic"/);
    assert.doesNotMatch(read(`learn_language/sources/${page}.txt`), /`<http|[^ ]<http[^>]*>`_/);
  });
}

test('F17: the C# sample implements IDisposable with a public method', () => {
  const text = read('learn_language/with_statement.html').replace(/<[^>]+>/g, '');
  assert.match(text, /public void Dispose\(\)/);
  assert.match(read('learn_language/sources/with_statement.txt'), /public void Dispose\(\)/);
});
