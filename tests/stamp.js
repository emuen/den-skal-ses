/* Browsers keep our files for ten minutes, so after a change a phone could run old and new files together. Each file is
   therefore asked for with a stamp of its content. This check fails if a stamp is out of date; --write updates them. */
"use strict";
const fs = require('fs'), crypto = require('crypto'), path = require('path');
const at = f => path.join(__dirname, '..', f), html = fs.readFileSync(at('index.html'), 'utf8');
const now = html.replace(/(src|href)="([\w./-]+\.(?:js|css))(?:\?v=\w*)?"/g, (m, how, f) => how + '="' + f + '?v=' + crypto.createHash('sha256').update(fs.readFileSync(at(f))).digest('hex').slice(0, 8) + '"');
if (process.argv.includes('--write')) fs.writeFileSync(at('index.html'), now);
else if (now !== html) { console.log('index.html asks for older versions of the files. Run: node tests/stamp.js --write'); process.exit(1); }
console.log('every file is asked for by its content');
