const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function boot({ hash = '', saved = null, blockedStorage = false } = {}) {
  const makeElement = (target) => ({
    id: target, dataset: { target }, hidden: false, attrs: {},
    classList: { values: new Set(), toggle(name, on) { on ? this.values.add(name) : this.values.delete(name); } },
    setAttribute(name, value) { this.attrs[name] = value; },
    removeAttribute(name) { delete this.attrs[name]; },
    addEventListener() {},
  });
  const links = ['movie-search', 'tv-series', 'movie-search', 'tv-series'].map(makeElement);
  const sections = ['movie-search', 'tv-series'].map(makeElement);
  const calls = { movies: 0, tv: 0 };
  const listeners = {};
  const location = { hash };
  const window = { initMovies() { calls.movies++; }, initSeries() { calls.tv++; }, addEventListener() {} };
  const document = {
    querySelectorAll(selector) { return selector === '.sidebar-link' ? links : sections; },
    addEventListener(name, callback) { listeners[name] = callback; },
    dispatchEvent() {},
  };
  vm.runInNewContext(fs.readFileSync('moviesearch/js/dashboard.js', 'utf8'), {
    window, document, location,
    history: { replaceState(_state, _title, next) { location.hash = next; } },
    localStorage: {
      getItem() { if (blockedStorage) throw new Error('blocked'); return saved; },
      setItem() { if (blockedStorage) throw new Error('blocked'); },
    },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
  });
  listeners.DOMContentLoaded();
  return { window, links, sections, calls, location };
}

test('movie entry loads only movies, then initializes TV once on demand', () => {
  const app = boot();
  assert.deepEqual(app.calls, { movies: 1, tv: 0 });
  assert.equal(app.sections[1].hidden, true);
  app.window.activateTab('tv-series');
  app.window.activateTab('movie-search');
  app.window.activateTab('tv-series');
  assert.deepEqual(app.calls, { movies: 1, tv: 1 });
  assert.equal(app.sections[0].hidden, true);
  assert.equal(app.sections[1].hidden, false);
  assert.equal(app.links[1].attrs['aria-current'], 'page');
  assert.equal(app.links[3].attrs['aria-current'], 'page');
  assert.equal(app.links[0].attrs['aria-current'], undefined);
});

test('valid URL tab takes priority over saved state', () => {
  const app = boot({ hash: '#tv-series', saved: 'movie-search' });
  assert.deepEqual(app.calls, { movies: 0, tv: 1 });
});

test('invalid URL and unavailable storage fall back to movies safely', () => {
  const app = boot({ hash: '#invalid', blockedStorage: true });
  assert.deepEqual(app.calls, { movies: 1, tv: 0 });
  app.window.activateTab('not-a-section');
  assert.equal(app.location.hash, '#movie-search');
});


test('provider requests have a deadline and reject HTTP failures', async () => {
  const deadline = {};
  const context = {
    AbortSignal: { timeout(ms) { assert.equal(ms, 15000); return deadline; } },
    async fetch(_input, options) { assert.equal(options.signal, deadline); return { ok: false, status: 503 }; },
  };
  vm.runInNewContext(fs.readFileSync('moviesearch/js/api.js', 'utf8'), context);
  await assert.rejects(() => context.mediaFetch('https://example.invalid'), /HTTP 503/);
});

test('provider helper preserves explicit abort signals and successful responses', async () => {
  const signal = {};
  const response = { ok: true, status: 200 };
  const context = {
    AbortSignal: { timeout() { throw new Error('must use explicit signal'); } },
    async fetch(_input, options) { assert.equal(options.signal, signal); return response; },
  };
  vm.runInNewContext(fs.readFileSync('moviesearch/js/api.js', 'utf8'), context);
  assert.equal(await context.mediaFetch('https://example.invalid', { signal }), response);
});

test('browser TMDB requests use the same-origin proxy and never forward a browser key', async () => {
  let requested;
  const context={URL,AbortSignal:{timeout(){return {};}},fetch:async input=>{requested=input;return {ok:true};}};
  vm.runInNewContext(fs.readFileSync('moviesearch/js/api.js','utf8'),context);
  await context.mediaFetch('https://api.themoviedb.org/3/movie/popular?api_key=old-value&page=2');
  assert.match(requested,/^\/api\/tmdb\?/);assert.doesNotMatch(requested,/api_key|old-value/);
  const parsed=new URL(requested,'https://example.com');assert.equal(parsed.searchParams.get('path'),'/movie/popular');assert.equal(parsed.searchParams.get('page'),'2');
});
