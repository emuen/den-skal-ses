/* Browsers keep our files for ten minutes, so after a change a phone could run old and new files together. Each file is
   therefore asked for with a stamp of its content. index.html holds the whole list: the files name each other plainly
   ("./hat.js"), and the import map turns every name into the stamped address. The preloads fetch them all at once
   instead of one after the other. This check fails if a stamp is out of date; --write updates them. */
'use strict';
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const START = 'app.js';
const MODULES = /(<!-- modules[^>]*-->)[\s\S]*?( *<!-- \/modules -->)/;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

function stamped(file) {
  const sum = crypto.createHash('sha256').update(read(file)).digest('hex');
  return file + '?v=' + sum.slice(0, 8);
}

/* Every file the app consists of: the first one and all that it brings in. */
function modules(file, found = new Set()) {
  if (found.has(file)) return found;
  found.add(file);
  for (const [, name] of read(file).matchAll(/^(?:import|export)\b[^;]*?\bfrom '(\.[^']+)';/gm))
    modules(path.posix.join(path.posix.dirname(file), name), found);
  return found;
}

function moduleList() {
  const files = [...modules(START)].sort();
  const imports = Object.fromEntries(files.map((file) => ['./' + file, './' + stamped(file)]));
  const map = JSON.stringify({ imports }, null, 2).replace(/^/gm, '      ');
  return [
    '    <script type="importmap">',
    map,
    '    </script>',
    ...files.map((file) => '    <link rel="modulepreload" href="' + stamped(file) + '" />'),
  ].join('\n');
}

const page = read('index.html');
if (!MODULES.test(page)) throw new Error('index.html has lost the place for its list of files');
const now = page
  .replace(MODULES, (all, before, after) => before + '\n' + moduleList() + '\n' + after)
  .replace(
    /(<(?:script|link rel="stylesheet")[^>]* (?:src|href)=")([\w./-]+)(?:\?v=\w*)?"/g,
    (all, before, file) => before + stamped(file) + '"',
  );

if (process.argv.includes('--write')) {
  fs.writeFileSync(path.join(ROOT, 'index.html'), now);
} else if (now !== page) {
  console.log('index.html asks for older versions of the files. Run: node tests/stamp.js --write');
  process.exit(1);
}
console.log('every file is asked for by its content');
