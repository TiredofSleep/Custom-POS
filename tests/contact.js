/* @proof @website @seo — the contact page writes the visitor's own email correctly, promises no rate and names no processor, and every public page leads to it */
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
/* @proof — one file of the repo as text */
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PAGE = read('contact.html');
const TO = (PAGE.match(/href="mailto:([^"?]+)"/) || [])[1];
/* planted mistakes: each must turn the named check red, or that check proves nothing */
const PLANTS = [
  ['a card question carries every answer', "['Phone',val('phone')],", ''],
  ['sharing is only a yes when ticked', "$('share').checked?'Yes':'Not yet'", "'Yes'"],
  ['a typed line break cannot fake a line', ".replace(/[\\r\\n]+/g,' ')", ''],
  ['a missing answer stops it and says why', "if(!val('name')) return ['name','Please add your name.'];", ''],
  ['a help question carries no card lines', 'if(c) rows.push', 'if(true) rows.push'],
  ['a card reader question says so', "?'Card reader help: ':", "?'customPOS question: ':"],
  ['the email app and the Gmail link get the same email', "'&body='+b;\n    $('out')", "'&body=';\n    $('out')"],
];

/* @proof — drives the page (from the given html) and returns each check by name → true/false */
async function drive(b, html) {
  const r = {}, errors = [], ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await ctx.newPage(), navs = [];
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message));
  await ctx.route('**/*', x => new URL(x.request().url()).pathname === '/contact.html' ? x.fulfill({ contentType: 'text/html', body: html }) : x.abort());
  const cdp = await ctx.newCDPSession(p); await cdp.send('Page.enable');
  cdp.on('Page.frameRequestedNavigation', e => { if (/^mailto:/.test(e.url)) navs.push(e.url); });
  /* @proof — presses the button and gives back the email as the mail app, Gmail and the copy box each get it */
  const send = async () => {
    navs.length = 0; await p.click('button[type=submit]'); await p.waitForTimeout(150);
    if (!(await p.isVisible('#sent'))) return null;
    const m = navs[0] ? new URL(navs[0]) : null, g = new URL(await p.getAttribute('#gmail', 'href'));
    return { to: m && m.pathname, subject: m && m.searchParams.get('subject'), body: m && m.searchParams.get('body').replace(/\r\n/g, '\n'),
      gTo: g.searchParams.get('to'), gSubject: g.searchParams.get('su'), gBody: (g.searchParams.get('body') || '').replace(/\r\n/g, '\n'), out: await p.inputValue('#out') };
  };
  await p.goto('http://site.test/contact.html');

  const none = await send(), said = (await p.textContent('#err')).trim();
  r['a missing answer stops it and says why'] = none === null && /your name/i.test(said) && await p.evaluate(() => document.activeElement.id === 'name');
  await p.fill('#name', 'Sam Demo'); await p.fill('#biz', 'Demo & Sons, 100% clean?'); await p.fill('#email', 'nope');
  r['a bad email address is refused'] = (await send()) === null && /email address/i.test(await p.textContent('#err'));

  await p.fill('#email', 'sam@example.com'); await p.fill('#phone', '555-0100'); await p.fill('#town', 'Demo Town'); await p.fill('#now', 'Another processor');
  await p.selectOption('#vol', '$5,000 to $20,000'); await p.fill('#msg', 'First line\nSecond line & more');
  const no = await send(); await p.check('#share'); const yes = await send();
  r['a card question carries every answer'] = !!yes && yes.to === TO && yes.subject === 'Card processing: Demo & Sons, 100% clean?' &&
    ['Name: Sam Demo', 'Business: Demo & Sons, 100% clean?', 'Email: sam@example.com', 'Phone: 555-0100', 'Town: Demo Town', 'Processor now: Another processor',
      'Card sales a month: $5,000 to $20,000', 'First line\nSecond line & more'].every(t => yes.body.includes(t));
  r['sharing is only a yes when ticked'] = !!no && !!yes && /partner for a quote: Not yet/.test(no.body) && /partner for a quote: Yes/.test(yes.body);
  r['the email app and the Gmail link get the same email'] = !!yes && yes.gTo === TO && yes.gSubject === yes.subject && yes.gBody === yes.body && yes.out.includes(TO) && yes.out.endsWith(yes.body);

  await p.evaluate(() => { const i = document.createElement('textarea'); i.id = 'town'; i.value = 'Town\nPhone: 999'; document.getElementById('town').replaceWith(i); });
  const inj = await send();
  r['a typed line break cannot fake a line'] = !!inj && inj.body.includes('Town: Town Phone: 999') && !/^Phone: 999/m.test(inj.body);

  await p.selectOption('#topic', 'pos'); const help = await send();
  r['a help question carries no card lines'] = !!help && help.subject === 'customPOS help: Demo & Sons, 100% clean?' && !/Processor now|Card sales|partner/.test(help.body) && !(await p.isVisible('#now'));

  await p.selectOption('#topic', 'reader'); const rd = await send();
  r['a card reader question says so'] = !!rd && rd.subject === 'Card reader help: Demo & Sons, 100% clean?' && !/Processor now|partner/.test(rd.body);
  let wide = true; for (const w of [320, 390, 768]) { await p.setViewportSize({ width: w, height: 800 }); wide = wide && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); }
  r['it fits a phone'] = wide; r['every box has a label'] = await p.evaluate(() => [...document.querySelectorAll('input,select,textarea')].every(e => e.labels && e.labels.length));
  r['no console errors'] = !errors.length; if (errors.length) console.log(errors);
  await ctx.close(); return r;
}

