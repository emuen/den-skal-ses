/* Finding films and series: The Movie Database (TMDB), free for private use, asked through our own relay
   (relay/worker.js), which holds the TMDB key. No key ever reaches the browser. */
import { spellings, mergeHits, fromTmdb, fromDetails } from './logic.js';
import { demoAbout } from './demo.js';

async function get(relay, code, path, params, signal) {
  const r = await fetch(relay + path + '?' + new URLSearchParams(params), {
    signal: signal || AbortSignal.timeout(15000),
    headers: { 'X-Family': code },
  });
  if (!r.ok) throw new Error('relay ' + r.status);
  return r.json();
}

const tmdb = (relay, code) => ({
  search: async (text, signal) =>
    mergeHits(
      text,
      (
        await Promise.all(
          spellings(text).map((q) => get(relay, code, '/search', { q: q.slice(0, 100) }, signal)),
        )
      ).map((r) => r.results.map(fromTmdb).filter(Boolean)),
    ),
  /* Many titles have no Danish description: then the English one is better than nothing. */
  async complete(t) {
    if (t.overview) return t;
    try {
      return Object.assign({}, t, {
        overview: (await get(relay, code, '/english', { id: t.id })).overview || '',
      });
    } catch (e) {
      return t;
    }
  },
  about: async (t) => fromDetails(await get(relay, code, '/title', { id: t.id })),
});

const demo = (all) => ({
  complete: async (t) => t,
  about: async (t) => fromDetails(demoAbout[t.id] || {}),
  search: async (text) =>
    all.filter((t) => (t.title + ' ' + t.original).toLowerCase().includes(text.toLowerCase())),
});

const picture = (path) => 'https://image.tmdb.org/t/p/w780' + path;
const poster = (t, size) => (t.poster ? 'https://image.tmdb.org/t/p/' + size + t.poster : '');

export { tmdb, demo, picture, poster };
