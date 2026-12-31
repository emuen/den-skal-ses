/* Finding films and series: The Movie Database (TMDB), free for private use. The key belongs to the family and is
   stored with their list, never in this repo. */
"use strict";
(function (root) {
  const L = root.Logic, API = 'https://api.themoviedb.org/3';
  async function get(key, path, params, signal) {
    const token = key.length > 40, q = new URLSearchParams(Object.assign({}, params, token ? {} : { api_key: key }));
    const r = await fetch(API + path + '?' + q, { signal, headers: token ? { Authorization: 'Bearer ' + key } : {} });
    if (r.status === 401) throw Object.assign(new Error('key'), { kind: 'key' });
    if (!r.ok) throw new Error('tmdb ' + r.status);
    return r.json();
  }
  root.Catalog = {
    tmdb: key => ({
      check: () => get(key, '/configuration', {}),
      search: async (text, signal) => (await get(key, '/search/multi', { query: text, language: 'da-DK', include_adult: 'false' }, signal)).results.map(L.fromTmdb).filter(Boolean),
      /* Many titles have no Danish description: then the English one is better than nothing. */
      async complete(t) {
        if (t.overview) return t;
        try { return Object.assign({}, t, { overview: (await get(key, '/' + t.id.replace('_', '/'), { language: 'en-US' })).overview || '' }); } catch (e) { return t; }
      }
    }),
    demo: all => ({
      check: async () => {}, complete: async t => t,
      search: async text => all.filter(t => (t.title + ' ' + t.original).toLowerCase().includes(text.toLowerCase()))
    }),
    poster: (t, size) => (t.poster ? 'https://image.tmdb.org/t/p/' + size + t.poster : '')
  };
})(window);
