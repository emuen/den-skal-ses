/* Every rule in an open spec change must have been thought through first (harness/guide/new-behaviour.md): an entry in the
   change's thinking.md that names it, lists its edge cases and says when the owner approved it. And every line in the
   change's proposal.md must say what it is, so that a feature can't reach beta without rules. Runs with the harness check
   after every push, and again in finish. */
"use strict";
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const same = t => t.replace(/[`"]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/* The rules a spec delta adds, changes or removes. */
function rulesIn(delta) {
  return delta.split(/^(?=## (?!#))/m).filter(p => /^## (ADDED|MODIFIED|REMOVED) /.test(p))
    .flatMap(p => [...p.matchAll(/^### Requirement: *(.+)$/gm)].map(m => m[1].trim()));
}
/* The entries of a thinking.md: [{title, rules, edges, approved}]. A field runs until the next "- Word:" line. */
function entries(text) {
  return text.split(/^(?=### )/m).filter(p => p.startsWith('### ')).map(p => {
    const body = p.split(/^## (?!#)/m)[0], field = k => ((new RegExp('^- ' + k + ':([\\s\\S]*?)(?=^- [A-Z][\\w ]*:|(?![\\s\\S]))', 'm').exec(body) || [])[1] || '').trim();
    return { title: p.split('\n')[0].slice(4).trim(), rules: field('Rules').split(/;|\n/).map(r => same(r.replace(/^\s*- /, ''))).filter(Boolean), edges: field('Edge cases'), approved: field('Approved') };
  });
}
/* What is missing, in words. Pure: the rules and the text of thinking.md in, a list out. */
function missing(rules, text) {
  const list = entries(text), out = [];
  [...new Set(rules)].filter(r => !list.some(e => e.rules.includes(same(r)))).forEach(r => out.push('the rule "' + r + '" has not been thought through'));
  list.forEach(e => {
    if (!/\w/.test(e.edges)) out.push('"' + e.title + '" lists no edge cases');
    if (!/\d{4}-\d\d-\d\d/.test(e.approved)) out.push('"' + e.title + '" does not say when the owner approved it');
  });
  return out;
}
/* What is missing in the note, "## What Changes" in a proposal.md. Each line starts with what it is:
     - New (rules: <name>; <name>): ...    - Tweak: ...    - Fix: ...    - Upkeep: ...
   Lines under "### From before the lab" are left alone. Pure: the note and the rules in the change's spec in, a list out. */
function unlabelled(note, rules) {
  const part = (note.split(/^## What Changes.*$/m)[1] || '').split(/^## (?!#)/m)[0].split(/^### From before the lab.*$/m)[0];
  const known = rules.map(same), out = [], start = l => '"' + l.slice(2, 60).trim() + (l.length > 60 ? '…' : '') + '"';
  part.split('\n').filter(l => /^[-*] /.test(l)).forEach(l => {
    if (/^[-*] (Tweak|Fix|Upkeep): \S/.test(l)) return;
    const named = /^[-*] New \(rules?: ([^)]+)\): \S/.exec(l);
    if (!named) return out.push(start(l) + ' does not say what it is: New (rules: ...), Tweak, Fix or Upkeep');
    named[1].split(';').map(r => r.trim()).filter(r => !known.includes(same(r))).forEach(r => out.push(start(l) + ' names the rule "' + r + '", which is not in the spec of this change'));
  });
  return out;
}
function problems(root) {
  const home = path.join(root || L.ROOT, 'openspec/changes'); let names = [];
  try { names = fs.readdirSync(home).filter(n => n !== 'archive' && fs.statSync(path.join(home, n)).isDirectory()); } catch (e) { /* no changes yet */ }
  return names.flatMap(n => {
    let areas = []; try { areas = fs.readdirSync(path.join(home, n, 'specs')); } catch (e) { /* no spec in it yet */ }
    const rules = areas.flatMap(a => rulesIn(L.read(path.join(n, 'specs', a, 'spec.md'), home)));
    return [...missing(rules, L.read(path.join(n, 'thinking.md'), home)).map(t => t + ' (harness/guide/new-behaviour.md)'), ...unlabelled(L.read(path.join(n, 'proposal.md'), home), rules).map(t => t + ' (harness/guide/lab.md)')]
      .map(t => 'openspec/changes/' + n + ': ' + t);
  });
}
module.exports = { rulesIn, entries, missing, unlabelled, problems };
