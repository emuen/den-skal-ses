/* The storage code against the stand-in. */
'use strict';
const test = require('node:test'),
  a = require('node:assert/strict');
const contract = require('./contract.js'),
  fake = require('./fake-firestore.js'),
  S = require('../store.js');
test('the contract', async (t) => {
  const f = await fake();
  t.after(f.close);
  await contract('p', f.url);
});
test('the contract, when the rules answer before the "must exist"', async (t) => {
  const f = await fake();
  t.after(f.close);
  f.rulesFirst = true;
  await contract('p', f.url);
});
test('two saves in the same instant: tried again, and given up as no connection', async (t) => {
  const f = await fake();
  t.after(f.close);
  const s = S.firestore('p', 'c', f.url);
  await contract.family('p', f.url, 'c');
  f.aborts = 2;
  await s.setMember('p', 'x');
  a.deepEqual((await s.load()).members, { p: { name: 'x' } });
  f.aborts = 99;
  a.equal(await contract.kind(s.setMember('p', 'x')), 'network');
});
test('a list of more than one page comes back whole', async (t) => {
  const f = await fake();
  t.after(f.close);
  const s = S.firestore('p', 'c', f.url);
  await contract.family('p', f.url, 'c');
  for (let i = 0; i < 301; i++) await s.add(contract.title('movie_' + i, 'pmor'));
  a.equal((await s.load()).titles.length, 301);
});
test('no connection is said, not hidden', async (t) => {
  const f = await fake();
  t.after(f.close);
  f.down = true;
  a.equal(await contract.kind(S.firestore('p', 'c', f.url).load()), 'network');
  a.equal(await contract.kind(S.firestore('p', 'c', 'http://127.0.0.1:1').load()), 'network');
});
