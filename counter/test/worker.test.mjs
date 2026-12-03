import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../worker.mjs';

const SITE = 'https://xddcore.github.io';
const API = 'https://counter.example';
const firstBrowser = 'e4da21ee-f2d2-4dc6-a251-16cafa3b92d5';
const secondBrowser = '8ac9dfaa-6e3d-47c5-b8e6-dd2a312765fb';
const initialTime = Date.parse('2026-12-03T15:00:00Z');
const migration = readFileSync(new URL('../migrations/0001_counter.sql', import.meta.url), 'utf8');

// Run D1's prepared statements against real SQLite and preserve D1.batch's
// transaction boundary, including rollback when any statement fails.
function sqliteBinding(sqlite) {
  function prepare(sql, values = []) {
    return {
      bind(...args) { return prepare(sql, args); },
      first() { return sqlite.prepare(sql).get(...values) ?? null; },
      all() { return { results: sqlite.prepare(sql).all(...values) }; },
    };
  }
  return {
    prepare,
    async batch(statements) {
      sqlite.exec('BEGIN TRANSACTION');
      try {
        const replies = statements.map(statement => statement.all());
        sqlite.exec('COMMIT');
        return replies;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

function setup(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(migration);
  const env = { DB: sqliteBinding(sqlite) };
  let now = initialTime;
  t.mock.method(Date, 'now', () => now);

  function request(path, init, base = API) {
    return worker.fetch(new Request(base + path, init), env);
  }
  async function post(path, browserId = firstBrowser, activityAgeMs) {
    const response = await request(path, {
      method: 'POST',
      headers: { Origin: SITE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ browserId, activityAgeMs }),
    });
    assert.equal(response.status, 200);
    return response.json();
  }
  async function stats() {
    const response = await request('/stats');
    assert.equal(response.status, 200);
    return response.json();
  }
  return { request, post, stats, sqlite, env, setTime(value) { now = value; } };
}

test('stats reads never register a visit or assign a footprint', async t => {
  const { stats } = setup(t);
  for (let i = 0; i < 2; i++) {
    assert.deepEqual(await stats(), { visits: 0, footprints: 0, ordinal: null });
  }
});

test('visits use a rolling inactivity window per browser and include the exact 30-minute boundary', async t => {
  const { post, setTime } = setup(t);
  assert.equal((await post('/visit')).visits, 1);
  setTime(initialTime + 29 * 60_000);
  assert.equal((await post('/visit', firstBrowser.toUpperCase())).visits, 1);
  setTime(initialTime + 31 * 60_000);
  assert.equal((await post('/visit', secondBrowser)).visits, 2);
  assert.equal((await post('/visit')).visits, 2);
  setTime(initialTime + 61 * 60_000);
  assert.deepEqual(await post('/visit'), { visits: 3, footprints: 0, ordinal: null });
});

test('a delayed visit cannot rewind the browser timeout', async t => {
  const { post, setTime } = setup(t);
  setTime(initialTime + 12 * 60_000);
  await post('/visit');
  setTime(initialTime);
  await post('/visit');
  setTime(initialTime + 40 * 60_000);
  assert.equal((await post('/visit')).visits, 1);
});

test('the same browser retains its original ordinal until Shanghai midnight', async t => {
  const { post, stats, setTime } = setup(t);
  setTime(Date.parse('2026-12-03T15:59:59.999Z'));
  assert.deepEqual(await post('/footprint'), { visits: 0, footprints: 1, ordinal: 1 });
  assert.equal((await post('/footprint', secondBrowser)).ordinal, 2);
  assert.deepEqual(await post('/footprint'), { visits: 0, footprints: 2, ordinal: 1 });
  assert.deepEqual(await post('/visit'), { visits: 1, footprints: 2, ordinal: 1 });
  setTime(Date.parse('2026-12-03T16:00:00Z'));
  assert.deepEqual(await post('/visit'), { visits: 1, footprints: 2, ordinal: null });
  assert.deepEqual(await post('/footprint'), { visits: 1, footprints: 3, ordinal: 3 });
  assert.deepEqual(await stats(), { visits: 1, footprints: 3, ordinal: null });
});

test('concurrent retries and distinct browsers allocate consecutive, unique ordinals', async t => {
  const { post, stats } = setup(t);
  const ids = Array.from({ length: 14 }, () => crypto.randomUUID());
  const replies = await Promise.all(ids.flatMap(id =>
    [post('/visit', id), post('/footprint', id), post('/visit', id), post('/footprint', id)]
  ));
  const ordinals = [];
  for (let i = 0; i < replies.length; i += 4) {
    assert.equal(replies[i + 1].ordinal, replies[i + 3].ordinal);
    ordinals.push(replies[i + 1].ordinal);
  }
  assert.deepEqual(ordinals.sort((a, b) => a - b), Array.from({ length: 14 }, (_, i) => i + 1));
  assert.deepEqual(await stats(), { visits: 14, footprints: 14, ordinal: null });
});

test('an aborted footprint transaction can be retried without an extra count or ordinal gap', async t => {
  const { post, stats, sqlite, request } = setup(t);
  assert.deepEqual(await stats(), { visits: 0, footprints: 0, ordinal: null });
  sqlite.exec("CREATE TRIGGER fail_write BEFORE UPDATE ON counters BEGIN SELECT RAISE(ABORT, 'write interrupted'); END");
  const response = await request('/footprint', {
    method: 'POST', headers: { Origin: SITE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ browserId: firstBrowser }),
  });
  assert.equal(response.status, 503);
  assert.deepEqual(await stats(), { visits: 0, footprints: 0, ordinal: null });
  sqlite.exec('DROP TRIGGER fail_write');
  assert.deepEqual(await post('/footprint'), { visits: 0, footprints: 1, ordinal: 1 });
});

test('writes require the site origin and a small JSON body containing a v4 browser ID', async t => {
  const { request, stats } = setup(t);
  const validBody = JSON.stringify({ browserId: firstBrowser });
  const badInputs = [
    ['', 'application/json', validBody, 403],
    ['https://xddcore.github.io.example.net', 'application/json', validBody, 403],
    ['http://localhost:8080', 'application/json', validBody, 403],
    [SITE, 'text/plain', validBody, 415],
    [SITE, 'application/json', '{', 400],
    [SITE, 'application/json', '{"browserId":"visitor"}', 400],
    [SITE, 'application/json', '{"browserId":"e4da21ee-f2d2-3dc6-a251-16cafa3b92d5"}', 400],
    [SITE, 'application/json', validBody + ' '.repeat(2048), 413],
  ];
  for (const [origin, type, body, status] of badInputs) {
    const response = await request('/visit', {
      method: 'POST', headers: { ...(origin && { Origin: origin }), 'Content-Type': type }, body,
    });
    assert.equal(response.status, status);
  }
  assert.equal((await request('/stats', { method: 'POST', headers: { Origin: SITE } })).status, 405);
  assert.equal((await request('/wat', { headers: { Origin: SITE } })).status, 404);
  assert.deepEqual(await stats(), { visits: 0, footprints: 0, ordinal: null });
});

test('browsers can preflight the production origin and call a local worker during development', async t => {
  const { request } = setup(t);
  for (const [origin, api] of [[SITE, API], ['http://localhost:8080', 'http://127.0.0.1:8787']]) {
    const response = await request('/footprint', {
      method: 'OPTIONS', headers: {
        Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type',
      },
    }, api);
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
    assert.match(response.headers.get('Access-Control-Allow-Headers'), /content-type/i);
    const write = await request('/footprint', {
      method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ browserId: secondBrowser }),
    }, api);
    assert.equal(write.status, 200);
    assert.equal(write.headers.get('Access-Control-Allow-Origin'), origin);
    assert.equal(write.headers.get('Cache-Control'), 'no-store');
  }
});

