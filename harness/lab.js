/* The lab: where new things are tried before they are agreed. Every try has a branch of its own (try/<name>), started
   from beta. The lab is beta with every open try on top, put together here and never changed by hand, so one try can
   move to beta and another be dropped without untangling them. See guide/lab.md.

   node harness/run.js lab                        what is in the lab
   node harness/run.js lab new <name> "<what>"    start a try and go to it
   node harness/run.js lab open <name>            go to a try
   node harness/run.js lab show                   put the lab together and publish it
   node harness/run.js lab drop <name>            take a try out; its work is kept on its branch
   node harness/run.js lab take <name>            bring a try into beta, to be made ready there. Not pushed

   harness.json: "lab": { "checks": ["Delay"], "stamp": "node tests/stamp.js --write" }
     checks   must pass before the lab is published: what may never go wrong, not even there
     stamp    a command that renews version stamps, if the project has one
     written  ["<!-- list", "<!-- /list"]: what stands between these two is written by the stamp command, so tries never
              clash over it */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const L = require('./lib.js');
const C = require('./check.js');

const DROPPED = 'Lab: dropped';
const branchOf = (name) => 'try/' + name;
const remote = (branch) => 'origin/' + branch;
const isAncestor = (older, newer) => L.git('merge-base', '--is-ancestor', older, newer) !== null;
const exists = (ref) => L.git('rev-parse', '-q', '--verify', ref) !== null;

/* ---- what is there ---- */

/* Every try: { name, what, days, state }. state is "open", "dropped" or "on beta". */
function tries(c) {
  const beta = remote(c.branches.work);
  const names = L.git('for-each-ref', '--format=%(refname:lstrip=4)', 'refs/remotes/origin/try') || '';
  return names
    .split('\n')
    .filter(Boolean)
    .map((name) => {
      const ref = remote(branchOf(name));
      const [time, last] = (L.git('log', '-1', '--format=%ct%n%s', ref) || '').split('\n');
      const subjects = (L.git('log', '--format=%s', '--grep=^Try: ', beta + '..' + ref) || '').split('\n');
      return {
        name,
        what: subjects.at(-1).replace(/^Try: /, ''),
        days: Math.floor((Date.now() / 1000 - Number(time)) / 86400),
        state: isAncestor(ref, beta) ? 'on beta' : last === DROPPED ? 'dropped' : 'open',
      };
    });
}
const openTries = (c) => tries(c).filter((t) => t.state === 'open');

/* For the session start and the list. */
function lines(c) {
  const { work, experiment } = c.branches;
  const open = openTries(c);
  const out = open.map((t) => t.name + (t.what ? ': ' + t.what : '') + ' (' + age(t.days) + ')');
  const behind = exists(remote(experiment)) && !isAncestor(remote(work), remote(experiment));
  const waiting = open.filter((t) => !exists(remote(experiment)) || !isAncestor(remote(branchOf(t.name)), remote(experiment)));
  if (behind || waiting.length) out.push('The link does not show the newest yet: node harness/run.js lab show');
  return out;
}
const age = (days) => (days === 0 ? 'changed today' : days === 1 ? 'changed yesterday' : 'not changed for ' + days + ' days');

/* ---- bringing a branch in ---- */

/* What git prints, to the letter: a file must not lose its last line break. null when it fails. */
function exactly(...args) {
  const r = cp.spawnSync('git', args, { cwd: L.ROOT, encoding: 'utf8', maxBuffer: 1e8 });
  return r.status === 0 ? r.stdout : null;
}

const STAMP = /([\w./-]+)\?v=(\w+)/g;
const withoutStamps = (text) => text.replace(STAMP, '$1?v=');
const stampsIn = (text) => Object.fromEntries([...text.matchAll(STAMP)].map((m) => [m[1], m[2]]));

/* Keeps the two lines with the marks and empties what is between them. */
function withoutWritten(text, written) {
  if (!written) return text;
  const [from, to] = written.map((mark) => text.indexOf(mark));
  if (from < 0 || to < from) return text;
  return text.slice(0, text.indexOf('\n', from) + 1) + text.slice(text.lastIndexOf('\n', to) + 1);
}

/* Two changes to the same file both renew its version stamp, and git calls that a conflict. So a file in conflict is put
   together once more without the stamps, and they are set afterwards: a number to one above the highest when both
   sides changed it, anything else to the side that changed it. What the stamp command writes is left out too. Returns the text, or null if more than stamps clash. */
