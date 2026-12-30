const assert = require('node:assert/strict');
const test = require('node:test');
const {createSearchHarness} = require('./helpers/offline-ui.cjs');

function links(search) {
  return search.output.children.map(item => item.children[0].attrs.href);
}

test('normal search: language keeps all six titles, links, summaries and order', () => {
  const h = createSearchHarness();
  const search = h.search('language');
  assert.equal(search.title.text(), 'Search Results');
  assert.deepEqual(links(search), [
    'coderunner.html?highlight=language',
    'edsac.html?highlight=language',
    'EDSAC-on-browser.html?highlight=language',
    'hello.html?highlight=language',
    'index.html?highlight=language',
    'LISP-on-browser.html?highlight=language'
  ]);
  assert.ok(search.output.children.every(item => item.children.length === 2));
  assert.match(search.status.text(), /found 6 page\(s\)/);
});

for (const query of ['constructor', '__proto__', 'language constructor', 'language __proto__']) {
  test(`F02: ${query} finishes with no inherited-index matches or invalid requests`, () => {
    const h = createSearchHarness();
    const search = h.search(query);
    assert.equal(search.title.text(), 'Search Results');
    assert.equal(search.output.children.length, 0);
    assert.equal(h.requests.length, 0);
    assert.match(search.status.text(), /did not match any documents/);
  });
}

test('F02: inherited excluded words leave the normal result set unchanged', () => {
  const baseline = createSearchHarness().search('language');
  const h = createSearchHarness();
  assert.deepEqual(links(h.search('language -constructor -__proto__')), links(baseline));
});

test('F02: own terms with prototype names can still contain valid file IDs', () => {
  const h = createSearchHarness();
  Object.defineProperty(h.Search._index.terms, '__proto__', {value: 0});
  h.Search._index.terms.constructor = 1;
  for (const query of ['constructor', '__proto__']) {
    assert.equal(h.search(query).output.children.length, 1);
    assert.equal(h.Search.title.text(), 'Search Results');
    assert.ok(!links(h.Search)[0].includes('undefined'));
  }
});

for (const [label, value] of [
  ['object', {}], ['function', () => {}], ['string', '0'], ['negative ID', -1],
  ['out-of-range ID', 17], ['fractional ID', 0.5], ['NaN', NaN],
  ['infinite ID', Infinity], ['invalid ID array', [null, -1, 17, '0', '__proto__']]
]) {
  test(`F02: malformed term ${label} cannot create a result or URL`, () => {
    const h = createSearchHarness();
    h.Search._index.terms.audit = value;
    const search = h.search('audit');
    assert.equal(search.title.text(), 'Search Results');
    assert.equal(search.output.children.length, 0);
    assert.equal(h.requests.length, 0);
  });
}

test('F02: mixed IDs retain valid results and ignore invalid IDs', () => {
  const h = createSearchHarness();
  h.Search._index.terms.audit = [0, -1, 'constructor', 17, 0.5, null];
  assert.equal(h.search('audit').output.children.length, 1);
  assert.equal(h.Search.title.text(), 'Search Results');
  assert.equal(h.requests.length, 1);
});

for (const failure of ['error', 'timeout', 'empty']) {
  test(`F03: a first-summary ${failure} retains every title and completes`, () => {
    const h = createSearchHarness({response: options => {
      if (options.url === 'sources/coderunner.txt')
        return failure === 'empty' ? {body: ''} : {status: failure};
    }});
    const search = h.search('language');
    assert.equal(search.output.children.length, 6);
    assert.equal(search.title.text(), 'Search Results');
    assert.equal(h.requests.length, 6);
    assert.match(search.status.text(), /found 6 page\(s\)/);
    if (failure !== 'empty') assert.match(search.status.text(), /summar.*could not be loaded/i);
  });
}

test('F03: all summaries can fail without hiding titles or reporting full success', () => {
  const h = createSearchHarness({response: () => ({status: 'error'})});
  assert.equal(h.search('language').output.children.length, 6);
  assert.equal(h.Search.title.text(), 'Search Results');
  assert.match(h.Search.status.text(), /summar.*could not be loaded/i);
});

for (const failure of ['error', 'timeout', 'empty script']) {
  for (const beforeQuery of [false, true]) {
    test(`F03: index ${failure} ${beforeQuery ? 'before' : 'after'} query shows a final error`, () => {
      const h = createSearchHarness({loadIndex: false, response: () =>
        failure === 'empty script' ? {body: ''} : {status: failure}});
      if (!beforeQuery) h.search('language');
      h.Search.loadIndex('searchindex.js');
      h.flushRequests();
      if (beforeQuery) h.search('language');
      assert.equal(h.Search.title.text(), 'Search Error');
      assert.match(h.Search.status.text(), /index could not be loaded/i);
      assert.equal(h.Search.status.visible, true);
      assert.equal(h.Search._queued_query, null);
      assert.equal(h.Search.output.children.length, 0);
    });
  }
}

for (const beforeQuery of [false, true]) {
  test(`F03: a successful index load ${beforeQuery ? 'before' : 'after'} query still works`, () => {
    const h = createSearchHarness({loadIndex: false});
    if (!beforeQuery) h.search('language');
    h.Search.loadIndex('searchindex.js');
    h.flushRequests();
    if (beforeQuery) h.search('language');
    assert.equal(h.Search.title.text(), 'Search Results');
    assert.equal(h.Search.output.children.length, 6);
  });
}

test('normal search: a page with no sources still displays titles without requests', () => {
  const h = createSearchHarness();
  h.context.DOCUMENTATION_OPTIONS.HAS_SOURCE = false;
  assert.equal(h.search('language').output.children.length, 6);
  assert.equal(h.Search.title.text(), 'Search Results');
  assert.equal(h.requests.length, 0);
});

// Runs getQueryParameters on a raw query string and returns plain values.
function parse(raw) {
  return createSearchHarness({loadIndex: false}).context.jQuery.getQueryParameters(raw);
}

for (const name of ['constructor', 'toString', '__proto__']) {
  test(`F04: a parameter named ${name} does not break the others`, () => {
    const params = parse(`?${name}=1&q=language`);
    assert.equal(params.q[0], 'language');
    assert.equal(params[name][0], '1');
  });
}

test('F04: malformed percent encoding is kept as typed', () => {
  assert.equal(parse('?q=100%')['q'][0], '100%');
  assert.equal(parse('?q=%E0%A4')['q'][0], '%E0%A4');
  assert.equal(parse('?q=%E0%A4&highlight=a')['highlight'][0], 'a');
});

test('F04: a parameter without "=" is an empty string', () => {
  assert.equal(parse('?q')['q'][0], '');
});

test('F05: %2B is a plus and + is a space', () => {
  assert.equal(parse('?q=C%2B%2B')['q'][0], 'C++');
  assert.equal(parse('?q=a+b')['q'][0], 'a b');
  assert.equal(parse('?q=a%20b')['q'][0], 'a b');
});

for (const query of ['LANGUAGE', 'Language', 'THE language']) {
  test(`F06: ${query} finds the same pages as language`, () => {
    const pages = h => links(h).map(href => href.split('?')[0]);
    const expected = pages(createSearchHarness().search('language'));
    assert.deepEqual(pages(createSearchHarness().search(query)), expected);
  });
}

for (const query of ['language', 'nosuchword']) {
  test(`F07: no timer is left after searching ${query}`, () => {
    const h = createSearchHarness();
    h.search(query);
    assert.equal(h.timers.size, 0);
  });
}
