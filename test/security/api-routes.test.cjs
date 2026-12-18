const test = require('node:test');
const assert = require('node:assert/strict');

function response() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

async function loadRoute(name) {
  return (await import(`../../pages/api/${name}.js`)).default;
}

test('front and proxy use the same API root for a preview host or API URL', async () => {
  const { resolveStrapiApiRoot } = await import('../../src/config.js');
  assert.equal(resolveStrapiApiRoot('https://staging.example.test/'), 'https://staging.example.test/api');
  assert.equal(resolveStrapiApiRoot(' https://staging.example.test/api/ '), 'https://staging.example.test/api');
});

test('the unavailable public chat never calls the paid provider', async (t) => {
  const previousKey = process.env.OPENAI_KEY;
  process.env.OPENAI_KEY = 'test-fixture';
  t.after(() => {
    if (previousKey === undefined) delete process.env.OPENAI_KEY;
    else process.env.OPENAI_KEY = previousKey;
  });
  const provider = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'Bonjour !' } }] }),
  }));
  const handler = await loadRoute('chat');
  const res = response();
  await handler({ method: 'POST', headers: {}, body: { messages: [{ role: 'user', content: 'Bonjour' }] } }, res);

  assert.equal(res.statusCode, 503);
  assert.equal(provider.mock.callCount(), 0);
});

test('Articles.exe feature selection still returns published articles', async (t) => {
  const articles = [{ id: 1, Title: 'Nouvelles du site' }];
  const provider = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: articles }),
  }));
  const handler = await loadRoute('blogs');
  const res = response();
  await handler({ method: 'GET', query: { 'filters[IsFeatured][$eq]': 'true' } }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.data, articles);
  const upstream = new URL(provider.mock.calls[0].arguments[0]);
  assert.equal(upstream.searchParams.get('filters[IsFeatured][$eq]'), 'true');
  assert.equal(upstream.searchParams.get('status'), 'published');
  assert.equal(upstream.searchParams.get('pagination[pageSize]'), '25');
});

test('a provider outage returns a generic article error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: false,
    status: 503,
    json: async () => ({ error: { message: 'Upstream diagnostic detail' } }),
  }));
  const handler = await loadRoute('blogs');
  const res = response();
  await handler({ method: 'GET', query: { featured: 'false' } }, res);

  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.body, { error: 'Failed to fetch blogs' });
});
