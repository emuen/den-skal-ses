/* Builds the whole site from the branches: production at the root, the work branch under /beta/ and an experiment under
   /lab/ (the folders are the branch names). Copies what harness.json lists in "publish" ("index.html", "*.js",
   "assets"); everything else in the repo stays unpublished. Tab titles get "BETA · " or "LAB · " in front.
   Usage: node harness/run.js build-site <out> <checkouts>   (<checkouts>/<branch> = a checkout of that branch) */
"use strict";
const fs = require('fs'), path = require('path');
const L = require('./lib.js');

function copy(from, to, list) {
  fs.mkdirSync(to, { recursive: true });
  list.forEach(item => {
    if (item.split('/').includes('..') || path.isAbsolute(item)) throw L.stop('"publish" may only name files inside the project: ' + item);
    if (!item.includes('*')) {
      if (!fs.existsSync(path.join(from, item))) throw L.stop('"publish" lists ' + item + ', which does not exist in ' + from);
      return fs.cpSync(path.join(from, item), path.join(to, item), { recursive: true });
    }
    const dir = path.dirname(item), pattern = new RegExp('^' + path.basename(item).split('*').map(p => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
    fs.readdirSync(path.join(from, dir)).filter(f => pattern.test(f)).forEach(f => fs.cpSync(path.join(from, dir, f), path.join(to, dir, f), { recursive: true }));
  });
}
function main(args) {
  const [out, checkouts] = args.map(a => path.resolve(a));
  if (!checkouts) throw L.stop('usage: build-site <out> <checkouts>');
  const { production, work, experiment } = L.config(path.join(checkouts, L.config().branches.production)).branches;
  fs.rmSync(out, { recursive: true, force: true });
  [[production, ''], [work, work], [experiment, experiment]].forEach(([branch, folder]) => {
    const from = path.join(checkouts, branch), to = path.join(out, folder);
    if (!fs.existsSync(path.join(from, 'harness.json'))) { if (!folder) throw L.stop('no checkout of ' + branch); return; }
    copy(from, to, L.config(from).publish || ['index.html']);
    if (!folder) return;
    const page = path.join(to, 'index.html'), html = fs.readFileSync(page, 'utf8'), mark = folder.toUpperCase() + ' · ';
    if (!/<title>/.test(html)) throw L.stop(branch + '/index.html has no <title>');
    fs.writeFileSync(page, html.replace(/<title>/, () => '<title>' + mark));
  });
  console.log('Site built in ' + out);
  return 0;
}
module.exports = { main };
