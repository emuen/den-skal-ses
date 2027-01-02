/* Checks that the code follows the pattern in guide/structure.md. The project describes its own layers in harness.json,
   lowest first:
     "structure": {
       "layers": [
         { "name": "rules", "files": ["logic.js"] },
         { "name": "storage", "files": ["store.js"] },
         { "name": "components", "files": ["components/*.js"] },
         { "name": "screens", "files": ["screens/*.js"], "separate": true },
         { "name": "start", "files": ["app.js"] }
       ],
       "only": { "fetch(": ["storage"] },
       "documented": [{ "files": "components/*.js", "in": "design/system/components" }],
       "outside": ["config.js"]
     }
   separate    the files of the layer may not use each other
   only        words that may stand only in the layers named
   documented  every file has a folder of the same name with a README, and the other way round
   outside     published code that is no part of this, such as settings
   It reads JavaScript and TypeScript: import, export ... from, and require of a file of the project's own. */
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.js');

const CODE = /\.(?:m?js|ts|jsx|tsx)$/;
const OWN_PIECES = 5; // more than this in a file of a separate layer, and the reviewer is asked to look
const posix = path.posix;

/* "components/*.js" as a pattern. A * stands for part of one name, never for a folder. */
function matches(pattern, file) {
  const plain = (text) => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('^' + pattern.split('*').map(plain).join('[^/]*') + '$').test(file);
}

const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

/* The project's own files that a file uses. */
function used(file, text, files) {
  const code = withoutComments(text);
  const ways = [
    /^\s*(?:import|export)\b[^;'"]*?\bfrom\s*['"](\.[^'"]+)['"]/gm,
    /^\s*import\s*['"](\.[^'"]+)['"]/gm,
    /\b(?:import|require)\(\s*['"](\.[^'"]+)['"]/g,
  ];
  const names = ways.flatMap((way) => [...code.matchAll(way)].map((found) => found[1]));
  return [...new Set(names)].map((name) => {
    const to = posix.join(posix.dirname(file), name.replace(/\?.*$/, ''));
    return files.find((f) => f === to || f.replace(CODE, '') === to) || to;
  });
}

/* Goes round in a circle: the first such path found, or null. */
function circle(uses) {
  const done = new Set();
  function walk(file, way) {
    if (way.includes(file)) return [...way.slice(way.indexOf(file)), file];
    if (done.has(file)) return null;
    for (const next of uses[file] || []) {
      const found = walk(next, [...way, file]);
      if (found) return found;
    }
    done.add(file);
    return null;
  }
  for (const file of Object.keys(uses)) {
    const found = walk(file, []);
    if (found) return found;
  }
  return null;
}

/* All code in the project that the pattern could be about: what the layers name, and what is published. */
function codeFiles(root, published) {
  const skip = /^(?:node_modules|harness|openspec|\..*)$/;
  const files = fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => !skip.test(entry.name))
    .flatMap((entry) =>
      entry.isDirectory()
        ? fs
            .readdirSync(path.join(root, entry.name), { recursive: true })
            .map((f) => posix.join(entry.name, String(f).split(path.sep).join('/')))
        : [entry.name],
    )
    .filter((file) => CODE.test(file) && !/(?:^|\/)node_modules\//.test(file));
  const isPublished = (file) => (published || []).some((p) => matches(p, file) || file.startsWith(p + '/'));
  return { files, isPublished };
}

/* { problems, notes }: problems stop, notes are for the reviewer. */
function look(root, c) {
  const s = c.structure;
  const problems = [];
  const notes = [];
  const { files, isPublished } = codeFiles(root, c.publish);
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  const layersOf = (file) => s.layers.filter((layer) => layer.files.some((p) => matches(p, file)));
  const layerOf = (file) => s.layers.indexOf(layersOf(file)[0]);
  const isOutside = (file) => (s.outside || []).some((p) => matches(p, file));

  s.layers.forEach((layer) =>
    layer.files
      .filter((p) => !files.some((file) => matches(p, file)))
      .forEach((p) =>
        problems.push('harness.json: the layer "' + layer.name + '" names ' + p + ', which does not exist'),
      ),
  );
  files
    .filter((file) => layersOf(file).length > 1)
    .forEach((file) => problems.push(file + ' is in more than one layer'));
  files
    .filter((file) => isPublished(file) && !layersOf(file).length && !isOutside(file))
    .forEach((file) =>
      problems.push(file + ' is in no layer: put it where it belongs, or give it one in harness.json'),
    );

  const inLayers = files.filter((file) => layersOf(file).length);
  const uses = {};
  inLayers.forEach((file) => {
    const mine = s.layers[layerOf(file)];
    const text = read(file);
    uses[file] = used(file, text, files);
    uses[file].forEach((other) => {
      const theirs = s.layers[layerOf(other)];
      if (!theirs) problems.push(file + ' uses ' + other + ', which is in no layer');
      else if (layerOf(other) > layerOf(file))
        problems.push(
          file + ' (' + mine.name + ') uses ' + other + ' (' + theirs.name + '): it may only use what lies below it',
        );
      else if (theirs === mine && mine.separate)
        problems.push(
          file +
            ' uses ' +
            other +
            ': ' +
            mine.name +
            ' do not borrow from each other. What both need is a file of its own, further down',
        );
    });
    Object.entries(s.only || {}).forEach(([word, allowed]) => {
      if (!allowed.includes(mine.name) && withoutComments(text).includes(word))
        problems.push(file + ' (' + mine.name + ') contains "' + word + '", which belongs in: ' + allowed.join(', '));
    });
    const pieces = (text.match(/^(?:async )?function\b|^const [\w$]+ = (?:async )?(?:\([^)]*\)|[\w$]+) =>/gm) || [])
      .length;
    if (mine.separate && pieces > OWN_PIECES)
      notes.push(file + ' has ' + pieces + ' pieces of its own: is one of them a component?');
  });
  const round = circle(uses);
  if (round) problems.push('these use each other in a circle: ' + round.join(' → '));

  (s.documented || []).forEach((rule) => {
    const plain = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const folder = path.join(root, rule.in);
    const described = fs.existsSync(folder)
      ? fs.readdirSync(folder).filter((name) => fs.existsSync(path.join(folder, name, 'README.md')))
      : [];
    const built = files.filter((file) => matches(rule.files, file));
    const nameOf = (file) => posix.basename(file).replace(CODE, '');
    built
      .filter((file) => !described.some((name) => plain(name) === plain(nameOf(file))))
      .forEach((file) => problems.push(file + ' is not described in ' + rule.in));
    described
      .filter((name) => !built.some((file) => plain(name) === plain(nameOf(file))))
      .forEach((name) =>
        problems.push(rule.in + '/' + name + ' describes something that has no file of its own in ' + rule.files),
      );
  });
  return { problems, notes, count: inLayers.length };
}

