/* What the storage must do, whoever is behind it: the stand-in (tests/store.js) and Google's emulator (tests/rules.js).
   The thing that must never go wrong: nobody's recommendation or vote is lost because somebody else tapped. */
'use strict';
const a = require('node:assert/strict'),
  L = require('../logic.js'),
  { firestore } = require('../store.js');
const title = (id, by) => ({
  id,
  type: 'movie',
  title: 'T' + id,
  original: '',
  year: '2020',
  overview: '',
  poster: '',
  by,
  at: 5,
  votes: { [by]: 1 },
});
const kind = async (p) => {
  try {
    await p;
    return 'ok';
  } catch (e) {
    return e.kind;
  }
};
const byId = (f) => Object.fromEntries(f.titles.map((t) => [t.id, t.votes]));

module.exports = async (project, base) => {
  const code = L.newCode(),
    mor = firestore(project, code, base),
    far = firestore(project, code, base);
  a.equal(await kind(mor.load()), 'missing');
  await module.exports.family(project, base, code);
  await Promise.all([mor.setMember('pmor', 'Mor'), far.setMember('pfar', 'Far')]);
  a.deepEqual((await mor.load()).members, { pmor: { name: 'Mor' }, pfar: { name: 'Far' } });

  await Promise.all([mor.add(title('movie_1', 'pmor')), far.add(title('movie_2', 'pfar'))]);
  a.equal(
    await kind(far.add(title('movie_1', 'pfar'))),
    'exists',
    'adding the same title again must not replace the first',
  );
  await Promise.all([
    far.vote('movie_1', 'pfar', 12),
    mor.vote('movie_2', 'pmor', 1),
    mor.vote('movie_1', 'pida', 2),
  ]);
  a.deepEqual(byId(await mor.load()), {
    movie_1: { pmor: 1, pfar: 12, pida: 2 },
    movie_2: { pfar: 1, pmor: 1 },
  });
  await far.vote('movie_1', 'pfar', 0);
  a.deepEqual(byId(await mor.load()).movie_1, { pmor: 1, pida: 2 });
  await far.vote('movie_1', 'pida', 15);
  a.deepEqual(
    byId(await mor.load()).movie_1,
    { pmor: 1, pida: 15 },
    'hats take the place of "wants to see it"',
  );
  await mor.remove('movie_1');
  a.equal(
    await kind(far.vote('movie_1', 'pfar', 1)),
    'missing',
    'a vote must not bring back half a title',
  );
  a.deepEqual((await far.load()).titles, [
    Object.assign(title('movie_2', 'pfar'), { votes: { pfar: 1, pmor: 1 } }),
  ]);
  return { code, mor };
};
/* The app can't start a family: the database is closed for new ones. Here it is put in as the owner would do it. */
module.exports.family = async (project, base, code) => {
  const r = await fetch(
    base + '/v1/projects/' + project + '/databases/(default)/documents/families/' + code,
    {
      method: 'PATCH',
      headers: { Authorization: 'Bearer owner' },
      body: JSON.stringify({ fields: L.fields({ members: {} }) }),
    },
  );
  a.equal(r.status, 200);
};
module.exports.title = title;
module.exports.kind = kind;
