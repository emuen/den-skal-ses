/* The relay: searches TMDB on the family's behalf, so the TMDB key never reaches a browser. Runs as a Cloudflare Worker
   (free plan). It only answers whoever knows a real family's code, and only the three questions the app asks. It also
   makes the page behind "Fortæl familien" and "Inviter med link": Messenger reads the card from it, and people are sent on to
   the title, or the list, in the app.
   TMDB_KEY is a secret the owner typed into Cloudflare himself. It is not published from here: see CLAUDE.md. */
const SITE = 'https://emuen.github.io';
const REAL = 'den-skal-ses',
  BETA = 'den-skal-ses-beta'; // two Firebase projects: the family's list, and the one to test in
const TMDB = 'https://api.themoviedb.org/3';
const known = new Map(); // codes checked in the last ten minutes, so typing in the search box doesn't ask each time

async function isFamily(code, project) {
  if (!/^[A-Za-z0-9]{22}$/.test(code)) return false;
  const key = project + ':' + code;
  if (known.get(key) > Date.now()) return true;
  const r = await fetch(
    'https://firestore.googleapis.com/v1/projects/' +
      project +
      '/databases/(default)/documents/families/' +
      code +
      '?mask.fieldPaths=none',
  );
  if (r.status === 404) return false;
  if (r.status !== 200) throw new Error('database ' + r.status);
  if (known.size > 100) known.clear();
  known.set(key, Date.now() + 600000);
  return true;
}
function question(url) {
  const text = (url.searchParams.get('q') || '').trim(),
    id = /^(movie|tv)_(\d{1,10})$/.exec(url.searchParams.get('id') || '');
  if (url.pathname === '/search' && text && text.length <= 100)
    return (
      '/search/multi?' +
      new URLSearchParams({ query: text, language: 'da-DK', include_adult: 'false' })
    );
  if (url.pathname === '/english' && id) return '/' + id[1] + '/' + id[2] + '?language=en-US';
  /* Everything the sheet about a title shows, in one go. */
  if (url.pathname === '/title' && id)
    return (
      '/' +
      id[1] +
      '/' +
      id[2] +
      '?' +
      new URLSearchParams({
        language: 'da-DK',
        append_to_response: 'credits,watch/providers,external_ids',
      })
    );
  return null;
}
async function tmdb(ask, env) {
  const key = (env.TMDB_KEY || '').trim();
  if (!key) return { status: 500, error: 'key' };
  const token = key.length > 40; // TMDB hands out a short key and a long token: either works
  const r = await fetch(TMDB + ask + (token ? '' : '&api_key=' + key), {
    headers: token ? { Authorization: 'Bearer ' + key } : {},
  });
  if (r.status === 401) return { status: 500, error: 'key' };
  return r.ok ? { status: 200, body: await r.json() } : { status: 502, error: 'tmdb' };
}

/* ---- the card in Messenger ---- */
/* The family's code is in the path, because some phones cut off what comes after ? or # when a link is shared. */
const SHARED = /^\/del\/(beta\/)?([A-Za-z0-9]{22})(?:\/((?:movie|tv)_\d{1,10}))?\/?$/;
/* Messenger made no card of a link straight to the app, though Meta's own tool did. So the invitation goes this way too, and its
   poster (design/share-card.js) is handed out from here. */
const SITE_CARD = /^\/(beta\/)?site-card\.jpg$/;
const safe = (text) => String(text).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
/* The same service as on the card in the app (servicesOf and streaming in logic.js, kept in step by tests/relay.js). */
function streamsOn(title) {
  const dk = ((title['watch/providers'] || {}).results || {}).DK || {};
  const services = (...lists) => {
    const names = [
      ...new Set(
        lists
          .flatMap((l) => l || [])
          .map((p) => p.provider_name)
          .filter(Boolean),
      ),
    ];
    return names.filter((n) => !names.some((other) => n !== other && n.startsWith(other + ' ')));
  };
  const places = [...new Set([...services(dk.flatrate), ...services(dk.free, dk.ads)])];
  return places.length ? ' på ' + places[0] + (places.length > 1 ? ' m.fl.' : '') : '';
}
async function siteCard([, beta]) {
  const r = await fetch(SITE + '/den-skal-ses/' + (beta || '') + 'assets/site-card.jpg').catch(
    () => null,
  );
  return r && r.ok
    ? new Response(r.body, {
        headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' },
      })
    : new Response(null, { status: 502 });
}
const tag = (property, content) =>
  content ? '<meta property="og:' + property + '" content="' + safe(content) + '">' : '';