/* As the check prints it. Notes are shown also when all is well. */
function check(root, c) {
  const { problems, notes, count } = look(root, c);
  const lines = problems.length
    ? [...problems, 'The pattern: harness/guide/structure.md']
    : [count + ' files follow the pattern'];
  return { ok: !problems.length, notes, output: lines.join('\n') };
}

/* What is wrong with the settings themselves, in words. */
function settingsProblems(s) {
  if (!s) return [];
  if (!Array.isArray(s.layers) || !s.layers.length) return ['harness.json: "structure" needs "layers"'];
  const names = s.layers.map((layer) => layer.name);
  const out = s.layers
    .filter((layer) => !layer.name || !Array.isArray(layer.files) || !layer.files.length)
    .map(() => 'harness.json: every layer in "structure" needs a "name" and "files"');
  if (new Set(names).size !== names.length) out.push('harness.json: two layers have the same name');
  Object.values(s.only || {})
    .flat()
    .filter((name) => !names.includes(name))
    .forEach((name) => out.push('harness.json: "structure" names the layer "' + name + '", which is not there'));
  return out;
}

/* Which parts of the pattern became easier to pass. Only the owner may do that. */
function loosened(before, after) {
  if (!before) return [];
  if (!after) return ['the check of how the code is split was removed'];
  const out = [];
  const names = (s) => s.layers.map((layer) => layer.name);
  const kept = names(before).filter((name) => names(after).includes(name));
  const still = names(after).filter((name) => kept.includes(name));
  names(before)
    .filter((name) => !kept.includes(name))
    .forEach((name) => out.push('the layer "' + name + '" was removed'));
  if (kept.join() !== still.join()) out.push('the layers of the code changed places');
  before.layers
    .filter((layer) => layer.separate && !(after.layers.find((l) => l.name === layer.name) || {}).separate)
    .forEach((layer) => out.push('files in "' + layer.name + '" may now use each other'));
  Object.entries(before.only || {}).forEach(([word, allowed]) => {
    const now = (after.only || {})[word];
    if (!now || now.some((name) => !allowed.includes(name))) out.push('"' + word + '" may now stand in more places');
  });
  if ((after.documented || []).length < (before.documented || []).length)
    out.push('components no longer have to be described');
  (after.outside || [])
    .filter((file) => !(before.outside || []).includes(file))
    .forEach((file) => out.push(file + ' is left out of the check of how the code is split'));
  return out;
}

module.exports = { look, check, settingsProblems, loosened };
