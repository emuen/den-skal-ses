/* The relay (relay/worker.js), with Firestore and TMDB played by the test. The key must never come back out. */
'use strict';
const test = require('node:test'),
  a = require('node:assert/strict'),
  fs = require('fs');
const FAMILY = 'A'.repeat(22),
  KEY = 'k'.repeat(32),
  TOKEN = 't'.repeat(200);
async function setup(t, tmdb, family) {
  const source = fs.readFileSync(__dirname + '/../relay/worker.js', 'utf8');
  const worker = (
      await import(
        'data:text/javascript;base64,' +
          Buffer.from(source + '\n//' + Math.random()).toString('base64')
      )
    ).default,
    asked = [],
    real = global.fetch;
  global.fetch = async (url, o) => {
    asked.push({ url: String(url), headers: (o || {}).headers || {} });
    if (String(url).startsWith('https://firestore.googleapis.com/'))
      return new Response('{}', { status: family || (String(url).includes(FAMILY) ? 200 : 404) });
    if (tmdb === 'gone') throw new Error('no route');
    return new Response(JSON.stringify({ results: [1] }), { status: tmdb || 200 });
  };
  t.after(() => {
    global.fetch = real;
  });
  const ask = async (path, o) => {
    const r = await worker.fetch(
      new Request('https://relay.test' + path, {
        method: (o || {}).method,
        headers: { 'X-Family': (o || {}).code ?? FAMILY },
      }),
      (o || {}).env || { TMDB_KEY: KEY },
    );
    const body = await r.text();
    a.ok(!body.includes(KEY) && !body.includes(TOKEN));
    return { status: r.status, body: body && JSON.parse(body), headers: r.headers };
  };
  return { ask, asked };
}
test('the family can search, in Danish, without adult films', async (t) => {
  const { ask, asked } = await setup(t),
    r = await ask('/search?q=' + encodeURIComponent('Æ & ø'));
  a.equal(r.status, 200);
  a.deepEqual(r.body, { results: [1] });
  const u = new URL(asked[1].url);
  a.equal(u.pathname, '/3/search/multi');
  a.deepEqual(Object.fromEntries(u.searchParams), {
    query: 'Æ & ø',
    language: 'da-DK',
    include_adult: 'false',
    api_key: KEY,
  });
  a.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://emuen.github.io');
  await ask('/search?q=x');
  a.equal(
    asked.filter((x) => x.url.includes('firestore')).length,
    1,
    'the family is looked up once',
  );
});
test('the English description', async (t) => {
  const { ask, asked } = await setup(t);
  a.equal((await ask('/english?id=tv_7')).status, 200);
  a.equal(new URL(asked[1].url).pathname, '/3/tv/7');
});
test('everything about one title, in one question', async (t) => {
  const { ask, asked } = await setup(t);
  a.equal((await ask('/title?id=movie_5')).status, 200);
  const u = new URL(asked[1].url);
  a.equal(u.pathname, '/3/movie/5');
  a.deepEqual(Object.fromEntries(u.searchParams), {
    language: 'da-DK',
    append_to_response: 'credits,watch/providers,external_ids',
    api_key: KEY,
  });
});
test('the long token goes in a header', async (t) => {
  const { ask, asked } = await setup(t);
  await ask('/search?q=x', { env: { TMDB_KEY: ' ' + TOKEN + '\n' } });
  a.equal(asked[1].headers.Authorization, 'Bearer ' + TOKEN);
  a.ok(!asked[1].url.includes(TOKEN));
});
test('strangers get nothing, and TMDB is not even asked', async (t) => {
  const { ask, asked } = await setup(t);
  for (const code of ['', 'B'.repeat(22), '../' + FAMILY, FAMILY + 'x'])
    a.equal((await ask('/search?q=x', { code })).status, 403);
  a.ok(!asked.some((x) => x.url.includes('themoviedb')));
});
test('only the three questions the app asks', async (t) => {
  const { ask, asked } = await setup(t);
  for (const p of [
    '/',
    '/search',
    '/search?q=%20',
    '/search?q=' + 'x'.repeat(101),
    '/english?id=person_1',
    '/title',
    '/title?id=person_1',
    '/title?id=movie_1%3Fx',
    '/english?id=movie_1/../../account',
    '/3/account',
  ])
    a.equal((await ask(p)).status, 404, p);
  a.equal((await ask('/search?q=x', { method: 'POST' })).status, 405);
  a.equal((await ask('/search?q=x', { method: 'OPTIONS' })).status, 204);
  a.equal(asked.length, 0);
});
test('trouble is said, never a key', async (t) => {
  a.deepEqual((await (await setup(t, 401)).ask('/search?q=x')).body, { error: 'key' });
  a.equal((await (await setup(t, 429)).ask('/search?q=x')).status, 502);
  a.equal((await (await setup(t, 'gone')).ask('/search?q=x')).status, 502);
  a.equal((await (await setup(t, 200, 500)).ask('/search?q=x')).status, 502);
  a.equal((await (await setup(t)).ask('/search?q=x', { env: {} })).status, 500);
});

