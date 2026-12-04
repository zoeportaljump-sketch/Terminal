// Daily scan for the Core-Satellite profile. Runs the encrypted scan script in a headless browser on the price site,
// fills fair values from the analyst average target, and writes site/data.js and the state files.
// Prints only counts: the workflow log of a public repository can be read by anyone.
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const SCAN = fs.readFileSync(process.env.SCAN_FILE, 'utf8');
const TEST = process.env.SCAN_TEST === '1';
// prep: the morning look at what today's close may confirm. It saves a provisional list and nothing else.
const PREP = process.env.SCAN_MODE === 'prep';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const nyDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
const st = JSON.parse(fs.readFileSync('state/scan.json', 'utf8'));
// a second run on the same day starts again from the state saved before that day's first run
const again = st.date === nyDay;
if (PREP && again) { console.log('today is already confirmed, no prep needed'); process.exit(0); }
let BOOK = fs.readFileSync(again ? 'state/book_prev.txt' : 'state/book.txt', 'utf8').trim();
// only analyst-target values are kept in the public state
BOOK = BOOK.replace(/'fvc':'([^']*)'/, (m, s) => "'fvc':'" + s.split(';').filter((x) => x.split(':')[3] === 'A').join(';') + "'");
const t0 = Date.now(), say = (m) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's ' + m);

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const ctx = await browser.newContext({ userAgent: UA, locale: 'en-US', timezoneId: 'America/New_York' });
const page = await ctx.newPage();
// the page's own buy and sell boxes and holdings, read from a copy of the site on disk
async function boxes(dir) {
  const pg = await ctx.newPage();
  try {
    await pg.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await pg.goto('file://' + fs.realpathSync(dir) + '/index.html');
    await pg.waitForFunction(() => window.PLPOS && document.querySelector('.kob.buy') && document.querySelector('.kmv b, .kmvl .kmuted'), null, { timeout: 40000 });
    return await pg.evaluate(() => {
      const rows = (k) => [...document.querySelectorAll('.kob.' + k + ' .kor')].map((r) => ({ t: r.querySelector('b').textContent, a: r.querySelector('span').textContent, b: r.querySelector('em').textContent })).filter((x) => /^[A-Z0-9.\-]{1,8}$/.test(x.t));
      return { buy: rows('buy'), sell: rows('sell'), held: [...new Set(window.PLPOS.map((p) => p.r.t).concat([...document.querySelectorAll('.kmv b')].map((x) => x.textContent)))].filter((t) => /^[A-Z0-9.\-]{1,8}$/.test(t)).sort() };
    });
  } finally { await pg.close(); }
}
try {
  for (const u of ['https://fc.yahoo.com/', 'https://finance.yahoo.com/quote/SPY/']) await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {});
  await page.goto('https://query1.finance.yahoo.com/v8/finance/chart/SPY?range=5d&interval=1d', { waitUntil: 'domcontentloaded', timeout: 45000 });
  const ready = await page.evaluate((s) => (0, eval)(s), SCAN);
  if (ready !== 'READY') throw new Error('script did not start');
  const step = (fv) => page.evaluate(([b, f]) => window.__srdStep((0, eval)('(' + b + ')'), false, f), [BOOK, fv]);
  let r = await step('?'), n = 0;
  while (/^PROGRESS/.test(r) && n++ < 60) { if (n % 5 === 0) say('step ' + n); r = await step('?'); }
  if (!/^NEEDFV:/.test(r)) throw new Error('unexpected step result');
  const need = r.slice(7).split(',').filter(Boolean);
  say('prices done, fair values for ' + need.length);
  // analyst average target as the fair value, marked A
  const fvs = await page.evaluate(async (list) => {
    let crumb = '';
    try { crumb = await fetch('/v1/test/getcrumb', { credentials: 'include' }).then((x) => x.text()); } catch (e) { return ''; }
    const out = []; let i = 0;
    async function w() {
      while (i < list.length) {
        const t = list[i++];
        try {
          const q = await fetch('/v10/finance/quoteSummary/' + t + '?modules=financialData&crumb=' + encodeURIComponent(crumb), { credentials: 'include' }).then((x) => x.json());
          const f = q.quoteSummary.result[0].financialData, tp = f.targetMeanPrice && f.targetMeanPrice.raw, d = window.__srd.day[t], c = d && d.b.c[d.b.c.length - 1];
          if (tp && c) out.push(t + ':' + tp.toFixed(2) + ':' + ((tp / c - 1) * 100).toFixed(1) + ':A');
        } catch (e) { /* none for this one */ }
      }
    }
    await Promise.all([w(), w(), w(), w()]);
    return out.join(';');
  }, need).catch(() => '');
  const done = await step(fvs);
  const m = /^DONE@@DATA@@([\s\S]*)@@BOOK@@([\s\S]*)@@NOTE@@/.exec(done);
  if (!m) throw new Error('no result');
  let data = m[1], book = m[2];
  // no third-party values in the public copy
  data = data.replace(/'fl':'([A-Z]?)'/g, (x, l) => (l === 'A' || l === '' ? x : "'fl':''"));
  if (!data.startsWith('var SNAP={') || !data.endsWith('};') || data.includes('"') || !book.startsWith('{') || !book.endsWith('}')) throw new Error('result failed its checks');
  const asof = (/'asof':'([\d-]+)'/.exec(data) || [])[1] || '';
  const res = { date: nyDay, asof, at: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000), fair: fvs ? fvs.split(';').length : 0, need: need.length, bytes: data.length };
  if (TEST) { fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/test.json', JSON.stringify(res, null, 1)); say('test run, nothing saved'); }
  else if (PREP) {
    if (asof !== nyDay) say('no bar for today yet, prep skipped');
    else {
      const tmp = fs.mkdtempSync((process.env.RUNNER_TEMP || '/tmp') + '/prep-');
      fs.cpSync('site', tmp, { recursive: true }); fs.writeFileSync(tmp + '/prep.js', 'var PREP=null;'); fs.writeFileSync(tmp + '/data.js', data);
      const P = await boxes(tmp), O = await boxes('site'), had = new Set(O.sell.map((x) => x.t + ' ' + x.a));
      const prep = { date: nyDay, at: new Date().toISOString(), buy: P.buy, sell: P.sell.filter((x) => !had.has(x.t + ' ' + x.a)) };
      fs.writeFileSync('state/prep.json', JSON.stringify(prep));
      fs.writeFileSync('site/prep.js', 'var PREP=' + JSON.stringify(prep).replace(/"/g, "'") + ';');
      say('prep saved: ' + prep.buy.length + ' to buy, ' + prep.sell.length + ' to sell');
    }
  } else {
    if (!again) fs.copyFileSync('state/book.txt', 'state/book_prev.txt');
    fs.writeFileSync('state/book.txt', book);
    fs.writeFileSync('site/data.js', data);
    fs.writeFileSync('state/scan.json', JSON.stringify({ ...res, source: 'github' }, null, 1));
    say('saved, data as of ' + asof);
    // what the page now shows: the stocks it holds (so the price refresh can quote them) and today's buy and sell boxes
    try {
      const O = await boxes('site');
      if (O.held.length) fs.writeFileSync('state/held.json', JSON.stringify(O.held));
      fs.writeFileSync('state/signal.json', JSON.stringify({ date: nyDay, asof, at: new Date().toISOString(), buy: O.buy, sell: O.sell }));
      say('held ' + O.held.length + ', buy ' + O.buy.length + ', sell ' + O.sell.length);
    } catch (e) { say('page lists skipped'); }
  }
} catch (e) {
  console.log('::error::scan failed: ' + (e && e.name) + ' ' + String((e && e.message) || '').split('\n')[0].slice(0, 120));
  if (TEST) { fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/test.json', JSON.stringify({ failed: String((e && e.message) || '').split('\n')[0].slice(0, 200), seconds: Math.round((Date.now() - t0) / 1000) })); }
  process.exitCode = 1;
} finally { await browser.close(); }