test('retention drops expired browser records while preserving totals and the active daily ordinal', async t => {
  const { post, stats, sqlite, env, setTime } = setup(t);
  await post('/visit');
  await post('/footprint');
  const tables = sqlite.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  const stored = tables.flatMap(({ name }) => sqlite.prepare(`SELECT * FROM "${name}"`).all());
  assert.ok(!JSON.stringify(stored).includes(firstBrowser));
  const later = Date.parse('2026-12-07T00:00:00Z');
  setTime(later);
  await post('/visit', secondBrowser);
  await post('/footprint', secondBrowser);
  await worker.scheduled({ scheduledTime: later }, env);
  const keptSessions = sqlite.prepare('SELECT count(*) AS n FROM browser_sessions').get().n;
  const keptFootprints = sqlite.prepare('SELECT count(*) AS n FROM daily_footprints').get().n;
  assert.equal(keptSessions, 1);
  assert.equal(keptFootprints, 1);
  assert.deepEqual(await stats(), { visits: 2, footprints: 2, ordinal: null });
  assert.equal((await post('/footprint', secondBrowser)).ordinal, 2);
  assert.equal((await post('/footprint')).ordinal, 3);
});

test('activity at +2 minutes reported at +31 keeps a returning visitor in their session', async t => {
  const { post, setTime } = setup(t);
  await post('/visit');
  setTime(initialTime + 31 * 60_000);
  assert.equal((await post('/visit', firstBrowser, 29 * 60_000)).visits, 1);
  assert.equal((await post('/visit', firstBrowser, 0)).visits, 1);
  setTime(initialTime + 61 * 60_000);
  assert.equal((await post('/visit')).visits, 2);
});

