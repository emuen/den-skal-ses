/* The rules of the list (logic.js). Fast: also used by the sabotage drill. */
"use strict";
const test = require('node:test'), a = require('node:assert/strict');
const L = require('../logic.js');
const M = { p1: { name: 'Mor' }, p2: { name: 'Far' }, p3: { name: 'Ida' }, p4: { name: 'Åse' } };
const T = (id, at, votes, type) => ({ id, at, votes, type: type || 'movie' });

test('a family code is 22 plain characters, and never the same twice', () => {
  const codes = new Set(Array.from({ length: 500 }, L.newCode));
  a.equal(codes.size, 500); codes.forEach(c => a.match(c, /^[A-HJ-NP-Za-km-z2-9]{22}$/));
  a.match(L.newPerson(), /^p[A-Za-z0-9]{10}$/);
});
test('the code is read from the link, and only a whole one', () => {
  const c = L.newCode();
  a.equal(L.codeFrom('#familie=' + c), c); a.equal(L.codeFrom('#x=1&familie=' + c + '&y=2'), c);
  a.equal(L.codeFrom('#familie=' + c.slice(1)), ''); a.equal(L.codeFrom('#familie=' + c + 'x'), ''); a.equal(L.codeFrom(''), ''); a.equal(L.codeFrom(undefined), '');
});
test('a tap votes, the other thumb changes it, the same thumb takes it back', () => {
  a.equal(L.nextVote(0, 1), 1); a.equal(L.nextVote(1, -1), -1); a.equal(L.nextVote(1, 1), 0); a.equal(L.nextVote(-1, -1), 0); a.equal(L.nextVote(2, 1), 1, 'an opinion replaces "vil se den"'); a.equal(L.nextVote(2, 2), 0);
});
test('a vote touches only your own', () => {
  const t = T('movie_1', 1, { p1: 1, p2: -1 });
  a.deepEqual(L.withVote(t, 'p3', 1).votes, { p1: 1, p2: -1, p3: 1 }); a.deepEqual(L.withVote(t, 'p1', 0).votes, { p2: -1 });
  a.deepEqual(t.votes, { p1: 1, p2: -1 }); a.deepEqual(L.withVote({ id: 'x' }, 'p1', -1), { id: 'x', votes: { p1: -1 } });
});
test('counting', () => {
  const t = T('movie_1', 1, { p1: 1, p2: 1, p3: -1 });
  a.equal(L.count(t, 1), 2); a.equal(L.count(t, -1), 1); a.equal(L.score(t), 1); a.equal(L.count({}, 1), 0);
});
test('order and filter', () => {
  const ids = (...x) => L.arrange(...x).map(t => t.id);
  const all = [T('a', 1, { p1: 1, p2: 1 }), T('b', 3, { p1: -1 }), T('c', 2, { p1: 1 }, 'tv'), T('d', 4, { p1: 1, p2: 1, p3: -1 })];
  a.deepEqual(ids(all, '', 'new'), ['d', 'b', 'c', 'a']); a.deepEqual(ids(all, 'tv', 'new'), ['c']);
  a.deepEqual(ids(all, '', 'best'), ['a', 'd', 'c', 'b']);
  a.deepEqual(ids([T('a', 1, { p1: 1 }), T('b', 2, { p1: 1 })], '', 'best'), ['b', 'a']); a.deepEqual(all.map(t => t.id), ['a', 'b', 'c', 'd']);
});
const V = (votes, by, me, members) => L.verdict({ id: 'x', by, votes }, members || M, me);
test('one recommendation is said at full strength, whoever else has answered or not', () => {
  a.deepEqual(V({ p2: 1 }, 'p2', 'p1'), { split: false, text: 'Far anbefaler den', detail: '' });
  a.equal(V({ p2: 1 }, 'p2', 'p2').text, 'Du anbefaler den'); a.equal(V({ p2: 1, p1: 2, p3: 2 }, 'p2', 'p4').text, 'Far anbefaler den', 'interest never changes the verdict');
  a.equal(V({ p2: 1, p1: 1 }, 'p2', 'p3').text, 'Far og Mor anbefaler den'); a.equal(V({ p2: 1, p1: 1, p4: 1 }, 'p2', 'p1').text, 'Du, Far og Åse anbefaler den');
});
test('everybody, many, and two in a family of two', () => {
  a.equal(V({ p1: 1, p2: 1, p3: 1, p4: 1 }, 'p1', 'p1').text, 'Alle anbefaler den');
  const big = Object.assign({ p5: { name: 'Bo' } }, M); a.equal(V({ p1: 1, p2: 1, p3: 1, p4: 1 }, 'p1', '', big).text, '4 anbefaler den');
  a.equal(V({ p1: 1, p2: 1 }, 'p1', 'p1', { p1: M.p1, p2: M.p2 }).text, 'Du og Far anbefaler den');
});
test('split only when somebody has seen it and disagrees', () => {
  a.deepEqual(V({ p1: 1, p3: -1, p2: 2 }, 'p1', 'p3'), { split: true, text: 'Delte meninger', detail: 'Mor anbefaler den. Ikke noget for dig.' });
  a.equal(V({ p1: 1, p3: -1, gone: -1 }, 'p1', 'p1').detail, 'Du anbefaler den. Ikke noget for en i familien og Ida.');
});
test('whoever put it on the list always stands by it, also on lists from before', () => {
  a.equal(V({ p1: -1 }, 'p1', 'p2').text, 'Mor anbefaler den'); a.equal(V(undefined, 'p1', 'p2').text, 'Mor anbefaler den'); a.equal(L.count({ by: 'p1', votes: {} }, 1), 1);
});
test('who wants to see it', () => {
  const I = (votes, me) => L.interest({ by: 'p1', votes }, M, me);
  a.equal(I({ p1: 1 }, 'p1'), ''); a.equal(I({ p1: 1, p2: 2 }, 'p1'), 'Far vil se den!'); a.equal(I({ p2: 2, p4: 2, p3: 2 }, 'p4'), 'Du, Far og Ida vil se den!');
  a.equal(L.interest({ by: 'p1', votes: { gone: 2 } }, M, 'p1'), 'En i familien vil se den!');
});
test('the one who recommended is told once, about their own titles only', () => {
  const list = [{ id: 'a', title: 'Klaus', by: 'p2', votes: { p2: 1, p3: 2, p1: 2, p4: 1 } }, { id: 'b', title: 'Druk', by: 'p1', votes: { p3: 2 } }, { id: 'c', title: 'Dune', by: 'p2', votes: {} }];
  a.deepEqual(L.news(list, M, 'p2', []), [{ keys: ['a:p3', 'a:p1'], text: 'Ida og Mor vil se Klaus, som du anbefalede.' }]);
  a.deepEqual(L.news(list, M, 'p2', ['a:p1']).map(n => n.text), ['Ida vil se Klaus, som du anbefalede.']); a.deepEqual(L.news(list, M, 'p2', ['a:p1', 'a:p3']), []);
});
test('JustWatch: Danish search on the original title, or the Danish one if the original is in another alphabet', () => {
  const q = (title, original) => decodeURIComponent(L.justwatch({ title, original }).replace('https://www.justwatch.com/dk/search?q=', ''));
  a.equal(q('Alene hjemme', 'Home Alone'), 'Home Alone'); a.equal(q('Parasit', '기생충'), 'Parasit'); a.equal(q('Druk', ''), 'Druk');
  a.equal(q('Amélie', 'Le Fabuleux Destin d’Amélie Poulain'), 'Le Fabuleux Destin d’Amélie Poulain'); a.equal(q('1917', '1917'), '1917');
  a.equal(q('Leviathan', 'Левиафан 2'), 'Leviathan'); a.ok(L.justwatch({ title: 'Tom & Jerry', original: '' }).endsWith('Tom%20%26%20Jerry'));
});
test('search hits', () => {
  a.deepEqual(L.fromTmdb({ media_type: 'movie', id: 5, title: 'Druk', original_title: 'Druk', release_date: '2020-09-24', overview: 'Om', poster_path: '/a.jpg' }),
    { id: 'movie_5', type: 'movie', title: 'Druk', original: 'Druk', year: '2020', overview: 'Om', poster: '/a.jpg' });
  a.deepEqual(L.fromTmdb({ media_type: 'tv', id: 6, name: 'Borgen', original_name: 'Borgen', first_air_date: null }), { id: 'tv_6', type: 'tv', title: 'Borgen', original: 'Borgen', year: '', overview: '', poster: '' });
  a.equal(L.fromTmdb({ media_type: 'person', id: 1, name: 'Mads' }), null); a.equal(L.fromTmdb({ media_type: 'movie', id: 1 }), null);
});
test('everything about a film, cut down to what is shown', () => {
  const video = (key, iso_639_1, more) => Object.assign({ site: 'YouTube', type: 'Trailer', key, iso_639_1, official: true }, more), on = (...x) => x.map(provider_name => ({ provider_name }));
  const d = L.fromDetails({ overview: 'Om', backdrop_path: '/b.jpg', runtime: 117, genres: [{ name: 'Drama' }], imdb_id: 'tt10288566',
    videos: { results: [video('svensk1', 'sv'), video('engelsk1', 'en', { official: false }), video('engelsk2', 'en'), video('dansk1', 'da', { type: 'Teaser' }), video('dansk2', 'da', { site: 'Vimeo' })] },
    credits: { crew: [{ name: 'Thomas', job: 'Director' }, { name: 'Tobias', job: 'Writer' }], cast: Array.from({ length: 9 }, (_, i) => ({ name: 'N' + i, character: i ? 'R' + i : '' })) },
    'watch/providers': { results: { US: { flatrate: on('Hulu') }, DK: { flatrate: on('Viaplay', 'Netflix', 'Netflix Standard with Ads'), rent: on('Apple TV'), free: on('DRTV'), ads: on('DRTV') } } } });
  a.equal(d.trailer, 'engelsk2'); a.equal(d.length, '1 t. 57 min.'); a.deepEqual(d.directors, ['Thomas']); a.equal(d.cast.length, 5); a.deepEqual(d.cast[1], { name: 'N1', role: 'R1' });
  a.deepEqual(d.where, [['Streaming', ['Viaplay', 'Netflix']], ['Gratis', ['DRTV']], ['Leje', ['Apple TV']]], 'Denmark only, and the same service once');
  a.equal(d.imdb, 'https://www.imdb.com/title/tt10288566/');
});
test('everything about a series, and about a title TMDB knows nothing of', () => {
  const d = L.fromDetails({ number_of_seasons: 1, number_of_episodes: 8, status: 'Ended', created_by: [{ name: 'Adam' }], external_ids: { imdb_id: 'tt1526318' } });
  a.equal(d.length, '1 sæson · 8 afsnit · Afsluttet'); a.deepEqual(d.creators, ['Adam']); a.match(d.imdb, /tt1526318/);
  a.equal(L.fromDetails({ runtime: 60, status: 'Released' }).length, '1 t.'); a.equal(L.fromDetails({ imdb_id: 'javascript:1' }).imdb, '');
  a.equal(L.fromDetails({ videos: { results: [{ site: 'YouTube', type: 'Trailer', key: '"><b>' }] } }).trailer, '');
  a.deepEqual(L.fromDetails({}), { overview: '', picture: '', genres: [], length: '', trailer: '', directors: [], creators: [], cast: [], where: [], imdb: '' });
});
test('half-typed Danish words are asked both ways', () => {
  a.deepEqual(L.spellings('Kærl'), ['Kærl', 'Kaerl']); a.deepEqual(L.spellings('ÆØÅ æøå'), ['ÆØÅ æøå', 'AeOA aeoa']); a.deepEqual(L.spellings('Amélie'), ['Amélie', 'Amelie']);
  a.deepEqual(L.spellings('  Klovn   the '), ['Klovn the'], 'plain letters: one search'); a.deepEqual(L.spellings('Så'.normalize('NFD')), ['Så', 'Sa'], 'å as a + ring');
  a.deepEqual(L.spellings('Straße œuvre Œ'), ['Straße œuvre Œ', 'Strasse oeuvre Oe']);
});
test('hits that have what was typed come first, each once', () => {
  const H = (id, title, original) => ({ id, title, original: original || title }), ids = x => x.map(t => t.id);
  const kron = H(1, 'Kron'), kr = H(2, 'Krøniken'), of = H(3, 'The Chronicle', 'Krønike'), mid = H(4, 'Ukrøn');
  a.deepEqual(ids(L.mergeHits('krøn', [[kron], [mid, kron, kr, of]])), [2, 3, 1, 4]);
  a.deepEqual(ids(L.mergeHits('Mænd og h', [[], [H(5, 'Mænd & høns'), H(6, 'Mænd og høns')]])), [6, 5]);
  a.deepEqual(ids(L.mergeHits('Kron', [[kr, kron]])), [2, 1], 'an ordinary search keeps the order it came in'); a.deepEqual(L.mergeHits('æ', [[], []]), []);
});
test('stored and read back unchanged', () => {
  const v = { title: 'Æ "ø" å', at: 1798727600000, votes: { p1: 1, p2: -1 }, none: {}, empty: '' };
  a.deepEqual(L.plain(L.fields(v)), v); a.deepEqual(L.plain({ votes: { mapValue: {} } }), { votes: {} }); a.deepEqual(L.plain(undefined), {});
  a.deepEqual(L.fields({ a: 'x', n: -1, m: { k: 2 } }), { a: { stringValue: 'x' }, n: { integerValue: '-1' }, m: { mapValue: { fields: { k: { integerValue: '2' } } } } });
});