/* What a link becomes: a card for Messenger, and a way on into the app for people. */
function linkPage({ name, headline, picture, width, height, alt }, app) {
  return (
    '<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">' +
    '<title>' +
    safe(name) +
    '</title>' +
    tag('type', 'website') +
    tag('site_name', 'Den skal ses') +
    tag('title', headline) +
    tag('description', 'Familiens fælles liste over film og serier.') +
    tag('image', picture) +
    (picture
      ? tag('image:width', width) + tag('image:height', height) + tag('image:alt', alt)
      : '') +
    '<script>location.replace(' +
    JSON.stringify(app) +
    ')</script></head>' +
    '<body style="font:18px/1.4 system-ui,sans-serif;background:#f4ead3;color:#2b2019;padding:48px 20px"><p><a style="color:inherit" href="' +
    safe(app) +
    '">Åbn ' +
    safe(name) +
    '</a></p></body></html>'
  );
}
function titleCard(title) {
  const name = title.title || title.name || 'Den skal ses';
  /* Messenger shows the picture and the title, never the description. So everything stands in the title, what matters
     most first, because a long one is cut. */
  const headline = [
    name + streamsOn(title),
    (title.genres || [])
      .map((g) => g.name)
      .filter(Boolean)
      .slice(0, 2)
      .join(', '),
  ]
    .filter(Boolean)
    .join(' · ');
  const poster = /^\/[\w.-]+$/.test(title.poster_path || '')
    ? 'https://image.tmdb.org/t/p/w500' + title.poster_path
    : '';
  return {
    name,
    headline,
    picture: poster,
    width: '500',
    height: '750',
    alt: 'Plakaten til ' + name,
  };
}
const siteLink = (picture) => ({
  name: 'Den skal ses',
  headline: 'Familien Rasmussen anbefaler film',
  picture,
  width: '1200',
  height: '630',
  alt: 'Den skal ses',
});
/* A link from beta only fits a family in the test database, and a real one only the real. */
async function shared([, beta, code, id], env, origin) {
  const page = (status, html) =>
    new Response(html, {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    });
  const app =
    SITE + '/den-skal-ses/' + (beta || '') + '#familie=' + code + (id ? '&film=' + id : '');
  let title = {};
  try {
    if (!(await isFamily(code, beta ? BETA : REAL)))
      return page(
        404,
        '<!doctype html><meta charset="utf-8"><title>Den skal ses</title><p>Linket passer ikke til nogen familie.</p>',
      );
    if (id) title = (await tmdb(question(new URL(SITE + '/title?id=' + id)), env)).body || {};
  } catch (e) {
    /* the card gets plainer, but the link still leads to the list */
  }
  const picture = origin + '/' + (beta || '') + 'site-card.jpg';
  return page(200, linkPage(id ? titleCard(title) : siteLink(picture), app));
}

export default {
  async fetch(request, env) {
    const headers = {
      'Access-Control-Allow-Origin': SITE,
      'Access-Control-Allow-Headers': 'X-Family',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    const say = (status, body) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'GET') return say(405, { error: 'method' });
    const url = new URL(request.url),
      card = SHARED.exec(url.pathname),
      picture = SITE_CARD.exec(url.pathname);
    if (card) return shared(card, env, url.origin);
    if (picture) return siteCard(picture);
    const ask = question(url);
    if (!ask) return say(404, { error: 'question' });
    try {
      const code = request.headers.get('X-Family') || '';
      if (!(await isFamily(code, REAL)) && !(await isFamily(code, BETA)))
        return say(403, { error: 'family' });
      const r = await tmdb(ask, env);
      return say(r.status, r.body || { error: r.error });
    } catch (e) {
      return say(502, { error: 'connection' });
    }
  },
};