test('late events cannot advance or rewind a newer observed activity time', async t => {
  const { post, setTime } = setup(t);
  setTime(initialTime + 10 * 60_000);
  await post('/visit', firstBrowser);
  await post('/visit', secondBrowser);
  setTime(initialTime + 20 * 60_000);
  await post('/visit', firstBrowser, 14 * 60_000);
  await post('/visit', secondBrowser, 14 * 60_000);
  setTime(initialTime + 39 * 60_000);
  assert.equal((await post('/visit', firstBrowser)).visits, 2);
  setTime(initialTime + 40 * 60_000);
  assert.equal((await post('/visit', secondBrowser)).visits, 3);
});

test('events older than 30 minutes return a current receipt without reopening or creating a session', async t => {
  const { post, setTime } = setup(t);
  await post('/visit');
  setTime(initialTime + 24 * 60 * 60_000);
  await post('/footprint');
  assert.deepEqual(await post('/visit', firstBrowser, 24 * 60 * 60_000), { visits: 1, footprints: 1, ordinal: 1 });
  assert.deepEqual(await post('/visit', secondBrowser, 1_800_001), { visits: 1, footprints: 1, ordinal: null });
  assert.equal((await post('/visit', firstBrowser, 0)).visits, 2);
  assert.equal((await post('/visit', secondBrowser, 1_800_000)).visits, 3);
  assert.equal((await post('/visit', secondBrowser, 0)).visits, 4);
});

test('a visit reported across Shanghai midnight reads the footprint for the receipt date', async t => {
  const { post, setTime } = setup(t);
  setTime(Date.parse('2026-12-03T15:59:00Z'));
  await post('/footprint');
  setTime(Date.parse('2026-12-03T16:01:00Z'));
  assert.deepEqual(await post('/visit', firstBrowser, 2 * 60_000), { visits: 1, footprints: 1, ordinal: null });
  await post('/footprint');
  assert.deepEqual(await post('/visit', firstBrowser, 2 * 60_000), { visits: 1, footprints: 2, ordinal: 2 });
});

test('only visits accept an optional nonnegative safe integer age', async t => {
  const { request, stats } = setup(t);
  const samples = [-1, 0.5, '0', null, false, 2 ** 53].map(age => ['/visit', age]);
  samples.push(['/footprint', 0]);
  for (const [path, activityAgeMs] of samples) {
    const response = await request(path, {
      method: 'POST', headers: { Origin: SITE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ browserId: firstBrowser, activityAgeMs }),
    });
    assert.equal(response.status, 400);
  }
  assert.deepEqual(await stats(), { visits: 0, footprints: 0, ordinal: null });
});