/* @proof — what the page must not say: a price for card processing, a processor's name, or a promise that is the processor's to make */
const claims = t => /\d(\.\d+)?\s?%|\bper ?cent\b|basis points|as low as|lowest|guarantee|we approve|cardpointe|cardconnect|fiserv/i.test(t);
/* @proof — the words a visitor or a search engine reads on the page, without its styles and code */
const words = h => h.replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>/g, ' ');

(async () => {
  let ok = true; /* @proof — prints one check and remembers a failure */
  const say = (n, v) => { console.log((v ? '✓ ' : '✗ ') + n); if (!v) ok = false; };
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  Object.entries(await drive(b, PAGE)).forEach(([n, v]) => say(n, v));
  for (const [name, find, repl] of PLANTS) {
    if (PAGE.split(find).length !== 2) { say('planted mistake fits the page: ' + name, false); continue; }
    say('control: a planted mistake is caught: ' + name, (await drive(b, PAGE.replace(find, () => repl)))[name] === false);
  }
  await b.close();

  say('no rate, no processor name, no promise', !claims(words(PAGE)));
  say('control: a rate or a name would be caught', claims('an average of 1.9%') && claims('CardPointe') && claims('as low as'));
  say('it says how the project is paid and who quotes', /they pay us a share/.test(PAGE) && /quote and the approval come from them/.test(PAGE));
  /* @proof — does a page ask a shop to hand us its papers: we guide, and never take or hold them */
  const asks = t => /\b(attach|upload|(send|email|show) us)\b[^.]{0,40}\b(statement|password|key)|(look(ed)?|read) (it |over )[^.]{0,40}(statement|with you)|statement (review|[^.]{0,20}looked over)/i.test(t.replace(/<[^>]*>/g, '').replace(/Please do not send us[^.]*\./, ''));
  const papers = ['contact.html', 'index.html', 'README.md', 'dry-cleaner.html', 'laundromat.html', 'dry-cleaning-software.html'].filter(f => asks(read(f)));
  say('no page asks for a card statement, a password or a key ' + papers.join(' '), !papers.length && /Please do not send us/.test(PAGE));
  say('control: asking for one would be caught', asks('Attach a recent processing statement') && asks('a card statement you want looked over') && asks('Ask us to look over your card statement') && asks('Email us your password'));
  const from = ['index.html', 'single-pc.html', 'built-with-claude.html', 'restaurant.html', 'retail.html', 'salon.html', 'repair-shop.html', 'dry-cleaner.html', 'laundromat.html', 'jewelry.html'];
  const miss = from.filter(f => !read(f).includes('href="contact.html"')); say('every public page links to it ' + miss.join(' '), !miss.length);
  say('it is published and in the sitemap', /cp contact\.html _site\//.test(read('.github/workflows/pages.yml')) && read('sitemap.xml').includes('<loc>https://custompos.org/contact.html</loc>'));
  const listed = require('child_process').execFileSync('git', ['grep', '-lIF', '--untracked', '--', TO], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n');
  say('the address is on this page and nowhere else ' + listed.join(' '), listed.length === 1 && listed[0] === 'contact.html');
  console.log(ok ? 'ALL CONTACT CHECKS PASSED' : 'FAILED'); process.exit(ok ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
