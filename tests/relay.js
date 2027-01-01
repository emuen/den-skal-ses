/* The relay (relay/worker.js), with Firestore and TMDB played by the test. The key must never come back out. */
"use strict";
const test = require('node:test'), a = require('node:assert/strict'), fs = require('fs');
const FAMILY = 'A'.repeat(22), KEY = 'k'.repeat(32), TOKEN = 't'.repeat(200);
async function setup(t, tmdb, family) {
  const source = fs.readFileSync(__dirname + '/../relay/worker.js', 'utf8');
  const worker = (await import('data:text/javascript;base64,' + Buffer.from(source + '\n//' + Math.random()).toString('base64'))).default, asked = [], real = global.fetch;
  global.fetch = async (url, o) => {
    asked.push({ url: String(url), headers: (o || {}).headers || {} });
    if (String(url).startsWith('https://firestore.googleapis.com/')) return new Response('{}', { status: family || (String(url).includes(FAMILY) ? 200 : 404) });
    if (tmdb === 'gone') throw new Error('no route'); return new Response(JSON.stringify({ results: [1] }), { status: tmdb || 200 });
  };
  t.after(() => { global.fetch = real; });
  const ask = async (path, o) => { const r = await worker.fetch(new Request('https://relay.test' + path, { method: (o || {}).method, headers: { 'X-Family': (o || {}).code ?? FAMILY } }), (o || {}).env || { TMDB_KEY: KEY }); const body = await r.text(); a.ok(!body.includes(KEY) && !body.includes(TOKEN)); return { status: r.status, body: body && JSON.parse(body), headers: r.headers }; };
  return { ask, asked };
}
test('the family can search, in Danish, without adult films', async t => {
  const { ask, asked } = await setup(t), r = await ask('/search?q=' + encodeURIComponent('Æ & ø')); a.equal(r.status, 200); a.deepEqual(r.body, { results: [1] });
  const u = new URL(asked[1].url); a.equal(u.pathname, '/3/search/multi'); a.deepEqual(Object.fromEntries(u.searchParams), { query: 'Æ & ø', language: 'da-DK', include_adult: 'false', api_key: KEY });
  a.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://emuen.github.io');
  await ask('/search?q=x'); a.equal(asked.filter(x => x.url.includes('firestore')).length, 1, 'the family is looked up once');
});
test('the English description', async t => { const { ask, asked } = await setup(t); a.equal((await ask('/english?id=tv_7')).status, 200); a.equal(new URL(asked[1].url).pathname, '/3/tv/7'); });
test('everything about one title, in one question', async t => {
  const { ask, asked } = await setup(t); a.equal((await ask('/title?id=movie_5')).status, 200);
  const u = new URL(asked[1].url); a.equal(u.pathname, '/3/movie/5');
  a.deepEqual(Object.fromEntries(u.searchParams), { language: 'da-DK', append_to_response: 'credits,videos,watch/providers,external_ids', include_video_language: 'da,en,sv,no', api_key: KEY });
});
test('the long token goes in a header', async t => { const { ask, asked } = await setup(t); await ask('/search?q=x', { env: { TMDB_KEY: ' ' + TOKEN + '\n' } }); a.equal(asked[1].headers.Authorization, 'Bearer ' + TOKEN); a.ok(!asked[1].url.includes(TOKEN)); });
test('strangers get nothing, and TMDB is not even asked', async t => {
  const { ask, asked } = await setup(t);
  for (const code of ['', 'B'.repeat(22), '../' + FAMILY, FAMILY + 'x']) a.equal((await ask('/search?q=x', { code })).status, 403);
  a.ok(!asked.some(x => x.url.includes('themoviedb')));
});
test('only the three questions the app asks', async t => {
  const { ask, asked } = await setup(t);
  for (const p of ['/', '/search', '/search?q=%20', '/search?q=' + 'x'.repeat(101), '/english?id=person_1', '/title', '/title?id=person_1', '/title?id=movie_1%3Fx', '/english?id=movie_1/../../account', '/3/account']) a.equal((await ask(p)).status, 404, p);
  a.equal((await ask('/search?q=x', { method: 'POST' })).status, 405); a.equal((await ask('/search?q=x', { method: 'OPTIONS' })).status, 204); a.equal(asked.length, 0);
});
test('trouble is said, never a key', async t => {
  a.deepEqual((await (await setup(t, 401)).ask('/search?q=x')).body, { error: 'key' }); a.equal((await (await setup(t, 429)).ask('/search?q=x')).status, 502);
  a.equal((await (await setup(t, 'gone')).ask('/search?q=x')).status, 502); a.equal((await (await setup(t, 200, 500)).ask('/search?q=x')).status, 502); a.equal((await (await setup(t)).ask('/search?q=x', { env: {} })).status, 500);
});
