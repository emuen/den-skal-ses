/* firestore.rules, against Google's own emulator. It has to be downloaded, which Claude's sessions may not do, so there
   it is skipped and says so; on GitHub it always runs, and a red result blocks going live. */
'use strict';
const cp = require('child_process'),
  a = require('node:assert/strict');
const HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!HOST) {
  const r = cp.spawnSync(
      'npx -y firebase-tools@14 emulators:exec --only firestore --project demo-dss "node tests/rules.js"',
      { shell: true, encoding: 'utf8', maxBuffer: 1e8 },
    ),
    out = r.stdout + r.stderr;
  if (
    r.status &&
    !process.env.CI &&
    /Failed to make request|download/i.test(out) &&
    !/RULES STARTED/.test(out)
  ) {
    console.log('SKIPPED HERE: the emulator cannot be downloaded in this session. GitHub runs it.');
    process.exit(0);
  }
  if (r.status === 0)
    console.log(
      /firestore.rules: all as they should be/.test(out)
        ? 'firestore.rules: checked against the emulator, all as they should be'
        : out,
    );
  else console.log(out);
  process.exit(r.status === null ? 1 : r.status);
}
(async () => {
  console.log('RULES STARTED');
  const contract = require('./contract.js'),
    L = require('../logic.js'),
    { firestore } = require('../store.js'),
    { kind, title } = contract,
    base = 'http://' + HOST;
  const { code, mor } = await contract('demo-dss', base);
  const url = base + '/v1/projects/demo-dss/databases/(default)/documents/families';
  const raw = async (method, path, data) =>
    (await fetch(url + path, { method, body: data && JSON.stringify({ fields: L.fields(data) }) }))
      .status;
  const T = title('movie_2', 'pfar'),
    bare = (o) => {
      const t = Object.assign({}, T, o);
      delete t.id;
      return t;
    },
    t2 = '/' + code + '/titles/movie_2';
  a.equal(await raw('GET', ''), 403, 'families must not be listed');
  a.equal(
    await raw('PATCH', '/' + L.newCode(), { members: {} }),
    403,
    'a stranger starting a family',
  );
  a.equal(await raw('DELETE', '/' + code), 403, 'deleting a whole family');
  a.equal(await raw('PATCH', '/' + code, { members: {} }), 403, 'dropping the members');
  a.equal(
    await raw('PATCH', '/' + code, {
      members: { pmor: { name: 'Mor' }, pfar: { name: 'Far' } },
      tmdb: 'k',
    }),
    403,
    'a key stored with the family',
  );
  a.equal(await raw('PATCH', t2, bare({ votes: {} })), 403, 'wiping two votes at once');
  a.equal(
    await raw('PATCH', t2, bare({ title: 'Other', votes: { pfar: 1, pmor: 1 } })),
    403,
    'rewriting a recommendation',
  );
  for (const no of [5, 10, 16])
    a.equal(await kind(mor.vote('movie_2', 'pmor', no)), 'refused', 'a vote that is no vote');
  for (const yes of [11, 12, 13, 14, 15, 2, -1, 1])
    a.equal(
      await kind(mor.vote('movie_2', 'pmor', yes)),
      'ok',
      'an answer, also from a phone with the version before the stars',
    );
  a.equal(
    await kind(mor.vote('movie_2', 'pfar', 0)),
    'refused',
    'taking back your own recommendation',
  );
  a.equal(await kind(mor.vote('movie_2', 'pfar', 11)), 'refused', 'or giving it stars');
  a.equal(
    await kind(mor.add(Object.assign(title('movie_8', 'pmor'), { votes: { pfar: 1 } }))),
    'refused',
    'a title nobody stands by',
  );
  a.equal(await kind(mor.add(title('junk', 'pmor'))), 'refused');
  a.equal(await kind(mor.add(Object.assign(title('movie_9', 'pmor'), { extra: 'x' }))), 'refused');
  a.equal(
    await kind(firestore('demo-dss', L.newCode(), base).add(title('movie_1', 'pmor'))),
    'refused',
    'a title without a family',
  );
  a.equal(await raw('PATCH', '/' + code + '/other/x', { a: 'b' }), 403, 'anything else');
  console.log('firestore.rules: all as they should be');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
