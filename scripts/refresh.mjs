// Reads portfolios.json, fetches daily prices and writes site/wl.js.
// Exits 0 with no file written when the price source cannot be reached, so the last good file stays in place.
import fs from 'node:fs';

const LISTS = JSON.parse(fs.readFileSync(new URL('../portfolios.json', import.meta.url), 'utf8'));
const OUT = new URL('../site/wl.js', import.meta.url);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DIAG = {};
let EXT = '';
const FILLED = {};
async function chart(t, range, iv = '1d', more = '') {
  let err;
  for (let n = 0; n < 4; n++) {
    try {
      const r = await fetch('https://query' + (n % 2 ? 2 : 1) + '.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(t) + '?range=' + range + '&interval=' + iv + more, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!r.ok) throw new Error(t + ' HTTP ' + r.status);
      const x = (await r.json()).chart.result[0], q = x.indicators.quote[0], off = x.meta.gmtoffset, B = [];
      const day = (ts) => new Date((ts + off) * 1000).toISOString().slice(0, 10);
      for (let i = 0; i < (x.timestamp || []).length; i++) if (q.close[i] != null) B.push({ ts: x.timestamp[i], d: day(x.timestamp[i]), o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], v: q.volume[i] });
      return { B, m: x.meta, day, nulls: (x.timestamp || []).length - B.length };
    } catch (e) { err = e; await sleep(1500 * (n + 1)); }
  }
  throw err;
}
// Long history, with the latest month and the live quote laid over it: the long request can miss recent days.
async function bars(t) {
  const L = await chart(t, '5y'); await sleep(200);
  const S = await chart(t, '1mo'), by = new Map();
  for (const b of L.B) by.set(b.d, b);
  for (const b of S.B) by.set(b.d, b);
  // Days the daily requests left empty are rebuilt from hourly bars.
  if (S.nulls > 0 && !/=X$/.test(t)) {
    try {
      await sleep(150);
      const H = await chart(t, '1mo', '1h'), g = new Map();
      for (const b of H.B) { const d = g.get(b.d); if (!d) g.set(b.d, { d: b.d, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 }); else { d.h = Math.max(d.h, b.h); d.l = Math.min(d.l, b.l); d.c = b.c; d.v += b.v || 0; } }
      for (const [d, b] of g) if (!by.has(d)) { by.set(d, b); FILLED[t] = (FILLED[t] || 0) + 1; }
    } catch (e) { /* the gap stays */ }
  }
  const m = S.m;
  if (m.regularMarketPrice != null && m.regularMarketTime) {
    const d = S.day(m.regularMarketTime), b = by.get(d) || { d, o: m.regularMarketPrice, h: m.regularMarketDayHigh ?? m.regularMarketPrice, l: m.regularMarketDayLow ?? m.regularMarketPrice, v: m.regularMarketVolume || 0 };
    b.c = m.regularMarketPrice; by.set(d, b);
  }
  // US stocks: outside the regular session, the latest pre-market or after-hours trade becomes the current price.
  let ext = '';
  if (!/\.HK$|=X$/.test(t)) {
    try {
      await sleep(150);
      const X = await chart(t, '1d', '1m', '&includePrePost=true'), e = X.B[X.B.length - 1], tp = X.m.currentTradingPeriod;
      if (e && tp && tp.regular) {
        if (e.ts < tp.regular.start) { ext = 'PRE-MARKET'; if (!by.has(e.d)) by.set(e.d, { d: e.d, o: e.c, h: e.c, l: e.c, c: e.c, v: 0 }); else by.get(e.d).c = e.c; }
        else if (e.ts >= tp.regular.end && by.has(e.d)) { ext = 'AFTER HOURS'; by.get(e.d).c = e.c; }
      }
    } catch (e) { /* regular prices stand */ }
  }
  if (t === 'SPY') EXT = ext;
  const B = [...by.values()].sort((a, b) => (a.d < b.d ? -1 : 1));
  if (B.length < 2) throw new Error(t + ' no bars');
  DIAG[t] = { last: B[B.length - 1].d, px: B[B.length - 1].c, prev: B[B.length - 2].d, ext, filled: FILLED[t] || 0, longLast: L.B.length ? L.B[L.B.length - 1].d : null, longNulls: L.nulls, shortLast: S.B.length ? S.B[S.B.length - 1].d : null, quoteDay: m.regularMarketTime ? S.day(m.regularMarketTime) : null, quote: m.regularMarketPrice ?? null };
  return B;
}
const b36 = (n) => { const s = n.toString(36); return s.length < 2 ? '0' + s : s; };
function enc(a) {
  const v = a.filter((x) => x != null), lo = Math.min(...v); let hi = Math.max(...v); if (hi <= lo) hi = lo * 1.0001; const k = Math.log(hi / lo);
  return 'lo:' + lo.toPrecision(8) + ',hi:' + hi.toPrecision(8) + ",c:'" + a.map((x) => (x == null ? '--' : b36(Math.max(0, Math.min(1295, Math.round((1295 * Math.log(x / lo)) / k)))))).join('') + "'";
}
const f = (x) => (x == null ? 'null' : String(+x.toFixed(4)));
const q = (s) => String(s).replace(/['\\]/g, '');

// Headlines for each held stock, in English and in Traditional Chinese (Hong Kong), from Google News search feeds.
// Fetched at most every 15 minutes; between fetches the cached copy is reused. Only headline, source, link and time are kept.
async function news(NAMES) {
  const OUTN = new URL('../site/news.js', import.meta.url), CACHE = (process.env.RUNNER_TEMP || '/tmp') + '/news-cache.js';
  try { if (Date.now() - fs.statSync(CACHE).mtimeMs < 14 * 60e3) { fs.copyFileSync(CACHE, OUTN); return; } } catch (e) { /* no cache yet */ }
  const clean = (n) => String(n).replace(/[,.]?\s+(Inc|Incorporated|Corp|Corporation|Co|Company|Ltd|Limited|Holdings?|Group|plc|N\.V|S\.A|Class [A-Z])\.?$/gi, '').replace(/[,.]?\s+(Inc|Corp|Ltd|Holdings?)\.?$/gi, '').trim();
  const dec = (x) => x.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/<[^>]+>/g, '').trim();
  const out = {}, cut = Date.now() - 72 * 3600e3; let ok = 0;
  for (const [key, nm] of Object.entries(NAMES)) {
    if (key === 'SPY') continue;
    const q0 = clean(nm), JUNK = /stock price|quotes? (&|and)|price today|price history|historical|price chart|stock quote|期貨|報價|股價走勢|即時股價|futures/i;
    for (const [lg, par] of [['en', 'hl=en-US&gl=US&ceid=US:en'], ['zh', 'hl=zh-HK&gl=HK&ceid=HK:zh-Hant']]) {
      try {
        await sleep(150);
        const q = q0 + (lg === 'zh' ? ' 股' : /^\d+$/.test(key) ? ' shares' : ' stock');
        const r = await fetch('https://news.google.com/rss/search?q=' + encodeURIComponent(q + ' when:3d') + '&' + par, { headers: { 'User-Agent': UA } });
        if (!r.ok) continue;
        const xml = await r.text(), items = [];
        for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
          const it = m[1], g = (tag) => { const z = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>').exec(it); return z ? dec(z[1]) : ''; };
          const src = g('source'), ts = Date.parse(g('pubDate')); let h = g('title'); if (src && h.endsWith(' - ' + src)) h = h.slice(0, -(src.length + 3));
          if (h && ts > cut && !JUNK.test(h)) items.push([h.slice(0, 160), src.slice(0, 40), g('link'), ts]);
          if (items.length >= 3) break;
        }
        if (items.length) { (out[key] = out[key] || {})[lg] = items; ok++; }
      } catch (e) { /* skip this one */ }
    }
  }
  if (!ok) return;
  const txt = 'var NEWS=' + JSON.stringify({ at: Date.now(), t: out }) + ';';
  fs.writeFileSync(OUTN, txt); fs.writeFileSync(CACHE, txt);
}

try {
  const SPY = await bars('SPY'); await sleep(250);
  const FX = await bars('HKD=X'); await sleep(250);
  const BARS = {}, GUESS = {};
  for (const L of LISTS) for (const p of L.positions) if (!BARS[p.yahoo]) { BARS[p.yahoo] = await bars(p.yahoo); await sleep(250); }
  // A position with no "bought" date gets an estimate: the latest day whose low-high range held the average cost.
  function guess(p) {
    const B = BARS[p.yahoo]; let k = -1, near = 0;
    for (let i = 0; i < B.length; i++) { if (B[i].l <= p.cost && p.cost <= B[i].h) k = i; if (Math.abs(B[i].c - p.cost) <= Math.abs(B[near].c - p.cost)) near = i; }
    return B[k < 0 ? near : k].d;
  }
  const now = Date.now(), objs = [];
  for (const L of LISTS) {
    const POS = L.positions.map((p) => ({ ...p, bought: p.bought || (GUESS[L.id + ' ' + p.yahoo] = guess(p)) }));
    const first = POS.map((p) => p.bought).sort()[0]; let s0 = 0;
    for (let i = 0; i < SPY.length; i++) if (SPY[i].d < first) s0 = i;
    s0 = Math.max(0, s0 - 1);
    const cal = SPY.slice(s0), d0 = cal[0].d, t0 = Date.parse(d0 + 'T00:00:00Z');
    const head = "{name:'" + q(L.name) + "',at:" + now + ",ext:'" + EXT + "'" + ",asof:'" + cal[cal.length - 1].d + "',fx:" + f(FX[FX.length - 1].c) + ",d0:'" + d0 + "',cal:'" + cal.map((b) => b36(Math.round((Date.parse(b.d + 'T00:00:00Z') - t0) / 864e5))).join('') + "',spy:{" + enc(cal.map((b) => b.c)) + '},pos:[';
    const rows = [];
    for (const p of POS) {
      const B = BARS[p.yahoo]; let j = 0;
      const al = cal.map((cb) => { while (j + 1 < B.length && B[j + 1].d <= cb.d) j++; return B[j].d <= cb.d ? B[j].c : null; });
      const E = B[B.length - 1], P = B[B.length - 2], yr = B.slice(-252), bd = new Map(B.map((b) => [b.d, b])), tail = cal.slice(-60).map((cb) => bd.get(cb.d)), r2 = (v) => (v == null ? 'null' : String(+v.toFixed(2)));
      rows.push("{t:'" + q(p.yahoo) + "',s:'" + q(p.symbol) + "',n:'" + q(p.name) + "',sh:" + +p.shares + ',avg:' + +p.cost + ",ccy:'" + q(p.ccy) + "',bd:'" + q(p.bought) + "',mc:" + (+p.mcap || 0) + ',mp:' + (+p.mcapAt || 1) + ",ld:'" + E.d + "',px:" + f(E.c) + ',pc:' + f(P.c) + ',o:' + f(E.o) + ',h:' + f(E.h) + ',l:' + f(E.l) + ',v:' + (E.v || 0) + ',h52:' + f(Math.max(...yr.map((b) => b.h))) + ',l52:' + f(Math.min(...yr.map((b) => b.l))) + ',lw:[' + tail.map((b) => r2(b && b.l)).join(',') + '],hg:[' + tail.map((b) => r2(b && b.h)).join(',') + '],' + enc(al) + '}');
    }
    objs.push(head + rows.join(',') + ']}');
  }
  fs.writeFileSync(OUT, 'var WLS=[' + objs.join(',') + '];');
  // today's 5-minute bars, regular session only: positions in both lists plus the stocks the scan is holding
  try {
    const want = new Map();
    want.set('SPY', 'SPY');
    for (const L of LISTS) for (const p of L.positions) want.set(p.yahoo, p.symbol.split(':')[0]);
    try {
      const bk = fs.readFileSync(new URL('../state/book.txt', import.meta.url), 'utf8'), op = (/'open':\[(.*?)\],'closed'/.exec(bk) || [])[1] || '';
      for (const m of op.matchAll(/'t':'([A-Z0-9.\-]+)'/g)) if (!want.has(m[1])) want.set(m[1], m[1]);
    } catch (e) { /* no scan state */ }
    try { for (const t of JSON.parse(fs.readFileSync(new URL('../state/held.json', import.meta.url), 'utf8'))) if (!want.has(t)) want.set(t, t); } catch (e) { /* no list yet */ }
    const out = [], NAMES = {};
    for (const [yt, key] of want) {
      try {
        await sleep(120);
        const hk = /\.HK$/.test(yt), X = await chart(yt, '1d', '5m', hk ? '' : '&includePrePost=true'), off = X.m.gmtoffset || 0;
        NAMES[key] = X.m.shortName || X.m.longName || key;
        if (!X.B.length) continue;
        const d = X.B[X.B.length - 1].d, G = { p: [], r: [], a: [] };
        for (const b of X.B) {
          if (b.d !== d) continue;
          const mn = Math.floor((((b.ts + off) % 86400) + 86400) % 86400 / 60);
          let k = 'r', slot;
          if (hk) slot = mn < 720 ? (mn - 570) / 5 : 30 + (mn - 780) / 5;
          else if (mn < 570) { k = 'p'; slot = (mn - 240) / 5; } else if (mn < 960) slot = (mn - 570) / 5; else { k = 'a'; slot = (mn - 960) / 5; }
          const cap = hk ? 66 : k === 'p' ? 66 : k === 'r' ? 78 : 48;
          if (slot >= 0 && slot < cap && Number.isInteger(slot)) G[k].push([slot, b.o ?? b.c, b.h ?? b.c, b.l ?? b.c, b.c]);
        }
        const parts = [];
        for (const k of ['p', 'r', 'a']) {
          const bars = G[k]; if (!bars.length) continue;
          const all = bars.flatMap((b) => b.slice(1));
          let lo = Math.min(...all), hi = Math.max(...all); if (hi <= lo) hi = lo * 1.0001;
          const qz = (v) => b36(Math.max(0, Math.min(1295, Math.round((1295 * (v - lo)) / (hi - lo)))));
          parts.push(k + ':{lo:' + lo.toPrecision(8) + ',hi:' + hi.toPrecision(8) + ",b:'" + bars.map((b) => b36(b[0]) + qz(b[1]) + qz(b[2]) + qz(b[3]) + qz(b[4])).join('') + "'}");
        }
        if (!parts.length) continue;
        const pc = X.m.chartPreviousClose ?? X.m.previousClose ?? null;
        out.push("'" + q(key) + "':{d:'" + d + "',x:'" + (hk ? 'HK' : 'US') + "',pc:" + f(pc) + ',' + parts.join(',') + '}');
      } catch (e) { /* skip this one */ }
    }
    fs.writeFileSync(new URL('../site/intraday.js', import.meta.url), 'var ID={at:' + now + ',t:{' + out.join(',') + '}};');
    await news(NAMES);
  } catch (e) { console.log('::warning::intraday bars skipped'); }
  fs.writeFileSync(new URL('../site/status.json', import.meta.url), JSON.stringify({ at: new Date().toISOString(), estimatedBuyDates: GUESS, tickers: DIAG }, null, 1));
  console.log('prices written', new Date().toISOString());
} catch (e) {
  console.log('::warning::price refresh failed, keeping the last good file: ' + e.message);
  process.exitCode = 3;
}
