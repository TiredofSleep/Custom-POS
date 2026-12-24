/* @proof @auction @seo — the site directory throws on our own bad url but only drops a bad entry in untrusted data, never links a site to itself, and escapes its cross-links */
/* Network directory / cross-link webring (auction pack): the proofs. Pure Node, no browser.
   The library is packs/auction/directory.js — the light hub that lists participating sites so each one can render a
   crawlable "Related auctions" strip (inbound links that lift the whole network's SEO) and a discovery page can load
   every feed. Headline guards: P1 (buildDirectory is STRICT — throws on a bad url, defaults the feed url),
   P2 (validateDirectory is FORGIVING — drops a bad entry, never throws), P3 (relatedTo excludes self and ranks
   verified first), P4 (relatedTo prefers the same category when asked), P5 (renderCrossLinks emits crawlable,
   escaped, DOFOLLOW links), P6 (feedUrls lists each site's feed — the tie to discovery). Every proof carries
   NEGATIVE CONTROLS: a copy with one rule broken whose own check must FAIL. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'auction', 'directory.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console, window: undefined, require: undefined, URL: URL };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'directory.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in directory.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'directory.mutant.js');
}

/* sane() builds a directory from ONE good site — a path every mutation below either leaves alone or only loosens, so
   a well-formed site still yields one entry with its host derived. */
function sane(F) {
  try { const d = F.buildDirectory([{ name: 'A', url: 'https://a.example' }]);
    return d.sites.length === 1 && d.sites[0].host === 'a.example'; }
  catch (e) { return false; }
}
function throws(fn) { try { fn(); return false; } catch (e) { return true; } }
function run(check, arg) {
  try { const v = check(arg); return v === true ? { pass: true, why: '' } : { pass: false, why: String(v) }; }
  catch (e) { return { pass: false, why: 'threw ' + (e && e.message) }; }
}
function expectAll(rows) {
  for (const [label, got, want] of rows) {
    if (JSON.stringify(got) !== JSON.stringify(want)) return label + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want);
  }
  return true;
}

let failed = 0, proofs = 0, controls = 0;
function proof(id, title, prevents, check, mutations) {
  proofs++;
  const out = []; let ok = true;
  for (const [name, lib] of [['the library', LIB], ['the unbroken source in a fresh context', BASE]]) {
    const r = run(check, lib);
    if (!r.pass) { ok = false; out.push('      FAILED on ' + name + ': ' + r.why); }
  }
  if (!mutations.length) { ok = false; out.push('      NO NEGATIVE CONTROL: a proof that cannot fail is not evidence'); }
  for (const m of mutations) {
    controls++;
    let F;
    try { F = mutant(m.find, m.repl); } catch (e) { ok = false; out.push('      CONTROL NOT BUILT (' + m.why + '): ' + e.message); continue; }
    if (!sane(F)) { ok = false; out.push('      CONTROL INVALID (' + m.why + '): the broken copy no longer does plain work'); continue; }
    const r = run(check, F);
    if (r.pass) { ok = false; out.push('      CONTROL DID NOT TRIP (' + m.why + '): the check still passed with the rule broken'); }
  }
  if (!ok) failed++;
  console.log((ok ? '\u2713' : '\u2717') + ' P' + id + ' ' + title);
  if (prevents) console.log('    prevents: ' + prevents);
  out.forEach(l => console.log(l));
}

proof(1, 'buildDirectory is strict: throws on a bad url, defaults the feed url',
  'a malformed site shipping in our own published directory',
  (F) => {
    const d = F.buildDirectory([{ name: 'A', url: 'https://a.example/', category: 'estate' }]);
    return expectAll([
      ['directory kind', d.directory, 'custompos-auction-directory'],
      ['one site', d.sites.length, 1],
      ['host derived', d.sites[0].host, 'a.example'],
      ['feed url defaulted', d.sites[0].feedUrl, 'https://a.example/.well-known/custompos-auction.json'],
      ['throws on a bad url', throws(() => F.buildDirectory([{ name: 'A', url: 'not-a-url', feedUrl: 'https://a.example/f.json' }])), true],
    ]);
  },
  [{ find: 'if (!isHttpUrl(s.url)) throw', repl: 'if (false) throw', why: 'bad urls accepted into the directory' }]);

