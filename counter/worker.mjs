const SITE_ORIGIN = 'https://xddcore.github.io';
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_BODY_BYTES = 256;
const DAY_MS = 24 * 60 * 60 * 1000;
const shanghaiDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
});

const VISIT = `
  INSERT INTO browser_sessions (browser_hash, last_visit_ms)
  SELECT ?, ? WHERE ? <= 1800000
  ON CONFLICT(browser_hash) DO UPDATE SET last_visit_ms = excluded.last_visit_ms
  WHERE excluded.last_visit_ms > browser_sessions.last_visit_ms`;

const FOOTPRINT = `
  INSERT INTO daily_footprints (shanghai_day, browser_hash, ordinal)
  SELECT ?, ?, footprints + 1 FROM counters WHERE id = 1
  ON CONFLICT(shanghai_day, browser_hash) DO NOTHING`;

const STATS = 'SELECT visits, footprints, NULL AS ordinal FROM counters WHERE id = 1';
const BROWSER_STATS = `
  SELECT visits, footprints, (
    SELECT ordinal FROM daily_footprints WHERE shanghai_day = ? AND browser_hash = ?
  ) AS ordinal FROM counters WHERE id = 1`;

function allowedOrigin(origin, workerHost) {
  if (origin === SITE_ORIGIN) return true;
  if (!LOOPBACK.has(workerHost) || !origin) return false;
  try {
    const url = new URL(origin);
    return url.origin === origin && ['http:', 'https:'].includes(url.protocol) && LOOPBACK.has(url.hostname);
  } catch {
    return false;
  }
}

function json(data, status, headers) {
  return Response.json(data, { status, headers });
}

class BodyError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readBrowserEvent(request, pathname) {
  const type = request.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
  if (type !== 'application/json') throw new BodyError(415, 'Expected application/json');
  const reader = request.body?.getReader();
  if (!reader) throw new BodyError(400, 'Expected browserId');
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value.length > MAX_BODY_BYTES - length) {
        await reader.cancel();
        throw new BodyError(413, 'Request too large');
      }
      bytes.set(value, length);
      length += value.length;
    }
  } finally {
    reader.releaseLock();
  }
  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  } catch {
    throw new BodyError(400, 'Invalid JSON');
  }
  const { browserId, activityAgeMs = 0 } = payload ?? {};
  if (typeof browserId !== 'string' || browserId.length !== 36 || !UUID_V4.test(browserId)) {
    throw new BodyError(400, 'Expected a v4 browserId');
  }
  if (pathname !== '/visit' && payload.activityAgeMs !== undefined) {
    throw new BodyError(400, 'activityAgeMs applies only to visits');
  }
  if (!Number.isSafeInteger(activityAgeMs) || activityAgeMs < 0) {
    throw new BodyError(400, 'Expected a nonnegative integer activityAgeMs');
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(browserId.toLowerCase()));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return { hash, activityAgeMs };
}

export default {
  async fetch(request, env) {
    const { hostname, pathname } = new URL(request.url);
    const origin = request.headers.get('Origin');
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });
    if (allowedOrigin(origin, hostname)) {
      headers.set('Access-Control-Allow-Origin', origin);
    } else if (origin || request.method !== 'GET') {
      return json({ error: 'Origin unavailable' }, 403, headers);
    }

    if (!['/stats', '/visit', '/footprint'].includes(pathname)) {
      return json({ error: 'Unknown endpoint' }, 404, headers);
    }
    const method = pathname === '/stats' ? 'GET' : 'POST';
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', method);
      headers.set('Access-Control-Allow-Headers', 'Content-Type');
      headers.set('Access-Control-Max-Age', '600');
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== method) {
      headers.set('Allow', method + ', OPTIONS');
      return json({ error: 'Method unavailable' }, 405, headers);
    }

    try {
      if (pathname === '/stats') {
        const counts = await env.DB.prepare(STATS).first();
        if (!counts) throw new Error('Missing counters');
        return json(counts, 200, headers);
      }
      const { hash, activityAgeMs } = await readBrowserEvent(request, pathname);
      const now = Date.now();
      const day = shanghaiDate.format(now);
      const write = pathname === '/visit'
        ? env.DB.prepare(VISIT).bind(hash, now - activityAgeMs, activityAgeMs)
        : env.DB.prepare(FOOTPRINT).bind(day, hash);
      // D1 serializes each batch as a transaction. The receipt and the
      // counters come from the same committed operation, including retries.
      const [, receipt] = await env.DB.batch([write, env.DB.prepare(BROWSER_STATS).bind(day, hash)]);
      const counts = receipt.results[0];
      if (!counts) throw new Error('Missing counters');
      return json(counts, 200, headers);
    } catch (error) {
      if (error instanceof BodyError) return json({ error: error.message }, error.status, headers);
      return json({ error: 'Counter temporarily unavailable' }, 503, headers);
    }
  },

  async scheduled(event, env) {
    // Keep yesterday's records as well so requests around midnight can finish.
    // The lifetime totals stay in the singleton counters row.
    const cutoff = event.scheduledTime - DAY_MS;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM browser_sessions WHERE last_visit_ms < ?').bind(cutoff),
      env.DB.prepare('DELETE FROM daily_footprints WHERE shanghai_day < ?').bind(shanghaiDate.format(cutoff)),
    ]);
  },
};
