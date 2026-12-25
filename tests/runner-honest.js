/* @proof @audit @validate — THE TEST RUN IS HONEST: run-tests.js does not take a test for passed when it is empty, checked nothing, stopped half way, checks less than it did before, or never ends */
/* Pure Node: runs run-tests.js on made-up tests in a folder of their own. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const RUN = path.resolve(__dirname, '..', 'run-tests.js'); let bad = 0, n = 0;
/* @proof — one check: says it and counts it */
const say = (what, ok, more) => { n++; if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + what + (ok ? '' : ' — ' + more)); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-run-')), counts = path.join(dir, 'counts.json');
/* @proof — one made-up test, run by itself: did the runner take it for passed, and what did it say */
const run = (name, code, known) => { const d = path.join(dir, name); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, name + '.js'), code); fs.writeFileSync(counts, JSON.stringify(known || { [name + '.js']: 1 }));
  const r = spawnSync(process.execPath, [RUN, '--dir', d, '--counts', counts, '--limit', '3'], { encoding: 'utf8', timeout: 30000 }); return { pass: r.status === 0, out: r.stdout + r.stderr }; };
const two = "console.log('  ✓ one'); console.log('  ✓ two');";
console.log('\n— the test run is honest —');
let r = run('good', two + ' process.exit(0);'); say('control: a test that checks two things and ends is passed', r.pass, r.out);
r = run('fails', two + " console.log('  ✗ three'); process.exit(1);"); say('one that says it failed is failed', !r.pass, r.out);
r = run('throws', two + " throw new Error('x');"); say('one that breaks is failed', !r.pass, r.out);
r = run('empty', ''); say('an empty file is not a pass', !r.pass && /empty\.js/.test(r.out), r.out);
r = run('nothing', "console.log('ALL PASS'); process.exit(0);"); say('one that checked nothing is not a pass, whatever it says', !r.pass && /checked nothing/.test(r.out), r.out);
r = run('half', two + " (async () => { await new Promise(() => {}); console.log('  ✓ three'); process.exit(0); })();"); say('one that stops half way without a word is not a pass', !r.pass && /half way/.test(r.out), r.out);
r = run('fewer', two + ' process.exit(0);', { 'fewer.js': 5 }); say('one that checked five things before and two now is not a pass', !r.pass && /5/.test(r.out), r.out);
r = run('swallowed', two + " console.log('  ✗ three'); process.exit(0);"); say('one that says a check failed and then ends well is not a pass', !r.pass, r.out);
for (const [k, c] of [['says false', "console.log('drawer adds up: false');"], ['counts failures', "console.log('2 FAILED');"], ['a cross inside a line', "console.log('money: ✗ wrong');"], ['a cross on the other output', "console.error('  ✗ three');"]]) { r = run('sly' + k.length, two + ' ' + c + ' process.exit(0);'); say('   also when it ' + k, !r.pass, r.out); }
r = run('unknown', two + ' process.exit(0);', {}); say('a new test must be written into the list of counts', !r.pass && /--write/.test(r.out), r.out);
const t0 = Date.now(); r = run('endless', two + ' setInterval(() => {}, 1000);'); say('one that never ends is stopped at the time limit', !r.pass && /time/.test(r.out) && Date.now() - t0 < 15000, r.out);
r = run('spins', two + ' for (;;) {}'); say('   also when it is busy and hears nothing', !r.pass && /time/.test(r.out), r.out);
const litter = path.join(path.dirname(RUN), 'hub-data-litter-' + process.pid);
r = run('litter', two + ' require("fs").mkdirSync(' + JSON.stringify(litter) + '); process.exit(0);'); fs.rmSync(litter, { recursive: true, force: true }); say('one that leaves something in the project folder is told, because the next test would find it', !r.pass && /left/.test(r.out) && r.out.includes(path.basename(litter)), r.out);
const list = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'tests-count.json'), 'utf8')), real = fs.readdirSync(__dirname).filter((f) => f.endsWith('.js'));
say('every test in this repo has its count, and it is not zero', real.every((f) => list[f] > 0) && Object.keys(list).every((f) => real.includes(f)), real.filter((f) => !(list[f] > 0)).join(' '));
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? '\n' + bad + ' FAILED' : '\nALL PASS (' + n + ' checks)'); process.exit(bad ? 1 : 0);
