#!/usr/bin/env node
/* @build @builder — make the one-file builder: the engine and the facts bundle packed inside it, so it works with no server */
/*
  Build the SELF-CONTAINED builder: dist/custompos.html
  =====================================================
  Embeds the engine (pos.html) into the builder (builder.html) so the whole thing is ONE file that
  works with no server — open it anywhere, or host it as customPOS.com. The builder normally fetches
  pos.html; here we inline it as window.__ENGINE_SRC__ (UTF-8-safe base64) so no network is needed.

  Run:  node build.js            ->   dist/custompos.html
        node build.js <folder>   ->   <folder>/custompos.html
*/
'use strict';
const fs = require('fs');
const path = require('path');
const root = __dirname;

const engine  = fs.readFileSync(path.join(root, 'pos.html'), 'utf8');
let   builder = fs.readFileSync(path.join(root, 'builder.html'), 'utf8');

// The builder loads the shared import core (HubImport) for its "Bring your data" step via
// <script src="packs/shared/import.js">. That external reference can't resolve in a standalone file, so inline
// the library in place of the tag — one source of truth (packs/shared/import.js), no network needed offline.
const importLib = fs.readFileSync(path.join(root, 'packs', 'shared', 'import.js'), 'utf8');
const importTag = '<script src="packs/shared/import.js"></script>';
const importInline = '<script>\n' + importLib.replace(/<\/script/gi, '<\\/script') + '\n</script>';
if (builder.indexOf(importTag) < 0) throw new Error('builder.html is missing the expected import.js <script src> tag');
builder = builder.replace(importTag, importInline);

const b64 = Buffer.from(engine, 'utf8').toString('base64');
// UTF-8-safe decode at runtime (pos.html has emoji/accents); base64 avoids any </script> breakage
const inject = '<script>window.__ENGINE_SRC__ = new TextDecoder().decode(Uint8Array.from(atob("'
  + b64 + '"), c=>c.charCodeAt(0)));<\/script>\n';

// Stage 2 (docs/V2-MODULAR-IMPORT.md): the v2 engine for a browser, which the builder puts into a 'several stations' download.
// The repo keeps it beside pos.html (facts.bundle.js, kept fresh by tests/facts-engine.js) for the hosted builder to fetch; here it
// is inlined the same UTF-8-safe way, built fresh from facts/.
const factsBundle = require('./facts/bundle').build();
const inject2 = '<script>window.__FACTS_BUNDLE__ = new TextDecoder().decode(Uint8Array.from(atob("'
  + Buffer.from(factsBundle, 'utf8').toString('base64') + '"), c=>c.charCodeAt(0)));<\/script>\n';

const out = builder.replace('<script>', inject + inject2 + '<script>');   // prepend before the builder's own script
const folder = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'dist');
fs.mkdirSync(folder, { recursive: true });
const dest = path.join(folder, 'custompos.html');
fs.writeFileSync(dest, out);
console.log('wrote ' + path.relative(root, dest) + ' (' + out.length + ' bytes, engine ' + engine.length + ' inlined)');
