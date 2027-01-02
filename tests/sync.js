/* Keeping the screen in step with what is stored (sync.js), with a store the test decides over. */
'use strict';
const test = require('node:test'),
  a = require('node:assert/strict');
const { start } = require('../sync.js');

/* A store whose every call waits until the test lets it go. A family is just a list of letters here. */
function held(first) {
  const calls = [];
  const wait = (name) =>
    new Promise((ok, fail) =>
      calls.push({ name, ok, fail: (kind) => fail(Object.assign(new Error(kind), { kind })) }),
    );
  let drawn = 0;
  const sync = start({ load: () => wait('load') }, () => {
    drawn++;
  });
  const settle = () => new Promise((r) => setImmediate(r));
  return {
    sync,
    calls,
    settle,
    drawn: () => drawn,
    names: () => calls.map((c) => c.name).join(' '),
    put: (letter) =>
      sync.change(
        (family) => family + letter,
        () => wait('save ' + letter),
      ),
    async ready() {
      const r = sync.refresh();
      calls.shift().ok(first);
      await r;
    },
    async answer(how, value) {
      const c = calls.shift();
      c[how](value);
      await settle();
      return c.name;
    },
  };
}

test('a change shows at once and ends as what is stored', async () => {
  const h = held('A');
  await h.ready();
  const done = h.put('B');
  a.equal(h.sync.family, 'AB');
  await h.settle();
  await h.answer('ok');
  a.equal(h.sync.family, 'AB');
  await h.answer('ok', 'ABC');
  a.equal(await done, null);
  a.equal(h.sync.family, 'ABC');
});
test('a change that could not be saved is gone again, also without a connection', async () => {
  const h = held('A');
  await h.ready();
  const done = h.put('B');
  await h.settle();
  await h.answer('fail', 'network');
  a.equal(h.sync.family, 'A');
  await h.answer('fail', 'network');
  a.equal(await done, 'network');
  a.equal(h.sync.family, 'A');
  a.equal(h.sync.offline, true);
  const again = h.sync.refresh();
  await h.answer('ok', 'A');
  await again;
  a.equal(h.sync.offline, false);
});
test('saves go one at a time, in the order they were made', async () => {
  const h = held('A');
  await h.ready();
  const one = h.put('B'),
    two = h.put('C');
  await h.settle();
  a.equal(h.names(), 'save B');
  a.equal(h.sync.family, 'ABC');
  await h.answer('ok');
  a.equal(h.names(), 'save C', 'nothing is fetched in between');
  await h.answer('ok');
  await h.answer('ok', 'ABC');
  a.deepEqual([await one, await two], [null, null]);
});
test('one that fails takes only itself away', async () => {
  const h = held('A');
  await h.ready();
  const one = h.put('B'),
    two = h.put('C');
  await h.settle();
  await h.answer('fail', 'refused');
  a.equal(h.sync.family, 'AC');
  await h.answer('ok');
  await h.answer('ok', 'AC');
  a.deepEqual([await one, await two], ['refused', null]);
});
test('a fetch begun before a change is thrown away, however late it comes', async () => {
  const h = held('A');
  await h.ready();
  const slow = h.sync.refresh(),
    late = h.calls.shift(),
    done = h.put('B');
  await h.settle();
  await h.answer('ok');
  late.ok('A');
  await slow;
  a.equal(h.sync.family, 'AB');
  await h.answer('ok', 'AB');
  await done;
  a.equal(h.sync.family, 'AB');
});
test('only the newest fetch counts', async () => {
  const h = held('A');
  await h.ready();
  const one = h.sync.refresh(),
    two = h.sync.refresh(),
    old = h.calls.shift();
  await h.answer('ok', 'AB');
  old.ok('A');
  await Promise.all([one, two]);
  a.equal(h.sync.family, 'AB');
});
test('nothing is drawn when nothing is new', async () => {
  const h = held('A');
  await h.ready();
  const before = h.drawn(),
    r = h.sync.refresh();
  await h.answer('ok', 'A');
  await r;
  a.equal(h.drawn(), before);
  for (let i = 0; i < 2; i++) {
    const off = h.sync.refresh();
    await h.answer('fail', 'network');
    await off;
  }
  a.equal(h.drawn(), before + 1);
});
test('the very first fetch says what is wrong', async () => {
  const h = held('A'),
    r = h.sync.refresh();
  const failed = a.rejects(r, { kind: 'missing' });
  await h.answer('fail', 'missing');
  await failed;
});
