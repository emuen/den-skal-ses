/* A small stand-in for Firestore, for the checks that must run without a network. It knows addresses, field masks and
   "must exist", not firestore.rules: those are checked against Google's own emulator in tests/rules.js. */
'use strict';
const http = require('http');
module.exports = function fake() {
  const docs = new Map(),
    state = { docs, down: false, delay: 0, rulesFirst: false, aborts: 0 };
  const server = http.createServer(async (req, res) => {
    const send = (code, body) => {
      res.writeHead(code, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': '*',
        'Access-Control-Allow-Headers': '*',
      });
      res.end(JSON.stringify(body || {}));
    };
    if (req.method === 'OPTIONS') return send(200);
    let raw = '';
    for await (const c of req) raw += c;
    if (state.delay) await new Promise((r) => setTimeout(r, state.delay));
    if (state.down) return send(503);
    const u = new URL(req.url, 'http://x'),
      name = decodeURIComponent(u.pathname).replace('/v1/', ''),
      now = docs.get(name);
    const out = (n, d) => ({ name: n, fields: d });
    if (req.method === 'GET') {
      if (!name.endsWith('/titles')) return now ? send(200, out(name, now)) : send(404);
      const all = [...docs].filter(([n]) => n.startsWith(name + '/')).sort(),
        from = Number(u.searchParams.get('pageToken') || 0),
        size = Math.min(300, Number(u.searchParams.get('pageSize')));
      return send(200, {
        documents: all.slice(from, from + size).map(([n, d]) => out(n, d)),
        nextPageToken: all.length > from + size ? String(from + size) : undefined,
      });
    }
    if (req.method === 'DELETE') {
      docs.delete(name);
      return send(200);
    }
    const must = u.searchParams.get('currentDocument.exists'),
      mask = u.searchParams.getAll('updateMask.fieldPaths'),
      next = JSON.parse(raw).fields || {};
    if (state.aborts) {
      state.aborts--;
      return send(409, { error: { status: 'ABORTED' } });
    }
    if (state.rulesFirst && (must === 'true') !== !!now) return send(403);
    if (must === 'true' && !now) return send(404);
    if (must === 'false' && now) return send(409);
    if (!mask.length) {
      docs.set(name, next);
      return send(200, out(name, next));
    }
    const d = structuredClone(now || {});
    mask.forEach((path) => {
      const keys = path.split('.'),
        last = keys.pop();
      let to = d,
        from = next;
      keys.forEach((k) => {
        to[k] = to[k] || { mapValue: { fields: {} } };
        to[k].mapValue.fields = to[k].mapValue.fields || {};
        to = to[k].mapValue.fields;
        from = ((from && from[k] && from[k].mapValue) || {}).fields;
      });
      if (from && from[last]) to[last] = from[last];
      else delete to[last];
    });
    docs.set(name, d);
    send(200, out(name, d));
  });
  return new Promise((ok) =>
    server.listen(0, '127.0.0.1', () =>
      ok(
        Object.assign(state, {
          url: 'http://127.0.0.1:' + server.address().port,
          close: () => server.close(),
        }),
      ),
    ),
  );
};
