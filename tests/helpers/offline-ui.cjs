// Only the UI boundary is stubbed; the distributed application code runs in a VM.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const base = path.resolve(__dirname, '../../docs/learn_language');

function createUI() {
  const elements = new Map();
  const ready = [];
  const messages = [];
  const timers = new Map();
  let timerId = 0;
  class Selection {
    constructor(markup = '') {
      this.children = [];
      this.attrs = {};
      this.handlers = {};
      this.content = markup.replace(/<[^>]*>/g, '');
      this.value = '';
      this[0] = {value: '', getContext: () => ({fillRect() {}})};
    }
    ready(fn) { ready.push(fn); return this; }
    append(child) { this.children.push(child); return this; }
    prepend(child) { this.children.unshift(child); return this; }
    appendTo(parent) { $(parent).append(this); return this; }
    text(value) {
      if (value === undefined) return this.content;
      this.content = value; this.children = []; return this;
    }
    html(value) { return this.text(value); }
    val(value) {
      if (value === undefined) return this.value;
      this.value = value; return this;
    }
    attr(name, value) {
      if (value === undefined) return this.attrs[name];
      this.attrs[name] = value; return this;
    }
    click(fn) {
      if (fn) this.handlers.click = fn;
      else if (this.handlers.click) this.handlers.click();
      return this;
    }
    change(fn) { this.handlers.change = fn; return this; }
    empty() { this.children = []; this.content = ''; return this; }
    slideDown(duration, fn) { if (fn) fn(); return this; }
    slideUp(fn) { if (fn) fn.call(this); return this; }
    fadeIn() { this.visible = true; return this; }
    hide() { this.visible = false; return this; }
    show() { this.visible = true; return this; }
    highlightText() { return this; }
    highlight() { return this; }
    tabs() { return this; }
    addClass() { return this; }
    removeClass() { return this; }
    find() { return new Selection(); }
    replaceWith() { return this; }
    remove() { return this; }
    on() { return this; }
    off() { return this; }
    focus() { return this; }
    blur() { return this; }
    terminal(fn) {
      if (!this.term) this.term = {
        echo: value => messages.push(String(value)),
        error: value => { throw new Error(String(value)); },
        disable() {}, clear() {}, focus() {}, set_prompt() {}
      };
      if (fn) { this.term.execute = fn; return this; }
      return this.term;
    }
  }
  function $(selector) {
    if (selector instanceof Selection) return selector;
    if (typeof selector === 'function') { ready.push(selector); return; }
    if (typeof selector === 'string' && selector.startsWith('<'))
      return new Selection(selector);
    if (!elements.has(selector)) elements.set(selector, new Selection());
    return elements.get(selector);
  }
  $.fn = {};
  $.each = (values, fn) => values.forEach((value, i) => fn.call(value, i, value));
  $.trim = value => value.trim();
  $.isArray = Array.isArray;
  const setTimeout = fn => { timers.set(++timerId, fn); return timerId; };
  const clearTimeout = id => timers.delete(id);
  function flushTimers(limit = 2000) {
    for (let i = 0; timers.size; i++) {
      if (i >= limit) throw new Error('Timer limit exceeded');
      const [id, fn] = timers.entries().next().value;
      timers.delete(id); fn();
    }
  }
  return {$, ready, messages, timers, setTimeout, clearTimeout, flushTimers};
}

function createSearchHarness({loadIndex = true, response} = {}) {
  const ui = createUI();
  const {$} = ui;
  const requests = [];
  const pending = [];
  const context = vm.createContext({
    $, jQuery: $, _: {noConflict: () => ({indexOf: (a, v) => a.indexOf(v)})},
    document: {location: {search: '', hash: '', pathname: '/learn_language/search.html'}},
    window: {setTimeout: ui.setTimeout, clearTimeout: ui.clearTimeout},
    DOCUMENTATION_OPTIONS: {FILE_SUFFIX: '.html', HAS_SOURCE: true, URL_ROOT: ''}
  });
  function evaluate(file) {
    vm.runInContext(fs.readFileSync(path.join(base, file), 'utf8'), context,
      {filename: file, timeout: 1000});
  }
  $.ajax = options => {
    requests.push(options); pending.push(options);
    return {}; // jQuery 1.4.2 has no Deferred / .fail() API.
  };
  $.get = (url, success, dataType) => $.ajax({type: 'GET', url, success, dataType});
  function flushRequests() {
    for (let i = 0; pending.length; i++) {
      if (i > 100) throw new Error('Request limit exceeded');
      const options = pending.shift();
      let result = response && response(options);
      if (!result) {
        const file = path.resolve(base, options.url);
        if (!file.startsWith(base + path.sep)) throw new Error('Nonlocal request');
        result = fs.existsSync(file)
          ? {body: fs.readFileSync(file, 'utf8')} : {status: 'error'};
      }
      const status = result.status || 'success';
      if (status === 'timeout' && !(options.timeout > 0)) continue;
      if (status === 'success') {
        if (options.dataType === 'script')
          vm.runInContext(result.body, context, {filename: options.url, timeout: 1000});
        if (options.success) options.success(result.body, status, {});
      } else if (options.error) options.error({}, status, new Error(status));
      if (options.complete) options.complete({}, status);
    }
  }
  evaluate('static/doctools.js');
  evaluate('static/searchtools.js');
  if (loadIndex) evaluate('searchindex.js');
  function search(query) {
    context.document.location.search = '?q=' + encodeURIComponent(query);
    context.Search.init();
    flushRequests();
    return context.Search;
  }
  return {...ui, context, Search: context.Search, requests, search, flushRequests};
}

module.exports = {base, createUI, createSearchHarness};
