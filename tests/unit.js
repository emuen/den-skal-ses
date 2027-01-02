/* The rules of the list (logic.js). Fast: also used by the sabotage drill. */
'use strict';
const test = require('node:test'),
  a = require('node:assert/strict');
const L = require('../logic.js');
const M = { p1: { name: 'Mor' }, p2: { name: 'Far' }, p3: { name: 'Ida' }, p4: { name: 'Åse' } };
const T = (id, at, votes, type) => ({ id, at, votes, type: type || 'movie' });

test('a family code is 22 plain characters, and never the same twice', () => {
  const codes = new Set(Array.from({ length: 500 }, L.newCode));
  a.equal(codes.size, 500);
  codes.forEach((c) => a.match(c, /^[A-HJ-NP-Za-km-z2-9]{22}$/));
  a.match(L.newPerson(), /^p[A-Za-z0-9]{10}$/);
});
test('the code is read from the link, and only a whole one', () => {
  const c = L.newCode();
  a.equal(L.codeFrom('#familie=' + c), c);
  a.equal(L.codeFrom('#x=1&familie=' + c + '&y=2'), c);
  a.equal(L.codeFrom('#familie=' + c.slice(1)), '');
  a.equal(L.codeFrom('#familie=' + c + 'x'), '');
  a.equal(L.codeFrom(''), '');
  a.equal(L.codeFrom(undefined), '');
});
test('a shared title is read from the link, beside the code', () => {
  const code = 'A'.repeat(22),
    hash = '#familie=' + code + '&film=tv_7';
  a.equal(L.codeFrom(hash), code);
  a.equal(L.titleFrom(hash), 'tv_7');
  for (const bad of [
    '',
    undefined,
    '#familie=' + code,
    '#film=person_1',
    '#film=movie_1x',
    '#film=movie_',
  ])
    a.equal(L.titleFrom(bad), '');
  a.equal(L.shareLink('https://r', true, code, 'tv_7'), 'https://r/del/beta/' + code + '/tv_7');
  a.equal(L.shareLink('https://r', false, code, 'tv_7'), 'https://r/del/' + code + '/tv_7');
  a.equal(L.shareLink('https://r', true, code), 'https://r/del/beta/' + code);
});
test('a link shared from beta or the lab belongs to the test family, one from the real site does not', () => {
  for (const path of ['/den-skal-ses/beta/', '/den-skal-ses/beta/index.html', '/den-skal-ses/lab/'])
    a.equal(L.isTestSite(path), true, path);
  for (const path of ['/den-skal-ses/', '/den-skal-ses/index.html', '/lab/den-skal-ses/'])
    a.equal(L.isTestSite(path), false, path);
});
test('the card for a link to the site has a picture that is published', () => {
  const fs = require('fs'),
    at = (f) => require('path').join(__dirname, '..', f),
    html = fs.readFileSync(at('index.html'), 'utf8');
  const picture = html.match(
      /property="og:image" content="https:\/\/emuen\.github\.io\/den-skal-ses\/(?:beta\/)?(assets\/[\w.-]+)"/,
    )[1],
    jpg = fs.readFileSync(at(picture)),
    size = jpg.indexOf(Buffer.from([0xff, 0xc0]));
  a.deepEqual(
    ['width', 'height'].map((x) =>
      Number(html.match(new RegExp('og:image:' + x + '" content="(\\d+)"'))[1]),
    ),
    [jpg.readUInt16BE(size + 7), jpg.readUInt16BE(size + 5)],
  );
});
test("only the real site uses the family's own database", () => {
  const code = require('fs').readFileSync(require('path').join(__dirname, '../config.js'), 'utf8');
  const project = (address) => {
    const window = {};
    new Function('window', 'location', code)(window, new URL(address));
    return window.DSS_CONFIG.projectId;
  };
  for (const real of ['', 'index.html', '?x#familie=1'])
    a.equal(project('https://emuen.github.io/den-skal-ses/' + real), 'den-skal-ses');
  for (const other of [
    'https://emuen.github.io/den-skal-ses/beta/',
    'https://emuen.github.io/den-skal-ses/beta/index.html',
    'https://emuen.github.io/den-skal-ses/lab/',
    'http://localhost:8766/',
    'http://localhost/den-skal-ses/',
    'https://example.org/den-skal-ses/',
  ])
    a.equal(project(other), 'den-skal-ses-beta', other);
});
test('a tap answers, another answer takes its place, the same one takes it back', () => {
  a.equal(L.nextVote(0, L.hatted(4)), 14);
  a.equal(L.nextVote(14, L.hatted(2)), 12);
  a.equal(L.nextVote(14, 14), 0);
  a.equal(L.nextVote(L.WANT, 15), 15, 'hats replace "vil se den"');
  a.equal(L.nextVote(2, 2), 0);
  a.deepEqual([1, 2, -1, 0, 11, 15].map(L.hatsOf), [0, 0, 0, 0, 1, 5]);
});
test('a vote touches only your own', () => {
  const t = T('movie_1', 1, { p1: 1, p2: -1 });
  a.deepEqual(L.withVote(t, 'p3', 1).votes, { p1: 1, p2: -1, p3: 1 });
  a.deepEqual(L.withVote(t, 'p1', 0).votes, { p2: -1 });
  a.deepEqual(t.votes, { p1: 1, p2: -1 });
  a.deepEqual(L.withVote({ id: 'x' }, 'p1', -1), { id: 'x', votes: { p1: -1 } });
});
test('order and filter', () => {
  const ids = (...x) => L.arrange(...x).map((t) => t.id),
    by = (id, at, votes, type) => Object.assign(T(id, at, votes, type), { by: 'p1' });
  const all = [
    by('a', 1, { p2: 15 }),
    by('b', 3, { p2: 11 }),
    by('c', 2, {}, 'tv'),
    by('d', 4, { p2: 14, p3: 12 }),
    by('e', 5, { p2: 2, p3: 2 }),
  ];
  a.deepEqual(ids(all, '', 'new'), ['e', 'd', 'b', 'c', 'a']);
  a.deepEqual(ids(all, 'tv', 'new'), ['c']);
  a.deepEqual(
    ids(all, '', 'best'),
    ['a', 'e', 'd', 'c', 'b'],
    'only one or two hats pull down, and wishes count for nothing',
  );
  a.equal(L.score(all[1]), 0);
});
const V = (votes, by, me, members) => L.verdict({ id: 'x', by, votes }, members || M, me);
test('one recommendation is said at full strength, whoever else has answered or not', () => {
  a.deepEqual(V({ p2: 1 }, 'p2', 'p1'), {
    state: 'recommended',
    text: 'Far anbefaler den',
    detail: '',
    ratings: [],
  });
  a.equal(V({ p2: 1 }, 'p2', 'p2').text, 'Du anbefaler den');
  a.deepEqual(
    V({ p2: 1, p1: 2, p3: 2 }, 'p2', 'p4'),
    V({ p2: 1 }, 'p2', 'p4'),
    'interest never changes the verdict',
  );
  a.equal(
    V({ p2: 1, p1: 1 }, 'p2', 'p3').text,
    'Far og Mor anbefaler den',
    'two who added it at the same moment',
  );
  a.equal(V({ p1: 1, p2: 1, p3: 1, p4: 1 }, 'p1', '').detail, '4 anbefaler den.');
});
test('hats are shown with who gave them, you first', () => {
  a.deepEqual(V({ p1: 15, p3: 13, p4: 14 }, 'p2', 'p3'), {
    state: 'loved',
    text: 'Stor opbakning',
    detail: 'Far anbefaler den.',
    ratings: [
      { name: 'Du', hats: 3 },
      { name: 'Mor', hats: 5 },
      { name: 'Åse', hats: 4 },
    ],
  });
  a.deepEqual(V({ gone: 14 }, 'p2', 'p1').ratings, [{ name: 'En i familien', hats: 4 }]);
});
test('split only when somebody has seen it and gives one or two hats', () => {
  a.deepEqual(V({ p1: 1, p3: 12, p2: 2 }, 'p1', 'p3'), {
    state: 'split',
    text: 'Delte meninger',
    detail: 'Mor anbefaler den.',
    ratings: [{ name: 'Du', hats: 2 }],
  });
  a.equal(V({ p3: 11 }, 'p1', 'p1').detail, 'Du anbefaler den.');
  a.equal(V({ p3: 13 }, 'p1', 'p1').state, 'recommended');
  a.deepEqual(
    V({ p3: -1 }, 'p1', 'p1'),
    V({}, 'p1', 'p1'),
    'an answer the app no longer knows is no answer',
  );
});
test('a lot of support takes three who stand behind it, and nobody against', () => {
  const state = (votes) => V(votes, 'p1', 'p1').state;
  a.equal(state({ p2: 14, p3: 15 }), 'loved');
  a.equal(state({ p2: 1, p3: 14 }), 'loved', 'recommending it too counts as well');
  a.equal(state({ p2: 15 }), 'recommended');
  a.equal(state({ p2: 15, p3: 13, p4: 2 }), 'recommended', 'three hats and wishes are not support');
  a.equal(state({ p2: 15, p3: 15, p4: 12 }), 'split');
});
test('whoever put it on the list always stands by it, also on lists from before', () => {
  a.equal(V({ p1: -1 }, 'p1', 'p2').text, 'Mor anbefaler den');
  a.equal(V(undefined, 'p1', 'p2').text, 'Mor anbefaler den');
  a.deepEqual(V({ p1: 11 }, 'p1', 'p2').ratings, []);
});
test('who wants to see it', () => {
  const I = (votes, me) => L.interest({ by: 'p1', votes }, M, me);
  a.equal(I({ p1: 1 }, 'p1'), '');
  a.equal(I({ p1: 1, p2: 2 }, 'p1'), 'Far vil se den!');
  a.equal(I({ p2: 2, p4: 2, p3: 2 }, 'p4'), 'Du, Far og Ida vil se den!');
  a.equal(L.interest({ by: 'p1', votes: { gone: 2 } }, M, 'p1'), 'En i familien vil se den!');
});
test('the one who recommended is told once, about their own titles only', () => {
  const list = [
    { id: 'a', title: 'Klaus', by: 'p2', votes: { p2: 1, p3: 2, p1: 2, p4: 14 } },
    { id: 'b', title: 'Druk', by: 'p1', votes: { p3: 2 } },
    { id: 'c', title: 'Dune', by: 'p2', votes: {} },
  ];
  a.deepEqual(L.news(list, M, 'p2', []), [
    { keys: ['a:p3', 'a:p1'], text: 'Ida og Mor vil se Klaus, som du anbefalede.' },
  ]);
  a.deepEqual(
    L.news(list, M, 'p2', ['a:p1']).map((n) => n.text),
    ['Ida vil se Klaus, som du anbefalede.'],
  );
  a.deepEqual(L.news(list, M, 'p2', ['a:p1', 'a:p3']), []);
});
test('streaming on the card: what costs nothing extra, each service once, the first one first', () => {
  a.deepEqual(
    L.streaming([
      ['Streaming', ['Netflix', 'Viaplay']],
      ['Gratis', ['DRTV', 'Viaplay']],
      ['Leje', ['Blockbuster']],
    ]),
    ['Netflix', 'Viaplay', 'DRTV'],
  );
  a.deepEqual(L.streaming([['Køb', ['Apple TV']]]), []);
});
test('JustWatch: Danish search on the original title, or the Danish one if the original is in another alphabet', () => {
  const q = (title, original) =>
    decodeURIComponent(
      L.justwatch({ title, original }).replace('https://www.justwatch.com/dk/search?q=', ''),
    );
  a.equal(q('Alene hjemme', 'Home Alone'), 'Home Alone');
  a.equal(q('Parasit', '기생충'), 'Parasit');
  a.equal(q('Druk', ''), 'Druk');
  a.equal(
    q('Amélie', 'Le Fabuleux Destin d’Amélie Poulain'),
    'Le Fabuleux Destin d’Amélie Poulain',
  );
  a.equal(q('1917', '1917'), '1917');
  a.equal(q('Leviathan', 'Левиафан 2'), 'Leviathan');
  a.ok(L.justwatch({ title: 'Tom & Jerry', original: '' }).endsWith('Tom%20%26%20Jerry'));
});
test('search hits', () => {
  a.deepEqual(
    L.fromTmdb({
      media_type: 'movie',
      id: 5,
      title: 'Druk',
      original_title: 'Druk',
      release_date: '2020-09-24',
      overview: 'Om',
      poster_path: '/a.jpg',
    }),
    {
      id: 'movie_5',
      type: 'movie',
      title: 'Druk',
      original: 'Druk',
      year: '2020',
      overview: 'Om',
      poster: '/a.jpg',
    },
  );
  a.deepEqual(
    L.fromTmdb({
      media_type: 'tv',
      id: 6,
      name: 'Borgen',
      original_name: 'Borgen',
      first_air_date: null,
    }),
    {
      id: 'tv_6',
      type: 'tv',
      title: 'Borgen',
      original: 'Borgen',
      year: '',
      overview: '',
      poster: '',
    },
  );
  a.equal(L.fromTmdb({ media_type: 'person', id: 1, name: 'Mads' }), null);
  a.equal(L.fromTmdb({ media_type: 'movie', id: 1 }), null);
});
test('everything about a film, cut down to what is shown', () => {
  const on = (...x) => x.map((provider_name) => ({ provider_name }));
  const d = L.fromDetails({
    overview: 'Om',
    backdrop_path: '/b.jpg',
    runtime: 117,
    genres: [{ name: 'Drama' }],
    imdb_id: 'tt10288566',
    credits: {
      crew: [
        { name: 'Thomas', job: 'Director' },
        { name: 'Tobias', job: 'Writer' },
      ],
      cast: Array.from({ length: 9 }, (_, i) => ({ name: 'N' + i, character: i ? 'R' + i : '' })),
    },
    'watch/providers': {
      results: {
        US: { flatrate: on('Hulu') },
        DK: {
          flatrate: on('Viaplay', 'Netflix', 'Netflix Standard with Ads'),
          rent: on('Apple TV'),
          free: on('DRTV'),
          ads: on('DRTV'),
        },
      },
    },
  });
  a.equal(d.length, '1 t. 57 min.');
  a.deepEqual(d.directors, ['Thomas']);
  a.equal(d.cast.length, 5);
  a.deepEqual(d.cast[1], { name: 'N1', role: 'R1' });
  a.deepEqual(
    d.where,
    [
      ['Streaming', ['Viaplay', 'Netflix']],
      ['Gratis', ['DRTV']],
      ['Leje', ['Apple TV']],
    ],
    'Denmark only, and the same service once',
  );
  a.equal(d.imdb, 'https://www.imdb.com/title/tt10288566/');
});
test('everything about a series, and about a title TMDB knows nothing of', () => {
  const d = L.fromDetails({
    number_of_seasons: 1,
    number_of_episodes: 8,
    status: 'Ended',
    created_by: [{ name: 'Adam' }],
    external_ids: { imdb_id: 'tt1526318' },
  });
  a.equal(d.length, '1 sæson · 8 afsnit · Afsluttet');
  a.deepEqual(d.creators, ['Adam']);
  a.match(d.imdb, /tt1526318/);
  a.equal(L.fromDetails({ runtime: 60, status: 'Released' }).length, '1 t.');
  a.equal(L.fromDetails({ imdb_id: 'javascript:1' }).imdb, '');
  a.deepEqual(L.fromDetails({}), {
    overview: '',
    picture: '',
    genres: [],
    length: '',
    directors: [],
    creators: [],
    cast: [],
    where: [],
    imdb: '',
  });
});
test('half-typed Danish words are asked both ways', () => {
  a.deepEqual(L.spellings('Kærl'), ['Kærl', 'Kaerl']);
  a.deepEqual(L.spellings('ÆØÅ æøå'), ['ÆØÅ æøå', 'AeOA aeoa']);
  a.deepEqual(L.spellings('Amélie'), ['Amélie', 'Amelie']);
  a.deepEqual(L.spellings('  Klovn   the '), ['Klovn the'], 'plain letters: one search');
  a.deepEqual(L.spellings('Så'.normalize('NFD')), ['Så', 'Sa'], 'å as a + ring');
  a.deepEqual(L.spellings('Straße œuvre Œ'), ['Straße œuvre Œ', 'Strasse oeuvre Oe']);
});
test('hits that have what was typed come first, each once', () => {
  const H = (id, title, original) => ({ id, title, original: original || title }),
    ids = (x) => x.map((t) => t.id);
  const kron = H(1, 'Kron'),
    kr = H(2, 'Krøniken'),
    of = H(3, 'The Chronicle', 'Krønike'),
    mid = H(4, 'Ukrøn');
  a.deepEqual(ids(L.mergeHits('krøn', [[kron], [mid, kron, kr, of]])), [2, 3, 1, 4]);
  a.deepEqual(
    ids(L.mergeHits('Mænd og h', [[], [H(5, 'Mænd & høns'), H(6, 'Mænd og høns')]])),
    [6, 5],
  );
  a.deepEqual(
    ids(L.mergeHits('Kron', [[kr, kron]])),
    [2, 1],
    'an ordinary search keeps the order it came in',
  );
  a.deepEqual(L.mergeHits('æ', [[], []]), []);
});
test('a title is called what it is, with its year when it is known', () => {
  a.equal(L.kindOf({ type: 'movie', year: '2020' }), 'Film · 2020');
  a.equal(L.kindOf({ type: 'tv', year: '' }), 'Serie');
});
test('stored and read back unchanged', () => {
  const v = { title: 'Æ "ø" å', at: 1798727600000, votes: { p1: 1, p2: -1 }, none: {}, empty: '' };
  a.deepEqual(L.plain(L.fields(v)), v);
  a.deepEqual(L.plain({ votes: { mapValue: {} } }), { votes: {} });
  a.deepEqual(L.plain(undefined), {});
  a.deepEqual(L.fields({ a: 'x', n: -1, m: { k: 2 } }), {
    a: { stringValue: 'x' },
    n: { integerValue: '-1' },
    m: { mapValue: { fields: { k: { integerValue: '2' } } } },
  });
});
test('every text colour can be read on what it stands on', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '../style.css'), 'utf8');
  const colour = (name) => {
    const v = css.match(new RegExp('--' + name + ': ([^;]+);'))[1],
      role = v.match(/^var\(--(.+)\)$/);
    return role ? colour(role[1]) : v.length === 4 ? v.replace(/\w/g, '$&$&') : v;
  };
  const light = (hex) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (x, y) => {
    const [hi, lo] = [light(colour(x)), light(colour(y))].sort((p, q) => q - p);
    return (hi + 0.05) / (lo + 0.05);
  };
  for (const [text, on] of [
    ['on-strong', 'recommended'],
    ['on-strong', 'split'],
    ['text', 'loved'],
    ['text', 'want'],
    ['text', 'ground'],
    ['text', 'card'],
    ['ground', 'text'],
    ['want', 'text'],
    ['ground', 'recommended'],
    ['focus', 'ground'],
    ['focus', 'card'],
  ])
    a.ok(
      contrast(text, on) >= 4.5,
      text + ' on ' + on + ' is only ' + contrast(text, on).toFixed(2),
    );
});