/* "Fortæl familien": the page Messenger makes a card of */
const L = require('../logic.js');
async function card(t, title, path, family, env) {
  const { asked } = await setup(t, 200, family),
    mine = global.fetch,
    source = fs.readFileSync(__dirname + '/../relay/worker.js', 'utf8');
  global.fetch = async (url, o) => {
    const r = await mine(url, o);
    return String(url).includes('themoviedb') && title
      ? new Response(JSON.stringify(title))
      : title === null && String(url).includes('themoviedb')
        ? new Response('{}', { status: 500 })
        : r;
  };
  const worker = (
    await import(
      'data:text/javascript;base64,' +
        Buffer.from(source + '\n//' + Math.random()).toString('base64')
    )
  ).default;
  const r = await worker.fetch(new Request('https://relay.test' + path), env || { TMDB_KEY: KEY }),
    html = await r.text();
  a.ok(!html.includes(KEY));
  const og = Object.fromEntries(
    [...html.matchAll(/<meta property="og:([\w:]+)" content="([^"]*)">/g)].map((m) => [m[1], m[2]]),
  );
  return {
    status: r.status,
    html,
    og,
    asked,
    to: (/location\.replace\("([^"]*)"\)/.exec(html) || [])[1],
  };
}
const at = (...names) => names.map((provider_name) => ({ provider_name })),
  DK = (x) => ({ 'watch/providers': { results: { DK: x, US: { flatrate: at('Hulu') } } } });
