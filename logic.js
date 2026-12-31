/* The rules of the list, without screen or network, so they can be tested on their own. */
"use strict";
(function (root) {
  const LIKE = 1, DISLIKE = -1;

  const random = n => {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', out = [];
    while (out.length < n) crypto.getRandomValues(new Uint8Array(n)).forEach(b => { if (b < 224 && out.length < n) out.push(abc[b % 56]); });
    return out.join('');
  };
  const newCode = () => random(22), newPerson = () => 'p' + random(10);
  const codeFrom = hash => (/[#&]familie=([A-Za-z0-9]{22})(?=&|$)/.exec(hash || '') || [])[1] || '';

  /* Tapping the thumb you already gave takes it back. */
  const nextVote = (now, tapped) => (now === tapped ? 0 : tapped);
  const withVote = (title, person, vote) => {
    const votes = Object.assign({}, title.votes);
    if (vote) votes[person] = vote; else delete votes[person];
    return Object.assign({}, title, { votes });
  };
  const count = (title, vote) => Object.values(title.votes || {}).filter(v => v === vote).length;
  const score = title => count(title, LIKE) - count(title, DISLIKE);

  function arrange(titles, type, sort) {
    const newest = (a, b) => b.at - a.at;
    return titles.filter(t => !type || t.type === type)
      .sort(sort === 'best' ? (a, b) => score(b) - score(a) || count(b, LIKE) - count(a, LIKE) || newest(a, b) : newest);
  }
  /* "Mor, Far og Emma", you first. */
  function names(title, vote, members, me) {
    const who = Object.keys(title.votes || {}).filter(p => title.votes[p] === vote)
      .map(p => (p === me ? 'dig' : (members[p] && members[p].name) || 'en i familien'))
      .sort((a, b) => (b === 'dig') - (a === 'dig') || a.localeCompare(b, 'da'));
    return who.length < 2 ? who.join('') : who.slice(0, -1).join(', ') + ' og ' + who.at(-1);
  }

  /* JustWatch has no open address book, so we link to its Danish search. It knows original titles best, except those
     in other alphabets. */
  const latin = s => /\p{L}|\d/u.test(s) && !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(s);
  const justwatch = t => 'https://www.justwatch.com/dk/search?q=' + encodeURIComponent(t.original && latin(t.original) ? t.original : t.title);

  /* A search hit from TMDB as a title on our list; null for people and other hits. */
  function fromTmdb(r) {
    if (r.media_type !== 'movie' && r.media_type !== 'tv') return null;
    const title = r.title || r.name || ''; if (!title) return null;
    return {
      id: r.media_type + '_' + r.id, type: r.media_type, title, original: r.original_title || r.original_name || '',
      year: (r.release_date || r.first_air_date || '').slice(0, 4), overview: r.overview || '', poster: r.poster_path || ''
    };
  }

  /* TMDB guesses at half-typed words, but not when they hold æ, ø, å or an accent: "Kærl" finds nothing, "Kaerl" finds
     Kærlighed. So such a search is asked both ways, and the hits that really have what was typed come first. */
  const typed = text => text.normalize('NFC').trim().replace(/\s+/g, ' ');   // some keyboards send å as a + ring
  const PLAIN = { æ: 'ae', Æ: 'Ae', ø: 'o', Ø: 'O', œ: 'oe', Œ: 'Oe', ß: 'ss' };
  const plainLetters = text => text.replace(/[æÆøØœŒß]/g, c => PLAIN[c]).normalize('NFD').replace(/\p{M}/gu, '');
  const spellings = text => [...new Set([typed(text), plainLetters(typed(text))])];
  function mergeHits(text, lists) {
    const words = s => s.normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), want = words(text);
    const fits = t => { const have = words(t.title + ' ' + t.original); return want.every(w => have.some(x => x.startsWith(w))); };
    const all = [...new Map(lists.flat().map(t => [t.id, t])).values()];
    return lists.length < 2 ? all : [...all.filter(fits), ...all.filter(t => !fits(t))];
  }

  /* Firestore's way of writing values, both directions. */
  function encode(v) {
    if (typeof v === 'string') return { stringValue: v };
    if (typeof v === 'number') return { integerValue: String(v) };
    return { mapValue: { fields: fields(v) } };
  }
  const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, encode(v)]));
  const plain = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, decode(v)]));
  function decode(v) {
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    return plain((v.mapValue || {}).fields);
  }

  const api = { LIKE, DISLIKE, newCode, newPerson, codeFrom, nextVote, withVote, count, score, arrange, names, justwatch, fromTmdb, spellings, mergeHits, fields, plain };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
