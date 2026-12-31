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
  a.equal(L.nextVote(0, 1), 1); a.equal(L.nextVote(1, -1), -1); a.equal(L.nextVote(1, 1), 0); a.equal(L.nextVote(-1, -1), 0);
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
test('names, you first', () => {
  const t = T('x', 1, { p4: 1, p1: 1, p3: 1, p2: -1, gone: -1 });
  a.equal(L.names(t, 1, M, 'p3'), 'dig, Mor og Åse'); a.equal(L.names(t, 1, M, 'p1'), 'dig, Ida og Åse');
  a.equal(L.names(t, -1, M, 'p1'), 'en i familien og Far'); a.equal(L.names(T('x', 1, { p1: 1 }), 1, M, ''), 'Mor'); a.equal(L.names({}, 1, M, 'p1'), '');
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
test('stored and read back unchanged', () => {
  const v = { title: 'Æ "ø" å', at: 1798727600000, votes: { p1: 1, p2: -1 }, none: {}, empty: '' };
  a.deepEqual(L.plain(L.fields(v)), v); a.deepEqual(L.plain({ votes: { mapValue: {} } }), { votes: {} }); a.deepEqual(L.plain(undefined), {});
  a.deepEqual(L.fields({ a: 'x', n: -1, m: { k: 2 } }), { a: { stringValue: 'x' }, n: { integerValue: '-1' }, m: { mapValue: { fields: { k: { integerValue: '2' } } } } });
});
