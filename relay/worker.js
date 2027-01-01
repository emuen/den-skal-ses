/* The relay: searches TMDB on the family's behalf, so the TMDB key never reaches a browser. Runs as a Cloudflare Worker
   (free plan). It only answers whoever knows a real family's code, and only the three questions the app asks.
   TMDB_KEY is a secret the owner typed into Cloudflare himself. It is not published from here: see CLAUDE.md. */
const SITE = 'https://emuen.github.io';
const FAMILY = 'https://firestore.googleapis.com/v1/projects/den-skal-ses/databases/(default)/documents/families/';
const TMDB = 'https://api.themoviedb.org/3';
const known = new Map();   // codes checked in the last ten minutes, so typing in the search box doesn't ask each time

async function isFamily(code) {
  if (!/^[A-Za-z0-9]{22}$/.test(code)) return false;
  if (known.get(code) > Date.now()) return true;
  const r = await fetch(FAMILY + code + '?mask.fieldPaths=none');
  if (r.status !== 200) { if (r.status === 404) return false; throw new Error('database ' + r.status); }
  if (known.size > 100) known.clear();
  known.set(code, Date.now() + 600000); return true;
}
function question(url) {
  const text = (url.searchParams.get('q') || '').trim(), id = /^(movie|tv)_(\d{1,10})$/.exec(url.searchParams.get('id') || '');
  if (url.pathname === '/search' && text && text.length <= 100) return '/search/multi?' + new URLSearchParams({ query: text, language: 'da-DK', include_adult: 'false' });
  if (url.pathname === '/english' && id) return '/' + id[1] + '/' + id[2] + '?language=en-US';
  /* Everything the sheet about a title shows, in one go. Trailers in Danish are rare, so the languages we understand are asked for. */
  if (url.pathname === '/title' && id) return '/' + id[1] + '/' + id[2] + '?' + new URLSearchParams({ language: 'da-DK', append_to_response: 'credits,videos,watch/providers,external_ids', include_video_language: 'da,en,sv,no' });
  return null;
}
export default {
  async fetch(request, env) {
    const headers = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'X-Family', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store', Vary: 'Origin' };
    const say = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'GET') return say(405, { error: 'method' });
    const ask = question(new URL(request.url)); if (!ask) return say(404, { error: 'question' });
    try {
      if (!await isFamily(request.headers.get('X-Family') || '')) return say(403, { error: 'family' });
      const key = (env.TMDB_KEY || '').trim(); if (!key) return say(500, { error: 'key' });
      const token = key.length > 40;   // TMDB hands out a short key and a long token: either works
      const r = await fetch(TMDB + ask + (token ? '' : '&api_key=' + key), { headers: token ? { Authorization: 'Bearer ' + key } : {} });
      if (r.status === 401) return say(500, { error: 'key' });
      if (!r.ok) return say(502, { error: 'tmdb' });
      return say(200, await r.json());
    } catch (e) { return say(502, { error: 'connection' }); }
  }
};