function mergeStamped(base, ours, theirs, written) {
  const folder = fs.mkdtempSync(path.join(require('os').tmpdir(), 'merge-'));
  const put = (name, text) => {
    fs.writeFileSync(path.join(folder, name), withoutStamps(withoutWritten(text, written)));
    return path.join(folder, name);
  };
  const merged = exactly('merge-file', '-p', put('ours', ours), put('base', base), put('theirs', theirs));
  fs.rmSync(folder, { recursive: true, force: true });
  if (merged === null) return null;
  const [was, a, b] = [base, ours, theirs].map(stampsIn);
  const stamp = (file) => {
    if (a[file] === undefined || b[file] === undefined) return a[file] || b[file];
    if (a[file] === was[file]) return b[file];
    if (b[file] === was[file] || ![a[file], b[file]].every((v) => /^\d+$/.test(v))) return a[file];
    return String(Math.max(Number(a[file]), Number(b[file])) + 1);
  };
  return merged.replace(/([\w./-]+)\?v=/g, (all, file) => all + (stamp(file) || ''));
}

/* Brings a branch into what is checked out. Returns the files that clash, and then leaves everything as it was. */
function bringIn(ref, message) {
  if (L.git('merge', '-q', '--no-ff', '-m', message, ref) !== null) return [];
  const clashing = (L.git('diff', '--name-only', '--diff-filter=U') || '').split('\n').filter(Boolean);
  const left = clashing.filter((file) => {
    const [base, ours, theirs] = [1, 2, 3].map((side) => exactly('show', ':' + side + ':' + file));
    const text = [base, ours, theirs].includes(null) ? null : mergeStamped(base, ours, theirs, L.config().lab.written);
    if (text === null) return true;
    fs.writeFileSync(path.join(L.ROOT, file), text);
    return L.git('add', '--', file) === null;
  });
  if (clashing.length && !left.length && L.git('commit', '-q', '--no-edit') !== null) return [];
  L.git('merge', '--abort');
  return left.length ? left : ['(git could not bring it in)'];
}

function renewStamps(c) {
  if (!c.lab.stamp) return;
  const r = L.shell(c.lab.stamp);
  if (!r.ok) throw L.stop('the version stamps could not be renewed:\n' + r.output);
  if (!L.git('status', '--porcelain')) return;
  L.must('could not save the version stamps', 'git', ['commit', '-qam', 'Renew version stamps']);
}

/* ---- the commands ---- */

function ready(c) {
  if (L.git('status', '--porcelain')) throw L.stop('save (commit) the changes here first');
  L.git('config', 'remote.origin.fetch', '+refs/heads/*:refs/remotes/origin/*');
  if (!L.fullHistory() || L.git('fetch', '-q', '--prune', 'origin') === null) throw L.stop('could not fetch from GitHub');
  if (!exists(remote(c.branches.work))) throw L.stop('there is no ' + c.branches.work + ' branch yet');
}
function named(c, name) {
  const found = tries(c).find((t) => t.name === name);
  if (!found)
    throw L.stop(
      'there is no try called "' +
        (name || '') +
        '". There is: ' +
        (tries(c)
          .map((t) => t.name)
          .join(', ') || 'none'),
    );
  return found;
}
/* Goes to a branch as it is on GitHub, but never throws away what has not been pushed. */
function goTo(branch) {
  if (exists(branch) && !isAncestor(branch, remote(branch))) {
    if (!isAncestor(remote(branch), branch))
      throw L.stop(branch + ' has work here and other work on GitHub: bring them together by hand');
    return L.must('could not go to ' + branch, 'git', ['checkout', '-q', branch]);
  }
  L.must('could not go to ' + branch, 'git', ['checkout', '-q', '-B', branch, remote(branch)]);
}

function list(c) {
  const all = tries(c);
  const now = lines(c);
  console.log(now.length ? 'In the lab:\n  ' + now.join('\n  ') : 'The lab is empty: it is the same as ' + c.branches.work + '.');
  const over = all.filter((t) => t.state !== 'open');
  if (!over.length) return;
  console.log('Finished, so the owner can delete the branches (https://github.com/' + c.repo + '/branches):');
  over.forEach((t) => console.log('  ' + branchOf(t.name) + ' (' + t.state + ')'));
}

function begin(c, name, what) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name || '')) throw L.stop('give the try a short name: small letters, numbers and dashes');
  if (!what) throw L.stop('say what is being tried: lab new ' + name + ' "<what, in plain words>"');
  const branch = branchOf(name);
  if (exists(remote(branch)) || exists(branch)) throw L.stop('there is a try called "' + name + '" already');
  L.must('could not start the try', 'git', ['checkout', '-q', '--no-track', '-b', branch, remote(c.branches.work)]);
  L.must('could not start the try', 'git', ['commit', '-q', '--allow-empty', '-m', 'Try: ' + what]);
  L.must('could not push the try', 'git', ['push', '-q', '-u', 'origin', branch]);
  console.log('On ' + branch + '. Build it here, commit and push, then: node harness/run.js lab show');
}