proof(2, 'validateDirectory is forgiving: drops a bad entry and never throws',
  'a broken or hostile hub directory crashing every site that reads it',
  (F) => {
    const v = F.validateDirectory({ directory: 'custompos-auction-directory', sites: [
      { name: 'Good', url: 'https://good.example' }, { name: '', url: 'https://bad.example', feedUrl: 'https://bad.example/f.json' }] });
    return expectAll([
      ['ok false (a problem was found)', v.ok, false],
      ['only the good entry kept', v.sites.length, 1],
      ['kept the good host', v.sites[0].host, 'good.example'],
    ]);
  },
  [{ find: 'msg: "needs a name and a valid url" }); return; }', repl: 'msg: "needs a name and a valid url" }); }', why: 'a bad entry is no longer dropped' }]);

proof(3, 'relatedTo excludes self and ranks verified sites first',
  'a site linking to itself, or burying boarded (verified) peers below unverified ones',
  (F) => {
    const dir = F.buildDirectory([
      { name: 'Self', url: 'https://self.example' },
      { name: 'Able Unverified', url: 'https://able.example', verified: false },
      { name: 'Zed Verified', url: 'https://zed.example', verified: true }]);
    const rel = F.relatedTo(dir, 'https://self.example', {});
    return expectAll([
      ['self excluded', rel.some(s => s.host === 'self.example'), false],
      ['two peers', rel.length, 2],
      ['verified peer first (despite later name)', rel[0].host, 'zed.example'],
    ]);
  },
  [{ find: 'return s.host && s.host !== selfHost;', repl: 'return s.host && true;', why: 'self is no longer excluded' },
   { find: 'if ((!!b.verified) - (!!a.verified)) return (!!b.verified) - (!!a.verified);', repl: 'if (false) return 0;', why: 'verified sites no longer rank first' }]);

proof(4, 'relatedTo prefers the same category when asked',
  'cross-links ignoring relevance, so a furniture sale links to unrelated sales first',
  (F) => {
    const dir = F.buildDirectory([
      { name: 'Self', url: 'https://self.example' },
      { name: 'Able Tools', url: 'https://able.example', category: 'tools' },
      { name: 'Zed Furniture', url: 'https://zed.example', category: 'furniture' }]);
    const rel = F.relatedTo(dir, 'https://self.example', { category: 'furniture' });
    return expectAll([['same-category peer first (despite later name)', rel[0].host, 'zed.example']]);
  },
  [{ find: 'if (cat) { var ac = a.category === cat ? 1 : 0, bc = b.category === cat ? 1 : 0; if (bc - ac) return bc - ac; }', repl: 'if (false) { }', why: 'category relevance ignored in ranking' }]);

proof(5, 'renderCrossLinks emits crawlable, escaped, DOFOLLOW links',
  'an un-crawlable strip (or a nofollow that blocks the link equity the webring exists for), or a lot name breaking the markup',
  (F) => {
    const html = F.renderCrossLinks([{ name: 'A<b>Co', url: 'https://a.example', category: 'furniture', verified: true }]);
    return expectAll([
      ['real href to the peer', html.includes('href="https://a.example"'), true],
      ['name escaped', html.includes('A&lt;b&gt;Co'), true],
      ['no raw markup from the name', html.includes('<b>'), false],
      ['dofollow (no nofollow)', /nofollow/.test(html), false],
      ['is a nav', html.includes('<nav'), true],
    ]);
  },
  [{ find: '.replace(/</g, "&lt;")', repl: '.replace(/</g, "<")', why: 'escaping off, names leak into markup' },
   { find: '\'<li><a href="\' + escHtml(s.url) + \'" rel="noopener">\'', repl: '\'<li><a href="#" rel="noopener">\'', why: 'cross-links go nowhere' }]);

proof(6, 'feedUrls lists each site\u2019s feed (the tie to cross-site discovery)',
  'a discovery page with no way to learn which feeds exist',
  (F) => {
    const d = F.buildDirectory([
      { name: 'A', url: 'https://a.example' },
      { name: 'B', url: 'https://b.example', feedUrl: 'https://b.example/feed.json' }]);
    return expectAll([['feed urls', F.feedUrls(d), ['https://a.example/.well-known/custompos-auction.json', 'https://b.example/feed.json']]]);
  },
  [{ find: 'return s.feedUrl || defaultFeedUrl(s.url);', repl: 'return "BROKEN";', why: 'feed urls not reported to discovery' }]);

console.log('\n' + (failed ? '\u2717 ' + failed + ' of ' + proofs : '\u2713 ' + proofs) + ' proofs, ' + controls + ' negative controls, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
