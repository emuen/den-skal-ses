/* The rules of the list, without screen or network, so they can be tested on their own. */
"use strict";
(function (root) {
  /* What one person can have said about a title. Stars are stored as 11 to 15, so they can't be mistaken for the others.
     Anything else stored is no answer. */
  const RECOMMENDS = 1, WANT = 2, STARS = 10;
  const starred = stars => STARS + stars;
  const starsOf = vote => (vote > STARS ? vote - STARS : 0);

  const random = n => {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', out = [];
    while (out.length < n) crypto.getRandomValues(new Uint8Array(n)).forEach(b => { if (b < 224 && out.length < n) out.push(abc[b % 56]); });
    return out.join('');
  };
  const newCode = () => random(22), newPerson = () => 'p' + random(10);
  const codeFrom = hash => (/[#&]familie=([A-Za-z0-9]{22})(?=&|$)/.exec(hash || '') || [])[1] || '';

  /* One answer per person: "vil se den" goes away by itself when you have seen it and give it stars. Tapping the
     answer you already gave takes it back. Whoever put the title on the list then still recommends it, only without stars. */
  const nextVote = (now, tapped, own) => (now !== tapped ? tapped : own ? RECOMMENDS : 0);
  const withVote = (title, person, vote) => {
    const votes = Object.assign({}, title.votes);
    if (vote) votes[person] = vote; else delete votes[person];
    return Object.assign({}, title, { votes });
  };
  /* How much the family likes it. Three stars count neither for nor against; a recommendation without stars is worth four. */
  const worth = vote => (starsOf(vote) ? starsOf(vote) - 3 : vote === RECOMMENDS ? 1 : 0);
  const score = title => Object.values(votesOf(title)).reduce((sum, vote) => sum + worth(vote), 0);

  function arrange(titles, type, sort) {
    const newest = (a, b) => b.at - a.at;
    return titles.filter(t => !type || t.type === type)
      .sort(sort === 'best' ? (a, b) => score(b) - score(a) || newest(a, b) : newest);
  }
  /* Whoever put a title on the list recommends it, with or without stars: they can't say anything less, only remove the title. */
  function votesOf(title) {
    const votes = Object.assign({}, title.votes);
    if (title.by && !starsOf(votes[title.by])) votes[title.by] = RECOMMENDS;
    return votes;
  }
  const list = who => (who.length < 2 ? who.join('') : who.slice(0, -1).join(', ') + ' og ' + who.at(-1));
  /* The people who have said something, you first, then by name. */
  function voters(title, members, me, said) {
    const votes = votesOf(title);
    return Object.keys(votes).filter(p => said(votes[p], p))
      .sort((a, b) => (b === me) - (a === me) || nameOf(members, a).localeCompare(nameOf(members, b), 'da'))
      .map(p => ({ name: p === me ? 'du' : nameOf(members, p), vote: votes[p] }));
  }
  const people = (title, vote, members, me) => voters(title, members, me, v => v === vote).map(p => p.name);
  const nameOf = (members, p) => (members[p] && members[p].name) || 'en i familien';
  const capital = text => text.charAt(0).toUpperCase() + text.slice(1);

  /* What the family thinks. One recommendation is enough for full strength; the colour changes only when somebody has seen it
     and didn't like it (one or two stars). "Vil se den" never touches the verdict. Stars are always shown with who gave them. */
  function verdict(title, members, me) {
    const yes = voters(title, members, me, (vote, p) => vote === RECOMMENDS || p === title.by).map(p => p.name);
    const line = (yes.length > 3 ? yes.length : capital(list(yes))) + ' anbefaler den';
    const ratings = voters(title, members, me, vote => starsOf(vote)).map(p => ({ name: capital(p.name), stars: starsOf(p.vote) }));
    const split = ratings.some(r => r.stars < 3);
    return { split, text: split ? 'Delte meninger' : line, detail: split ? line + '.' : '', ratings };
  }
  const interest = (title, members, me) => { const who = people(title, WANT, members, me); return who.length ? capital(list(who)) + ' vil se den!' : ''; };

  /* The answer to the one who recommended: who wants to see it, that you haven't been told about yet. */
  function news(titles, members, me, told) {
    return titles.filter(t => t.by === me).map(t => {
      const votes = votesOf(t), fresh = Object.keys(votes).filter(p => votes[p] === WANT && !told.includes(t.id + ':' + p));
      return { keys: fresh.map(p => t.id + ':' + p), text: capital(list(fresh.map(p => nameOf(members, p)).sort((a, b) => a.localeCompare(b, 'da')))) + ' vil se ' + t.title + ', som du anbefalede.' };
    }).filter(n => n.keys.length);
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

  /* "Netflix" and "Netflix Standard with Ads" are the same place to a family, so only the first is said. */
  function servicesOf(...lists) {
    const names = [...new Set(lists.flatMap(l => l || []).map(p => p.provider_name).filter(Boolean))];
    return names.filter(n => !names.some(other => n !== other && n.startsWith(other + ' ')));
  }
  const counted = (n, one, many) => (n ? n + ' ' + (n === 1 ? one : many) : '');
  function lengthOf(minutes) {
    const hours = Math.floor(minutes / 60), rest = minutes % 60;
    return [hours && hours + ' t.', rest && rest + ' min.'].filter(Boolean).join(' ');
  }
  /* What TMDB knows about one title, cut down to what the sheet about it shows. Anything may be missing. */
  function fromDetails(r) {
    const names = x => [...new Set((x || []).map(p => p.name).filter(Boolean))], credits = r.credits || {};
    const places = (((r['watch/providers'] || {}).results || {}).DK) || {}, imdb = r.imdb_id || (r.external_ids || {}).imdb_id || '';
    const state = { Ended: 'Afsluttet', Canceled: 'Afsluttet', 'Returning Series': 'Fortsætter' }[r.status] || '';
    const series = [counted(r.number_of_seasons, 'sæson', 'sæsoner'), counted(r.number_of_episodes, 'afsnit', 'afsnit'), r.number_of_seasons ? state : ''];
    return {
      overview: r.overview || '', picture: r.backdrop_path || '', genres: names(r.genres),
      length: [lengthOf(r.runtime || 0), ...series].filter(Boolean).join(' · '),
      directors: names((credits.crew || []).filter(p => p.job === 'Director')), creators: names(r.created_by),
      cast: (credits.cast || []).slice(0, 5).map(p => ({ name: p.name, role: p.character || '' })),
      where: [['Streaming', servicesOf(places.flatrate)], ['Gratis', servicesOf(places.free, places.ads)], ['Leje', servicesOf(places.rent)], ['Køb', servicesOf(places.buy)]].filter(([, x]) => x.length),
      imdb: /^tt\d+$/.test(imdb) ? 'https://www.imdb.com/title/' + imdb + '/' : ''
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

  const api = { RECOMMENDS, WANT, starred, starsOf, newCode, newPerson, codeFrom, nextVote, withVote, score, arrange, verdict, interest, news, justwatch, fromTmdb, fromDetails, spellings, mergeHits, fields, plain };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
