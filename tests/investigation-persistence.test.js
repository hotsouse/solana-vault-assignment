import test from 'node:test';
import assert from 'node:assert/strict';

const key = 'chaincase:v1:cases';

test('independent Investigation tabs preserve each other’s records and reload the complete history', async t => {
  const saved = new Map();
  t.mock.method(globalThis, 'setTimeout', callback => { callback(); return 0; });
  globalThis.localStorage = {
    getItem: name => saved.get(name) ?? null,
    setItem: (name, value) => saved.set(name, value),
  };
  globalThis.window = { scrollTo() {} };
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.localStorage;
  });

  async function openTab(name) {
    const root = { innerHTML: '' };
    const handlers = {};
    globalThis.document = {
      getElementById: id => id === 'app' ? root : null,
      addEventListener: (event, listener) => { handlers[event] = listener; },
      createElement: () => ({ setAttribute() {}, remove() {} }),
      body: { append() {} },
    };
    const document = globalThis.document;
    await import(`../public/app.js?investigation-tab=${name}`);
    return {
      root,
      async click(selector, dataset) {
        globalThis.document = document;
        await handlers.click({ target: { closest: candidate => candidate === selector ? { dataset } : null } });
      },
    };
  }

  const first = await openTab('first');
  const stale = await openTab('stale');
  await first.click('[data-action]', { action: 'demo', kind: 'conflict' });
  const original = JSON.parse(saved.get(key))[0];
  await stale.click('[data-action]', { action: 'demo', kind: 'short' });
  const records = JSON.parse(saved.get(key));
  assert.equal(records.length, 2);
  assert.deepEqual(records.find(record => record.id === original.id), original);
  assert.equal(new Set(records.map(record => record.id)).size, 2);

  const reloaded = await openTab('reloaded');
  await reloaded.click('[data-page]', { page: 'investigations' });
  for (const record of records) assert.ok(reloaded.root.innerHTML.includes(record.orderId));

  const older = Array.from({ length: 201 }, (_, index) => ({
    ...original, id: `legacy-${index}`, orderId: `Archived order ${index}`,
  }));
  saved.set(key, JSON.stringify(older));
  const archive = await openTab('archive');
  await archive.click('[data-page]', { page: 'investigations' });
  assert.ok(archive.root.innerHTML.includes('Archived order 200'));
  await archive.click('[data-action]', { action: 'demo' });
  assert.deepEqual(JSON.parse(saved.get(key)).slice(1), older);

  const invalid = '{"incomplete":';
  saved.set(key, invalid);
  const corrupted = await openTab('corrupted');
  await corrupted.click('[data-action]', { action: 'demo' });
  assert.equal(saved.get(key), invalid);
});