function drop(c, name) {
  if (named(c, name).state !== 'open') throw L.stop('"' + name + '" is not in the lab any more');
  goTo(branchOf(name));
  L.must('could not drop it', 'git', ['commit', '-q', '--allow-empty', '-m', DROPPED]);
  L.must('could not push', 'git', ['push', '-q', 'origin', branchOf(name)]);
  goTo(c.branches.work);
  console.log('"' + name + '" is out. A new commit on its branch brings it back. Now: node harness/run.js lab show');
}

function take(c, name) {
  const { work } = c.branches;
  if (named(c, name).state === 'on beta') throw L.stop('"' + name + '" is on ' + work + ' already');
  goTo(work);
  const clash = bringIn(remote(branchOf(name)), 'From the lab: ' + name);
  if (clash.length)
    throw L.stop(
      'it clashes with ' +
        work +
        ' in ' +
        clash.join(', ') +
        '. Bring ' +
        work +
        ' into ' +
        branchOf(name) +
        ' first, and solve it there',
    );
  renewStamps(c);
  console.log(
    '"' +
      name +
      '" is in ' +
      work +
      ' here, not pushed. Before you push (harness/guide/lab.md):\n  1. the rules in the spec and his yes, or a "Tweak:" line\n  2. the code made ready: the pattern, tests, no leftovers\n  3. node harness/run.js check',
  );
}

/* The result is saved on top of the old lab, so nothing has to be forced and the history stays. */
async function show(c) {
  const { work, experiment } = c.branches;
  const before = L.git('symbolic-ref', '-q', '--short', 'HEAD') || L.git('rev-parse', 'HEAD');
  const unpushed = exists('HEAD') && before.startsWith('try/') && !isAncestor('HEAD', remote(before));
  if (unpushed) throw L.stop('push ' + before + ' first, or the lab will not have it');
  const shown = [];
  const leftOut = [];
  try {
    L.must('could not start from ' + work, 'git', ['checkout', '-q', '--detach', remote(work)]);
    openTries(c).forEach((t) => {
      const clash = bringIn(remote(branchOf(t.name)), 'Lab: ' + t.name);
      if (clash.length) leftOut.push(t.name + ', which clashes with ' + (shown.join(' or ') || work) + ' in ' + clash.join(', '));
      else shown.push(t.name);
    });
    renewStamps(c);
    if (c.lab.checks.length) {
      const results = await C.runChecks(c, { only: c.lab.checks });
      C.print(results);
      if (results.some((r) => !r.ok)) throw L.stop('the lab is not published: this may not go wrong there either');
    }
    const tree = L.git('rev-parse', 'HEAD^{tree}');
    const parents = exists(remote(experiment)) ? [remote(experiment), 'HEAD'] : ['HEAD'];
    const message = 'Lab: ' + (shown.join(', ') || 'same as ' + work);
    const commit = L.must('could not save the lab', 'git', [
      'commit-tree',
      tree,
      ...parents.flatMap((p) => ['-p', p]),
      '-m',
      message,
    ]);
    L.must('could not push the lab. Another session may have done it: try again', 'git', [
      'push',
      '-q',
      'origin',
      commit + ':refs/heads/' + experiment,
    ]);
  } finally {
    L.git('merge', '--abort'); // only if something stopped halfway
    L.git('checkout', '-q', before);
  }
  console.log(
    'In the lab now: ' +
      (shown.join(', ') || 'nothing of its own, the same as ' + work) +
      (c.links.lab ? '\n' + c.links.lab : ''),
  );
  if (leftOut.length) console.log('! Left out: ' + leftOut.join('; ') + '. Solve it on the branch of the try.');
  return leftOut.length ? 1 : 0;
}

async function main([command, name, ...what]) {
  const c = L.config();
  const commands = {
    new: begin,
    drop,
    take,
    show,
    open: (_, n) => (named(c, n), goTo(branchOf(n)), console.log('On ' + branchOf(n) + '.')),
  };
  if (command && !Object.hasOwn(commands, command)) throw L.stop('lab ' + command + '? There is: new, open, show, drop, take');
  if (!command) {
    L.git('fetch', '-q', '--prune', 'origin');
    list(c);
    return 0;
  }
  ready(c);
  return (await commands[command](c, name, what.join(' '))) || 0;
}
module.exports = { main, lines, mergeStamped };