const genres = (...names) => names.map((name) => ({ name }));
test('the card: poster, title, genres and where it streams', async (t) => {
  const c = await card(
    t,
    {
      title: 'Klaus',
      poster_path: '/k.jpg',
      genres: genres('Animation', 'Familie', 'Komedie', 'Eventyr'),
      ...DK({ flatrate: at('Netflix') }),
    },
    '/del/beta/' + FAMILY + '/movie_5',
  );
  a.equal(c.status, 200);
  a.equal(
    c.og.title,
    'Klaus på Netflix · Animation, Familie',
    'all in the title: Messenger shows nothing else',
  );
  a.equal(c.og.image, 'https://image.tmdb.org/t/p/w500/k.jpg');
  a.equal(c.to, 'https://emuen.github.io/den-skal-ses/beta/#familie=' + FAMILY + '&film=movie_5');
  a.equal(new URL(c.asked[1].url).pathname, '/3/movie/5');
});
test('a series in production, and a title without poster or services', async (t) => {
  const c = await card(t, { name: 'Matador', genres: genres('Drama') }, '/del/' + FAMILY + '/tv_3');
  a.equal(c.og.title, 'Matador · Drama');
  a.equal(c.og.image, undefined);
  a.equal(c.to, 'https://emuen.github.io/den-skal-ses/#familie=' + FAMILY + '&film=tv_3');
});
test('the card names the same service as the app', async (t) => {
  for (const dk of [
    { flatrate: at('Viaplay', 'Netflix', 'Netflix Standard with Ads') },
    { flatrate: at('Netflix Standard with Ads', 'Netflix') },
    { free: at('DRTV'), ads: at('DRTV') },
    { flatrate: at('DRTV'), free: at('DRTV') },
    { rent: at('Apple TV') },
    {},
  ]) {
    const title = { title: 'X', ...DK(dk) },
      places = L.streaming(L.fromDetails(title).where);
    const c = await card(t, title, '/del/' + FAMILY + '/movie_1');
    a.equal(
      c.og.title,
      'X' + (places.length ? ' på ' + places[0] + (places.length > 1 ? ' m.fl.' : '') : ''),
    );
  }
});
test('text from outside can not become markup on the card', async (t) => {
  const c = await card(
    t,
    { title: '"><script>alert(1)</script>', genres: genres('<b>'), poster_path: '/"x' },
    '/del/' + FAMILY + '/movie_1',
  );
  a.equal(c.html.match(/<script>/g).length, 1);
  a.ok(!c.html.includes('<b>'));
  a.equal(c.og.image, undefined);
});
test('strangers get no card, and TMDB is not asked', async (t) => {
  const c = await card(t, { title: 'Klaus' }, '/del/' + 'B'.repeat(22) + '/movie_1');
  a.equal(c.status, 404);
  a.ok(!c.to && !c.html.includes('Klaus'));
  a.ok(!c.asked.some((x) => x.url.includes('themoviedb')));
  for (const p of [
    '/del/',
    '/del/beta',
    '/del/' + FAMILY + '/person_1',
    '/del/other/' + FAMILY + '/movie_1',
  ])
    a.equal((await card(t, {}, p)).status, 404, p);
});
test('the link still leads to the list when TMDB, the key or the database is in trouble', async (t) => {
  for (const c of [
    await card(t, null, '/del/' + FAMILY + '/movie_1'),
    await card(t, {}, '/del/' + FAMILY + '/movie_1', 500),
    await card(t, {}, '/del/' + FAMILY + '/movie_1', 0, {}),
  ]) {
    a.equal(c.status, 200);
    a.equal(c.og.title, 'Den skal ses');
    a.match(c.to, /film=movie_1$/);
  }
});
test('the invitation: the card of the site itself, for the family only', async (t) => {
  const c = await card(t, {}, '/del/beta/' + FAMILY);
  a.equal(c.status, 200);
  a.equal(c.og.image, 'https://relay.test/beta/site-card.jpg');
  a.match(c.og.title, /anbefaler film$/);
  a.equal(c.to, 'https://emuen.github.io/den-skal-ses/beta/#familie=' + FAMILY);
  a.ok(!c.asked.some((x) => x.url.includes('themoviedb')));
  a.equal(
    (await card(t, {}, '/del/' + FAMILY)).to,
    'https://emuen.github.io/den-skal-ses/#familie=' + FAMILY,
  );
  a.equal((await card(t, {}, '/del/' + 'B'.repeat(22))).status, 404);
});
test('the poster of the site is handed out from here, and nothing else is', async (t) => {
  const c = await card(t, {}, '/beta/site-card.jpg');
  a.equal(c.status, 200);
  a.equal(c.asked[0].url, 'https://emuen.github.io/den-skal-ses/beta/assets/site-card.jpg');
  for (const p of ['/other.jpg', '/beta/../site-card.jpgx', '/x/site-card.jpg'])
    a.equal((await card(t, {}, p)).status, 404, p);
});
test('beta and the real list are kept apart', async (t) => {
  const source = fs.readFileSync(__dirname + '/../relay/worker.js', 'utf8'),
    real = global.fetch;
  t.after(() => {
    global.fetch = real;
  });
  const worker = (
    await import(
      'data:text/javascript;base64,' +
        Buffer.from(source + '\n//' + Math.random()).toString('base64')
    )
  ).default;
  const TEST = 'T'.repeat(22),
    exists = [
      '/den-skal-ses/databases/(default)/documents/families/' + FAMILY,
      '/den-skal-ses-beta/databases/(default)/documents/families/' + TEST,
    ];
  global.fetch = async (url) =>
    String(url).includes('firestore')
      ? new Response('{}', { status: exists.some((x) => String(url).includes(x)) ? 200 : 404 })
      : new Response('{"results":[]}');
  const status = async (path, code) =>
    (
      await worker.fetch(
        new Request('https://relay.test' + path, { headers: code ? { 'X-Family': code } : {} }),
        { TMDB_KEY: KEY },
      )
    ).status;
  a.deepEqual(
    [
      await status('/del/' + FAMILY),
      await status('/del/beta/' + TEST),
      await status('/del/beta/' + FAMILY),
      await status('/del/' + TEST),
    ],
    [200, 200, 404, 404],
  );
  a.deepEqual(
    [
      await status('/search?q=x', FAMILY),
      await status('/search?q=x', TEST),
      await status('/search?q=x', 'B'.repeat(22)),
    ],
    [200, 200, 403],
  );
});
