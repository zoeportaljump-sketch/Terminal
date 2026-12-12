(function () {
  var NAMES = { XLK: 'Technology', XLC: 'Communication services', XLY: 'Consumer discretionary', XLP: 'Consumer staples', XLE: 'Energy', XLF: 'Financials', XLV: 'Health care', XLI: 'Industrials', XLB: 'Materials', XLRE: 'Real estate', XLU: 'Utilities', SMH: 'Semiconductors' };
  var ORDER = ['XLK', 'XLC', 'XLY', 'XLP', 'XLE', 'XLF', 'XLV', 'XLI', 'XLB', 'XLRE', 'XLU', 'SMH'];
  var CLS = { Leading: 'good', Improving: 'good', Weakening: 'warn', Lagging: 'bad' };
  var TF = [['D', 1], ['4H', 2], ['3H', 4], ['2H', 8], ['1H', 16]];
  var WHY = { far: 'Far from support', upside: 'Upside under 10%', rating: 'Rating not under 1.5', h4: 'No 4H sign', spx: 'SPX weekly red', fv: 'Under fair value', sdx: 'Sector not recommended' };
  function withPx(node, v) { var w = el('span', 'wpx'); w.appendChild(typeof node === 'string' ? document.createTextNode(node) : node); if (num(v)) w.appendChild(el('small', '', px(v))); return w; }
  function sellOn(p) { var t = new Date(p.d + 'T00:00:00Z'), k = 0; while (k < 20) { t.setUTCDate(t.getUTCDate() + 1); var w = t.getUTCDay(); if (w !== 0 && w !== 6) k++; } return t.toISOString().slice(0, 10); }
  function whyText(w) { return w === 'time' ? '20 days' : w === 'exit' ? 'Exit sign' : w === 'stop' ? '' : 'Below support'; }
  function fvText(p) { return num(p.fv) ? px(p.fv) + ' (' + pct(p.fvu) + ')' : 'n/a'; }
  function fvEl(p) { return num(p.fvu) ? pctEl(p.fvu) : el('span', '', 'n/a'); }
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function svg(tag, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function num(x) { return typeof x === 'number' && x === x; }
  function pct(x) { return num(x) ? (x >= 0 ? '+' : '') + x.toFixed(1) + '%' : 'n/a'; }
  function pctEl(x) { return el('span', num(x) ? (x >= 0 ? 'pos' : 'neg') : '', pct(x)); }
  function px(x) { return num(x) ? (x >= 1000 ? x.toFixed(0) : x.toFixed(2)) : 'n/a'; }
  function dm(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : ''; }
  function bits(m) { var n = 0; TF.forEach(function (t) { if (m & t[1]) n++; }); return n; }
  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function median(a) { if (!a.length) return NaN; var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

  var NEW = !!SNAP.hist;
  var SEC = {}; (SNAP.sec || []).forEach(function (s) { SEC[s.s] = s; });
  function secName(c) { return NAMES[c] || c || ''; }
  
  var SDXR = {};
  function sdxLoad(str) { (str || '').split(';').forEach(function (g) { var p = g.split('='); if (p.length < 2 || !p[1]) return; var L = SDXR[p[0]] = SDXR[p[0]] || []; p[1].split(',').forEach(function (x) { var r = x.split('~'); if (r.length === 2) L.push(r); }); }); }
  if (window.SECDX) sdxLoad(SECDX.r); sdxLoad(SNAP.sdx);
  function secDx(sec, d) { var L = SDXR[sec]; if (!L || !d) return false; for (var k = 0; k < L.length; k++) if (d >= L[k][0] && d <= L[k][1]) return true; return false; }
  function secOk(code, cond) { var s = SEC[code]; if (!s) return cond === 'any'; var beat = s.rs20 > 0, hi = num(s.sc) && s.sc >= 0.5; return cond === 'any' || (cond === 'beat' && beat) || (cond === 'score' && hi) || (cond === 'both' && beat && hi); }
  function secPill(code) { var s = SEC[code]; return el('span', 'pill ' + (s && num(s.sc) && s.sc >= 0.5 ? 'good' : ''), secName(code)); }
  var ALL = (SNAP.all || '').split(';').filter(Boolean).map(function (r) { var a = r.split(','); return { t: a[0], sec: a[1], m: +a[2], c: +a[3], r: a[4] ? +a[4] : null, ch: a[5] ? +a[5] : null, sp: a[6] || '' }; });
  var WT = null;
  var MASK = {}; ALL.forEach(function (a) { MASK[a.t] = a.m; });
  function tfChips(m) { var w = el('span', 'tfs'); TF.forEach(function (t) { w.appendChild(el('span', 'tf' + (m & t[1] ? ' on' : ''), t[0])); }); return w; }
  function sym(t, n) { var f = document.createDocumentFragment(); f.appendChild(el('span', 'sym', t)); if (n) f.appendChild(el('span', 'nm', n)); return f; }

  
  function sortTable(host, cols, rows, key, dir, empty, detail, rowCls) {
    var openKey = null;
    var st = { key: key, dir: dir || -1 }, wrap = el('div', 'scroll'), t = el('table'), th = el('thead'), hr = el('tr'), tb = el('tbody');
    cols.forEach(function (c) {
      var h = el('th', c.num ? 'n' : ''); c.th = h;
      if (c.val) { var b = el('button', 'sorth', c.label); b.type = 'button'; b.addEventListener('click', function () { if (st.key === c.key) st.dir = -st.dir; else { st.key = c.key; st.dir = c.num ? -1 : 1; } draw(); }); h.appendChild(b); }
      else h.textContent = c.label;
      hr.appendChild(h);
    });
    th.appendChild(hr); t.appendChild(th); t.appendChild(tb); wrap.appendChild(t); host.textContent = ''; host.appendChild(wrap);
    function draw() {
      cols.forEach(function (c) { c.th.setAttribute('aria-sort', c.key === st.key ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'); });
      var col = cols.filter(function (c) { return c.key === st.key; })[0], rs = rows.slice();
      if (col && col.val) rs.sort(function (a, b) { var x = col.val(a), y = col.val(b), nx = x === null || x === undefined || x !== x, ny = y === null || y === undefined || y !== y; if (nx && ny) return 0; if (nx) return 1; if (ny) return -1; return (x < y ? -1 : x > y ? 1 : 0) * st.dir; });
      tb.textContent = '';
      if (!rs.length) { var tr0 = el('tr'), td0 = el('td', 'empty-row', empty || 'Nothing to show.'); td0.colSpan = cols.length; tr0.appendChild(td0); tb.appendChild(tr0); return; }
      rs.forEach(function (r) { var tr = el('tr'); cols.forEach(function (c) { var td = el('td', c.num ? 'n' : ''), v = c.cell(r); if (v && v.nodeType) td.appendChild(v); else td.textContent = v === null || v === undefined ? '' : v; tr.appendChild(td); }); tb.appendChild(tr); if (rowCls) { var rc0 = rowCls(r); if (rc0) rc0.split(' ').forEach(function (c9) { if (c9) tr.classList.add(c9); }); }
        if (detail) { var rk = r.t + '|' + (r.d || r.bd || ''); tr.classList.add('exp'); tr.tabIndex = 0; tr.setAttribute('aria-expanded', openKey === rk);
          var tog = function () { openKey = openKey === rk ? null : rk; draw(); };
          tr.addEventListener('click', tog); tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
          if (openKey === rk) { var dr = el('tr', 'det'), dc = el('td'); dc.colSpan = cols.length; var aw = Math.max(260, Math.min(720, (host.clientWidth || 600) - 24)); var dn = detail(r, aw); if (dn) { dn.style.width = aw + 'px'; dc.appendChild(dn); } dr.appendChild(dc); tb.appendChild(dr); } } });
    }
    draw();
    return { rows: function (r) { rows = r; draw(); } };
  }

  
  function chart(p) {
    var c = p.cl, N = c.length, W = 600, H = 170, L = 60, R = 10, T = 12, PH = 130;
    var mn = Math.min(Math.min.apply(null, c), p.sup), mx = Math.max.apply(null, c), r = mx - mn || 1;
    var x = function (i) { return L + i * (W - L - R) / (N - 1); }, y = function (v) { return T + (mx - v) * PH / r; };
    var v = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': p.t + ' last 40 closes with buy sign, support and sell line' });
    [mx, mn].forEach(function (q) { v.appendChild(svg('line', { x1: L, x2: W - R, y1: y(q), y2: y(q), stroke: 'var(--line)', 'stroke-width': 1 })); var t = svg('text', { x: L - 6, y: y(q) + 5, 'text-anchor': 'end' }); t.textContent = px(q); v.appendChild(t); });
    v.appendChild(svg('line', { x1: L, x2: W - R, y1: y(p.sup), y2: y(p.sup), stroke: 'var(--muted)', 'stroke-width': 1, 'stroke-dasharray': '2 4' }));
    v.appendChild(svg('polyline', { points: c.map(function (q, i) { return x(i).toFixed(1) + ',' + y(q).toFixed(1); }).join(' '), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2 }));
    v.appendChild(svg('circle', { cx: x(p.ei), cy: y(c[p.ei]), r: 6, fill: 'var(--good)', stroke: 'var(--surface)', 'stroke-width': 2 }));
    return v;
  }
  function supOf(p) { var lv = vpLv(p.vp, p.c); if (lv && num(lv.sup)) return { sup: lv.sup, gap: (1 - lv.sup / p.c) * 100 }; return num(p.gap) ? { sup: p.sup, gap: p.gap } : null; }
  function vpLv(vp, c) {
    if (!vp || !vp.v || !num(c)) return null;
    var K = vp.v.length, bs = (vp.hi - vp.lo) / K, tot = 0, sum = 0, below = 0, sup = null, sv = 0, res = null, rv = 0;
    vp.v.forEach(function (q, i) { var md = vp.lo + (i + 0.5) * bs; tot += q; sum += q * md; if (md <= c) { below += q; if (q > sv) { sv = q; sup = md; } } else if (q > rv) { rv = q; res = md; } });
    if (!tot) return null;
    return { avg: sum / tot, pr: 100 * below / tot, sup: sup, res: res };
  }
  function detailChart(p, aw) {
    var box = el('div', 'detbox');
    if (!p.cl || !p.cl.length) { box.appendChild(el('p', 'empty', 'The chart for this stock arrives with the next daily update.')); return box; }
    var c = p.cl, N = c.length, W = aw || 680, wide = W >= 480, H = wide ? 290 : 230, L = 8, R = wide ? 184 : 8, T = 18, B = num(p.xi) ? 40 : 26;
    var marks = p.sold ? [] : [{ k: 'Now', v: p.c, col: 'var(--ink)' }];
    if (num(p.tp)) marks.push({ k: 'Target', v: p.tp, col: 'var(--accent)', dash: '7 4', pc: num(p.up) ? pct(p.up) : '' });
    if (num(p.fv)) marks.push({ k: 'Fair value', v: p.fv, col: 'var(--s2)', dash: '7 4', pc: num(p.fvu) ? pct(p.fvu) : '' });
    var lv = vpLv(p.vp, p.c);
    if (lv) { if (num(lv.res)) marks.push({ k: 'Resistance', v: lv.res, col: 'var(--s4)', vo: 1, pc: pct((lv.res / p.c - 1) * 100) }); marks.push({ k: 'Avg cost', v: lv.avg, col: 'var(--muted)', vo: 1 }); if (num(lv.sup)) marks.push({ k: 'Support', v: lv.sup, col: 'var(--s1)', vo: 1, pc: pct((lv.sup / p.c - 1) * 100) }); }
    var vals = c.concat(marks.map(function (m) { return m.v; })), mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), r = (mx - mn) || 1; mn -= r * 0.04; mx += r * 0.04; r = mx - mn;
    var VP = p.vp && p.vp.v ? (wide ? 96 : 64) : 0, PR = W - R - VP; var x = function (i) { return L + i * (PR - L) / (N - 1); }, y = function (v) { return T + (mx - v) * (H - T - B) / r; };
    var v = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': p.t + ' last ' + N + ' closes with the buy point' + (num(p.xi) ? ', sell point' : ', support') + ', analyst target and fair value' });
    if (p.vp && p.vp.v) { var K = p.vp.v.length, bs = (p.vp.hi - p.vp.lo) / K, mw = VP - 12, vm = 1; p.vp.v.forEach(function (q, i) { var md = p.vp.lo + (i + 0.5) * bs; if (md >= mn && md <= mx && q > vm) vm = q; });
      p.vp.v.forEach(function (q, i) { var md = p.vp.lo + (i + 0.5) * bs; if (!q || md < mn || md > mx) return; var y1 = y(p.vp.lo + (i + 1) * bs), y0 = y(p.vp.lo + i * bs), bw = Math.max(1, mw * q / vm); v.appendChild(svg('rect', { x: PR + 8, y: y1 + 0.5, width: bw, height: Math.max(1, y0 - y1 - 1), fill: md > p.c ? 'var(--bad)' : 'var(--good)', opacity: 0.6 })); }); }
    marks.forEach(function (m) { if (m.k !== 'Now' && !m.dot) v.appendChild(svg('line', { x1: m.vo ? PR + 4 : L, x2: W - R, y1: y(m.v), y2: y(m.v), stroke: m.col, 'stroke-width': m.vo ? 2 : 1.5, 'stroke-dasharray': m.dash || '' })); });
    v.appendChild(svg('polyline', { points: c.map(function (q, i) { return x(i).toFixed(1) + ',' + y(q).toFixed(1); }).join(' '), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2 }));
    if (num(p.ei) && c[p.ei] !== undefined) { v.appendChild(svg('circle', { cx: x(p.ei), cy: y(c[p.ei]), r: 5.5, fill: 'var(--good)' })); var by = y(c[p.ei]), tx0 = Math.max(L + 64, Math.min(x(p.ei), PR - 64)), hi = by; c.forEach(function (q, i) { if (Math.abs(x(i) - tx0) < 72 && y(q) < hi) hi = y(q); }); var up = true, ty = Math.max(T - 2, Math.min(by - 22, hi - 10)); v.insertBefore(svg('line', { x1: x(p.ei), x2: x(p.ei), y1: by, y2: ty, stroke: 'var(--good)', 'stroke-width': 1.5 }), v.lastChild); var bt = svg('text', { x: Math.max(L + 64, Math.min(x(p.ei), PR - 64)), y: up ? ty - 5 : ty + 13, 'text-anchor': 'middle', 'class': 'halo' }); bt.style.fill = 'var(--ink)'; bt.style.fontWeight = '600'; bt.textContent = 'Buy ' + px(p.ec) + ', ' + dm(p.d); v.appendChild(bt); }
    if (num(p.xi) && c[p.xi] !== undefined) { var sy = y(c[p.xi]), sx0 = Math.max(L + 64, Math.min(x(p.xi), PR - 64)), lo = sy; c.forEach(function (q, i) { if (Math.abs(x(i) - sx0) < 72 && y(q) > lo) lo = y(q); }); var sty = Math.min(H - 18, Math.max(sy + 22, lo + 10));
      v.insertBefore(svg('line', { x1: x(p.xi), x2: x(p.xi), y1: sy, y2: sty, stroke: 'var(--bad)', 'stroke-width': 1.5 }), v.lastChild); v.appendChild(svg('circle', { cx: x(p.xi), cy: sy, r: 5.5, fill: 'var(--bad)' }));
      var stx = svg('text', { x: sx0, y: sty + 13, 'text-anchor': 'middle', 'class': 'halo' }); stx.style.fill = 'var(--ink)'; stx.style.fontWeight = '600'; stx.textContent = 'Sell ' + px(p.xc) + ', ' + dm(p.xd); v.appendChild(stx); }
    marks.sort(function (a, b) { return b.v - a.v; }); var ly = []; marks.forEach(function (m, i) { var yy = y(m.v) + 4; if (i && yy < ly[i - 1] + 15) yy = ly[i - 1] + 15; ly.push(yy); });
    for (var q = marks.length - 1; q >= 0; q--) { var cap = H - B + 4 - (marks.length - 1 - q) * 15; if (ly[q] > cap) ly[q] = cap; }
    var lg = el('div', 'dleg');
    marks.forEach(function (m, i) { var lab = m.lab || m.k + ' ' + px(m.v) + (m.pc ? ' (' + m.pc + ')' : '');
      if (wide) { if (m.k !== 'Now' || VP) v.appendChild(svg('line', { x1: W - R + 4, x2: W - R + 16, y1: ly[i] - 4, y2: ly[i] - 4, stroke: m.col, 'stroke-width': 2, 'stroke-dasharray': m.dash || '' })); var t = svg('text', { x: m.k === 'Now' && !VP ? W - R + 6 : W - R + 21, y: ly[i] }); t.style.fill = 'var(--ink)'; t.textContent = lab; v.appendChild(t); }
      else { var it = el('span'), sw = svg('svg', { viewBox: '0 0 22 8', width: 22, height: 8 }); sw.appendChild(m.dot ? svg('circle', { cx: 11, cy: 4, r: 4, fill: 'var(--good)' }) : svg('line', { x1: 0, x2: 22, y1: 4, y2: 4, stroke: m.col, 'stroke-width': 2, 'stroke-dasharray': m.dash || '' })); it.appendChild(sw); it.appendChild(document.createTextNode(lab)); lg.appendChild(it); } });
    box.appendChild(v); if (!wide) box.appendChild(lg); box.appendChild(el('p', 'note', (p.sold ? N + '' : 'Last ' + N + '') + (lv ? ' Bars show the volume traded at each price over the past year: red above the price, green below. ' + lv.pr.toFixed(1) + '% of that volume is in profit.' : ''))); return box;
  }
  function sxGet(t) {
    var o = (SNAP.sx || {})[t]; if (!o || !o.s) return null;
    var cl = [], i, vp = null; for (i = 0; i < o.s.length; i += 2) cl.push(o.l + (o.h - o.l) * parseInt(o.s.substr(i, 2), 36) / 1295);
    if (o.vs) { vp = { lo: o.vl, hi: o.vh, v: [] }; for (i = 0; i < o.vs.length; i += 2) vp.v.push(+o.vs.substr(i, 2)); }
    return { cl: cl, tp: o.tp, fv: o.fv, vp: vp };
  }
  function sellDetail(s, aw) {
    var x = sxGet(s.t), D = SNAP.dates || [];
    if (!x || !x.cl) return detailChart({}, aw);
    var n = x.cl.length, off = function (d) { var i = D.indexOf(d); return i < 0 ? null : n - 1 - (D.length - 1 - i); }, c = x.cl[n - 1];
    var ei = off(s.d), xi = off(s.xd), cl = x.cl;
    if (xi !== null && xi >= 0) { var st = Math.max(0, xi + 1 - 45); cl = cl.slice(st, xi + 1); c = s.xc; xi -= st; if (ei !== null) ei -= st; }
    return detailChart({ t: s.t, sold: 1, cl: cl, c: c, ei: ei !== null && ei >= 0 ? ei : null, xi: xi !== null && xi >= 0 ? xi : null, ec: s.ec, d: s.d, xc: s.xc, xd: s.xd, tp: x.tp, up: num(x.tp) ? (x.tp / c - 1) * 100 : null, fv: x.fv, fvu: num(x.fv) ? (x.fv / c - 1) * 100 : null, vp: x.vp }, aw);
  }
  function holdDetail(s, aw) {
    var x = sxGet(s.t), D = SNAP.dates || [];
    if (!x || !x.cl) return detailChart({}, aw);
    var cl = x.cl.slice(-40), n = cl.length, i = D.indexOf(s.d), ei = i < 0 ? null : n - 1 - (D.length - 1 - i), c = cl[n - 1];
    return detailChart({ t: s.t, cl: cl, c: c, ei: ei !== null && ei >= 0 ? ei : null, ec: s.ec, d: s.d, tp: x.tp, up: num(x.tp) ? (x.tp / c - 1) * 100 : null, fv: x.fv, fvu: num(x.fv) ? (x.fv / c - 1) * 100 : null, vp: x.vp }, aw);
  }
  
  function recDetail(s, aw) { var x = sxGet(s.t); if (!x || !x.cl) return btDetail({ t: s.t, bd: s.d, ep: s.ec, sd: s.xd, xp: s.xd ? s.xc : s.c }, aw); return s.xd ? sellDetail(s, aw) : holdDetail(s, aw); }
  function buyCard(p) {
    var k = el('article', 'card' + (hotCls(p) ? ' ' + hotCls(p) : '')), hd = el('header'), left = el('div');
    left.appendChild(sym(p.t, p.n)); if (hotCls(p) === 'hot') left.appendChild(hwTag(p)); hd.appendChild(left); hd.appendChild(el('span', 'px', px(p.c))); k.appendChild(hd);
    var pills = el('div', 'pills');
    pills.appendChild(tfChips(MASK[p.t] || 1));
    if (num(p.m)) pills.appendChild(el('span', 'pill ' + (p.m <= 1.5 ? 'good' : ''), (p.m <= 1.5 ? 'Strong buy ' : 'Buy ') + p.m.toFixed(2)));
    pills.appendChild(secPill(p.sec)); if (recSec(p)) pills.appendChild(el('span', 'pill gold', 'Recommended sector')); k.appendChild(pills);
    if (p.cl) k.appendChild(chart(p));
    var dl = el('dl', 'kv');
    function row(a, b) { dl.appendChild(el('dt', '', a)); var dd = el('dd'); if (b && b.nodeType) dd.appendChild(b); else dd.textContent = b; dl.appendChild(dd); }
    var d5d = d5ok ? d5Date(p) : null, r5v = d5ok ? r5Of(p) : null, useD5 = d5ok && num(r5v);
    if (useD5) {
      var bp = p.cl[p.ei + 5], b5 = el('span'); b5.appendChild(document.createTextNode((d5d ? dm(d5d) + ' at ' : '') + px(bp) + ', ')); b5.appendChild(pctEl((p.c / bp - 1) * 100)); b5.appendChild(document.createTextNode(' since'));
      row('Buy', b5);
      var sg = el('span'); sg.appendChild(document.createTextNode(dm(p.d) + ' at ' + px(p.ec) + ', ')); sg.appendChild(pctEl(r5v)); sg.appendChild(document.createTextNode(' to the buy'));
      row('Signal sign', sg);
    } else {
      var since = el('span'); since.appendChild(document.createTextNode(dm(p.d) + ' at ' + px(p.ec) + ', ')); since.appendChild(pctEl((p.c / p.ec - 1) * 100)); since.appendChild(document.createTextNode(' since'));
      row('Buy sign', since);
    }
    row('Support', px(p.sup) + (num(p.gap) ? ', ' + p.gap.toFixed(1) + '' : ''));
    row('Sell', d5ok && d5d ? '' + dm(sellOn({ d: d5d })) + '' : '' + dm(sellOn(p)) + '');
    row('Analyst target', px(p.tp) + (num(p.up) ? ' (' + pct(p.up) + ' from now, ' + p.an + ' analysts)' : ''));
    row('Fair value', fvText(p) + (p.fl ? ', ' + ({ U: 'undervalued', F: 'fair', O: 'overvalued', A: 'analyst average target' }[p.fl] || '') : ''));
    k.appendChild(dl); return k;
  }
  function sellCard(s) {
    var k = el('article', 'card'), hd = el('header'), left = el('div');
    left.appendChild(sym(s.t)); hd.appendChild(left); hd.appendChild(el('span', 'pill bad', whyText(s.why))); k.appendChild(hd);
    var dl = el('dl', 'kv');
    function row(a, b) { dl.appendChild(el('dt', '', a)); var dd = el('dd'); if (b && b.nodeType) dd.appendChild(b); else dd.textContent = b; dl.appendChild(dd); }
    row('Sell flag', dm(s.xd) + ' at ' + px(s.xc));
    row('Bought on sign', dm(s.d) + ' at ' + px(s.ec));
    row('Result', pctEl((s.xc / s.ec - 1) * 100));
    if (s.sec) row('Sector', secName(s.sec));
    k.appendChild(dl); return k;
  }

  var view = get('srd-view', 'cards'), cond = 'score', showSold = get('srd-sold', '0') === '1', need4h = false, spxStop = false, sbok = true, sdxok = false, goldok = ({ '1': 'hm', '0': '' })[get('srd-gold', '')] !== undefined ? ({ '1': 'hm', '0': '' })[get('srd-gold', '')] : get('srd-gold', ''), d5ok = get('srd-d5b', '1') === '1';
  if (cond !== 'both' && cond !== 'score' && cond !== 'any') cond = 'both';
  
  var SPXRED = num(SNAP.spxNow) && SNAP.spxNow < 0.5;
  
  var LATE = SNAP.late || [];
  function ageOf(p) { return p.cl && num(p.ei) ? p.cl.length - 1 - p.ei : null; }
  function r5Of(p) { var g = ageOf(p); return g !== null && g >= 5 && num(p.cl[p.ei + 5]) && p.ec ? (p.cl[p.ei + 5] / p.ec - 1) * 100 : null; }
  function buyDate(p) { return (d5ok ? d5Date(p) : null) || p.d; }
  function d5Date(p) { var D = SNAP.dates || [], i = D.indexOf(p.d); return i >= 0 && D[i + 5] ? D[i + 5] : null; }
  function sinceOf(p) { return d5ok ? r5Of(p) : (p.c / p.ec - 1) * 100; }
  function hwTag(o) {
    var s = o.secS !== undefined ? !!o.secS : (secDx(o.sec, o.d) && !weakSec(o.sec, o.d)), g = o.strS !== undefined ? !!o.strS : strongM(MASK[o.t] || o.mk);
    return el('span', 'pill hw', s && g ? 'High win rate' : g ? 'Strong signal' : 'High momentum');
  }
  
  function strongM(m) { m = m === '' || m === null || m === undefined ? 0 : +m; return (m & 30) === 30; }
  function isHot(v) { return num(v) && (v <= -5 || v >= 10); }
  
  var SSTI = null;
  function secStatAt(sec, d) {
    var L = SNAP.hist && SNAP.hist.lines && SNAP.hist.lines[sec], D = SNAP.dates || [];
    if (L && D.length) { var i = D.slice(-L.length).indexOf(d); if (i >= 5 && L[i] !== null && L[i - 5] !== null) { var up = L[i] - L[i - 5] > 0; return L[i] >= 500 ? (up ? 'Leading' : 'Weakening') : (up ? 'Improving' : 'Lagging'); } }
    if (window.SECST) { if (!SSTI) { SSTI = { ix: {}, m: {} }; SECST.cal.split(',').forEach(function (x, k) { var t0 = new Date(SECST.base + 'T00:00:00Z'); t0.setUTCDate(t0.getUTCDate() + parseInt(x, 36)); SSTI.ix[t0.toISOString().slice(0, 10)] = k; }); SECST.s.split(';').forEach(function (g) { var p = g.split('='); SSTI.m[p[0]] = p[1]; }); }
      var k2 = SSTI.ix[d], s = SSTI.m[sec]; if (k2 !== undefined && s) return { L: 'Leading', W: 'Weakening', I: 'Improving', G: 'Lagging' }[s.charAt(k2)] || null; }
    return null;
  }
  
  
  function weakSec(sec, d) { return false; }
  
  function silverRow(r) { return !!r.sdx && num(r.r5) && weakSec(r.sec, r.sg || r.bd || r.d); }
  function recSec(p) { return (secDx(p.sec, p.d) && !weakSec(p.sec, p.d)) || strongM(MASK[p.t] || p.mk); }
  
  function hotCls(p) { return d5ok && isHot(sinceOf(p)) && recSec(p) ? 'hot' : ''; }
  function goldOn() { return !!goldok && d5ok; }
  
  function tagOk(m, s, g) { return !m || (m === 'hm' ? !!s : m === 'ss' ? !!g : !!s && !!g); }
  
  var btD5 = true;
  function extraWhy(p) { var w = []; if (spxStop && SPXRED) w.push('spx'); if (sbok && !(num(p.m) && p.m < 1.5)) w.push('rating'); if (need4h && !((MASK[p.t] || p.mk || 1) & 2)) w.push('h4'); if (sdxok && !secDx(p.sec, p.d)) w.push('sdx'); return w; }
  var TOP = (SNAP.top || []).slice().sort(function (a, b) { return bits(MASK[b.t] || 1) - bits(MASK[a.t] || 1) || (a.m || 9) - (b.m || 9); });
  var SELLS = [];
  function renderPicks() {
    $('v-cards').setAttribute('aria-pressed', view === 'cards'); $('v-table').setAttribute('aria-pressed', view === 'table');
    
    var SRC = d5ok ? TOP.concat(LATE).filter(function (p) { return ageOf(p) === 5 && isHot(r5Of(p)); }) : TOP;
    var list = SRC.filter(function (p) { return !goldOn() || (!!hotCls(p) && tagOk(goldok, secDx(p.sec, p.d) && !weakSec(p.sec, p.d), strongM(MASK[p.t] || p.mk))); });
    if ($('hotNote')) $('hotNote').textContent = (d5ok ? '' : '') + '' + (d5ok ? ' on that day' : ' now') + '';
    if ($('recNote')) $('recNote').textContent = (d5ok ? '' : '') + (goldOn() ? ' High win rate: showing just the gold rows.' : '') + '';
    if ($('goldok')) $('goldok').disabled = !d5ok;
    if (SELLCOL.th) { var sb0 = SELLCOL.th.querySelector('.sorth'); if (sb0) sb0.textContent = showSold ? 'Sold on' : 'Due'; }
    if (PRICECOL.th) { var pb0 = PRICECOL.th.querySelector('.sorth'); if (pb0) pb0.textContent = showSold ? 'Sold at' : 'Price now'; }
    var ALLR = ruleRecord(), RT = ALLR.filter(function (r) { return showSold ? !!r.xd : !r.xd; });
    REC.rows(RT);
    statsBox($('recFacts'), RT.map(function (r) { var x = r.xd ? r.xc : r.c; return { bd: r.d, sd: r.xd, ep: r.ec, ret: (x / r.ec - 1) * 100, why: r.xd ? 'h' : 'o', days: calDays(r.d, r.xd || LAST) }; }));
    SELLS = ALLR.filter(function (s) { return s.xd && s.xd >= RECENT10; }).sort(function (a, b) { return a.xd < b.xd ? 1 : -1; });
    if (WT) WT.rows(SNAP.watch || []);
    list = list.slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
    $('buyN').textContent = String(list.length); $('sellN').textContent = String(SELLS.length);
    var bb = $('buyBox'), sb = $('sellBox');
    var hidden = SRC.length - list.length;
    var emptyBuy = 'No signal';
    if (view === 'cards') {
      bb.textContent = ''; sb.textContent = '';
      if (!list.length) bb.appendChild(el('p', 'empty', emptyBuy)); else { var st = el('div', 'stack'); list.forEach(function (p) { st.appendChild(buyCard(p)); }); bb.appendChild(st); }
      if (!SELLS.length) sb.appendChild(el('p', 'empty', '')); else { var s2 = el('div', 'stack'); SELLS.forEach(function (s) { s2.appendChild(sellCard(s)); }); sb.appendChild(s2); }
    } else {
      sortTable(bb, [
        { key: 't', label: 'Stock', cell: function (p) { var w = el('span', 'wpx l'), nm1 = el('span'); nm1.appendChild(el('span', 'sym', p.t)); if (hotCls(p) === 'hot') nm1.appendChild(hwTag(p)); w.appendChild(nm1); if (num(p.c)) w.appendChild(el('small', '', px(p.c))); if (recSec(p)) w.appendChild(el('span', 'pill gold', 'Recommended sector')); return w; }, val: function (p) { return p.t; } },
        { key: 'since', label: d5ok ? 'Day 5 vs sign' : 'Since', num: 1, cell: function (p) { return withPx(pctEl(sinceOf(p)), p.ec); }, val: function (p) { return sinceOf(p); } },
        { key: 'gap', label: 'Support', num: 1, cell: function (p) { var g = supOf(p); return g ? withPx(document.createTextNode(g.gap.toFixed(1) + '%'), g.sup) : 'n/a'; }, val: function (p) { var g = supOf(p); return g ? g.gap : null; } },
        { key: 'up', label: 'Upside', num: 1, cell: function (p) { return withPx(pctEl(p.up), p.tp); }, val: function (p) { return p.up; } },
        { key: 'fvu', label: 'Fair value', num: 1, cell: function (p) { return num(p.fvu) ? withPx(pctEl(p.fvu), p.fv) : el('span', '', 'n/a'); }, val: function (p) { return p.fvu; } },
        { key: 'd', label: d5ok ? 'Buy date' : 'Sign date', cell: function (p) { return dm(buyDate(p)); }, val: function (p) { return buyDate(p); } },
        { key: 'sell', label: 'Sell on', cell: function (p) { return dm(sellOn({ d: buyDate(p) })); }, val: function (p) { return sellOn({ d: buyDate(p) }); } },
        { key: 'm', label: 'Rating', num: 1, cell: function (p) { return num(p.m) ? p.m.toFixed(2) : 'n/a'; }, val: function (p) { return p.m; } },
        { key: 'tf', label: 'Timeframes', cell: function (p) { return tfChips(MASK[p.t] || 1); }, val: function (p) { return bits(MASK[p.t] || 1); } },
      ].filter(function (c) { return !(d5ok && c.key === 'since'); }), list, 'd', -1, emptyBuy, detailChart, hotCls);
      sortTable(sb, [
        { key: 't', label: 'Stock', cell: function (s) { return sym(s.t); }, val: function (s) { return s.t; } },
        { key: 'res', label: 'Result', num: 1, cell: function (s) { return withPx(pctEl((s.xc / s.ec - 1) * 100), s.xc); }, val: function (s) { return s.xc / s.ec; } },
        { key: 'ec', label: 'Buy price', num: 1, cell: function (s) { return px(s.ec); }, val: function (s) { return s.ec; } },
        { key: 'xd', label: 'Flag date', cell: function (s) { return dm(s.xd); }, val: function (s) { return s.xd; } }
      ], SELLS, 'xd', -1, 'No sell flags.', sellDetail);
    }
  }
  $('v-cards').addEventListener('click', function () { view = 'cards'; put('srd-view', view); renderPicks(); });
  $('v-table').addEventListener('click', function () { view = 'table'; put('srd-view', view); renderPicks(); });
  if ($('d5ok')) { $('d5ok').checked = d5ok; $('d5ok').addEventListener('change', function () { d5ok = this.checked; put('srd-d5b', d5ok ? '1' : '0'); renderPicks(); }); }
  function setRecMode(s) { showSold = s; put('srd-sold', s ? '1' : '0'); $('rm-hold').setAttribute('aria-pressed', !s); $('rm-sold').setAttribute('aria-pressed', s); recVis(s); renderPicks(); }
  function recVis(s) { $('recTitle').textContent = s ? 'Trading record: history' : 'Trading record: current positions'; ['recNote', 'recFacts', 'bookT'].forEach(function (id) { if ($(id)) $(id).hidden = s; }); $('histBox').hidden = !s; }
  $('rm-hold').addEventListener('click', function () { setRecMode(false); }); $('rm-sold').addEventListener('click', function () { setRecMode(true); });
  $('rm-hold').setAttribute('aria-pressed', !showSold); $('rm-sold').setAttribute('aria-pressed', showSold); recVis(showSold);
  if ($('goldok')) { $('goldok').value = goldok; $('goldok').addEventListener('change', function () { goldok = this.value; put('srd-gold', goldok); renderPicks(); }); }
  if ($('sdxok')) { $('sdxok').checked = sdxok; $('sdxok').addEventListener('change', function () { sdxok = this.checked; put('srd-sdx', sdxok ? '1' : '0'); renderPicks(); }); }

  
  var PRICECOL = { key: 'now', label: 'Price now', num: 1, cell: function (p) { return px(p.xd ? p.xc : p.c); }, val: function (p) { return p.xd ? p.xc : p.c; } };
  
  var SELLCOL = { key: 'xd', label: 'Due', cell: function (p) { return dm(p.xd || sellOn(p)); }, val: function (p) { return p.xd || sellOn(p); } };
  var REC = sortTable($('bookT'), [
    { key: 't', label: 'Stock', cell: function (p) { var f = sym(p.t); if (d5ok && p.sdx && !silverRow(p)) f.appendChild(hwTag(p)); return f; }, val: function (p) { return p.t; } },
    { key: 'st', label: 'Status', cell: function (p) { return p.xd ? el('span', 'pill bad', 'Sold') : el('span', 'pill good', 'Holding'); }, val: function (p) { return p.xd ? 1 : 0; } },
    { key: 'since', label: 'Since sign', num: 1, cell: function (p) { return pctEl(((p.xd ? p.xc : p.c) / p.ec - 1) * 100); }, val: function (p) { return (p.xd ? p.xc : p.c) / p.ec; } },
    { key: 'ec', label: 'Buy price', num: 1, cell: function (p) { return px(p.ec); }, val: function (p) { return p.ec; } },
    PRICECOL,
    { key: 'd', label: 'Buy date', cell: function (p) { return dm(p.d); }, val: function (p) { return p.d; } },
    SELLCOL,
    { key: 'm', label: 'Rating', num: 1, cell: function (p) { return num(p.m) ? p.m.toFixed(2) : 'n/a'; }, val: function (p) { return p.m; } },
    { key: 'sec', label: 'Sector', cell: function (p) { return secName(p.sec); }, val: function (p) { return secName(p.sec); } }
  ], [], 'd', -1, (showSold ? 'No stocks sold in the last 30 days with these filters.' : 'Nothing held right now with these filters.'), recDetail, function (p) { var v9 = (p.xd ? p.xc : p.c) / p.ec; return (d5ok && p.sdx ? (silverRow(p) ? 'silver ' : 'gold ') : '') + (num(v9) ? (v9 >= 1 ? 'gup' : 'gdn') : ''); });
  
  var RATE = {}; (SNAP.rate || '').split(';').forEach(function (x) { var a = x.split(':'); if (a.length === 2) RATE[a[0]] = +a[1]; }); ALL.forEach(function (a) { if (num(a.r)) RATE[a.t] = a.r; }); (SNAP.top || []).concat(SNAP.watch || []).forEach(function (p) { if (num(p.m)) RATE[p.t] = p.m; });
  function ruleRecord() {
    if (typeof DXC === 'undefined' || !DXC || !DXC.length) return [];
    var need = { any: 0, beat: 1, score: 2, both: 3 }[cond], t0 = new Date((LAST || SNAP.asof) + 'T00:00:00Z'); t0.setUTCDate(t0.getUTCDate() - 30); var keep = t0.toISOString().slice(0, 10);
    t0.setUTCDate(t0.getUTCDate() - 60); var from = t0.toISOString().slice(0, 10);
    return altTrades(d5ok ? 'd5' : 'dx20', function (c) { if (goldOn() && !tagOk(goldok, c.secS, c.strS)) return false; if (d5ok) { var e5 = c.x.d5; return !!e5 && isHot(e5.r5) && e5.bd >= from; } return c.bd >= from && (c.f & need) === need && (!need4h || (c.h !== null && (c.h & 2))) && !(sbok && !(num(RATE[c.t]) && RATE[c.t] < 1.5)) && (!spxStop || !c.spx) && (!sdxok || c.sdx); })
      .filter(function (r) { return !r.sd || r.sd >= keep; })
      .map(function (r) { return { t: r.t, sec: r.sec, d: r.bd, ec: r.ep, c: r.sd ? r.xp : r.xp, xd: r.sd, xc: r.xp, why: 'time', f: r.f, m: RATE[r.t], fu: null, sdx: !!r.sdx, secS: r.secS, strS: r.strS, sg: r.sg, r5: r.r5 }; });
  }
  function recOk(p) {
    var need = { any: 0, beat: 1, score: 2, both: 3 }[cond];
    if (p.f !== undefined && p.f !== null && (p.f & need) !== need) return false;
    if (sbok && num(p.m) && p.m >= 1.5) return false;
    return true;
  }
  var RECENT10 = (SNAP.dates || []).slice(-6)[0] || '0000';

  WT = sortTable($('watchT'), [
    { key: 't', label: 'Stock', cell: function (p) { return sym(p.t, p.n); }, val: function (p) { return p.t; } },
    { key: 'sec', label: 'Sector', cell: function (p) { return secPill(p.sec); }, val: function (p) { return secName(p.sec); } },
    { key: 'tf', label: 'Timeframes', cell: function (p) { return tfChips(p.mk || 1); }, val: function (p) { return bits(p.mk || 1); } },
    { key: 'd', label: 'Sign date', cell: function (p) { return dm(p.d); }, val: function (p) { return p.d; } },
    { key: 'since', label: 'Since sign', num: 1, cell: function (p) { return pctEl((p.c / p.ec - 1) * 100); }, val: function (p) { return p.c / p.ec; } },
    { key: 'gap', label: 'Sign to support', num: 1, cell: function (p) { return num(p.gap) ? p.gap.toFixed(1) + '%' : 'n/a'; }, val: function (p) { return p.gap; } },
    { key: 'up', label: 'Upside', num: 1, cell: function (p) { return pctEl(p.up); }, val: function (p) { return p.up; } },
    { key: 'm', label: 'Rating', num: 1, cell: function (p) { return num(p.m) ? p.m.toFixed(2) : 'n/a'; }, val: function (p) { return p.m; } },
    { key: 'sell', label: 'Sell on', cell: function (p) { return dm(sellOn(p)); }, val: function (p) { return sellOn(p); } },
    { key: 'fvu', label: 'Fair value', num: 1, cell: fvEl, val: function (p) { return p.fvu; } },
    { key: 'why', label: 'Missing', cell: function (p) { var w = el('span', 'pills'); (p.why || '').split('+').filter(Boolean).forEach(function (k) { w.appendChild(el('span', 'pill warn', WHY[k] || k)); }); return w; }, val: function (p) { return p.why; } }
  ], SNAP.watch || [], 'gap', 1, NEW ? 'No other open buy signs.' : 'The watch list appears after the next update.');

  
  var sel = +get('srd-tf', '1') || 0;
  TF.forEach(function (t) {
    var b = el('button', 'tfb', t[0]); b.type = 'button'; b.dataset.bit = t[1];
    b.addEventListener('click', function () { sel ^= t[1]; put('srd-tf', String(sel)); renderFilter(); });
    $('tfbtns').appendChild(b);
  });
  ORDER.slice().sort(function (a, b) { return secName(a) < secName(b) ? -1 : 1; }).forEach(function (k) { var o = el('option', '', secName(k)); o.value = k; $('f-sector').appendChild(o); $('b-sector').appendChild(o.cloneNode(true)); });
  var FT = sortTable($('filterT'), [
    { key: 't', label: 'Stock', cell: function (a) { return sym(a.t); }, val: function (a) { return a.t; } },
    { key: 'sec', label: 'Sector', cell: function (a) { return secPill(a.sec); }, val: function (a) { return secName(a.sec); } },
    { key: 'tf', label: 'Timeframes', cell: function (a) { return tfChips(a.m); }, val: function (a) { return bits(a.m); } },
    { key: 'cnt', label: 'Count', num: 1, cell: function (a) { return bits(a.m) + ' of 5'; }, val: function (a) { return bits(a.m); } },
    { key: 'c', label: 'Price', num: 1, cell: function (a) { return px(a.c); }, val: function (a) { return a.c; } },
    { key: 'r', label: 'Rating', num: 1, cell: function (a) { return a.r ? a.r.toFixed(2) : 'n/a'; }, val: function (a) { return a.r; } }
  ], [], 'cnt', -1, 'No stock matches these filters.');
  function renderFilter() {
    Array.prototype.forEach.call($('tfbtns').children, function (b) { b.setAttribute('aria-pressed', !!(sel & +b.dataset.bit)); });
    var sec = $('f-sector').value, rate = $('f-rate').checked, strong = $('f-strong').checked;
    var list = ALL.filter(function (a) { return sel && (a.m & sel) === sel && (!sec || a.sec === sec) && (!rate || (a.r && a.r < 1.5)) && (!strong || secOk(a.sec, 'both')); });
    $('fcount').textContent = sel ? list.length + ' of ' + (SNAP.scanned || 0) + ' stocks match.' : 'Pick at least one timeframe.';
    FT.rows(list);
    $('fv-cards').setAttribute('aria-pressed', fview === 'cards'); $('fv-table').setAttribute('aria-pressed', fview === 'table');
    $('filterT').hidden = fview !== 'table'; var g = $('filterC'); g.hidden = fview !== 'cards'; g.textContent = '';
    if (fview === 'cards') {
      if (!list.length) { g.appendChild(el('p', 'empty', 'No stock matches these filters.')); return; }
      list.slice().sort(function (a, b) { return bits(b.m) - bits(a.m) || (a.r || 9) - (b.r || 9); }).forEach(function (a) { g.appendChild(mini(a)); });
    }
  }
  function mini(a) {
    var k = el('article', 'mini'), hd = el('header'); hd.appendChild(el('span', 'sym', a.t)); hd.appendChild(el('span', 'px', px(a.c))); k.appendChild(hd);
    var pills = el('div', 'pills'); pills.appendChild(tfChips(a.m)); k.appendChild(pills);
    if (a.sp.length >= 4) {
      var pts = a.sp.match(/../g).map(Number), N = pts.length, W = 220, H = 56, col = num(a.ch) && a.ch < 0 ? 'var(--bad)' : 'var(--good)';
      var v = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': a.t + ' last 30 closes' });
      v.appendChild(svg('polyline', { points: pts.map(function (q, i) { return (2 + i * (W - 8) / (N - 1)).toFixed(1) + ',' + (4 + (99 - q) * (H - 8) / 99).toFixed(1); }).join(' '), fill: 'none', stroke: col, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      v.appendChild(svg('circle', { cx: W - 6, cy: 4 + (99 - pts[N - 1]) * (H - 8) / 99, r: 3.5, fill: col }));
      k.appendChild(v);
    }
    var mt = el('div', 'meta'); var c1 = el('span'); c1.appendChild(document.createTextNode('30 days ')); c1.appendChild(pctEl(a.ch)); mt.appendChild(c1); mt.appendChild(el('span', '', 'Rating ' + (a.r ? a.r.toFixed(2) : 'n/a'))); k.appendChild(mt);
    k.appendChild(secPill(a.sec));
    return k;
  }
  var fview = get('srd-fview', 'cards');
  $('fv-cards').addEventListener('click', function () { fview = 'cards'; put('srd-fview', fview); renderFilter(); });
  $('fv-table').addEventListener('click', function () { fview = 'table'; put('srd-fview', fview); renderFilter(); });
  ['f-sector', 'f-rate', 'f-strong'].forEach(function (id) { $(id).addEventListener('change', renderFilter); });
  renderFilter();

  
  function spark(line) {
    var W = 110, H = 30, mn = Math.min.apply(null, line), mx = Math.max.apply(null, line), r = mx - mn || 1;
    var x = function (i) { return 3 + i * (W - 8) / (line.length - 1); }, y = function (v) { return 3 + (mx - v) * (H - 6) / r; };
    var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'price relative to SPY' }); s.style.width = W + 'px';
    s.appendChild(svg('line', { x1: 3, x2: W - 5, y1: y(100), y2: y(100), stroke: 'var(--line)', 'stroke-width': 1 }));
    var col = line[line.length - 1] >= 100 ? 'var(--good)' : 'var(--bad)';
    s.appendChild(svg('polyline', { points: line.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' '), fill: 'none', stroke: col, 'stroke-width': 1.5 }));
    s.appendChild(svg('circle', { cx: x(line.length - 1), cy: y(line[line.length - 1]), r: 2.5, fill: col }));
    return s;
  }
  var RANK = (SNAP.sec || []).slice();
  
  var WKAGO = {}, PRANK = {};
  (function () { var L = SNAP.hist && SNAP.hist.lines; if (!L) return; RANK.forEach(function (s) { var a = L[s.s]; if (a && a.length > 5 && a[a.length - 6] !== null) WKAGO[s.s] = a[a.length - 6] / 1000; });
    var o = RANK.filter(function (s) { return num(WKAGO[s.s]); }).sort(function (x, y) { return WKAGO[y.s] - WKAGO[x.s]; }); if (o.length === RANK.length) o.forEach(function (s, i) { PRANK[s.s] = i + 1; }); })();
  function secMove(s) { var p = PRANK[s.s]; return num(p) ? p - (RANK.indexOf(s) + 1) : null; }
  function secTrend(s) { var w = WKAGO[s.s]; if (!num(w) || !num(s.sc)) return null; var d = Math.round((s.sc - w) * 100) / 100; return { d: d, k: d >= 0.03 ? 'Rising' : d <= -0.03 ? 'Falling' : 'Flat' }; }
  
  function secStatus(s) { var t = secTrend(s); if (!t) return null; var hi = s.sc >= 0.5, up = t.d > 0; return hi ? (up ? 'Leading' : 'Weakening') : (up ? 'Improving' : 'Lagging'); }
  sortTable($('secT'), [
    { key: 'rank', label: 'Rank', num: 1, cell: function (s) { var w = el('span'), m = secMove(s); w.appendChild(document.createTextNode(String(RANK.indexOf(s) + 1) + ' ')); if (m !== null) w.appendChild(el('span', 'mv ' + (m > 0 ? 'pos' : m < 0 ? 'neg' : 'flat'), m > 0 ? '\u25B2' + m : m < 0 ? '\u25BC' + (-m) : '\u2013')); return w; }, val: function (s) { return -RANK.indexOf(s); } },
    { key: 's', label: 'Sector', cell: function (s) { var f = document.createDocumentFragment(), n1 = el('span', 'sym', secName(s.s)); n1.dataset.k = s.s; f.appendChild(n1); f.appendChild(el('span', 'nm', s.s)); return f; }, val: function (s) { return secName(s.s); } },
    { key: 'sc', label: 'Score now', num: 1, cell: function (s) { return el('span', num(s.sc) ? (s.sc >= 0.5 ? 'pos' : 'neg') : '', num(s.sc) ? s.sc.toFixed(2) : 'n/a'); }, val: function (s) { return s.sc; } },
    { key: 'chg', label: 'Change, 1 week', num: 1, cell: function (s) { var t = secTrend(s); return t ? el('span', t.d > 0 ? 'pos' : t.d < 0 ? 'neg' : '', (t.d >= 0 ? '+' : '') + t.d.toFixed(2)) : 'n/a'; }, val: function (s) { var t = secTrend(s); return t ? t.d : null; } },
    { key: 'status', label: 'Status', cell: function (s) { var k = secStatus(s); return k ? el('span', 'pill ' + CLS[k], k) : 'n/a'; }, val: function (s) { return ['Lagging', 'Weakening', 'Improving', 'Leading'].indexOf(secStatus(s)); } },
    { key: 'r20', label: 'Price, 20 days', num: 1, cell: function (s) { return pctEl(s.r20); }, val: function (s) { return s.r20; } },
    { key: 'r60', label: 'Price, 60 days', num: 1, cell: function (s) { return pctEl(s.r60); }, val: function (s) { return s.r60; } },
    { key: 'rs20', label: 'Vs SPY 20d', num: 1, cell: function (s) { return pctEl(s.rs20); }, val: function (s) { return s.rs20; } },
    { key: 'rs60', label: 'Vs SPY 60d', num: 1, cell: function (s) { return pctEl(s.rs60); }, val: function (s) { return s.rs60; } },
    { key: 'a50', label: '50-day avg', cell: function (s) { return el('span', s.a50 ? 'pos' : 'neg', s.a50 ? 'above' : 'below'); }, val: function (s) { return s.a50; } },
    { key: 'line', label: 'Price vs SPY, 60d', cell: function (s) { return spark(s.line); } }
  ], RANK, 'rank', -1, undefined, undefined, function (s) { return secDx(s.s, SNAP.asof) ? 'gold' : ''; });

  if (NEW && RANK.length) {
    var up = RANK.filter(function (s) { return s.sc >= 0.5; }), lead = RANK.slice(0, 3).map(function (s) { return secName(s.s) + ' ' + s.sc.toFixed(2); });
    var r = $('read'); r.appendChild(el('strong', '', 'Reading: '));
    r.appendChild(document.createTextNode('Highest scores: ' + lead.join(', ') + '. ' + up.length + ' of ' + RANK.length + ' sectors are at 0.50 or above. Lowest: ' + RANK.slice(-2).map(function (s) { return secName(s.s) + ' ' + s.sc.toFixed(2); }).join(', ') + '.'));
  } else $('read').textContent = '';

  var SLOTS = ['--s1', '--s2', '--s3', '--s4'], picked = {};
  (function initPick() {
    var saved = get('srd-hl', ''), list = saved ? saved.split(',').filter(function (k) { return NAMES[k]; }) : [];
    if (!list.length && RANK.length) list = [RANK[0].s, RANK[1].s, RANK[RANK.length - 1].s];
    list.slice(0, 4).forEach(function (k, i) { picked[k] = SLOTS[i]; });
  })();
  function savePick() { put('srd-hl', Object.keys(picked).join(',')); }
  function togglePick(k) {
    if (picked[k]) delete picked[k];
    else { var used = Object.keys(picked).map(function (x) { return picked[x]; }), free = SLOTS.filter(function (s) { return used.indexOf(s) < 0; }); if (!free.length) { delete picked[Object.keys(picked)[0]]; used = Object.keys(picked).map(function (x) { return picked[x]; }); free = SLOTS.filter(function (s) { return used.indexOf(s) < 0; }); } picked[k] = free[0]; }
    savePick(); drawSec();
  }
  var span = +get('srd-span', '60') === 120 ? 120 : 60;
  function drawSec() {
    Array.prototype.forEach.call(document.querySelectorAll('#p-sectors .seg button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.d === span); });
    var chips = $('chips'), box = $('secChart'); chips.textContent = ''; box.textContent = '';
    if (!NEW) { box.appendChild(el('p', 'empty', '')); return; }
    RANK.forEach(function (s) { var b = el('button', 'chip'); b.type = 'button'; var i = el('i'); if (picked[s.s]) i.style.background = 'var(' + picked[s.s] + ')'; b.appendChild(i); b.appendChild(document.createTextNode(secName(s.s) + ' ' + s.sc.toFixed(2))); b.setAttribute('aria-pressed', !!picked[s.s]); b.addEventListener('click', function () { togglePick(s.s); }); chips.appendChild(b); });
    var H0 = SNAP.hist, cut = Math.max(0, SNAP.dates.length - H0.d0 - span), H = { lines: {} }; Object.keys(H0.lines).forEach(function (k) { H.lines[k] = H0.lines[k].slice(cut); });
    var dates = SNAP.dates.slice(H0.d0 + cut), N = dates.length, W = Math.max(340, Math.min(900, (box.clientWidth || 900) - 16)), Ht = W < 600 ? 280 : 340, L = 44, R = 64, T = 14, B = 30, all = [];
    Object.keys(H.lines).forEach(function (k) { H.lines[k].forEach(function (v) { if (v !== null) all.push(v / 1000); }); });
    var mn = Math.floor(Math.min(0.5, Math.min.apply(null, all)) * 10) / 10, mx = Math.ceil(Math.max(0.5, Math.max.apply(null, all)) * 10) / 10;
    var x = function (i) { return L + i * (W - L - R) / (N - 1); }, y = function (v) { return T + (mx - v) * (Ht - T - B) / (mx - mn); };
    var v = svg('svg', { viewBox: '0 0 ' + W + ' ' + Ht, role: 'img', 'aria-label': '' + N + '' });
    v.appendChild(svg('rect', { x: L, y: y(mx), width: W - L - R, height: y(0.5) - y(mx), fill: 'var(--good-bg)', opacity: 0.5 }));
    for (var g = mn; g <= mx + 1e-9; g += 0.1) { var gy = y(g); v.appendChild(svg('line', { x1: L, x2: W - R, y1: gy, y2: gy, stroke: 'var(--line)', 'stroke-width': Math.abs(g - 0.5) < 1e-6 ? 1.5 : 1, 'stroke-dasharray': Math.abs(g - 0.5) < 1e-6 ? '' : '2 4' })); var gt = svg('text', { x: L - 6, y: gy + 4, 'text-anchor': 'end' }); gt.textContent = g.toFixed(1); v.appendChild(gt); }
    [0, Math.round((N - 1) / 3), Math.round(2 * (N - 1) / 3), N - 1].forEach(function (i, j) { var t = svg('text', { x: x(i), y: Ht - 8, 'text-anchor': j === 0 ? 'start' : (j === 3 ? 'end' : 'middle') }); t.textContent = dm(dates[i]).slice(0, 5); v.appendChild(t); });
    function path(arr) { var d = '', pen = false; arr.forEach(function (q, i) { if (q === null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(q / 1000).toFixed(1); pen = true; }); return d; }
    ORDER.forEach(function (k) { if (!picked[k] && H.lines[k]) v.appendChild(svg('path', { d: path(H.lines[k]), fill: 'none', stroke: 'var(--faint)', 'stroke-width': 1, opacity: 0.55 })); });
    if (H.lines.SPY) v.appendChild(svg('path', { d: path(H.lines.SPY), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }));
    var labels = [];
    Object.keys(picked).forEach(function (k) { var arr = H.lines[k]; if (!arr) return; v.appendChild(svg('path', { d: path(arr), fill: 'none', stroke: 'var(' + picked[k] + ')', 'stroke-width': 2.5, 'stroke-linejoin': 'round' })); var lv = arr[N - 1]; if (lv !== null) { v.appendChild(svg('circle', { cx: x(N - 1), cy: y(lv / 1000), r: 4, fill: 'var(' + picked[k] + ')', stroke: 'var(--surface)', 'stroke-width': 2 })); labels.push({ k: k, y: y(lv / 1000) }); } });
    if (H.lines.SPY && H.lines.SPY[N - 1] !== null) labels.push({ k: 'SPY', y: y(H.lines.SPY[N - 1] / 1000) });
    labels.sort(function (a, b) { return a.y - b.y; }); for (var q = 1; q < labels.length; q++) if (labels[q].y - labels[q - 1].y < 15) labels[q].y = labels[q - 1].y + 15;
    labels.forEach(function (lb) { var t = svg('text', { x: W - R + 8, y: lb.y + 4 }); t.style.fill = 'var(--ink)'; t.style.fontWeight = '600'; t.textContent = lb.k; v.appendChild(t); });
    var cross = svg('line', { y1: T, y2: Ht - B, stroke: 'var(--muted)', 'stroke-width': 1, visibility: 'hidden' }); v.appendChild(cross);
    var hit = svg('rect', { x: L, y: T, width: W - L - R, height: Ht - T - B, fill: 'transparent' }); v.appendChild(hit);
    box.appendChild(v);
    var tip = el('div', 'tip'); tip.hidden = true; box.appendChild(tip);
    function move(ev) {
      var rc = v.getBoundingClientRect(), sx = (ev.clientX - rc.left) * W / rc.width, i = Math.max(0, Math.min(N - 1, Math.round((sx - L) * (N - 1) / (W - L - R))));
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      tip.textContent = ''; tip.appendChild(el('b', '', dm(dates[i])));
      var rowsT = Object.keys(picked).map(function (k) { return { k: k, c: 'var(' + picked[k] + ')', v: H.lines[k] ? H.lines[k][i] : null }; });
      if (H.lines.SPY) rowsT.push({ k: 'SPY', c: 'var(--ink)', v: H.lines.SPY[i] });
      rowsT.sort(function (a, b) { return (b.v || 0) - (a.v || 0); }).forEach(function (r0) { var d = el('div'), a = el('span'), ic = el('i'); ic.style.background = r0.c; a.appendChild(ic); a.appendChild(document.createTextNode(r0.k === 'SPY' ? 'SPY' : secName(r0.k))); d.appendChild(a); d.appendChild(el('span', '', r0.v === null ? 'n/a' : (r0.v / 1000).toFixed(2))); tip.appendChild(d); });
      tip.hidden = false; var bx = box.getBoundingClientRect(), left = ev.clientX - bx.left + 14; if (left + 180 > bx.width) left = ev.clientX - bx.left - 190; tip.style.left = Math.max(4, left) + 'px'; tip.style.top = '12px';
    }
    hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', function () { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; });
  }
  Array.prototype.forEach.call(document.querySelectorAll('#p-sectors .seg button'), function (b) { b.addEventListener('click', function () { span = +b.dataset.d; put('srd-span', String(span)); drawSec(); }); });
  
  function markSecRows() {
    Array.prototype.forEach.call($('secT').querySelectorAll('tbody tr'), function (tr) {
      var c = tr.querySelector('.sym'); if (!c) return; var k = c.dataset.k || c.textContent, on = !!picked[k];
      if (tr.tabIndex !== 0) tr.tabIndex = 0;
      if (tr.classList.contains('on') !== on) tr.classList.toggle('on', on);
      if (tr.getAttribute('aria-pressed') !== String(on)) tr.setAttribute('aria-pressed', String(on));
      var sh = on ? 'inset 4px 0 0 var(' + picked[k] + ')' : ''; if (tr.cells[0] && tr.cells[0].style.boxShadow !== sh) tr.cells[0].style.boxShadow = sh;
    });
  }
  function secRowKey(e) { var tr = e.target.closest ? e.target.closest('tbody tr') : null, c = tr && tr.querySelector('.sym'), k0 = c ? (c.dataset.k || c.textContent) : null; return k0 && NAMES[k0] ? k0 : null; }
  $('secT').addEventListener('click', function (e) { var k = secRowKey(e); if (k) togglePick(k); });
  $('secT').addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var k = secRowKey(e); if (k) { e.preventDefault(); togglePick(k); } });
  if (window.MutationObserver) new MutationObserver(markSecRows).observe($('secT'), { childList: true, subtree: true });
  var drawSec0 = drawSec; drawSec = function () { drawSec0(); markSecRows(); };
  drawSec();
  var lastW = $('secChart').clientWidth; window.addEventListener('resize', function () { var w = $('secChart').clientWidth; if (w && Math.abs(w - lastW) > 40) { lastW = w; drawSec(); } });

  
  var DATES = SNAP.dates || [], TR = [];
  function dayStr(base, n) { var t = new Date(base + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function calDays(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  var LAST = DATES.length ? DATES[DATES.length - 1] : SNAP.asof;
  if (window.HIST && HIST.trades) HIST.trades.split(';').forEach(function (g) { var p = g.split('='); if (p.length < 3) return; p[2].split('|').forEach(function (x) { var a = x.split(','), bd = dayStr(HIST.base, parseInt(a[0], 36)), ep = +a[1], sd = a[2] === '-' ? null : dayStr(HIST.base, parseInt(a[2], 36)), ret = +a[3] / 10; TR.push({ t: p[0], sec: p[1], bd: bd, ep: ep, sd: sd, xp: ep * (1 + ret / 100), why: sd ? a[4].charAt(0) : 'o', f: +a[4].slice(1), days: calDays(bd, sd || LAST), ret: ret, h: a[5] === '' || a[5] === undefined ? null : +a[5] }); }); });
  if (SNAP.trades) SNAP.trades.split(';').forEach(function (g) { var p = g.split('='); if (p.length < 3) return; p[2].split('|').forEach(function (x) { var a = x.split(','), ei = +a[0], xi = +a[2]; TR.push({ t: p[0], sec: p[1], bd: DATES[ei], ep: +a[1], sd: xi >= 0 ? DATES[xi] : null, xp: +a[3], why: a[4].charAt(0), f: +a[4].slice(1), ml: a[5] !== undefined ? +a[5] / 10 : null, days: calDays(DATES[ei], xi >= 0 ? DATES[xi] : LAST), ret: (+a[3] / +a[1] - 1) * 100, h: a[6] === undefined || a[6] === 'x' ? null : +a[6] }); }); });
  var SPXR = window.HIST && HIST.spx ? HIST.spx.split(',').map(function (x) { return x.split('~'); }) : [];
  function spxRed(d) { var i = DATES.indexOf(d); if (i >= 0 && SNAP.spx && SNAP.spx.charAt(i) !== '-' && SNAP.spx.charAt(i) !== '') return SNAP.spx.charAt(i) === '1'; for (var k = 0; k < SPXR.length; k++) if (d >= SPXR[k][0] && d <= SPXR[k][1]) return true; return false; }
  TR.forEach(function (r) { r.spx = spxRed(r.bd); r.secS = secDx(r.sec, r.bd); r.strS = strongM(r.h); r.sdx = r.secS || r.strS; });
  var REASON = { e: 'Exit sign', s: 'Below support', l: '', t: '', h: '', o: 'Still open' };
  var CANDS = [];
  if (window.ALT && ALT.c) ALT.c.split(';').forEach(function (g) { var p = g.split('='); if (p.length < 3) return; p[2].split('|').forEach(function (x) { var a = x.split(','), bd = dayStr(ALT.base, parseInt(a[0], 36)); function ex(i) { return { sd: a[i] === '-' ? null : dayStr(ALT.base, parseInt(a[i], 36)), ret: +a[i + 1] / 10 }; } CANDS.push({ t: p[0], sec: p[1], bd: bd, ep: +a[1], f: +a[2], h: a[3] === '' ? null : +a[3], spx: spxRed(bd), sdx: secDx(p[1], bd) || strongM(a[3]), secS: secDx(p[1], bd), strS: strongM(a[3]), x: { long: ex(4), trail5: ex(6), trail10: ex(8) } }); }); });
  var SPYC = {};
  function spyLoad(str, base) { (str || '').split(',').forEach(function (x) { var a = x.split(':'); if (a.length === 2) SPYC[dayStr(base, parseInt(a[0], 36))] = +a[1]; }); }
  if (window.DX) spyLoad(DX.spy, DX.base); spyLoad(SNAP.spyc, '2022-01-01');
  var SPYD = Object.keys(SPYC).sort();
  function spyAt(d) { if (SPYC[d]) return SPYC[d]; var lo = 0, hi = SPYD.length - 1, r = null; while (lo <= hi) { var m = (lo + hi) >> 1; if (SPYD[m] <= d) { r = SPYD[m]; lo = m + 1; } else hi = m - 1; } return r ? SPYC[r] : null; }
  var DXC = [];
  function dxLoad(str, base, keep) { (str || '').split(';').forEach(function (g) { var p = g.split('='); if (p.length < 3) return; p[2].split('|').forEach(function (x) { var a = x.split(','), bd = dayStr(base, parseInt(a[0], 36)); if (!keep(bd)) return; function ex(i) { return { sd: a[i] === '-' ? null : dayStr(base, parseInt(a[i], 36)), ret: +a[i + 1] / 10 }; } DXC.push({ t: p[0], sec: p[1], bd: bd, ep: +a[1], f: +a[2], h: a[3] === '' ? null : +a[3], spx: spxRed(bd), sdx: secDx(p[1], bd) || strongM(a[3]), secS: secDx(p[1], bd), strS: strongM(a[3]), x: { dx20: ex(4), dx60: ex(6), d5: a[8] !== undefined && a[8] !== '' && a[9] ? { r5: +a[8] / 10, bd: dayStr(base, parseInt(a[9], 36)), ep: +a[1] * (1 + +a[8] / 1000), sd: a[10] === '-' || a[10] === undefined ? null : dayStr(base, parseInt(a[10], 36)), ret: +a[11] / 10 } : null } }); }); }); }
  var DXFROM = SNAP.dx ? (SNAP.dxFrom || DX.upto) : '9999';
  if (window.DX) dxLoad(DX.c, DX.base, function (d) { return d < DXFROM; });
  if (SNAP.dx) dxLoad(SNAP.dx, '2022-01-01', function (d) { return d >= DXFROM; });
  
  if (window.D5 && D5.c) { var D5M = {}; D5.c.split(';').forEach(function (g) { var p = g.split('='); if (p.length < 2) return; p[1].split('|').forEach(function (x) { var a = x.split(','); D5M[p[0] + '|' + dayStr(D5.base, parseInt(a[0], 36))] = a; }); });
    DXC.forEach(function (c) { if (c.x.d5) return; var a = D5M[c.t + '|' + c.bd]; if (a) c.x.d5 = { r5: +a[1] / 10, bd: dayStr(D5.base, parseInt(a[2], 36)), ep: c.ep * (1 + +a[1] / 1000), sd: a[3] === '-' ? null : dayStr(D5.base, parseInt(a[3], 36)), ret: +a[4] / 10 }; }); }
  function altTrades(rule, ok) {
    if (rule === 'dx20' || rule === 'dx60' || rule === 'd5') {
      var by2 = {}, out2 = [], last = SPYD[SPYD.length - 1] || LAST;
      DXC.forEach(function (c) { if (ok(c)) (by2[c.t] = by2[c.t] || []).push(c); });
      Object.keys(by2).forEach(function (t) { var busy = '0000'; by2[t].sort(function (a, b) { return a.bd < b.bd ? -1 : 1; }).forEach(function (c) { if (c.bd <= busy) return; var e = c.x[rule]; if (!e) return; var bd0 = e.bd || c.bd, ep0 = e.ep || c.ep, end = e.sd || last, s0 = spyAt(bd0), s1 = spyAt(end); out2.push({ t: c.t, sec: c.sec, bd: bd0, ep: ep0, sd: e.sd, xp: ep0 * (1 + e.ret / 100), why: e.sd ? 'h' : 'o', f: c.f, h: c.h, days: calDays(bd0, end), ret: e.ret, r5: num(e.r5) ? e.r5 : null, sdx: !!c.sdx, secS: !!c.secS, strS: !!c.strS, sg: c.bd, spy: s0 && s1 ? (s1 / s0 - 1) * 100 : null }); busy = e.sd || '9999'; }); });
      return out2;
    }
    var by = {}, out = [];
    CANDS.forEach(function (c) { if (ok(c)) (by[c.t] = by[c.t] || []).push(c); });
    Object.keys(by).forEach(function (t) { var busy = '0000'; by[t].sort(function (a, b) { return a.bd < b.bd ? -1 : 1; }).forEach(function (c) { if (c.bd <= busy) return; var e = c.x[rule], why = !e.sd ? 'o' : (rule === 'long' || e.ret <= -4.95 ? 'l' : 't'); out.push({ t: c.t, sec: c.sec, bd: c.bd, ep: c.ep, sd: e.sd, xp: c.ep * (1 + e.ret / 100), why: why, f: c.f, h: c.h, days: calDays(c.bd, e.sd || ALT.asof), ret: e.ret }); busy = e.sd || '9999'; }); });
    return out;
  }
  
  var PXQ = null, PXI = null, PXS = {};
  function pxLoad(cb) { if (window.PX) { cb(true); return; } if (PXQ) { PXQ.push(cb); return; } PXQ = [cb]; var sc = document.createElement('script'); sc.src = 'px.js'; sc.onload = function () { var q = PXQ; PXQ = null; q.forEach(function (f) { f(!!window.PX); }); }; sc.onerror = function () { var q = PXQ; PXQ = null; q.forEach(function (f) { f(false); }); }; document.head.appendChild(sc); }
  function pxSeries(t) {
    if (PXS[t] !== undefined) return PXS[t];
    var d = [], c = [];
    if (window.PX) {
      if (!PXI) { PXI = { cal: PX.cal.split(',').map(function (x) { return dayStr(PX.base, parseInt(x, 36)); }), m: {} }; PX.c.split(';').forEach(function (g) { var k = g.indexOf('='); PXI.m[g.slice(0, k)] = g.slice(k + 1); }); }
      var raw = PXI.m[t];
      if (raw) { var a = raw.split(','), first = +a[0], lo = +a[1], hi = +a[2], s = a[3]; for (var i = 0; i * 2 < s.length; i++) { d.push(PXI.cal[first + i]); c.push(Math.exp(lo + (hi - lo) * parseInt(s.substr(i * 2, 2), 36) / 1295)); } }
    }
    var x = sxGet(t); if (x && x.cl && DATES.length) { var n = x.cl.length, lastD = d.length ? d[d.length - 1] : ''; for (var k2 = 0; k2 < n; k2++) { var dt = DATES[DATES.length - n + k2]; if (dt && dt > lastD) { d.push(dt); c.push(x.cl[k2]); } } }
    return (PXS[t] = d.length ? { d: d, c: c } : null);
  }
  function btDetail(r, aw) {
    var box = el('div', 'detbox');
    function draw(ok) {
      box.textContent = ''; var s = pxSeries(r.t), bi = s ? s.d.indexOf(r.bd) : -1;
      if (!s || bi < 0) { box.appendChild(el('p', 'empty', ok === false ? 'The price file could not be loaded. Reload the page and try again.' : 'No price chart is stored for this trade.')); return; }
      var xi = r.sd ? s.d.indexOf(r.sd) : -1, end = xi >= 0 ? xi : s.d.length - 1, st = Math.max(0, bi - 20), cl = s.c.slice(st, end + 1);
      var n = detailChart({ t: r.t, sold: xi >= 0 ? 1 : 0, cl: cl, c: xi >= 0 ? r.xp : cl[cl.length - 1], ei: bi - st, xi: xi >= 0 ? xi - st : null, ec: r.ep, d: r.bd, xc: r.xp, xd: r.sd }, aw);
      while (n.firstChild) box.appendChild(n.firstChild);
    }
    if (window.PX) draw(true); else { box.appendChild(el('p', 'empty', 'Loading the price chart...')); pxLoad(draw); }
    return box;
  }
  var BT = sortTable($('btT'), [
    { key: 't', label: 'Stock', cell: function (r) { var f = sym(r.t); if (btD5 && r.sdx && !silverRow(r)) f.appendChild(hwTag(r)); return f; }, val: function (r) { return r.t; } },
    { key: 'ret', label: 'Return', num: 1, cell: function (r) { return pctEl(r.ret); }, val: function (r) { return r.ret; } },
    { key: 'why', label: 'Reason', cell: function (r) { return el('span', 'pill ' + (r.why === 'o' ? '' : 'bad'), REASON[r.why]); }, val: function (r) { return r.why; } },
    { key: 'ep', label: 'Buy price', num: 1, cell: function (r) { return px(r.ep); }, val: function (r) { return r.ep; } },
    { key: 'xp', label: 'Sell price', num: 1, cell: function (r) { return px(r.xp); }, val: function (r) { return r.xp; } },
    { key: 'bd', label: 'Buy date', cell: function (r) { return dm(r.bd); }, val: function (r) { return r.bd; } },
    { key: 'sd', label: 'Sell date', cell: function (r) { return r.sd ? dm(r.sd) : 'open'; }, val: function (r) { return r.sd || '9999'; } },
    { key: 'sec', label: 'Sector', cell: function (r) { return secName(r.sec); }, val: function (r) { return secName(r.sec); } },
    { key: 'days', label: 'Days held', num: 1, cell: function (r) { return String(r.days); }, val: function (r) { return r.days; } }
  ], [], 'bd', -1, NEW ? 'No trades in this range.' : 'History data appears after the next update.', btDetail, function (r) { return (btD5 && r.sdx ? (silverRow(r) ? 'silver ' : 'gold ') : '') + (num(r.ret) ? (r.ret >= 0 ? 'gup' : 'gdn') : ''); });
  var FIRST = window.HIST ? HIST.base : (DATES[0] || LAST);
  var btf = +get('srd-btf3', '0') || 0;
  TF.forEach(function (t) {
    var b = el('button', 'tfb', t[0]); b.type = 'button'; b.dataset.bit = t[1];
    if (t[1] === 1) { b.disabled = true; b.setAttribute('aria-pressed', 'true'); b.title = 'Every trade starts on a day-chart buy sign'; }
    else b.addEventListener('click', function () { btf ^= t[1]; put('srd-btf3', String(btf)); renderBT(); });
    $('btf').appendChild(b);
  });
  function monthsBack(n) { var t = new Date(LAST + 'T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() - n); var s = t.toISOString().slice(0, 10); return s < FIRST ? FIRST : s; }
  if (LAST) { ['b-from', 'b-to'].forEach(function (id) { $(id).min = FIRST; $(id).max = LAST; }); $('b-from').value = monthsBack(3); $('b-to').value = LAST; }
  function statsBox(box, list) {
    box.textContent = '';
    var rets = list.map(function (r) { return r.ret; }), wins = rets.filter(function (x) { return x > 0; }).length, sum = rets.reduce(function (a, b) { return a + b; }, 0);

    var n = list.length, cash = sum * 10, lastD = SPYD[SPYD.length - 1] || LAST;
    list.forEach(function (r) { if (!num(r.spy)) { var a0 = spyAt(r.bd), a1 = spyAt(r.sd || lastD); r.spy = a0 && a1 ? (a1 / a0 - 1) * 100 : null; } });
    function group(title, cls) { var g = el('div', 'fgroup ' + (cls || '')); g.appendChild(el('h4', '', title)); var row = el('div', 'facts'); g.appendChild(row); box.appendChild(g); return row; }
    function fact(row, v, label, signed, big) { var d = el('div', big ? 'big' : ''), b = el('b', signed && num(v) ? (v >= 0 ? 'pos' : 'neg') : '', typeof v === 'number' ? pct(v) : v); d.appendChild(b); d.appendChild(el('span', '', label)); row.appendChild(d); }
    if (!n) { var e0 = group('Result'); fact(e0, 'n/a', 'no trades with these settings'); return; }
    
    var ev = []; list.forEach(function (r) { ev.push([r.bd, 1]); ev.push([r.sd || '9999', -1]); }); ev.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; });
    var cur = 0, peak = 0; ev.forEach(function (x) { cur += x[1]; peak = Math.max(peak, cur); });
    var need = peak * 1000;
    var first = list.reduce(function (a, r) { return r.bd < a ? r.bd : a; }, '9999'), end = list.reduce(function (a, r) { var d = r.sd || lastD; return d > a ? d : a; }, '0000');
    var s0 = spyAt(first), s1 = spyAt(end), spyTot = s0 && s1 ? (s1 / s0 - 1) * 100 : null;
    var exd = list.reduce(function (a, r) { return a + (num(r.spy) ? 10 * (r.ret - r.spy) : 0); }, 0), tot = num(spyTot) ? spyTot + exd / need * 100 : cash / need * 100;
    var g1 = group('Result, ' + dm(first) + ' to ' + dm(end), 'head');
    fact(g1, tot, 'total return on $' + need.toLocaleString('en-US'), true, true);
    if (num(spyTot)) { fact(g1, spyTot, 'SPY over the same period', true, true); fact(g1, tot - spyTot, 'ahead of SPY, whole account', true, true); }
    var g2 = group('Per trade ($1,000 each)');
    fact(g2, String(n), 'trades');
    fact(g2, Math.round(100 * wins / n) + '%', 'winning');
    fact(g2, sum / n, 'average', true);
    fact(g2, median(rets), 'median', true);
    fact(g2, Math.max.apply(null, rets), 'best', true);
    fact(g2, Math.min.apply(null, rets), 'worst', true);
    var dsum = list.reduce(function (a, r) { return a + r.days; }, 0); fact(g2, Math.round(dsum / n) + ' days', 'average hold');
    fact(g2, String(list.filter(function (r) { return r.why === 'o'; }).length), 'still open');
    var sl = list.filter(function (r) { return num(r.spy); });
    if (sl.length) { var ss = sl.reduce(function (a, r) { return a + r.spy; }, 0) / sl.length, sr = sl.reduce(function (a, r) { return a + r.ret; }, 0) / sl.length, bt = sl.filter(function (r) { return r.ret > r.spy; }).length;
      var g3 = group('Each trade against SPY over the same days'); fact(g3, sr - ss, 'ahead of SPY, average per trade', true); fact(g3, Math.round(100 * bt / sl.length) + '%', 'trades that beat SPY'); }
    box.appendChild(el('p', 'note', 'Total return: start with enough money to hold the most trades open at the same time (' + peak + ' x $1,000). Money not in a trade sits in SPY, so the gap to SPY comes only from the trades. Trades made ' + (cash < 0 ? '-$' : '$') + Math.abs(Math.round(cash)).toLocaleString('en-US') + ' in all.'));
  }
  function renderBT() {
    var f = $('b-from').value || '0000', t = $('b-to').value || '9999', s = $('b-sector').value, bspx = !!($('b-spx') && $('b-spx').checked), bsdx = $('b-sdx') ? $('b-sdx').value : '';
    
    var SM = { d5: ['d5', 'any'], dx20s: ['dx20', 'score'], dx20a: ['dx20', 'any'], dx60s: ['dx60', 'score'], formula: ['formula', 'score'], long: ['long', 'score'], trail5: ['trail5', 'score'], trail10: ['trail10', 'score'] }[$('b-rule').value] || ['d5', 'any'];
    var rule = SM[0], c = SM[1], need = { any: 0, beat: 1, score: 2, both: 3 }[c], d5on = rule === 'd5';
    btD5 = d5on; if ($('b-sdx')) $('b-sdx').disabled = !d5on;
    bsdx = d5on ? bsdx : '';
    function ok(r) { var bd = r.bd; if (d5on) { var e5 = r.x && r.x.d5; if (!e5 || !isHot(e5.r5)) return false; bd = e5.bd; } return bd >= f && bd <= t && (r.f & need) === need && (!s || r.sec === s) && (!bspx || !r.spx) && tagOk(bsdx, r.secS, r.strS) && (!btf || (r.h !== null && (r.h & btf) === btf)); }
    var list = rule === 'formula' ? TR.filter(ok) : altTrades(rule, ok);
    if ($('b-sold') && $('b-sold').checked) list = list.filter(function (r) { return !!r.sd; });
    var rn = $('ruleNote'); rn.hidden = rule === 'formula'; rn.textContent = { d5: '', dx20: (c === 'score' ? '' : '') + '', dx60: '', long: '' + dm(ALT.asof) + '.', trail5: '' + dm(ALT.asof) + '.', trail10: '' + dm(ALT.asof) + '.' }[rule] || '';
    Array.prototype.forEach.call($('btf').children, function (b) { if (+b.dataset.bit !== 1) b.setAttribute('aria-pressed', !!(btf & +b.dataset.bit)); });
    var nb = $('btfNote'); nb.hidden = !btf; nb.textContent = 'Hourly charts only go back to January 2025, so trades bought before then are left out while 4H, 3H, 2H or 1H is picked.';
    statsBox($('bFacts'), list);
    BT.rows(list);
  }
  ['b-from', 'b-to', 'b-cond', 'b-sector', 'b-spx', 'b-sdx', 'b-d5', 'b-rule', 'b-sold'].forEach(function (id) { if ($(id)) $(id).addEventListener('change', renderBT); });
  Array.prototype.forEach.call(document.querySelectorAll('#bRange button'), function (b) { b.addEventListener('click', function () { var n = +b.dataset.r; $('b-from').value = n ? monthsBack(n) : FIRST; $('b-to').value = LAST; renderBT(); }); });
  renderBT();

  
  
  function paper(P, box, tgt) {
    if (!P || !P.hist || !P.hist.length) { box.appendChild(el('p', 'empty', 'The paper portfolio starts at the next daily update (3:20 pm New York time). It begins with $100,000 of virtual money.')); return; }
    var H = P.hist, last = H[H.length - 1], ret = (last.eq / P.cap - 1) * 100, sret = (last.spy / P.cap - 1) * 100;
    var f = el('div', 'facts');
    function fact(v, label, cls) { var d = el('div'); d.appendChild(el('b', cls || '', v)); d.appendChild(el('span', '', label)); f.appendChild(d); }
    fact('$' + last.eq.toLocaleString('en-US'), 'paper portfolio value');
    fact(pct(ret), 'since ' + dm(P.start), ret >= 0 ? 'pos' : 'neg');
    fact(pct(sret), 'SPY over the same time', sret >= 0 ? 'pos' : 'neg');
    fact(pct(ret - sret), 'ahead of SPY', ret - sret >= 0 ? 'pos' : 'neg');
    fact(String((P.pos || []).length) + ' / 10', 'positions held');
    fact(String((P.closed || []).length), 'trades closed');
    box.appendChild(f);
    var cb = el('div', 'chartbox'), W = Math.max(340, Math.min(900, (box.clientWidth || 900) - 16)), Ht = 240, L = 64, Rr = 64, T = 12, B = 28, N = H.length;
    var vals = []; H.forEach(function (h) { vals.push(h.eq, h.spy); }); var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals); if (mx - mn < 1000) { mn -= 500; mx += 500; }
    var x = function (i) { return N === 1 ? (L + W - Rr) / 2 : L + i * (W - L - Rr) / (N - 1); }, y = function (v) { return T + (mx - v) * (Ht - T - B) / (mx - mn); };
    var v = svg('svg', { viewBox: '0 0 ' + W + ' ' + Ht, role: 'img', 'aria-label': 'Paper portfolio value and SPY since ' + P.start });
    [mx, (mx + mn) / 2, mn].forEach(function (q) { v.appendChild(svg('line', { x1: L, x2: W - Rr, y1: y(q), y2: y(q), stroke: 'var(--line)', 'stroke-dasharray': '2 4' })); var t = svg('text', { x: L - 6, y: y(q) + 4, 'text-anchor': 'end' }); t.textContent = '$' + (q / 1000).toFixed(1) + 'k'; v.appendChild(t); });
    (N === 1 ? [0] : [0, N - 1]).forEach(function (i, j) { var t = svg('text', { x: x(i), y: Ht - 8, 'text-anchor': N === 1 ? 'middle' : (j ? 'end' : 'start') }); t.textContent = dm(H[i].d); v.appendChild(t); });
    function line(k, col, dash, wdt) { if (N === 1) { v.appendChild(svg('circle', { cx: x(0), cy: y(H[0][k]), r: 4, fill: col })); return; } v.appendChild(svg('polyline', { points: H.map(function (h, i) { return x(i).toFixed(1) + ',' + y(h[k]).toFixed(1); }).join(' '), fill: 'none', stroke: col, 'stroke-width': wdt, 'stroke-dasharray': dash })); }
    line('spy', 'var(--ink)', '5 4', 1.5); line('eq', 'var(--s1)', '', 2.5);
    [['Paper', last.eq, 'var(--s1)'], ['SPY', last.spy, 'var(--ink)']].sort(function (a, b) { return b[1] - a[1]; }).forEach(function (lb, i) { var yy = y(lb[1]) + 4 + (i && Math.abs(y(last.eq) - y(last.spy)) < 14 ? 14 : 0); var t = svg('text', { x: W - Rr + 8, y: yy }); t.style.fill = 'var(--ink)'; t.style.fontWeight = '600'; t.textContent = lb[0]; v.appendChild(t); });
    cb.appendChild(v); box.appendChild(cb);
    box.appendChild(el('h3', '', 'Holding now'));
    var ph = el('div'); box.appendChild(ph);
    sortTable(ph, [
      { key: 't', label: 'Stock', cell: function (p) { return sym(p.t); }, val: function (p) { return p.t; } },
      { key: 'd', label: 'Bought', cell: function (p) { return dm(p.d); }, val: function (p) { return p.d; } },
      { key: 'ep', label: 'Buy price', num: 1, cell: function (p) { return px(p.ep); }, val: function (p) { return p.ep; } },
      { key: 'last', label: 'Price', num: 1, cell: function (p) { return px(p.last || p.ep); }, val: function (p) { return p.last || p.ep; } },
      { key: 'r', label: 'Return', num: 1, cell: function (p) { return pctEl(((p.last || p.ep) / p.ep - 1) * 100); }, val: function (p) { return (p.last || p.ep) / p.ep; } },
      { key: 'v', label: 'Value', num: 1, cell: function (p) { return '$' + Math.round(p.sh * (p.last || p.ep)).toLocaleString('en-US'); }, val: function (p) { return p.sh * (p.last || p.ep); } },
      tgt ? { key: 'tgt', label: 'Target', num: 1, cell: function (p) { return px(p.tgt); }, val: function (p) { return p.tgt; } } : null,
      { key: 's', label: tgt ? 'Sell by' : 'Sell on', cell: function (p) { return dm(sellOn(p)); }, val: function (p) { return sellOn(p); } }
    ].filter(Boolean), P.pos || [], 'd', -1, 'No positions yet. Money not in stocks sits in SPY.');
    box.appendChild(el('h3', '', 'Closed trades'));
    var pc = el('div'); box.appendChild(pc);
    sortTable(pc, [
      { key: 't', label: 'Stock', cell: function (p) { return sym(p.t); }, val: function (p) { return p.t; } },
      { key: 'd', label: 'Bought', cell: function (p) { return dm(p.d); }, val: function (p) { return p.d; } },
      { key: 'ep', label: 'Buy price', num: 1, cell: function (p) { return px(p.ep); }, val: function (p) { return p.ep; } },
      { key: 'xd', label: 'Sold', cell: function (p) { return dm(p.xd); }, val: function (p) { return p.xd; } },
      { key: 'xp', label: 'Sell price', num: 1, cell: function (p) { return px(p.xp); }, val: function (p) { return p.xp; } },
      { key: 'ret', label: 'Return', num: 1, cell: function (p) { return pctEl(p.ret); }, val: function (p) { return p.ret; } },
      { key: 'why', label: 'Reason', cell: function (p) { return el('span', 'pill ' + (p.why === 'target' ? 'good' : ''), p.why === 'target' ? 'Hit target' : '20 days held'); }, val: function (p) { return p.why || ''; } }
    ], P.closed || [], 'xd', -1, '');
  }
  
  (function ixMode() {
    var X = SNAP.ix;
    if (!X || !X.list || !X.list.length) { $('ixBody').hidden = true; $('ixEmpty').hidden = false; return; }
    var IB = '2016-01-01', INFO = {}, C = [];
    X.list.forEach(function (a) { INFO[a.t] = a; });
    (X.c || '').split(';').forEach(function (g) { var p = g.split('='); if (p.length < 3 || !p[2]) return; p[2].split('|').forEach(function (x) { var a = x.split(','); function ex(i) { return { sd: a[i] === '-' ? null : dayStr(IB, parseInt(a[i], 36)), ret: +a[i + 1] / 10 }; } C.push({ t: p[0], k: p[1], bd: dayStr(IB, parseInt(a[0], 36)), ep: +a[1], x: { 20: ex(2), 60: ex(4) } }); }); });
    function fp(x) { return !num(x) ? 'n/a' : x >= 1000 ? Math.round(x).toLocaleString('en-US') : x >= 10 ? x.toFixed(2) : x.toFixed(4); }
    function back(d, n) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - n); return t.toISOString().slice(0, 10); }
    function sellDay(r, H) { var t = new Date(r.bd + 'T00:00:00Z'), k = 0; while (k < H) { t.setUTCDate(t.getUTCDate() + 1); var w = t.getUTCDay(); if (r.k === 'c' || (w !== 0 && w !== 6)) k++; } return t.toISOString().slice(0, 10); }
    var kind = '', H = +get('srd-ixh', '20') === 60 ? 60 : 20, sold = get('srd-ixsold', '0') === '1';
    $('ix-h').value = String(H);
    function trades() {
      var by = {}, out = [];
      C.forEach(function (c) { if (!kind || c.k === kind) (by[c.t] = by[c.t] || []).push(c); });
      Object.keys(by).forEach(function (t) { var busy = '0000', I = INFO[t] || {}; by[t].sort(function (a, b) { return a.bd < b.bd ? -1 : 1; }).forEach(function (c) { if (c.bd <= busy) return; var e = c.x[H]; out.push({ t: t, n: I.n || t, k: c.k, bd: c.bd, ep: c.ep, sd: e.sd, xp: c.ep * (1 + e.ret / 100), ret: e.ret, days: calDays(c.bd, e.sd || I.d || c.bd), base: I['b' + H], basew: I['w' + H], asof: I.d || c.bd }); busy = e.sd || '9999'; }); });
      return out;
    }
    function stats(box, list) {
      box.textContent = '';
      function group(title, cls) { var g = el('div', 'fgroup ' + (cls || '')); g.appendChild(el('h4', '', title)); var row = el('div', 'facts'); g.appendChild(row); box.appendChild(g); return row; }
      function fact(row, v, label, signed, big) { var d = el('div', big ? 'big' : ''), b = el('b', signed && num(v) ? (v >= 0 ? 'pos' : 'neg') : '', typeof v === 'number' ? pct(v) : v); d.appendChild(b); d.appendChild(el('span', '', label)); row.appendChild(d); }
      var n = list.length; if (!n) { fact(group('Result'), 'n/a', 'no trades with these settings'); return; }
      var rets = list.map(function (r) { return r.ret; }), avg = rets.reduce(function (a, b) { return a + b; }, 0) / n, wins = rets.filter(function (x) { return x > 0; }).length;
      var bl = list.filter(function (r) { return num(r.base); }), base = bl.reduce(function (a, r) { return a + r.base; }, 0) / (bl.length || 1), bw = bl.reduce(function (a, r) { return a + r.basew; }, 0) / (bl.length || 1);
      var g1 = group('Result per trade', 'head');
      fact(g1, avg, 'average return per trade', true, true);
      if (bl.length) { fact(g1, base, 'same stocks, bought on any day', true, true); fact(g1, avg - base, 'ahead of buying on any day', true, true); }
      var g2 = group('Trades');
      fact(g2, String(n), 'trades'); fact(g2, Math.round(100 * wins / n) + '%', 'winning' + (bl.length ? ' (any day: ' + Math.round(bw) + '%)' : ''));
      fact(g2, median(rets), 'median', true); fact(g2, Math.max.apply(null, rets), 'best', true); fact(g2, Math.min.apply(null, rets), 'worst', true);
      fact(g2, String(list.filter(function (r) { return !r.sd; }).length), 'still open');
    }
    var mk = function (r) { return sym(r.t.replace('.HK', ''), r.n); };
    var BUY = sortTable($('ixBuy'), [
      { key: 'n', label: 'Stock', cell: mk, val: function (r) { return r.t; } },
      { key: 'since', label: 'Since', num: 1, cell: function (r) { return withPxF(pctEl(r.ret), INFO[r.t] && INFO[r.t].c); }, val: function (r) { return r.ret; } },
      { key: 'ep', label: 'Sign price', num: 1, cell: function (r) { return fp(r.ep); }, val: function (r) { return r.ep; } },
      { key: 'bd', label: 'Sign date', cell: function (r) { return dm(r.bd); }, val: function (r) { return r.bd; } },
      { key: 'so', label: 'Sell on', cell: function (r) { return dm(sellDay(r, H)); }, val: function (r) { return sellDay(r, H); } }
    ], [], 'bd', -1, '');
    var SELL = sortTable($('ixSell'), [
      { key: 'n', label: 'Stock', cell: mk, val: function (r) { return r.t; } },
      { key: 'why', label: 'Reason', cell: function () { return H + ' days'; }, val: function () { return H; } },
      { key: 'sd', label: 'Flag date', cell: function (r) { return dm(r.sd); }, val: function (r) { return r.sd; } },
      { key: 'ret', label: 'Result', num: 1, cell: function (r) { return pctEl(r.ret); }, val: function (r) { return r.ret; } }
    ], [], 'sd', -1, '');
    function withPxF(node, v) { var w = el('span', 'wpx'); w.appendChild(node); if (num(v)) w.appendChild(el('small', '', fp(v))); return w; }
    var tcols = [
      { key: 'n', label: 'Stock', cell: mk, val: function (r) { return r.t; } },
      { key: 'st', label: 'Status', cell: function (r) { return r.sd ? el('span', 'pill bad', 'Sold') : el('span', 'pill good', 'Holding'); }, val: function (r) { return r.sd ? 1 : 0; } },
      { key: 'ret', label: 'Return', num: 1, cell: function (r) { return pctEl(r.ret); }, val: function (r) { return r.ret; } },
      { key: 'ep', label: 'Buy price', num: 1, cell: function (r) { return fp(r.ep); }, val: function (r) { return r.ep; } },
      { key: 'xp', label: 'Sell price', num: 1, cell: function (r) { return r.sd ? fp(r.xp) : ''; }, val: function (r) { return r.sd ? r.xp : null; } },
      { key: 'bd', label: 'Buy date', cell: function (r) { return dm(r.bd); }, val: function (r) { return r.bd; } },
      { key: 'sd', label: 'Sell date', cell: function (r) { return r.sd ? dm(r.sd) : ''; }, val: function (r) { return r.sd || '9999'; } },
      { key: 'so', label: 'Sell on', cell: function (r) { return r.sd ? '' : dm(sellDay(r, H)); }, val: function (r) { return sellDay(r, H); } }
    ];
    var REC2 = sortTable($('ixRecT'), tcols, [], 'bd', -1, 'Nothing to show with these settings.');
    var BT2 = sortTable($('ixBtT'), tcols, [], 'bd', -1, 'No trades in this range.');
    var first = C.reduce(function (a, c) { return c.bd < a ? c.bd : a; }, '9999'), lastAll = X.list.reduce(function (a, i) { return i.d > a ? i.d : a; }, '0000');
    $('ix-from').value = first === '9999' ? lastAll : first; $('ix-to').value = lastAll; $('ix-from').min = $('ix-from').value; $('ix-to').max = lastAll;
    function render() {
      var T = trades();
      var buys = T.filter(function (r) { return !r.sd && r.bd >= back(r.asof, 7); }), sells = T.filter(function (r) { return r.sd && r.sd >= back(r.asof, 7); });
      BUY.rows(buys); SELL.rows(sells); $('ixBuyN').textContent = String(buys.length); $('ixSellN').textContent = String(sells.length);
      var rec = T.filter(function (r) { return sold ? (r.sd && r.sd >= back(r.asof, 30)) : !r.sd; });
      $('ix-hold').setAttribute('aria-pressed', !sold); $('ix-sold').setAttribute('aria-pressed', sold); $('ixRecTitle').textContent = sold ? 'Trading record: sold in the last 30 days' : 'Trading record: current positions';
      REC2.rows(rec); stats($('ixRecFacts'), rec);
      var f = $('ix-from').value || first, t = $('ix-to').value || lastAll, bt = T.filter(function (r) { return r.bd >= f && r.bd <= t; });
      BT2.rows(bt); stats($('ixFacts'), bt);
    }
    $('ix-h').addEventListener('change', function () { H = +this.value; put('srd-ixh', String(H)); render(); });
    $('ix-hold').addEventListener('click', function () { sold = false; put('srd-ixsold', '0'); render(); });
    $('ix-sold').addEventListener('click', function () { sold = true; put('srd-ixsold', '1'); render(); });
    $('ix-from').addEventListener('change', render); $('ix-to').addEventListener('change', render);
    render();
  })();
  
  var PLCAP = 1000000, PLBET = 10000;
  var plTf = 0, plSel = null, plDay = null, plYear = null, plAll = false, plRange = '1Y';
  TF.forEach(function (t) {
    var b = el('button', 'tfb', t[0]); b.type = 'button'; b.dataset.bit = t[1];
    if (t[1] === 1) { b.disabled = true; b.setAttribute('aria-pressed', 'true'); }
    else b.addEventListener('click', function () { plTf ^= t[1]; renderPL(); });
    $('pltf').appendChild(b);
  });
  Array.prototype.forEach.call($('b-sector').options, function (o) { if (o.value) $('pl-sector').appendChild(o.cloneNode(true)); });
  function plSetRange(rg) { plRange = rg; put('srd-plr', rg); if (rg === 'custom' || !LAST) return; var fr = FIRST; if (rg === '1W') { var t7 = new Date(LAST + 'T00:00:00Z'); t7.setUTCDate(t7.getUTCDate() - 7); fr = t7.toISOString().slice(0, 10); } else if (rg !== 'All') fr = monthsBack({ '1M': 1, '3M': 3, '1Y': 12, '2Y': 24, '5Y': 60 }[rg] || 12); $('pl-from').value = fr < FIRST ? FIRST : fr; $('pl-to').value = LAST; }
  if (LAST) { ['pl-from', 'pl-to'].forEach(function (id) { $(id).min = FIRST; $(id).max = LAST; }); if (plRange === 'custom') plRange = '1Y'; plSetRange(plRange); }
  function plOf(r) { return r.ret / 100 * PLBET; }
  var PLT = sortTable($('plMonthT'), [
    { key: 't', label: 'Stock', cell: function (r) { var f = sym(r.t); if (r.sdx && $('pl-rule').value === 'd5') f.appendChild(hwTag(r)); return f; }, val: function (r) { return r.t; } },
    { key: 'pl', label: 'P&L', num: 1, cell: function (r) { return num(r.usd) ? el('span', r.usd >= 0 ? 'pos' : 'neg', money(r.usd)) : 'n/a'; }, val: function (r) { return r.usd; } },
    { key: 'ret', label: 'Return', num: 1, cell: function (r) { return pctEl(r.ret); }, val: function (r) { return r.ret; } },
    { key: 'bd', label: 'Buy date', cell: function (r) { return dm(r.bd); }, val: function (r) { return r.bd; } },
    { key: 'sd', label: 'Sell date', cell: function (r) { return r.sd ? dm(r.sd) : 'open'; }, val: function (r) { return r.sd || '9999'; } },
    { key: 'ep', label: 'Buy price', num: 1, cell: function (r) { return px(r.ep); }, val: function (r) { return r.ep; } },
    { key: 'xp', label: 'Sell price', num: 1, cell: function (r) { return px(r.xp); }, val: function (r) { return r.xp; } },
    { key: 'sec', label: 'Sector', cell: function (r) { return secName(r.sec); }, val: function (r) { return secName(r.sec); } }
  ], [], 'sd', -1, 'No trades closed.', null, function (r) { return r.ret >= 0 ? 'gup' : 'gdn'; });
  var PLD = sortTable($('plDayT'), [
    { key: 't', label: 'Stock', cell: function (r) { return sym(r.t); }, val: function (r) { return r.t; } },
    { key: 'pl', label: 'Day P&L', num: 1, cell: function (r) { return el('span', r.pl >= 0 ? 'pos' : 'neg', money(r.pl)); }, val: function (r) { return r.pl; } },
    { key: 'pc', label: 'Day change', num: 1, cell: function (r) { return r.st === 'Bought' || !r.v0 ? '' : pctEl(r.pl / r.v0 * 100); }, val: function (r) { return r.v0 ? r.pl / r.v0 : 0; } },
    { key: 'val', label: 'Value', num: 1, cell: function (r) { return usd0(r.val); }, val: function (r) { return r.val; } },
    { key: 'st', label: 'Status', cell: function (r) { return el('span', 'pill ' + (r.st === 'Sold' ? 'bad' : r.st === 'Bought' ? 'good' : ''), r.st); }, val: function (r) { return r.st; } },
    { key: 'bd', label: 'Buy date', cell: function (r) { return r.bd ? dm(r.bd) : ''; }, val: function (r) { return r.bd || ''; } },
    { key: 'sd', label: 'Sell date', cell: function (r) { return r.sd ? dm(r.sd) : r.bd ? 'open' : ''; }, val: function (r) { return r.sd || '9999'; } },
    { key: 'sec', label: 'Sector', cell: function (r) { return secName(r.sec); }, val: function (r) { return secName(r.sec); } }
  ], [], 'pl', -1, 'Nothing held on this day.', null, function (r) { return r.st === 'Bought' ? '' : r.pl >= 0 ? 'gup' : 'gdn'; });
  function money(v) { return dmoney(v); }
  function pct2(x) { return (x >= 0 ? '+' : '') + x.toFixed(2) + '%'; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var PXMAP = {};
  function pxAt(t, d) { var m = PXMAP[t]; if (m === undefined) { var s = pxSeries(t); m = PXMAP[t] = s ? { d: s.d, c: s.c } : null; } if (!m) return null; var lo = 0, hi = m.d.length - 1, k = -1; while (lo <= hi) { var mid = (lo + hi) >> 1; if (m.d[mid] <= d) { k = mid; lo = mid + 1; } else hi = mid - 1; } return k < 0 ? null : m.c[k]; }
  function renderPL() { if (!window.PX && !renderPL.tried) { if (!$('plCal').firstChild) $('plCal').appendChild(el('p', 'empty', 'Loading prices...')); pxLoad(function () { renderPL.tried = true; renderPL(); }); return; } drawPL(); }
  function drawPL() {
    var f = '0000', t = '9999', s = $('pl-sector').value, d5on = $('pl-rule').value === 'd5', need = d5on ? 0 : 2;
    $('pl-sdx').disabled = !d5on; var bs = d5on ? $('pl-sdx').value : '';
    Array.prototype.forEach.call($('pltf').children, function (b) { if (+b.dataset.bit !== 1) b.setAttribute('aria-pressed', !!(plTf & +b.dataset.bit)); });
    var list = altTrades(d5on ? 'd5' : 'dx20', function (c) { var bd = c.bd; if (d5on) { var e5 = c.x && c.x.d5; if (!e5 || !isHot(e5.r5)) return false; bd = e5.bd; } return bd >= f && bd <= t && (c.f & need) === need && (!s || c.sec === s) && tagOk(bs, c.secS, c.strS) && (!plTf || (c.h !== null && (c.h & plTf) === plTf)); });
    var lastD = SPYD[SPYD.length - 1] || LAST, fb = $('plFacts'); fb.textContent = '';
    function fact(v, label, cls) { var d = el('div'); d.appendChild(el('b', cls || '', v)); d.appendChild(el('span', '', label)); fb.appendChild(d); }
    var cal = $('plCal'); cal.textContent = '';
    $('pl-all').textContent = plAll ? 'One year' : 'All years'; $('pl-year').parentNode.hidden = plAll;
    if (!list.length) { cal.appendChild(el('p', 'empty', 'No trades with these settings.')); $('plChart').textContent = ''; $('plChartFacts').textContent = ''; $('plMonthSec').hidden = true; fact('n/a', 'no trades'); return; }
    
    var first = list.reduce(function (a, r) { return r.bd < a ? r.bd : a; }, '9999'), dset = {}, buys = {}, sellsOn = {};
    list.forEach(function (r) { (buys[r.bd] = buys[r.bd] || []).push(r); dset[r.bd] = 1; if (r.sd) { dset[r.sd] = 1; } r.usd = null; });
    SPYD.forEach(function (d) { if (d >= first) dset[d] = 1; });
    var dates = Object.keys(dset).sort(), cash = PLCAP, pos = [], ser = [], day = {}, dn = {}, by = {}, peak = 0, prevEq = PLCAP, endD = dates[dates.length - 1];
    function mark(p, d) { if (d === p.r.bd) return p.r.ep; if (d === endD && !p.r.sd) return p.r.xp; var q = pxAt(p.r.t, d); return q || p.last || p.r.ep; }
    var idle = $('pl-spy').checked, prevS = null, dpos = {};
    dates.forEach(function (d) {
      var rowsD = [], sNow = spyAt(d);
      if (idle && prevS && sNow && cash > 0) { var gS = cash * (sNow / prevS - 1); rowsD.push({ t: 'SPY', sec: '', st: 'Idle cash', pl: gS, v0: cash, val: cash + gS, bd: null, sd: null }); cash += gS; }
      if (sNow) prevS = sNow;
      pos = pos.filter(function (p) { if (p.r.sd !== d) return true; var got = p.sh * p.r.xp; cash += got; p.r.usd = p.cf + got; dn[d] = (dn[d] || 0) + 1; rowsD.push({ t: p.r.t, sec: p.r.sec, st: 'Sold', pl: got - p.val, v0: p.val, val: got, bd: p.r.bd, sd: d }); return false; });
      pos.forEach(function (p) { p.flow = 0; p.v0 = p.val; });
      var nw = buys[d] || [];
      if (nw.length) {
        pos.forEach(function (p) { p.last = mark(p, d); });
        var eq0 = cash + pos.reduce(function (a2, p) { return a2 + p.sh * p.last; }, 0), n = pos.length + nw.length;
        if (n > 10) { var tg = eq0 / n; pos.forEach(function (p) { var dv = tg - p.sh * p.last; p.sh += dv / p.last; cash -= dv; p.cf -= dv; p.flow += dv; }); nw.forEach(function (r) { pos.push({ r: r, sh: tg / r.ep, cf: -tg, last: r.ep, isNew: 1, val: tg, v0: tg, flow: 0 }); cash -= tg; }); }
        else nw.forEach(function (r, i2) { var amt = Math.max(0, Math.min(eq0 * 0.1, cash / (nw.length - i2))); pos.push({ r: r, sh: amt / r.ep, cf: -amt, last: r.ep, isNew: 1, val: amt, v0: amt, flow: 0 }); cash -= amt; });
      }
      peak = Math.max(peak, pos.length);
      var eq = cash + pos.reduce(function (a2, p) { p.last = mark(p, d); var nv = p.sh * p.last; rowsD.push({ t: p.r.t, sec: p.r.sec, st: p.isNew ? 'Bought' : 'Holding', pl: p.isNew ? 0 : nv - p.v0 - p.flow, v0: p.v0, val: nv, bd: p.r.bd, sd: p.r.sd }); p.val = nv; p.isNew = 0; return a2 + nv; }, 0);
      dpos[d] = rowsD;
      ser.push({ d: d, v: eq }); day[d] = eq - prevEq; var k = d.slice(0, 7); if (!by[k]) by[k] = { v: 0, n: 0, s: prevEq }; by[k].v += eq - prevEq; by[k].n += dn[d] || 0; prevEq = eq;
    });
    pos.forEach(function (p) { p.r.usd = p.cf + p.sh * p.r.xp; }); PLSER = ser; PLL = list; window.PLPOS = pos;
    var finalV = prevEq, keys = Object.keys(by).sort();
    var winM = keys.filter(function (k) { return by[k].v > 0; }).length;
    var mx = keys.reduce(function (a, k) { return Math.max(a, Math.abs(by[k].v)); }, 1), y0 = +keys[0].slice(0, 4), y1 = +keys[keys.length - 1].slice(0, 4);
    if (!plYear || plYear < y0 || plYear > y1) plYear = y1;
    var ys = $('pl-year'); ys.textContent = ''; for (var yy0 = y1; yy0 >= y0; yy0--) { var o = el('option', '', String(yy0)); o.value = yy0; ys.appendChild(o); } ys.value = plYear;
    function closed(n) { return n + ' closed'; }
    function cell(k, big) { var c = by[k], b;
      if (!c) { b = el('div', 'calc none'); if (big) b.appendChild(el('em', '', MON[+k.slice(5) - 1])); b.appendChild(el('small', '', '–')); return b; }
      b = el('button', 'calc ' + (c.v >= 0 ? 'up' : 'dn')); b.type = 'button'; b.style.setProperty('--k', String(Math.round(10 + 38 * Math.abs(c.v) / mx)));
      if (big) b.appendChild(el('em', '', MON[+k.slice(5) - 1]));
      b.appendChild(el('b', '', money(c.v))); b.appendChild(el('small', '', pct2(c.v / c.s * 100) + (big ? ' · ' + closed(c.n) : '')));
      b.setAttribute('aria-pressed', plSel === k); b.setAttribute('aria-label', MON[+k.slice(5) - 1] + ' ' + k.slice(0, 4) + ': ' + money(c.v) + ', ' + c.n + ' trades closed'); b.addEventListener('click', function () { plSel = plSel === k ? null : k; plDay = null; renderPL(); }); return b; }
    function key(y, m) { return y + '-' + (m < 10 ? '0' : '') + m; }
    function yearSum(y) { var v = 0, n = 0, s0 = null; for (var m = 1; m <= 12; m++) { var c = by[key(y, m)]; if (c) { if (s0 === null) s0 = c.s; v += c.v; n += c.n; } } return { v: v, n: n, p: s0 ? v / s0 * 100 : 0, any: s0 !== null }; }
    if (!plAll) {
      var g = el('div', 'calgrid'); for (var m = 1; m <= 12; m++) g.appendChild(cell(key(plYear, m), true));
      cal.appendChild(g);
      var Y = yearSum(plYear), yl = el('p', 'yline'); yl.appendChild(document.createTextNode(plYear + ' total: ')); yl.appendChild(el('b', Y.v >= 0 ? 'pos' : 'neg', money(Y.v) + ' (' + pct2(Y.p) + ')')); yl.appendChild(document.createTextNode(', ' + Y.n + (Y.n === 1 ? ' trade closed' : ' trades closed'))); cal.appendChild(yl);
    } else {
      var wrap = el('div', 'scroll'), tb = el('table', 'cal'), hr = el('tr'); hr.appendChild(el('th', '', '')); MON.forEach(function (mm0) { hr.appendChild(el('th', '', mm0)); }); hr.appendChild(el('th', '', 'Year')); var th = el('thead'); th.appendChild(hr); tb.appendChild(th); var body = el('tbody'); tb.appendChild(body);
      for (var y = y1; y >= y0; y--) { var tr = el('tr'); tr.appendChild(el('th', 'y', String(y)));
        for (var m2 = 1; m2 <= 12; m2++) { var td = el('td'); td.appendChild(cell(key(y, m2), false)); tr.appendChild(td); }
        var Y2 = yearSum(y), yc = el('div', 'calc tot'); yc.appendChild(el('b', Y2.v >= 0 ? 'pos' : 'neg', Y2.any ? money(Y2.v) : '–')); if (Y2.any) yc.appendChild(el('small', '', pct2(Y2.p))); var ytd = el('td'); ytd.appendChild(yc); tr.appendChild(ytd); body.appendChild(tr); }
      wrap.appendChild(tb); cal.appendChild(wrap);
    }
    if (plSel && (!by[plSel] || (!plAll && +plSel.slice(0, 4) !== plYear))) plSel = null;
    $('plMonthSec').hidden = !plSel;
    if (plSel) {
      var rows = list.filter(function (r) { return (r.sd || lastD).slice(0, 7) === plSel && (r.sd || !dn[lastD] || true); });
      $('plMonthH').textContent = MON[+plSel.slice(5) - 1] + ' ' + plSel.slice(0, 4) + ': ' + money(by[plSel].v) + ' (' + pct2(by[plSel].v / by[plSel].s * 100) + ')';
      
      var dg = $('plDays'); dg.textContent = ''; var grid = el('div', 'daygrid'); ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach(function (w) { grid.appendChild(el('div', 'dh', w)); });
      var Y4 = +plSel.slice(0, 4), M2 = +plSel.slice(5), nd = new Date(Date.UTC(Y4, M2, 0)).getUTCDate(), dmx = 1;
      for (var dd = 1; dd <= nd; dd++) { var ks = plSel + '-' + (dd < 10 ? '0' : '') + dd; if (day[ks]) dmx = Math.max(dmx, Math.abs(day[ks])); }
      if (plDay && day[plDay] === undefined) plDay = null;
      for (var d3 = 1; d3 <= nd; d3++) { (function (dnum) { var wd = new Date(Date.UTC(Y4, M2 - 1, dnum)).getUTCDay(); if (wd === 0 || wd === 6) return;
        if (!grid.querySelector('.calc')) for (var q5 = 1; q5 < wd; q5++) grid.appendChild(el('div', 'calc off'));
        var kd = plSel + '-' + (dnum < 10 ? '0' : '') + dnum, vv = day[kd], c;
        if (vv === undefined) { c = el('div', 'calc none'); c.appendChild(el('em', '', String(dnum))); c.appendChild(el('small', '', '–')); }
        else { c = el('button', 'calc ' + (vv >= 0 ? 'up' : 'dn')); c.type = 'button'; c.style.setProperty('--k', String(Math.round(8 + 40 * Math.abs(vv) / dmx))); c.appendChild(el('em', '', String(dnum))); c.appendChild(el('b', '', money(vv))); c.appendChild(el('small', '', dn[kd] ? closed(dn[kd]) : ' ')); c.setAttribute('aria-pressed', plDay === kd); c.setAttribute('aria-label', dm(kd) + ': ' + money(vv)); c.addEventListener('click', function () { plDay = plDay === kd ? null : kd; renderPL(); }); }
        grid.appendChild(c); })(d3); }
      dg.appendChild(grid);
      $('plDayH').textContent = plDay ? dm(plDay) + ': ' + money(day[plDay]) + ', by position' : 'Trades closed this month';
      $('plMonthT').hidden = !!plDay; $('plDayT').hidden = !plDay;
      if (plDay) PLD.rows(dpos[plDay] || []); else PLT.rows(rows);
    }
    Array.prototype.forEach.call($('plCR').children, function (b) { b.setAttribute('aria-pressed', b.dataset.r === plRange); });
    var vf = $('pl-from').value || '0000', vt = $('pl-to').value || '9999', pts = ser.filter(function (p) { return p.d >= vf && p.d <= vt; }), before = ser.filter(function (p) { return p.d < vf; });
    pts = [before.length ? before[before.length - 1] : { d: first, v: PLCAP }].concat(pts);
    if (pts.length < 2) pts.push({ d: pts[0].d, v: pts[0].v });
    var base = pts[0].v, endv = pts[pts.length - 1].v, chg = endv - base;
    
    var rd0 = pts[0].d, rd1 = pts[pts.length - 1].d, inR = list.filter(function (r) { var dd = r.sd || lastD; return dd > rd0 && dd <= rd1; }), wonT = inR.filter(function (r) { return r.ret > 0; }).length;
    fact(usd0(endv), 'account value, ' + dm(rd1));
    fact(money(chg), 'P&L since ' + dm(rd0), chg >= 0 ? 'pos' : 'neg');
    fact(pct2(chg / base * 100), 'return since ' + dm(rd0), chg >= 0 ? 'pos' : 'neg');
    fact(inR.length ? Math.round(100 * wonT / inR.length) + '%' : 'n/a', 'win rate, ' + wonT + ' of ' + inR.length + ' trades');
    fact(String(inR.length), 'trades, up to 10% of the account each');
    var sp0 = spyAt(pts[0].d); pts.forEach(function (p) { var sv = spyAt(p.d); p.s = sp0 && sv ? base * sv / sp0 : null; }); var hasS = num(pts[pts.length - 1].s), ends = hasS ? pts[pts.length - 1].s : null;
    var cf = $('plChartFacts'); cf.textContent = '';
    if (hasS) { var d3s = el('div'); d3s.appendChild(el('b', ends - base >= 0 ? 'pos' : 'neg', pct2((ends / base - 1) * 100))); d3s.appendChild(el('span', '', 'S&P 500 (SPY) over the same time')); cf.appendChild(d3s); var d4s = el('div'), gap = (chg - (ends - base)) / base * 100; d4s.appendChild(el('b', gap >= 0 ? 'pos' : 'neg', pct2(gap))); d4s.appendChild(el('span', '', 'ahead of S&P 500')); cf.appendChild(d4s); }
    var cb = $('plChart'); cb.textContent = '';
    var W = Math.max(340, Math.min(1100, (cb.clientWidth || 900) - 16)), Ht = 280, L = 86, R = 16, T = 14, B = 28, N = pts.length;
    var vs = pts.map(function (p) { return p.v; }).concat(pts.filter(function (p) { return num(p.s); }).map(function (p) { return p.s; })), mn = Math.min.apply(null, vs), mxv = Math.max.apply(null, vs); if (mxv - mn < 2000) { var mid = (mxv + mn) / 2; mxv = mid + 1000; mn = mid - 1000; } var pad = (mxv - mn) * 0.06; mxv += pad; mn -= pad;
    var X = function (i) { return N === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (N - 1); }, Y = function (v) { return T + (mxv - v) * (Ht - T - B) / (mxv - mn); };
    var v = svg('svg', { viewBox: '0 0 ' + W + ' ' + Ht, role: 'img', 'aria-label': 'Account value, ' + dm(pts[0].d) + ' to ' + dm(pts[pts.length - 1].d) });
    [mxv - pad, (mxv + mn) / 2, mn + pad].forEach(function (q2) { v.appendChild(svg('line', { x1: L, x2: W - R, y1: Y(q2), y2: Y(q2), stroke: 'var(--line)', 'stroke-dasharray': '2 4' })); var tx = svg('text', { x: L - 8, y: Y(q2) + 4, 'text-anchor': 'end' }); tx.textContent = usdAx(q2); v.appendChild(tx); });
    if (base > mn && base < mxv) v.appendChild(svg('line', { x1: L, x2: W - R, y1: Y(base), y2: Y(base), stroke: 'var(--faint)' }));
    [0, Math.floor((N - 1) / 2), N - 1].filter(function (i2, k3, a3) { return a3.indexOf(i2) === k3; }).forEach(function (i2, k3, a3) { var tx = svg('text', { x: X(i2), y: Ht - 8, 'text-anchor': k3 === 0 ? 'start' : k3 === a3.length - 1 ? 'end' : 'middle' }); tx.textContent = dm(pts[i2].d); v.appendChild(tx); });
    var col = chg >= 0 ? 'var(--good)' : 'var(--bad)', path = pts.map(function (p, i3) { return X(i3).toFixed(1) + ',' + Y(p.v).toFixed(1); }).join(' ');
    var ar = svg('polygon', { points: X(0).toFixed(1) + ',' + (Ht - B) + ' ' + path + ' ' + X(N - 1).toFixed(1) + ',' + (Ht - B), fill: col, opacity: 0.1 }); v.appendChild(ar);
    v.appendChild(svg('polyline', { points: path, fill: 'none', stroke: col, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
    if (hasS) { v.insertBefore(svg('polyline', { points: pts.map(function (p, i5) { return num(p.s) ? X(i5).toFixed(1) + ',' + Y(p.s).toFixed(1) : ''; }).join(' '), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4', 'stroke-linejoin': 'round', opacity: 0.75 }), v.lastChild);
      v.appendChild(svg('line', { x1: L + 10, x2: L + 32, y1: T + 8, y2: T + 8, stroke: col, 'stroke-width': 2.2 })); var lg1 = svg('text', { x: L + 38, y: T + 12, 'class': 'halo' }); lg1.style.fill = 'var(--ink)'; lg1.textContent = 'Account'; v.appendChild(lg1);
      v.appendChild(svg('line', { x1: L + 110, x2: L + 132, y1: T + 8, y2: T + 8, stroke: 'var(--ink)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' })); var lg2 = svg('text', { x: L + 138, y: T + 12, 'class': 'halo' }); lg2.style.fill = 'var(--ink)'; lg2.textContent = 'S&P 500'; v.appendChild(lg2); }
    v.appendChild(svg('circle', { cx: X(N - 1), cy: Y(endv), r: 4, fill: col }));
    
    var hl = svg('line', { y1: T, y2: Ht - B, stroke: 'var(--faint)', visibility: 'hidden' }), hd = svg('circle', { r: 4, fill: col, visibility: 'hidden' }); v.appendChild(hl); v.appendChild(hd);
    var tip = el('div', 'tip'); tip.hidden = true; cb.appendChild(v); cb.appendChild(tip);
    function at(e) { var bx = v.getBoundingClientRect(), xx = (e.clientX - bx.left) * W / bx.width, i4 = Math.max(0, Math.min(N - 1, Math.round((xx - L) / ((W - L - R) / Math.max(1, N - 1))))), p = pts[i4]; hl.setAttribute('x1', X(i4)); hl.setAttribute('x2', X(i4)); hl.setAttribute('visibility', 'visible'); hd.setAttribute('cx', X(i4)); hd.setAttribute('cy', Y(p.v)); hd.setAttribute('visibility', 'visible');
      tip.textContent = ''; tip.appendChild(el('b', '', dm(p.d))); var r1 = el('div'); r1.appendChild(el('span', '', 'Account')); r1.appendChild(el('span', '', usd0(p.v))); tip.appendChild(r1); var r2 = el('div'); r2.appendChild(el('span', '', 'Change')); r2.appendChild(el('span', p.v - base >= 0 ? 'pos' : 'neg', money(p.v - base))); tip.appendChild(r2); if (num(p.s)) { var r3 = el('div'); r3.appendChild(el('span', '', 'S&P 500')); r3.appendChild(el('span', '', usd0(p.s))); tip.appendChild(r3); }
      tip.hidden = false; var px0 = X(i4) * bx.width / W; tip.style.left = Math.max(4, Math.min(bx.width - 170, px0 + 12)) + 'px'; tip.style.top = '12px'; }
    v.addEventListener('pointermove', at); v.addEventListener('pointerdown', at); v.addEventListener('pointerleave', function () { tip.hidden = true; hl.setAttribute('visibility', 'hidden'); hd.setAttribute('visibility', 'hidden'); });
  }
  $('pl-spy').checked = get('srd-plspy2', '1') === '1';
  ['pl-rule', 'pl-sector', 'pl-sdx', 'pl-spy'].forEach(function (id) { $(id).addEventListener('change', function () { if (id === 'pl-spy') put('srd-plspy2', this.checked ? '1' : '0'); renderPL(); }); });
  $('pl-year').addEventListener('change', function () { plYear = +this.value; plSel = null; renderPL(); });
  $('pl-all').addEventListener('click', function () { plAll = !plAll; renderPL(); });
  Array.prototype.forEach.call($('plCR').children, function (b) { b.addEventListener('click', function () { plSetRange(b.dataset.r); renderPL(); }); });
  ['pl-from', 'pl-to'].forEach(function (id) { $(id).addEventListener('change', function () { plSetRange('custom'); renderPL(); }); });
    
  var PROFILES = [
    { id: 'core-satellite', name: 'Core-Satellite', ready: true, render: renderCoreSatellite },
    { id: 'watchlist', name: 'Strategy 1', ready: true, render: renderWatchlist },
    { id: 'strategy2', name: 'Strategy 2', ready: true, render: renderWatchlist },
    { id: 'slot4', name: 'Coming soon', ready: false }
  ];
  var AL_DEF = { prof: 'core-satellite', acct: 100000, core: 80, asset: 'SPY', sat: 'd5', max: 10 };
  var AL = (function () { var o = {}, s = {}; try { s = JSON.parse(get('srd-alloc', '{}')) || {}; } catch (e) { s = {}; } Object.keys(AL_DEF).forEach(function (k) { o[k] = s[k] !== undefined ? s[k] : AL_DEF[k]; }); return o; })();
  function alSave() { put('srd-alloc', JSON.stringify(AL)); }
  function alProf() { var p = PROFILES.filter(function (x) { return x.ready && x.id === AL.prof; })[0]; return p || PROFILES[0]; }
  function usd(v) { return '$' + Math.round(v).toLocaleString('en-US'); }
  function renderAlloc() {
    var box = $('profs'); box.textContent = ''; var cur = alProf();
    PROFILES.forEach(function (p) {
      var b = el('button'); b.type = 'button';
      if (!p.ready) { b.className = 'soon'; b.disabled = true; b.setAttribute('aria-disabled', 'true'); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.appendChild(document.createTextNode('Coming soon')); box.appendChild(b); return; }
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', p === cur); b.appendChild(document.createTextNode(p.name));
      b.addEventListener('click', function () { AL.prof = p.id; alSave(); if (!$('p-desk').hidden) renderDesk(); else renderAlloc(); });
      box.appendChild(b);
    });
    var body = $('profBody'); body.textContent = ''; cur.render(body);
  }
  function renderCoreSatellite(body) {
    var sec = el('section'); sec.appendChild(el('h2', '', 'Core-Satellite'));
    var g = el('div', 'alin');
    function field(lbl, ctl, cls) { var l = el('label', cls || ''); l.appendChild(document.createTextNode(lbl)); l.appendChild(ctl); g.appendChild(l); return ctl; }
    var acct = el('input'); acct.type = 'number'; acct.min = '1'; acct.step = '1000'; acct.inputMode = 'decimal'; acct.value = AL.acct; field('Account size ($)', acct);
    var pw = el('div', 'pct'), rg = el('input'), pn = el('input');
    rg.type = 'range'; rg.min = '70'; rg.max = '90'; rg.step = '5'; rg.setAttribute('aria-label', 'Core % slider');
    pn.type = 'number'; pn.min = '70'; pn.max = '90'; pn.step = '5'; pn.setAttribute('aria-label', 'Core %');
    pw.appendChild(rg); pw.appendChild(pn); var lc = el('label', 'wide'); lc.appendChild(document.createTextNode('Core %')); lc.appendChild(pw); g.appendChild(lc);
    var asset = el('select'); ['SPY', 'VOO', 'RSP'].forEach(function (t) { var o = el('option', '', t); o.value = t; asset.appendChild(o); }); field('Core asset', asset);
    var sat = el('select'); [['d5', 'Price-confirmed entry'], ['dx20s', 'Live rule']].forEach(function (a) { var o = el('option', '', a[1]); o.value = a[0]; sat.appendChild(o); }); field('Satellite', sat, 'wide2');
    var mx = el('input'); mx.type = 'number'; mx.min = '1'; mx.max = '20'; mx.step = '1'; mx.value = AL.max; field('Max satellite positions', mx);
    sec.appendChild(g);
    var out = el('section'); out.setAttribute('aria-live', 'polite');
    body.appendChild(sec); body.appendChild(out);
    function snap(v) { v = Math.round(+v / 5) * 5; return isFinite(v) ? Math.min(90, Math.max(70, v)) : AL_DEF.core; }
    rg.value = pn.value = snap(AL.core); asset.value = ['SPY', 'VOO', 'RSP'].indexOf(AL.asset) >= 0 ? AL.asset : 'SPY'; sat.value = AL.sat === 'dx20s' ? 'dx20s' : 'd5';
    function draw() {
      out.textContent = '';
      var a = +acct.value, core = snap(AL.core), n = Math.floor(+mx.value), ok = isFinite(a) && a > 0, nOk = n >= 1 && n <= 20;
      var ca = ok ? a * core / 100 : null, sa = ok ? a - ca : null, per = ok && nOk ? sa / n : null;
      var bar = el('div', 'split'), c1 = el('div', 'core', core + '%'), c2 = el('div', 'sat', (100 - core) + '%');
      c1.style.flex = String(core); c2.style.flex = String(100 - core); bar.appendChild(c1); bar.appendChild(c2);
      bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', 'Core ' + core + '%, satellite ' + (100 - core) + '%');
      out.appendChild(bar);
      var key = el('div', 'akey'), k1 = el('span'), k2 = el('span'); var i1 = el('i'); i1.style.background = 'var(--s1)'; var i2 = el('i'); i2.style.background = 'var(--s2)';
      k1.appendChild(i1); k1.appendChild(document.createTextNode('Core · ' + asset.value)); k2.appendChild(i2); k2.appendChild(document.createTextNode('Satellite · ' + sat.options[sat.selectedIndex].text)); key.appendChild(k1); key.appendChild(k2); out.appendChild(key);
      var f = el('div', 'facts');
      function fact(v, lbl) { var d = el('div'); d.appendChild(el('b', '', v)); d.appendChild(el('span', '', lbl)); f.appendChild(d); }
      var last = asset.value === 'SPY' && SPYD.length ? SPYD[SPYD.length - 1] : null, px = last ? SPYC[last] : null;
      fact(ok ? usd(ca) : '–', 'Core amount'); fact(ok ? usd(sa) : '–', 'Satellite amount'); fact(per !== null ? usd(per) : '–', 'Per position');
      fact(ok && px ? Math.floor(ca / px).toLocaleString('en-US') : '–', 'Core shares' + (px ? ' · ' + asset.value + ' ' + px.toFixed(2) + ' on ' + dm(last) : ''));
      out.appendChild(f);
    }
    acct.addEventListener('input', function () { AL.acct = +acct.value; alSave(); draw(); });
    rg.addEventListener('input', function () { AL.core = snap(rg.value); pn.value = AL.core; alSave(); draw(); });
    pn.addEventListener('change', function () { AL.core = snap(pn.value); pn.value = rg.value = AL.core; alSave(); draw(); });
    asset.addEventListener('change', function () { AL.asset = asset.value; alSave(); draw(); });
    sat.addEventListener('change', function () { AL.sat = sat.value; alSave(); draw(); });
    mx.addEventListener('input', function () { AL.max = +mx.value; alSave(); draw(); });
    mx.addEventListener('change', function () { var v = Math.min(20, Math.max(1, Math.round(+mx.value) || AL_DEF.max)); mx.value = AL.max = v; alSave(); draw(); });
    draw();
  }
  
  var PLSER = null, PLL = null, DESK = { sel: null, clock: 0, s: 1, rz: 0, auto: 0, ui: null, zoom: null };
  var DNAMES = [['ALPHA', 'TERMINAL'], ['NORTHSTAR', 'DESK'], ['TUNGSTEN', 'TERMINAL'], ['HELIX', 'CAPITAL'], ['APEX', 'ORBIT'], ['BLACKBOX', 'ONE'], ['MERIDIAN', 'MARKETS'], ['VANTAGE', 'CONTROL']];
  
  var ZOOMS = {
    account: { title: 'ACCOUNT · MONTHLY P&L', page: 'pl', cls: 'zcal' }, equity: { title: 'PORTFOLIO · ACCOUNT VALUE', page: 'pl', cls: 'zeq' },
    heat: { title: 'SECTORS', page: 'sectors' }, rank: { title: 'SECTORS', page: 'sectors' },
    pos: { title: 'TRADING RECORD', page: 'picks', cls: 'zrec' }, buy: { title: 'RECOMMENDATION · BUY / SELL', page: 'picks', cls: 'zbs' }, sell: { title: 'RECOMMENDATION · BUY / SELL', page: 'picks', cls: 'zbs' },
    orbit: { title: 'CAPITAL ALLOCATION', view: 'alloc', page: 'alloc' }, today: { title: 'TODAY · HOLDINGS', view: 'today' }, chart: { title: 'CHART', view: 'chart' }, expo: { title: 'EXPOSURE', view: 'expo' }
  };
  
  var WLZ = { account: { title: 'ACCOUNT · MONTHLY P&L', view: 'wlaccount' }, equity: { title: 'ACCOUNT VALUE vs S&P 500', view: 'wlequity' }, heat: { title: 'NEWS', view: 'wlnews' }, rank: { title: 'WEIGHTS', view: 'wlweights' }, pos: { title: 'POSITIONS', view: 'wltable' } };
  
  var WLIDS = ['watchlist', 'strategy2'];
  try { Object.defineProperty(window, 'WL', { configurable: true, get: function () { var S = window.WLS; return S ? S[Math.max(0, WLIDS.indexOf(AL && AL.prof))] || S[0] : undefined; } }); } catch (e) {}
  function wlName() { return (window.WL && WL.name) || 'Positions'; }
  
  function eqRange() { if (dProf() === 'watchlist') return get('srd-wl-range', 'ALL'); var r = get('srd-plr', '1Y'); return r === 'custom' ? '1Y' : r.toUpperCase(); }
  function eqCut(r, d) { var t = new Date(d + 'T00:00:00Z'), m = { '1M': 1, '3M': 3, '6M': 6, '1Y': 12, '2Y': 24, '5Y': 60 }[r]; if (r === '1W') t.setUTCDate(t.getUTCDate() - 7); else if (m) t.setUTCMonth(t.getUTCMonth() - m); else return ''; return t.toISOString().slice(0, 10); }
  
  var RT = { on: false, state: 'off', q: {}, sec: 1, wait: {}, ws: null, timer: 0, drawAt: 0 };
  function md5(str) {
    function rl(x, c) { return (x << c) | (x >>> (32 - c)); } function ad(a, b) { return (a + b) | 0; }
    var K = [], S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21], i;
    for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
    var b = new TextEncoder().encode(str), n = b.length, len = ((n + 8) >> 6) + 1, M = new Int32Array(len * 16);
    for (i = 0; i < n; i++) M[i >> 2] |= b[i] << ((i % 4) * 8);
    M[n >> 2] |= 0x80 << ((n % 4) * 8); M[len * 16 - 2] = n * 8;
    var a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
    for (var o = 0; o < M.length; o += 16) {
      var A = a0, B = b0, C = c0, D = d0;
      for (i = 0; i < 64; i++) {
        var F, g; if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = ad(ad(ad(F, A), K[i]), M[o + g]); A = D; D = C; C = B; B = ad(B, rl(F, S[i]));
      }
      a0 = ad(a0, A); b0 = ad(b0, B); c0 = ad(c0, C); d0 = ad(d0, D);
    }
    return [a0, b0, c0, d0].map(function (v) { var h = ''; for (var k = 0; k < 4; k++) h += ('0' + ((v >>> (k * 8)) & 255).toString(16)).slice(-2); return h; }).join('');
  }
  
  function pbV(n) { var o = []; while (n > 127) { o.push((n & 127) | 128); n = Math.floor(n / 128); } o.push(n); return o; }
  function pbF(f, v) { if (typeof v === 'number' || typeof v === 'boolean') return pbV(f << 3).concat(pbV(+v)); var b = typeof v === 'string' ? Array.prototype.slice.call(new TextEncoder().encode(v)) : v; return pbV((f << 3) | 2).concat(pbV(b.length), b); }
  function pbR(u8) {
    var o = {}, i = 0, n = u8.length, dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    function vr() { var r = 0, m = 1, b; do { b = u8[i++]; r += (b & 127) * m; m *= 128; } while (b > 127 && i < n); return r; }
    while (i < n) { var k = vr(), f = Math.floor(k / 8), w = k & 7, v; if (w === 0) v = vr(); else if (w === 1) { v = dv.getFloat64(i, true); i += 8; } else if (w === 2) { var l = vr(); v = u8.subarray(i, i + l); i += l; } else if (w === 5) { v = dv.getFloat32(i, true); i += 4; } else break; (o[f] = o[f] || []).push(v); }
    return o;
  }
  function rtSend(cmd, body) {
    return new Promise(function (ok, no) {
      if (!RT.ws || RT.ws.readyState !== 1) return no('closed');
      var sec = ++RT.sec, b = new Uint8Array(20 + body.length), dv = new DataView(b.buffer); b.set(new TextEncoder().encode('ft-v1.0'), 0); dv.setUint32(8, cmd); dv.setUint32(12, 0); dv.setUint32(16, sec); b.set(body, 20);
      RT.wait[sec] = ok; setTimeout(function () { if (RT.wait[sec]) { delete RT.wait[sec]; no('timeout'); } }, 15000); RT.ws.send(b.buffer);
    });
  }
  function rtCodes() {
    var m = {}, add = function (t) { var hk = /^\d+$/.test(t); m[(hk ? '1:' : '11:') + (hk ? ('00000' + t).slice(-5) : t)] = t; };
    (window.WLS || []).forEach(function (W) { W.pos.forEach(function (p) { add(p.s.split(':')[0]); }); });
    if (window.ID && ID.t) Object.keys(ID.t).forEach(add); add('SPY'); return m;
  }
  function rtQuotes(u8) {
    var r = pbR(u8); if (!r[4]) return; var now = new Date(), hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false }).format(now).split(':'), mn = +hm[0] * 60 + +hm[1];
    (pbR(r[4][0])[1] || []).forEach(function (raw) {
      var q = pbR(raw), sc = pbR(q[1][0]), mk = sc[1][0], code = new TextDecoder().decode(sc[2][0]), t = RT.codes[mk + ':' + code]; if (!t) return;
      var sub = function (f) { var x = q[f] && pbR(q[f][0]); return x && x[1] && x[1][0] > 0 ? x[1][0] : null; }, cur = q[9] ? q[9][0] : null, px = cur, ses = '';
      if (mk === 11) { var pre = sub(19), aft = sub(20), ovn = sub(25); if (mn >= 240 && mn < 570 && pre) { px = pre; ses = 'PRE-MARKET'; } else if (mn >= 960 && mn < 1200 && aft) { px = aft; ses = 'AFTER HOURS'; } else if ((mn >= 1200 || mn < 240) && (ovn || aft)) { px = ovn || aft; ses = ovn ? 'OVERNIGHT' : 'AFTER HOURS'; } }
      if (px > 0) RT.q[t] = { px: px, pc: q[10] ? q[10][0] : null, cur: cur, ses: ses, at: Date.now() };
    });
    RT.at = Date.now(); if ($('p-desk').hidden) return; var le = document.querySelector('.ka .kstat'); if (le) le.textContent = rtLabel();
    if (DESK.zoom) {
      
      if (Date.now() - (RT.zAt || 0) < 700) return; RT.zAt = Date.now(); DESK.stale = 1;
      rtApply(); (DESK.rows || []).forEach(function (r) { var q = RT.q[r.t]; if (q && !r.xd) { r.c = q.px; if (q.pc) r.pc = q.pc; } });
      if (DESK.ui) DESK.ui.sel.forEach(function (o) { if (o.z) o.f(); });
    } else if (Date.now() - RT.drawAt > 2000) { RT.drawAt = Date.now(); renderDesk(); }
  }
  function rtStop(why) { RT.on = false; RT.state = why || 'off'; clearTimeout(RT.timer); if (RT.ws) { RT.ws.onclose = null; try { RT.ws.close(); } catch (e) {} RT.ws = null; } RT.q = {}; }
  function rtStart() {
    var key = get('srd-rt-key', ''); if (!key) return; RT.on = true; RT.state = 'connecting'; RT.codes = rtCodes(); var ws;
    try { ws = RT.ws = new WebSocket('ws://127.0.0.1:' + get('srd-rt-port', '33333')); } catch (e) { RT.state = 'blocked'; return; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = function () {
      rtSend(1, new Uint8Array(pbF(1, pbF(4, md5(key)).concat(pbF(6, 'JavaScript'))))).then(function (r) {
        if (r.error || (pbR(r.body)[1] || [1])[0] !== 0) { rtStop('wrong key'); renderDesk(); return; }
        var secs = [], list = []; Object.keys(RT.codes).forEach(function (k) { var a = k.split(':'), sb = pbF(1, +a[0]).concat(pbF(2, a[1])); secs = secs.concat(pbF(1, sb)); list.push(sb); });
        
        var keys = Object.keys(RT.codes), good = []; RT.bad = []; RT.msg = '';
        function subOne(i) {
          if (i >= keys.length) return Promise.resolve();
          var a = keys[i].split(':'), sb = pbF(1, +a[0]).concat(pbF(2, a[1]));
          return rtSend(3001, new Uint8Array(pbF(1, pbF(1, sb).concat(pbF(2, 1), pbF(3, true), pbF(4, true), pbF(6, true))))).then(function (r2) {
            var rr = pbR(r2.body); if (r2.error || (rr[1] || [1])[0] !== 0) { RT.bad.push(RT.codes[keys[i]]); if (!RT.msg && rr[2]) RT.msg = new TextDecoder().decode(rr[2][0]); } else good.push(sb);
          }, function () { RT.bad.push(RT.codes[keys[i]]); }).then(function () { return subOne(i + 1); });
        }
        return subOne(0).then(function () {
          RT.state = good.length ? 'live' : 'no quote right'; if (RT.msg) console.warn('Quote gateway: ' + RT.msg + ' (' + RT.bad.join(', ') + ')');
          if (!good.length) { renderDesk(); return; }
          var gs = []; good.forEach(function (sb) { gs = gs.concat(pbF(1, sb)); });
          return rtSend(3004, new Uint8Array(pbF(1, gs))).then(function (r3) { if (!r3.error) rtQuotes(r3.body); renderDesk(); });
        });
      }).catch(function () { RT.state = 'no answer'; renderDesk(); });
    };
    ws.onmessage = function (e) {
      var u = new Uint8Array(e.data); if (u.length < 44) return; var dv = new DataView(e.data), cmd = dv.getUint32(8), sec = dv.getUint32(16), err = dv.getInt32(20), body = u.subarray(44);
      if (RT.wait[sec]) { var f = RT.wait[sec]; delete RT.wait[sec]; f({ cmd: cmd, error: err, body: body }); } else if (cmd === 3005) rtQuotes(body);
    };
    ws.onclose = function () { RT.ws = null; if (!RT.on) return; var was = RT.state; RT.state = was === 'connecting' ? 'not running' : 'reconnecting'; RT.q = {}; if (!DESK.zoom && !$('p-desk').hidden) renderDesk(); RT.timer = setTimeout(rtStart, 5000); };
  }
  function rtApply() {
    if (!RT.on) return; (window.WLS || []).forEach(function (W) { var ch = 0; W.pos.forEach(function (p) { var q = RT.q[p.s.split(':')[0]]; if (q && (p.px !== q.px || (q.pc && p.pc !== q.pc))) { p.px = q.px; if (q.pc) p.pc = q.pc; ch = 1; } }); if (ch) delete W._m; });
  }
  function rtLabel() { return RT.state === 'live' ? 'REALTIME' + (RT.at ? ' · ' + new Date(RT.at).toLocaleTimeString('en-GB') : ' · WAITING FOR TICKS') + (RT.bad && RT.bad.length ? ' · ' + RT.bad.length + ' DELAYED' : '') : 'REALTIME · ' + RT.state.toUpperCase(); }
  
  var SESS = {
    US: { tz: 'America/New_York', from: 240, P: { name: 'PRE', n: 66, ticks: [[0, '4:00'], [18, '5:30'], [36, '7:00'], [54, '8:30']] }, R: { name: 'OPEN', n: 78, ticks: [[0, '9:30'], [18, '11:00'], [36, '12:30'], [54, '14:00'], [72, '15:30']] }, A: { name: 'POST', n: 48, ticks: [[0, '16:00'], [12, '17:00'], [24, '18:00'], [36, '19:00'], [48, '20:00']] } },
    HK: { tz: 'Asia/Hong_Kong', from: 570, R: { name: 'OPEN', n: 66, gap: 30, ticks: [[0, '9:30'], [18, '11:00'], [30, '13:00'], [48, '14:30'], [66, '16:00']] } }
  };
  function idDec(o) { if (!o) return []; if (!o._b) { o._b = []; for (var i = 0; i + 10 <= o.b.length; i += 10) { var v = []; for (var k = 2; k < 10; k += 2) v.push(o.lo + (o.hi - o.lo) * parseInt(o.b.substr(i + k, 2), 36) / 1295); o._b.push({ s: parseInt(o.b.substr(i, 2), 36), o: v[0], h: v[1], l: v[2], c: v[3] }); } } return o._b; }
  function idOf(t) {
    var r = window.ID && ID.t && ID.t[t]; if (!r) return null; var S = SESS[r.x] || SESS.US, n = new Date();
    var day = new Intl.DateTimeFormat('en-CA', { timeZone: S.tz }).format(n), hm = new Intl.DateTimeFormat('en-GB', { timeZone: S.tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(n).split(':'), mn = +hm[0] * 60 + +hm[1];
    if (r.d !== day || mn < S.from) return null;
    var now = !S.P ? 'R' : mn < 570 ? 'P' : mn < 960 ? 'R' : 'A';
    if (DESK.ls && DESK.lsAt !== now) DESK.ls = null;
    var k = S[DESK.ls] ? DESK.ls : now, B = idDec(r[k.toLowerCase()]), reg = idDec(r.r), rq = RT.on && RT.q[t];
    if (rq && k === now) {
      
      var st = k === 'P' ? 240 : k === 'A' ? 960 : 570, sl = Math.floor(!S.P ? (mn < 720 ? (mn - 570) / 5 : 30 + (mn - 780) / 5) : (mn - st) / 5);
      if (sl >= 0 && sl < S[k].n) { B = B.slice(); var lb = B[B.length - 1]; if (lb && lb.s === sl) B[B.length - 1] = { s: sl, o: lb.o, h: Math.max(lb.h, rq.px), l: Math.min(lb.l, rq.px), c: rq.px }; else if (!lb || lb.s < sl) B.push({ s: sl, o: lb ? lb.c : rq.px, h: Math.max(lb ? lb.c : rq.px, rq.px), l: Math.min(lb ? lb.c : rq.px, rq.px), c: rq.px }); }
    }
    var ref = k === 'A' && reg.length ? reg[reg.length - 1].c : r.pc;
    return { r: r, S: S, k: k, now: now, b: B, n: S[k].n, ticks: S[k].ticks, gap: S[k].gap, ref: ref, refLabel: k === 'A' ? 'CLOSE' : 'PREV CLOSE', name: S[k].name };
  }
  function chartMode(t) { return get('srd-desk-cm', 'D') === 'L' && idOf(t) ? 'L' : 'D'; }
  function modeBtns(box, t) {
    box.textContent = ''; var L = idOf(t), m = chartMode(t), again = function () { if (DESK.ui) DESK.ui.sel.forEach(function (o) { o.f(); }); };
    [['D', 'DAILY']].concat(L ? [['L', 'LIVE']] : []).forEach(function (z) { var b = dk('button', z[0] === 'L' ? 'kcml' : '', z[1]); b.type = 'button'; b.setAttribute('aria-pressed', m === z[0]); b.addEventListener('click', function (e) { e.stopPropagation(); put('srd-desk-cm', z[0]); if (z[0] === 'L') DESK.ls = null; again(); }); box.appendChild(b); });
    if (m === 'L' && L.S.P) ['P', 'R', 'A'].forEach(function (k) { var b = dk('button', 'kcms' + (k === L.now ? ' now' : ''), L.S[k].name); b.type = 'button'; b.setAttribute('aria-pressed', L.k === k); b.title = k === L.now ? 'Current session' : ''; b.addEventListener('click', function (e) { e.stopPropagation(); DESK.ls = k; DESK.lsAt = L.now; again(); }); box.appendChild(b); });
  }
  function liveSvg(cbox, selR, L) {
    cbox.textContent = ''; var W2 = cbox.clientWidth, H2 = cbox.clientHeight, PR = 62, PB = 18; if (W2 < 80 || H2 < 40) return;
    var B = L.b, N = L.n, pc = L.ref, vals = [];
    if (!B.length) { cbox.appendChild(dk('p', 'kmuted', 'No ' + L.name + ' trades yet today')); return; }
    B.forEach(function (b) { vals.push(b.h, b.l); }); if (num(pc)) vals.push(pc);
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals); if (num(selR.ec) && selR.ec >= lo - (hi - lo) * 0.25 && selR.ec <= hi + (hi - lo) * 0.25) { lo = Math.min(lo, selR.ec); hi = Math.max(hi, selR.ec); }
    var pad = (hi - lo) * 0.06 || hi * 0.002; lo -= pad; hi += pad;
    var sw = (W2 - PR - 12) / N, X = function (i) { return 6 + (i + 0.5) * sw; }, Y = function (v) { return 10 + (hi - v) * (H2 - PB - 20) / (hi - lo); };
    var s2 = svgEl('svg', { width: W2, height: H2, viewBox: '0 0 ' + W2 + ' ' + H2, role: 'img', 'aria-label': selR.t + ' today, ' + L.name + ' session in 5-minute bars, last ' + px(B[B.length - 1].c) });
    [0, 0.25, 0.5, 0.75, 1].forEach(function (f) { var v = hi - f * (hi - lo), yy = Y(v); s2.appendChild(svgEl('line', { x1: 0, x2: W2 - PR, y1: yy, y2: yy, 'class': 'kgl' })); s2.appendChild(svgText({ x: W2 - PR + 8, y: yy + 4, 'class': 'kax' }, px(v))); });
    L.ticks.forEach(function (k) { var x = Math.min(W2 - PR - 14, Math.max(14, 6 + k[0] * sw)); s2.appendChild(svgEl('line', { x1: 6 + k[0] * sw, x2: 6 + k[0] * sw, y1: 10, y2: H2 - PB, 'class': 'kgl' })); s2.appendChild(svgText({ x: x, y: H2 - 4, 'text-anchor': 'middle', 'class': 'kax' }, k[1])); });
    if (L.gap) s2.appendChild(svgEl('line', { x1: 6 + L.gap * sw, x2: 6 + L.gap * sw, y1: 10, y2: H2 - PB, 'class': 'kentry' }));
    if (num(pc)) { var py = Y(pc); s2.appendChild(svgEl('line', { x1: 0, x2: W2 - PR, y1: py, y2: py, 'class': 'kzero' })); s2.appendChild(svgText({ x: 8, y: py - 5, 'class': 'kax' }, L.refLabel + ' ' + px(pc))); }
    if (num(selR.ec) && selR.ec >= lo && selR.ec <= hi) { var ey = Y(selR.ec); s2.appendChild(svgEl('line', { x1: 0, x2: W2 - PR, y1: ey, y2: ey, 'class': 'kentry' })); s2.appendChild(svgText({ x: W2 - PR - 6, y: ey - 5, 'text-anchor': 'end', 'class': 'kax gold' }, 'ENTRY ' + px(selR.ec))); }
    var bw = Math.max(1.5, Math.min(8, sw * 0.62));
    B.forEach(function (b) { var up = b.c >= b.o, cls = up ? 'kcu' : 'kcd', x = X(b.s); s2.appendChild(svgEl('rect', { x: x - 0.6, y: Y(b.h), width: 1.2, height: Math.max(1, Y(b.l) - Y(b.h)), 'class': cls })); s2.appendChild(svgEl('rect', { x: x - bw / 2, y: Math.min(Y(b.o), Y(b.c)), width: bw, height: Math.max(1.5, Math.abs(Y(b.o) - Y(b.c))), rx: 1, 'class': cls })); });
    var lc = B[B.length - 1].c, ly = Y(lc); s2.appendChild(svgEl('line', { x1: X(B[B.length - 1].s), x2: W2 - PR, y1: ly, y2: ly, 'class': 'kgl' })); s2.appendChild(svgEl('rect', { x: W2 - PR + 2, y: ly - 9, width: PR - 4, height: 18, rx: 3, 'class': 'klast' })); s2.appendChild(svgText({ x: W2 - PR + 8, y: ly + 4, 'class': 'kbt' }, px(lc)));
    cbox.appendChild(s2);
  }
  function nyDate() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date()); }
  function updAt() {
    var W = dProf() === 'watchlist' ? window.WL : null, t = W ? W.at : Math.max(Date.parse(SNAP.at || '') || 0, (window.ID && ID.at) || 0); if (!t) return '';
    var d = new Date(t), n = new Date(), hm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return (d.toDateString() === n.toDateString() ? hm : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase() + ' ' + hm) + (W && W.ext ? ' · ' + W.ext : '');
  }
  function dProf() { return window.WL && WLIDS.indexOf(AL.prof) >= 0 ? 'watchlist' : 'core-satellite'; }
  function zDef(key) { return (dProf() === 'watchlist' && WLZ[key]) || ZOOMS[key]; }
  function wlModel() {
    var W = window.WL; if (!W) return null; if (W._m) return W._m;
    var n = W.cal.length / 2, t0 = Date.parse(W.d0 + 'T00:00:00Z'), dates = [], di = {}, i;
    for (i = 0; i < n; i++) { dates.push(new Date(t0 + parseInt(W.cal.substr(i * 2, 2), 36) * 864e5).toISOString().slice(0, 10)); di[dates[i]] = i; }
    function dec(o) { var a = [], k = Math.log(o.hi / o.lo); for (var j = 0; j < n; j++) { var c = o.c.substr(j * 2, 2); a.push(c === '--' ? null : o.lo * Math.exp(k * parseInt(c, 36) / 1295)); } return a; }
    function at(d) { if (di[d] !== undefined) return di[d]; var k = -1; for (var j = 0; j < n; j++) { if (dates[j] <= d) k = j; else break; } return k; }
    var spy = dec(W.spy), cl = {}, hold = [], cost = 0, val = 0;
    W.pos.forEach(function (p) {
      var a = dec(p), fx = p.ccy === 'HKD' ? 1 / W.fx : 1, t = p.s.split(':')[0], bi = Math.max(0, at(p.bd)); a[n - 1] = p.px; cl[t] = a;
      cost += p.sh * p.avg * fx; val += p.sh * p.px * fx;
      hold.push({ t: t, sec: p.s.split(':')[1], nm: p.n, d: dates[bi], bi: bi, ec: p.avg, c: p.px, pc: p.pc, sh: p.sh, fx: fx, p: p, xd: null });
    });
    hold.sort(function (x, y) { return y.sh * y.fx * y.c - x.sh * x.fx * x.c; });
    
    var ser = []; for (i = 0; i < n; i++) { var v = cost; hold.forEach(function (r) { var c = cl[r.t][i]; if (i >= r.bi && c !== null) v += r.sh * r.fx * (c - r.ec); }); ser.push({ d: dates[i], v: v }); }
    if (n > 1) ser[n - 2].v = ser[n - 1].v - hold.reduce(function (x, r) { return x + r.sh * r.fx * (r.c - r.pc); }, 0);
    return (W._m = { dates: dates, spy: spy, cl: cl, hold: hold, ser: ser, cost: cost, val: val, spyAt: function (d) { var k = at(d); return k < 0 ? null : spy[k]; }, days: function (a, b) { var x = at(a), y = b && di[b] !== undefined ? di[b] : n - 1; return x < 0 ? null : y - x; } });
  }
  
  function dCur() { return get('srd-desk-cur', 'USD') === 'HKD' ? { c: 'HKD', s: 'HK$', k: (window.WL && WL.fx) || 7.8 } : { c: 'USD', s: '$', k: 1 }; }
  function usd0(v) { var C = dCur(); return (v < 0 ? '-' : '') + C.s + Math.round(Math.abs(v) * C.k).toLocaleString('en-US'); }
  function usdAx(v) { var C = dCur(), x = Math.abs(v) * C.k; return C.k !== 1 && x >= 1e6 ? (v < 0 ? '-' : '') + C.s + (x / 1e6).toFixed(2) + 'M' : usd0(v); }
  function dmoney(v) { return (v < 0 ? '-' : '+') + usd0(Math.abs(v)); }
  function big(v) { return v >= 1e12 ? (v / 1e12).toFixed(2) + ' T' : v >= 1e9 ? (v / 1e9).toFixed(2) + ' B' : v >= 1e6 ? (v / 1e6).toFixed(1) + ' M' : String(Math.round(v)); }
  
  function renderWatchlist(body) {
    var M = wlModel(), sec = el('section'); sec.appendChild(el('h2', '', wlName())); body.appendChild(sec);
    if (!M) { sec.appendChild(el('p', 'empty', 'No data')); return; }
    var day = M.hold.reduce(function (a, r) { return a + r.sh * r.fx * (r.c - r.pc); }, 0), f = el('div', 'facts');
    [[usd0(M.val), 'total value, ' + dm(WL.asof), ''], [usd0(M.cost), 'total cost', ''], [(M.val >= M.cost ? '+' : '-') + usd0(Math.abs(M.val - M.cost)), 'total gain', M.val >= M.cost ? 'pos' : 'neg'], [sgn((M.val / M.cost - 1) * 100), 'return', M.val >= M.cost ? 'pos' : 'neg'], [(day >= 0 ? '+' : '-') + usd0(Math.abs(day)), '1D gain', day >= 0 ? 'pos' : 'neg']].forEach(function (z) { var d = el('div'); d.appendChild(el('b', z[2], z[0])); d.appendChild(el('span', '', z[1])); f.appendChild(d); });
    sec.appendChild(f);
    var sc = el('div', 'scroll'), tb = el('table'), th = el('thead'), hr = el('tr');
    ['Symbol', 'Avg cost', 'Price', 'Total gain', 'Shares', 'Total value', 'Total cost', 'Change', '1D gain', 'Open', 'Prev close', 'Volume', 'Mkt cap', 'Day range', '52wk range', 'Bought (est.)'].forEach(function (h, i) { hr.appendChild(el('th', i ? 'n' : '', h)); }); th.appendChild(hr); tb.appendChild(th);
    var tbd = el('tbody');
    M.hold.forEach(function (r) {
      var p = r.p, tr = el('tr'), v = r.sh * r.fx * r.c, g = (r.c / r.ec - 1) * 100, ch = r.pc ? (r.c / r.pc - 1) * 100 : null, gd = r.sh * r.fx * (r.c - r.ec), d1 = r.sh * r.fx * (r.c - r.pc), c0 = el('td');
      c0.appendChild(el('span', 'sym', p.s)); c0.appendChild(el('span', 'nm', p.n)); tr.appendChild(c0);
      function td(t, c) { tr.appendChild(el('td', 'n ' + (c || ''), t)); }
      td(px(r.ec)); td(px(r.c)); td(sgn(g) + ' · ' + (gd >= 0 ? '+' : '-') + usd0(Math.abs(gd)), g >= 0 ? 'pos' : 'neg');
      td(r.sh.toLocaleString('en-US')); td(usd0(v)); td((p.ccy === 'HKD' ? 'HK$' : '$') + (r.sh * r.ec).toLocaleString('en-US', { maximumFractionDigits: 0 })); td(sgn(ch), ch >= 0 ? 'pos' : 'neg'); td((d1 >= 0 ? '+' : '-') + usd0(Math.abs(d1)), d1 >= 0 ? 'pos' : 'neg');
      td(px(p.o)); td(px(p.pc)); td(p.v.toLocaleString('en-US')); td(p.mc ? big(p.mc * p.px / p.mp) : '–'); td(px(p.l) + ' – ' + px(p.h)); td(px(p.l52) + ' – ' + px(p.h52)); td(dm(r.d));
      tbd.appendChild(tr);
    });
    tb.appendChild(tbd); sc.appendChild(tb); sec.appendChild(sc);
  }
  var ZPAGE = { pl: function () { renderPL(); }, sectors: function () { drawSec(); }, alloc: function () { renderAlloc(); }, picks: function () {} };
  var DTHEMES = [
    { id: 'quant', name: 'QUANT', up: [46, 230, 166], dn: [255, 77, 106], go: [255, 207, 63], vi: [143, 128, 255], cy: [58, 214, 255], panel: '#05080c', line: '#18222d', core: 'torus', disp: '"Chakra Petch"' },
    { id: 'pulse', name: 'PULSE', up: [64, 255, 196], dn: [255, 92, 112], go: [196, 255, 96], vi: [52, 214, 184], cy: [150, 255, 232], panel: '#020a08', line: '#11302a', core: 'pulse', disp: '"JetBrains Mono"' },
    { id: 'ember', name: 'EMBER', up: [110, 231, 160], dn: [255, 96, 72], go: [255, 166, 48], vi: [255, 138, 36], cy: [255, 228, 196], panel: '#090705', line: '#2a2018', core: 'knot', disp: '"JetBrains Mono"' },
    { id: 'orbit', name: 'ORBIT', up: [84, 236, 152], dn: [255, 84, 116], go: [255, 196, 96], vi: [124, 134, 255], cy: [232, 238, 255], panel: '#04060f', line: '#1a2140', core: 'sphere', disp: '"Chakra Petch"' }
  ];
  function dTheme() { var id = get('srd-desk-theme', 'quant'); return DTHEMES.filter(function (t) { return t.id === id; })[0] || DTHEMES[0]; }
  function ca(c, a) { return 'rgba(' + c.join(',') + ',' + a + ')'; }
  function dk(tag, cls, text) { return el(tag, cls, text); }
  function svgEl(n, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', n); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function svgText(a, s) { var t = svgEl('text', a); t.textContent = s; return t; }
  function kp(title, tag, cls) { var p = dk('section', 'kp ' + (cls || '')), h = dk('header', 'kph'); h.appendChild(dk('h3', '', title)); var t = dk('span', 'kpt', tag || ''); h.appendChild(t); p.appendChild(h); p._t = t; return p; }
  function sgn(v, d) { return num(v) ? (v >= 0 ? '+' : '') + v.toFixed(d === undefined ? 2 : d) + '%' : '–'; }
  function cents(v) { var C = dCur(); if (C.k !== 1) return { a: usd0(v), b: '' }; var s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), i = s.lastIndexOf('.'); return { a: (v < 0 ? '-$' : '$') + s.slice(0, i), b: s.slice(i) }; }
  function deskRec() { var R = ruleRecord(); return { hold: R.filter(function (r) { return !r.xd; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; }), sold: R.filter(function (r) { return r.xd; }).sort(function (a, b) { return a.xd < b.xd ? 1 : -1; }) }; }
  function tdays(a, b) { var D = SNAP.dates || [], i = D.indexOf(a), j = D.indexOf(b || LAST); return i >= 0 && j >= 0 ? j - i : null; }
  function deskSelect(t) { DESK.sel = t; var u = DESK.ui; if (!u) return; u.btn.forEach(function (o) { o.el.setAttribute('aria-pressed', o.t === t); }); u.sel.forEach(function (o) { o.f(); }); }
  function zRect(elm) { var root = $('p-desk'), R = root.getBoundingClientRect(), r = elm.getBoundingClientRect(); return { l: r.left - R.left - root.clientLeft, t: r.top - R.top - root.clientTop, w: r.width, h: r.height }; }
  function zPlace(z, src) { var root = $('p-desk'), st = z.style; if (!root.classList.contains('kfitmode')) { st.left = st.top = st.width = st.height = ''; return; } var r = zRect(src || root.querySelector('.kgrid')); st.left = r.l + 'px'; st.top = r.t + 'px'; st.width = r.w + 'px'; st.height = r.h + 'px'; }
  function zPurge() { var u = DESK.ui; if (!u) return; u.btn = u.btn.filter(function (o) { return !o.z; }); u.sel = u.sel.filter(function (o) { return !o.z; }); }
  function zFill() {
    var Z = DESK.zoom; if (!Z) return; var def = zDef(Z.key), p = def.page ? $('p-' + def.page) : null, slot = Z.body;
    Z.body.className = 'kzb' + (def.cls && !(Z.key === 'account' && !$('p-desk').classList.contains('kfitmode')) ? ' ' + def.cls : '');
    if (p && !Z.mark) { Z.mark = document.createComment('zoom'); p.parentNode.insertBefore(Z.mark, p); }
    if (def.view) { if (p && p.parentNode) p.parentNode.removeChild(p); zPurge(); Z.body.textContent = ''; if (DESK.ui && DESK.ui.views[def.view]) slot = DESK.ui.views[def.view](Z.body, Z) || Z.body; }
    if (p) { if (p.parentNode !== slot) slot.appendChild(p); p.hidden = false; ZPAGE[def.page](); }
  }
  function deskZoom(key) {
    var root = $('p-desk'), src = root.querySelector('[data-zk="' + key + '"]'), def = zDef(key); if (!src || !def) return;
    if (DESK.zoom) deskUnzoom(true);
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var z = dk('div', 'kzoom'), zh = dk('header', 'kzh'), zt = dk('h3', '', def.title), zx = dk('button', 'kzx', '✕ CLOSE'), zb = dk('div', 'kzb');
    zx.type = 'button'; zx.addEventListener('click', function () { deskUnzoom(); }); z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', def.title);
    zh.appendChild(zt); zh.appendChild(zx); z.appendChild(zh); z.appendChild(zb); root.appendChild(z);
    DESK.rg0 = eqRange(); var Z = DESK.zoom = { key: key, el: z, body: zb, title: zt, ready: false, mark: null };
    z.classList.add('snap'); zPlace(z, src); z.getBoundingClientRect(); z.classList.remove('snap'); root.classList.add('kzopen');
    requestAnimationFrame(function () { if (DESK.zoom === Z) zPlace(z, null); });
    setTimeout(function () { if (DESK.zoom !== Z) return; Z.ready = true; zPlace(z, null); zFill(); z.classList.add('full'); try { zx.focus({ preventScroll: true }); } catch (e) {} }, still ? 0 : 350);
  }
  function deskUnzoom(now) {
    var Z = DESK.zoom; if (!Z) return; DESK.zoom = null; var root = $('p-desk'), z = Z.el, def = zDef(Z.key);
    if (def.page) { var p = $('p-' + def.page); if (Z.mark && Z.mark.parentNode) { Z.mark.parentNode.insertBefore(p, Z.mark); Z.mark.parentNode.removeChild(Z.mark); p.hidden = get('srd-tab', 'pl') !== def.page; } }
    zPurge(); root.classList.remove('kzopen');
    function done() { if (z.parentNode) z.parentNode.removeChild(z); if (!now && (def.page || DESK.rg0 !== eqRange()) && !root.hidden) renderDesk(); }
    var src = root.querySelector('[data-zk="' + Z.key + '"]');
    if (now || !src || !root.classList.contains('kfitmode') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { done(); return; }
    z.classList.remove('full'); Z.body.textContent = ''; zPlace(z, src); z.classList.add('out'); setTimeout(done, 330);
  }
  function deskStep(dir) { var u = DESK.ui; if (!u || !u.hold.length) return; var i = u.hold.indexOf(DESK.sel), n = u.hold.length; deskSelect(u.hold[((i < 0 ? (dir > 0 ? -1 : 0) : i) + dir + n) % n]); }

  function renderDesk() {
    rtApply();
    var root = $('p-desk'), T = dTheme();
    if (!PLSER) { renderPL(); if (!DESK.wait) { DESK.wait = 1; var tries = 0; (function poll() { if (PLSER || ++tries > 80) { DESK.wait = 0; if (!$('p-desk').hidden) renderDesk(); return; } setTimeout(poll, 250); })(); } }
    var keepZ = DESK.zoom ? DESK.zoom.el : null; Array.prototype.slice.call(root.children).forEach(function (c) { if (c !== keepZ) root.removeChild(c); });
    
    [['--upc', T.up], ['--dnc', T.dn], ['--goc', T.go], ['--vic', T.vi], ['--cyc', T.cy]].forEach(function (a) { root.style.setProperty(a[0], a[1].join(',')); });
    root.style.setProperty('--k-panel', T.panel); root.style.setProperty('--k-line', T.line); root.style.setProperty('--k-disp', T.disp);
    
    var fsOn = document.fullscreenElement === root, availW = fsOn ? window.innerWidth - 28 : root.clientWidth, availH = fsOn ? window.innerHeight - 28 : window.innerHeight - root.getBoundingClientRect().top - window.scrollY - 12;
    var fit = availW >= 760 && availH >= 380, wrapEl = dk('div', 'kfit');
    root.classList.toggle('kfitmode', fit);
    if (fit) { var s = Math.min(availH / 860, availW / 1340); DESK.s = s; root.style.height = availH + 'px'; wrapEl.style.width = (availW / s) + 'px'; wrapEl.style.height = (availH / s) + 'px'; wrapEl.style.transform = 'scale(' + s + ')'; }
    else { DESK.s = 1; root.style.height = ''; }
    root.insertBefore(wrapEl, keepZ);

    var WM = dProf() === 'watchlist' ? wlModel() : null, REC = WM ? { hold: WM.hold, sold: [] } : deskRec(), ALL = REC.hold.concat(REC.sold);
    
    var LQ = function (t) { var rq = !WM && RT.on && RT.q[t]; if (rq) return { px: rq.px, pc: rq.pc, d: nyDate() }; var r = !WM && window.ID && ID.t && ID.t[t]; if (!r || r.d < LAST) return null; var b = idDec(r.a); if (!b.length) b = idDec(r.r); if (!b.length) b = idDec(r.p); return b.length ? { px: b[b.length - 1].c, pc: r.pc, d: r.d } : null; }, liveD = null;
    if (!WM) REC.hold = REC.hold.map(function (r) { var q = LQ(r.t); if (!q) return r; var o = {}; for (var k in r) o[k] = r[k]; o.c = q.px; o.pc = num(q.pc) ? q.pc : r.c; o.live = 1; return o; });
    ALL = REC.hold.concat(REC.sold);
    var ser = WM ? WM.ser : PLSER;
    if (!WM && ser && ser.length && window.PLPOS) {
      var dlt = 0, any = 0; PLPOS.forEach(function (p) { var q = LQ(p.r.t); if (q && num(p.last)) { dlt += p.sh * (q.px - p.last); any = 1; if (!liveD || q.d > liveD) liveD = q.d; } });
      if (any) { var z0 = ser[ser.length - 1], z1 = {}; for (var k0 in z0) z1[k0] = z0[k0]; z1.v = z0.v + dlt; if (liveD > z0.d) { z1.d = liveD; ser = ser.concat([z1]); } else ser = ser.slice(0, -1).concat([z1]); }
    }
    DESK.rows = ALL;
    var last = ser && ser.length ? ser[ser.length - 1] : null, prev = ser && ser.length > 1 ? ser[ser.length - 2] : null;
    var closed = (PLL || []).filter(function (r) { return r.sd; }), wins = closed.filter(function (r) { return r.ret > 0; }).length, winR = closed.length ? wins / closed.length * 100 : null;
    if (WM) { closed = WM.hold; wins = WM.hold.filter(function (r) { return r.c >= r.ec; }).length; winR = closed.length ? wins / closed.length * 100 : null; }
    var spyL = WM ? WM.spy[WM.spy.length - 1] : SPYD.length ? SPYC[SPYD[SPYD.length - 1]] : null, spyP = WM ? WM.spy[WM.spy.length - 2] : SPYD.length > 1 ? SPYC[SPYD[SPYD.length - 2]] : null, sq = LQ('SPY'); if (sq) { if (sq.d > LAST) spyP = spyL; spyL = sq.px; } var spyDay = spyL && spyP ? (spyL / spyP - 1) * 100 : null;
    function gainOf(r) { return ((r.xd ? r.xc : r.c) / r.ec - 1) * 100; }
    var spyF = WM ? WM.spyAt : function (d) { return sq && d > LAST ? sq.px : spyAt(d); }, daysF = WM ? WM.days : tdays, DATES = WM ? WM.dates : (SNAP.dates || []), CAP0 = WM ? WM.cost : 1e6;
    function closesOf(t) { if (WM) return WM.cl[t]; var x0 = sxGet(t); return x0 && x0.cl; }
    function nameF(r) { return r.nm || secName(r.sec); }
    function spOf(r) { var s0 = spyF(r.d), s1 = r.xd ? spyF(r.xd) : spyL; return s0 && s1 ? (s1 / s0 - 1) * 100 : null; }
    function dayOf(r) { if (WM || r.live) return r.pc ? (r.c / r.pc - 1) * 100 : null; var cl = closesOf(r.t); return cl && cl.length > 1 && cl[cl.length - 2] ? (cl[cl.length - 1] / cl[cl.length - 2] - 1) * 100 : null; }
    var H = REC.hold.map(function (r) { var g0 = gainOf(r), sp = spOf(r); return { r: r, t: r.t, g: g0, sp: sp, rel: sp === null ? 0 : g0 - sp, d: daysF(r.d) || 0, day: dayOf(r) }; });
    if (!DESK.sel || !ALL.some(function (r) { return r.t === DESK.sel; })) DESK.sel = REC.hold.length ? REC.hold[0].t : REC.sold.length ? REC.sold[0].t : null;
    var avgOpen = H.length ? H.reduce(function (a, q) { return a + q.g; }, 0) / H.length : null, newToday = REC.hold.filter(function (r) { return r.d === LAST; });
    if (WM) { H.forEach(function (q) { q.val = q.r.sh * q.r.fx * q.r.c; q.w = q.val / WM.val * 100; }); avgOpen = (WM.val / WM.cost - 1) * 100; }
    var ui = DESK.ui = { btn: [], sel: [], views: {}, hold: REC.hold.map(function (r) { return r.t; }) };
    function pressable(elm, t, z) { elm.setAttribute('aria-pressed', DESK.sel === t); elm.addEventListener('click', function () { deskSelect(t); }); ui.btn.push({ t: t, el: elm, z: !!z }); }
    function zoomable(p, key) { p.dataset.zk = key; var b = dk('button', 'kze', '⤢'); b.type = 'button'; b.setAttribute('aria-label', 'Expand'); b.addEventListener('click', function () { deskZoom(key); }); p.querySelector('.kph').appendChild(b); p.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button,.kpick,a,input,select')) return; deskZoom(key); }); }
    function autoBtn() { var au = dk('button', 'kauto', 'AUTO'); au.type = 'button'; au.setAttribute('aria-pressed', get('srd-desk-auto', '0') === '1'); au.addEventListener('click', function () { var on = get('srd-desk-auto', '0') !== '1'; put('srd-desk-auto', on ? '1' : '0'); Array.prototype.forEach.call(root.querySelectorAll('.kauto'), function (x) { x.setAttribute('aria-pressed', on); }); }); return au; }
    function stepBtns(ctl) { [['◀', -1, 'Previous holding'], ['▶', 1, 'Next holding']].forEach(function (z) { var b = dk('button', '', z[0]); b.type = 'button'; b.setAttribute('aria-label', z[2]); b.addEventListener('click', function () { deskStep(z[1]); }); ctl.appendChild(b); }); ctl.appendChild(autoBtn()); }
    function chipRow(z) { var chips = dk('div', 'kchips'); H.forEach(function (q) { var b = dk('button', q.g >= 0 ? 'u' : 'd', q.t); b.type = 'button'; pressable(b, q.t, z); chips.appendChild(b); }); return chips; }
    function zfacts(body, arr) { var f = dk('div', 'kzf'); arr.forEach(function (z) { var d = dk('div'); d.appendChild(dk('span', '', z[0])); d.appendChild(dk('b', z[2] || '', z[1])); f.appendChild(d); }); body.appendChild(f); return f; }
    function pick(key, dir) { var a = H.filter(function (q) { return q[key] !== null; }).sort(function (x, y) { return dir * (y[key] - x[key]); }); return a[0] || null; }
    function holdTable(list) {
      var sc = dk('div', 'kzts'), tb = dk('table', 'ktab kzt'), thd = dk('thead'), hr = dk('tr');
      (WM ? ['TICKER', 'NAME', 'BOUGHT (EST.)', 'DAYS', 'AVG COST', 'LAST', 'TODAY', 'RETURN', 'VALUE', 'WEIGHT'] : ['TICKER', 'SECTOR', 'BOUGHT', 'DAYS', 'ENTRY', 'LAST', 'TODAY', 'RETURN', 'S&P 500', 'AHEAD']).forEach(function (h, i) { hr.appendChild(dk('th', i >= 3 ? 'n' : '', h)); }); thd.appendChild(hr); tb.appendChild(thd);
      var tbd = dk('tbody');
      list.forEach(function (q) {
        var r = dk('tr', 'kzr'); r.tabIndex = 0; r.setAttribute('role', 'button');
        r.appendChild(dk('td', 'sym', q.t)); r.appendChild(dk('td', 'mu', nameF(q.r))); r.appendChild(dk('td', '', dm(q.r.d))); r.appendChild(dk('td', 'n', String(q.d))); r.appendChild(dk('td', 'n', px(q.r.ec))); r.appendChild(dk('td', 'n', px(q.r.c)));
        r.appendChild(dk('td', 'n ' + (q.day === null ? 'mu' : q.day >= 0 ? 'up' : 'dn'), sgn(q.day))); r.appendChild(dk('td', 'n ' + (q.g >= 0 ? 'up' : 'dn'), sgn(q.g, 1))); if (WM) { r.appendChild(dk('td', 'n', usd0(q.val))); r.appendChild(dk('td', 'n gold', q.w.toFixed(1) + '%')); } else { r.appendChild(dk('td', 'n mu', sgn(q.sp, 1))); r.appendChild(dk('td', 'n ' + (q.rel >= 0 ? 'up' : 'dn'), sgn(q.rel, 1))); }
        pressable(r, q.t, true); r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); deskSelect(q.t); } }); tbd.appendChild(r);
      });
      if (!list.length) { var er = dk('tr'), et = dk('td', 'mu', 'No open positions'); et.colSpan = 10; er.appendChild(et); tbd.appendChild(er); }
      tb.appendChild(tbd); sc.appendChild(tb); return sc;
    }
    function moverList(z) {
      var ml = dk('div', 'kmvl'), mxd = Math.max.apply(null, [2].concat(H.map(function (q) { return Math.abs(q.day || 0); })));
      H.slice().sort(function (a, b) { return (b.day === null ? -99 : b.day) - (a.day === null ? -99 : a.day); }).forEach(function (q) {
        var b = dk('button', 'kmv'); b.type = 'button'; b.appendChild(dk('b', '', q.t));
        var dv = dk('div', 'kdv'), f = dk('i', q.day >= 0 ? 'u' : 'd'); f.style.width = (Math.abs(q.day || 0) / mxd * 50) + '%'; dv.appendChild(f); b.appendChild(dv);
        b.appendChild(dk('em', q.day === null ? 'mu' : q.day >= 0 ? 'up' : 'dn', sgn(q.day)));
        var r0 = q.r, pc0 = q.day === null ? null : r0.c / (1 + q.day / 100), amt = pc0 === null ? '–' : r0.sh ? dmoney(r0.sh * (r0.fx || 1) * (r0.c - pc0)) : (r0.c >= pc0 ? '+' : '-') + px(Math.abs(r0.c - pc0));
        b.appendChild(dk('em', 'kam ' + (q.day === null ? 'mu' : q.day >= 0 ? 'up' : 'dn'), amt)); pressable(b, q.t, z); ml.appendChild(b);
      });
      if (!H.length) ml.appendChild(dk('p', 'kmuted', 'No open positions'));
      return ml;
    }
    function stockSvg(cbox, selR, cl) {
      cbox.textContent = ''; var D = DATES, n2 = cl.length, idx = function (d) { var i = D.indexOf(d); return i < 0 ? null : n2 - 1 - (D.length - 1 - i); };
      var W2 = cbox.clientWidth, H2 = cbox.clientHeight, PR = 62; if (W2 < 80 || H2 < 40) return;
      var LW = (selR.p && selR.p.lw) || [], HG = (selR.p && selR.p.hg) || [], wk = function (a, i) { var v = a[a.length - n2 + i]; return typeof v === 'number' ? v : null; }, rng = [selR.ec]; for (var w0 = 1; w0 < n2; w0++) { if (wk(LW, w0) !== null) rng.push(wk(LW, w0)); if (wk(HG, w0) !== null) rng.push(wk(HG, w0)); }
      var ei = idx(selR.d), xi = selR.xd ? idx(selR.xd) : null, lo2 = Math.min.apply(null, cl.concat(rng)), hi2 = Math.max.apply(null, cl.concat(rng));
      var X2 = function (i) { return 6 + i * (W2 - PR - 12) / (n2 - 1); }, Y2 = function (v) { return 22 + (hi2 - v) * (H2 - 72) / ((hi2 - lo2) || 1); };
      var s2 = svgEl('svg', { width: W2, height: H2, viewBox: '0 0 ' + W2 + ' ' + H2, role: 'img', 'aria-label': selR.t + ' closes, last ' + px(cl[n2 - 1]) });
      [0, 0.25, 0.5, 0.75, 1].forEach(function (f) { var v = hi2 - f * (hi2 - lo2), yy = Y2(v); s2.appendChild(svgEl('line', { x1: 0, x2: W2 - PR, y1: yy, y2: yy, 'class': 'kgl' })); s2.appendChild(svgText({ x: W2 - PR + 8, y: yy + 4, 'class': 'kax' }, px(v))); });
      var bw = Math.max(2, Math.min(7, (W2 - PR) / n2 * 0.6));
      for (var i2 = 1; i2 < n2; i2++) { var up2 = cl[i2] >= cl[i2 - 1], hh = Math.max(2, Math.abs(Y2(cl[i2]) - Y2(cl[i2 - 1]))), wl0 = wk(LW, i2), wh0 = wk(HG, i2); if (wl0 !== null && wh0 !== null) { wl0 = Math.min(wl0, cl[i2], cl[i2 - 1]); wh0 = Math.max(wh0, cl[i2], cl[i2 - 1]); s2.appendChild(svgEl('rect', { x: X2(i2) - 0.6, y: Y2(wh0), width: 1.2, height: Math.max(1, Y2(wl0) - Y2(wh0)), 'class': up2 ? 'kcu' : 'kcd' })); } s2.appendChild(svgEl('rect', { x: X2(i2) - bw / 2, y: Math.min(Y2(cl[i2]), Y2(cl[i2 - 1])), width: bw, height: hh, rx: 1, 'class': up2 ? 'kcu' : 'kcd' })); }
      var ey = Y2(selR.ec); s2.appendChild(svgEl('line', { x1: 0, x2: W2 - PR, y1: ey, y2: ey, 'class': 'kentry' })); s2.appendChild(svgText({ x: 8, y: ey - 5, 'class': 'kax gold' }, 'ENTRY ' + px(selR.ec)));
      function mark(x, y, buy) {
        var below = buy; if (below && y + 42 > H2) below = false; if (!below && y - 42 < 0) below = true; var dir = below ? 1 : -1, c = buy ? 'kmb' : 'kms';
        s2.appendChild(svgEl('circle', { cx: x, cy: y, r: 10, 'class': c + ' kmh' }));
        s2.appendChild(svgEl('path', { d: 'M' + x + ' ' + (y + dir * 8) + 'l-6 ' + (dir * 9) + 'h12z', 'class': c }));
        s2.appendChild(svgEl('rect', { x: x - 10, y: below ? y + 16 : y - 35, width: 20, height: 19, rx: 5, 'class': c }));
        s2.appendChild(svgText({ x: x, y: (below ? y + 16 : y - 35) + 14, 'text-anchor': 'middle', 'class': 'kbt kmt' }, buy ? 'B' : 'S'));
        s2.appendChild(svgEl('circle', { cx: x, cy: y, r: 4, 'class': 'kmd ' + c + 's' }));
      }
      if (ei !== null && ei >= 0) mark(Math.max(12, X2(ei)), Y2(selR.ec), true);
      if (xi !== null && xi >= 0) mark(X2(xi), Y2(selR.xc), false);
      var ly = Y2(cl[n2 - 1]); s2.appendChild(svgEl('rect', { x: W2 - PR + 2, y: ly - 9, width: PR - 4, height: 18, rx: 3, 'class': 'klast' })); s2.appendChild(svgText({ x: W2 - PR + 8, y: ly + 4, 'class': 'kbt' }, px(cl[n2 - 1])));
      cbox.appendChild(s2);
    }
    function expoSvg(xbox) {
      xbox.textContent = ''; var W3 = xbox.clientWidth, H3 = xbox.clientHeight; if (W3 < 60 || H3 < 40) return;
      var sv3 = svgEl('svg', { width: W3, height: H3, viewBox: '0 0 ' + W3 + ' ' + H3, role: 'img', 'aria-label': 'Open positions by days held and return' });
      var mxg = Math.max.apply(null, [12].concat(H.map(function (q) { return Math.abs(q.g) * 1.12; }))), mxd2 = Math.max.apply(null, [20].concat(H.map(function (q) { return q.d; })));
      var pL = 40, pR = 50, pT = 10, pB = 20, X3 = function (d) { return pL + d / mxd2 * (W3 - pL - pR); }, Y3 = function (v) { return pT + (mxg - v) / (2 * mxg) * (H3 - pT - pB); }, y0 = Y3(0);
      var df = svgEl('defs', {}); [['kxu', T.up, 0, 1], ['kxd', T.dn, 1, 0]].forEach(function (z) { var lg = svgEl('linearGradient', { id: z[0], x1: 0, x2: 0, y1: 0, y2: 1 }); lg.appendChild(svgEl('stop', { offset: 0, 'stop-color': ca(z[1], 1), 'stop-opacity': z[2] ? 0.2 : 0.03 })); lg.appendChild(svgEl('stop', { offset: 1, 'stop-color': ca(z[1], 1), 'stop-opacity': z[3] ? 0.2 : 0.03 })); df.appendChild(lg); }); sv3.appendChild(df);
      sv3.appendChild(svgEl('rect', { x: pL, y: pT, width: W3 - pL - pR, height: y0 - pT, fill: 'url(#kxu)' })); sv3.appendChild(svgEl('rect', { x: pL, y: y0, width: W3 - pL - pR, height: H3 - pB - y0, fill: 'url(#kxd)' }));
      var step = mxg <= 14 ? 5 : mxg <= 30 ? 10 : mxg <= 60 ? 20 : 50;
      for (var v = -Math.floor(mxg / step) * step; v <= mxg; v += step) { if (v) sv3.appendChild(svgEl('line', { x1: pL, x2: W3 - pR, y1: Y3(v), y2: Y3(v), 'class': 'kxg' })); sv3.appendChild(svgText({ x: pL - 6, y: Y3(v) + 4, 'text-anchor': 'end', 'class': 'kax ' + (v > 0 ? 'kxup' : v < 0 ? 'kxdn' : '') }, (v > 0 ? '+' : '') + v + '%')); }
      var dst = mxd2 <= 30 ? 5 : mxd2 <= 120 ? 20 : mxd2 <= 420 ? 60 : 120; for (var d0 = 0; d0 <= mxd2; d0 += dst) { sv3.appendChild(svgEl('line', { x1: X3(d0), x2: X3(d0), y1: pT, y2: H3 - pB, 'class': 'kxg' })); sv3.appendChild(svgText({ x: X3(d0), y: H3 - 5, 'text-anchor': 'middle', 'class': 'kax' }, d0 + 'd')); }
      for (var k3 = -5; k3 <= 5; k3++) if (k3) sv3.appendChild(svgEl('line', { x1: X3(0), y1: y0, x2: X3(mxd2), y2: Y3(k3 * mxg / 5), 'class': k3 > 0 ? 'kfan u' : 'kfan' }));
      sv3.appendChild(svgEl('line', { x1: pL, y1: y0, x2: W3 - pR, y2: y0, 'class': 'kxz' }));
      
      var vOf = function (q) { var r = q.r || {}; if (WM) return r.sh * (r.fx || 1) * r.c; var pp = (window.PLPOS || []).filter(function (p) { return p.r.t === q.t; })[0]; return pp && num(pp.sh) ? pp.sh * (num(r.c) ? r.c : pp.last || 0) : 0; };
      var VV = H.map(vOf), vt = VV.reduce(function (a, b) { return a + (b > 0 ? b : 0); }, 0), vm = Math.max.apply(null, [0].concat(VV)), rMax = Math.max(6, Math.min(12, H3 / 18));
      var DOTS = H.map(function (q, i) { return { q: q, x: X3(q.d), y: Y3(q.g), w: vt > 0 && VV[i] > 0 ? VV[i] / vt : null, rr: vt > 0 && VV[i] > 0 ? Math.max(3, Math.min(rMax, rMax * Math.sqrt(VV[i] / vt / 0.4))) : 4.5 }; }).sort(function (a, b) { return b.rr - a.rr; });
      DOTS.forEach(function (z) {
        var q = z.q, on = q.t === DESK.sel, c = svgEl('circle', { cx: z.x, cy: z.y, r: z.rr, 'class': (q.g >= 0 ? 'kpu' : 'kpd') + ' kpick', 'fill-opacity': 0.8 }); c.addEventListener('click', function () { deskSelect(q.t); });
        var tt = svgEl('title', {}); tt.textContent = q.t + ' · ' + sgn(q.g, 1) + (z.w !== null ? ' · ' + (z.w * 100).toFixed(1) + '% of account' : ''); c.appendChild(tt);
        if (on) sv3.appendChild(svgEl('circle', { cx: z.x, cy: z.y, r: z.rr + 4, 'class': 'kring' }));
        sv3.appendChild(c);
      });
      
      var boxes = [], hitDot = function (b) { return DOTS.some(function (z) { var nx = Math.max(b.x, Math.min(z.x, b.x + b.w)), ny = Math.max(b.y, Math.min(z.y, b.y + b.h)), dx = z.x - nx, dy = z.y - ny; return dx * dx + dy * dy < (z.rr + 2) * (z.rr + 2); }); };
      var hitBox = function (b) { return boxes.some(function (o) { return b.x < o.x + o.w + 2 && o.x < b.x + b.w + 2 && b.y < o.y + o.h + 1 && o.y < b.y + b.h + 1; }); };
      DOTS.slice().sort(function (a, b) { return (b.q.t === DESK.sel) - (a.q.t === DESK.sel) || b.rr - a.rr; }).forEach(function (z) {
        var on = z.q.t === DESK.sel, w = z.q.t.length * 6.4 + 2, h = 12, best = null, alt = null, bestBad = 1e9;
        for (var ring = 0; ring < 5 && !best; ring++) {
          var g = z.rr + 3 + ring * 9, C = [[g, -h / 2], [-g - w, -h / 2], [-w / 2, -g - h], [-w / 2, g], [g * 0.75, -g * 0.75 - h], [g * 0.75, g * 0.75], [-g * 0.75 - w, -g * 0.75 - h], [-g * 0.75 - w, g * 0.75]];
          for (var ci = 0; ci < C.length; ci++) {
            var b = { x: z.x + C[ci][0], y: z.y + C[ci][1], w: w, h: h }, out = b.x < pL + 1 || b.x + b.w > W3 - 2 || b.y < 0 || b.y + b.h > H3 - pB;
            var bad = (out ? 100 : 0) + (hitDot(b) ? 10 : 0) + (hitBox(b) ? 10 : 0) + ring;
            if (bad === ring) { best = b; break; } if (bad < bestBad) { bestBad = bad; alt = b; }
          }
        }
        if (!best) best = alt || { x: z.x + z.rr + 3, y: z.y - 6, w: w, h: h };
        boxes.push(best);
        var lx = best.x + best.w / 2, ly = best.y + best.h / 2, far = Math.hypot(lx - z.x, ly - z.y) > z.rr + 16;
        if (far) { var a = Math.atan2(ly - z.y, lx - z.x); sv3.appendChild(svgEl('line', { x1: z.x + Math.cos(a) * (z.rr + 1), y1: z.y + Math.sin(a) * (z.rr + 1), x2: Math.max(best.x, Math.min(z.x, best.x + best.w)), y2: Math.max(best.y, Math.min(z.y, best.y + best.h)), 'class': 'kxlk' })); }
        sv3.appendChild(svgText({ x: best.x + 1, y: best.y + 9.5, 'class': 'kax kxl' + (on ? ' gold' : '') }, z.q.t));
      });
      sv3.appendChild(svgText({ x: W3 - 4, y: H3 - 5, 'text-anchor': 'end', 'class': 'kax' }, 'held'));
      xbox.appendChild(sv3);
    }
    function liveNow(selR) { var L = chartMode(selR.t) === 'L' ? idOf(selR.t) : null; if (!L) return null; var rq = RT.on && RT.q[selR.t], last = rq && L.k === L.now ? rq.px : L.b.length ? L.b[L.b.length - 1].c : selR.c, ref = num(L.ref) ? L.ref : selR.pc, pc = num(L.r.pc) ? L.r.pc : ref; return { L: L, last: last, ref: ref, chg: ref ? (last / ref - 1) * 100 : null, pnl: selR.sh && pc ? selR.sh * (selR.fx || 1) * (last - pc) : null, day: pc ? (last / pc - 1) * 100 : null }; }
    function stockInfo(info, selR, x, cl) { info.textContent = ''; var N = liveNow(selR); if (N) { info.appendChild(dk('span', '', 'last ' + px(N.last))); info.appendChild(dk('b', N.chg >= 0 ? 'up' : 'dn', sgn(N.chg, 2))); info.appendChild(dk('span', 'mu', 'vs ' + N.L.refLabel.toLowerCase() + ' ' + px(N.ref))); if (N.pnl !== null) { info.appendChild(dk('span', 'mu', 'today')); info.appendChild(dk('b', N.pnl >= 0 ? 'up' : 'dn', dmoney(N.pnl))); } return; } var gg = gainOf(selR), dh = daysF(selR.d, selR.xd || LAST); info.appendChild(dk('span', '', 'last ' + px(cl[cl.length - 1]))); info.appendChild(dk('b', gg >= 0 ? 'up' : 'dn', sgn(gg, 2))); if (dh !== null) info.appendChild(dk('span', 'mu', dh + 'd held')); if (selR.sh) info.appendChild(dk('span', 'mu', selR.sh.toLocaleString('en-US') + ' sh')); if (num(x.tp)) info.appendChild(dk('span', 'mu', 'target ' + px(x.tp))); if (num(x.fv)) info.appendChild(dk('span', 'mu', 'fair value ' + px(x.fv))); }

    
    var hd = dk('header', 'khead'), brand = dk('div', 'kbrand');
    var logo = svgEl('svg', { viewBox: '0 0 48 48', 'class': 'klogo', 'aria-hidden': 'true' }), ld = svgEl('defs', {}), lgr = svgEl('linearGradient', { id: 'kemg', x1: 0, y1: 1, x2: 1, y2: 0 });
    [[0, T.vi], [0.55, T.cy], [1, T.up]].forEach(function (z) { lgr.appendChild(svgEl('stop', { offset: z[0], 'stop-color': ca(z[1], 1) })); }); ld.appendChild(lgr); logo.appendChild(ld);
    logo.appendChild(svgEl('rect', { x: 2, y: 2, width: 44, height: 44, rx: 11, fill: 'url(#kemg)' }));
    var nmI = (+get('srd-desk-name', '0') || 0) % DNAMES.length, NM = DNAMES[nmI];
    logo.appendChild(svgText({ x: 23, y: 36, 'text-anchor': 'middle', 'class': 'klet' }, NM[0].charAt(0)));
    logo.appendChild(svgEl('circle', { cx: 37.5, cy: 10.5, r: 3.2, fill: '#fff' }));
    brand.appendChild(logo);
    var bt = dk('div'); bt.style.minWidth = '0'; var h1 = dk('button', 'ktitle'); h1.type = 'button'; h1.title = 'Next name'; h1.appendChild(dk('span', '', NM[0])); h1.appendChild(dk('b', '', NM[1])); h1.addEventListener('click', function () { put('srd-desk-name', String((nmI + 1) % DNAMES.length)); renderDesk(); });
    bt.appendChild(dk('div', 'kover', WM ? '● LIVE · ' + wlName().toUpperCase() + (WM.hold.some(function (r) { return r.fx !== 1; }) ? ' · US + HK EQUITIES' : ' · US EQUITIES') : '● LIVE · US EQUITIES · S&P 500 UNIVERSE')); bt.appendChild(h1);
    bt.appendChild(dk('div', 'ksub', WM ? WM.hold.length + ' positions · updated ' + dm(WL.asof) : (SNAP.scanned || '–') + ' stocks tracked · updated ' + dm(SNAP.asof)));
    brand.appendChild(bt); hd.appendChild(brand);
    var st = dk('div', 'kstats');
    function stat(lbl, v, cls, sub) { var d = dk('div'); d.appendChild(dk('span', '', lbl)); d.appendChild(dk('b', cls || '', v)); if (sub) d.appendChild(dk('small', '', sub)); st.appendChild(d); }
    var myDay = last && prev ? (last.v / prev.v - 1) * 100 : null, edge = myDay !== null && spyDay !== null ? myDay - spyDay : null;
    stat('TODAY', myDay !== null ? dmoney(last.v - prev.v) : '–', myDay !== null ? (myDay >= 0 ? 'up' : 'dn') : '', myDay !== null ? sgn(myDay) : '');
    stat('S&P 500 TODAY', sgn(spyDay), spyDay !== null ? (spyDay >= 0 ? 'up' : 'dn') : '', edge !== null ? 'you ' + (edge >= 0 ? 'ahead ' : 'behind ') + sgn(edge) : '');
    stat(WM ? 'IN PROFIT' : 'WIN RATE', winR !== null ? winR.toFixed(1) + '%' : '–', 'gold', closed.length ? wins + ' / ' + closed.length : '');
    stat('HOLDING', String(REC.hold.length), 'cy', newToday.length + ' new today');
    hd.appendChild(st);
    var ck = dk('div', 'kclock'), ckT = dk('b', '', '--:--:--'), ckS = dk('span', '', ''), mk = dk('span', 'kmkt', '');
    ck.appendChild(ckT); ck.appendChild(ckS); ck.appendChild(mk); hd.appendChild(ck); wrapEl.appendChild(hd);
    function tick() {
      var n = new Date(), f = function (tz, o) { return new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: tz }, o)).format(n); };
      ckT.textContent = f('America/New_York', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' NY';
      ckS.textContent = 'LON ' + f('Europe/London', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' · HK ' + f('Asia/Hong_Kong', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' · ' + f('America/New_York', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase();
      var wd = f('America/New_York', { weekday: 'short' }), hm = f('America/New_York', { hour: '2-digit', minute: '2-digit', hour12: false }).split(':'), mins = +hm[0] * 60 + +hm[1];
      var open = wd !== 'Sat' && wd !== 'Sun' && mins >= 570 && mins < 960, pre = wd !== 'Sat' && wd !== 'Sun' && mins >= 240 && mins < 570;
      mk.textContent = open ? '● MARKET OPEN' : pre ? '● PRE-MARKET' : '● MARKET CLOSED'; mk.className = 'kmkt ' + (open ? 'up' : pre ? 'gold' : 'dn');
    }
    clearInterval(DESK.clock); tick(); DESK.clock = setInterval(function () { if ($('p-desk').hidden) { clearInterval(DESK.clock); return; } tick(); }, 1000);
    clearInterval(DESK.auto); DESK.auto = setInterval(function () { if ($('p-desk').hidden) { clearInterval(DESK.auto); return; } if (!document.hidden && get('srd-desk-auto', '0') === '1') deskStep(1); }, 7000);

    
    var feed = [];
    newToday.forEach(function (r) { feed.push(['BUY ' + r.t + ' @ ' + px(r.ec), 'up']); });
    H.forEach(function (q) { feed.push(['HOLD ' + q.t + ' ' + sgn(q.g, 1), q.g >= 0 ? 'up' : 'dn']); });
    REC.sold.slice(0, 8).forEach(function (r) { var g0 = gainOf(r); feed.push(['SOLD ' + r.t + ' ' + sgn(g0, 1), g0 >= 0 ? 'up' : 'dn']); });
    (WM ? [] : SNAP.sec || []).forEach(function (s) { feed.push([s.s + ' ' + (s.st || '').toUpperCase() + ' ' + sgn(s.r20, 1), s.r20 >= 0 ? 'up' : 'dn']); });
    if (spyDay !== null) feed.push(['S&P 500 ' + sgn(spyDay), spyDay >= 0 ? 'up' : 'dn']);
    
    var NL = get('srd-news-lang', 'en'), NW = [];
    if (window.NEWS && NEWS.t) H.forEach(function (q) { var n = NEWS.t[q.t]; ((n && n[NL]) || []).slice(0, 2).forEach(function (it) { NW.push({ t: q.t, h: it[0], s: it[1], u: it[2], ts: it[3] }); }); });
    NW.sort(function (a, b) { return b.ts - a.ts; }); NW = NW.slice(0, 24);
    var ago = function (ts) { var m = Math.max(1, Math.round((Date.now() - ts) / 60000)); return m < 60 ? m + 'm' : m < 2880 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd'; };
    var mix = [], fi = 0; NW.forEach(function (n, i) { mix.push({ n: n }); if (i % 2 && fi < feed.length) mix.push({ f: feed[fi++] }); }); while (fi < feed.length) mix.push({ f: feed[fi++] });
    var tape = dk('div', 'ktape'), tr = dk('div', 'ktrack'), inner = dk('div', 'kinner'), chars = 0;
    for (var rep = 0; rep < 2; rep++) mix.forEach(function (m) {
      if (m.f) { inner.appendChild(dk('span', m.f[1], m.f[0])); if (!rep) chars += m.f[0].length; }
      else { var a = document.createElement('a'); a.className = 'knews'; a.href = m.n.u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.appendChild(dk('b', '', m.n.t)); a.appendChild(document.createTextNode(m.n.h)); a.appendChild(dk('time', Date.now() - m.n.ts < 3600e3 ? 'new' : '', ago(m.n.ts))); if (m.n.s) a.appendChild(dk('strong', '', m.n.s)); inner.appendChild(a); if (!rep) chars += m.n.h.length + m.n.t.length + 14; }
      inner.appendChild(dk('i', '', '·'));
    });
    var dur = Math.max(40, Math.round(chars * 0.16)); inner.style.animationDuration = dur + 's'; inner.style.animationDelay = (-(Date.now() / 1000 % dur)) + 's';
    tr.addEventListener('mouseenter', function () { inner.style.animationPlayState = 'paused'; }); tr.addEventListener('mouseleave', function () { inner.style.animationPlayState = ''; });
    tr.appendChild(inner); tape.appendChild(dk('span', 'klive', '● LIVE FEED')); if (NW.length || (window.NEWS && NEWS.at)) { var lb2 = dk('button', 'knl', NL === 'zh' ? '中文' : 'EN'); lb2.type = 'button'; lb2.title = 'Headline language'; lb2.addEventListener('click', function () { put('srd-news-lang', NL === 'zh' ? 'en' : 'zh'); renderDesk(); }); tape.appendChild(lb2); } tape.appendChild(tr);
    if (window.WL) { var pf0 = dk('div', 'kth kpf'); pf0.setAttribute('role', 'group'); pf0.setAttribute('aria-label', 'Profile'); [['core-satellite', 'CORE-SATELLITE']].concat((window.WLS || []).slice(0, WLIDS.length).map(function (w, i) { return [WLIDS[i], (w.name || 'List ' + (i + 1)).toUpperCase()]; })).forEach(function (z) { var b = dk('button', '', z[1]); b.type = 'button'; b.setAttribute('aria-pressed', (dProf() === 'watchlist' ? AL.prof : 'core-satellite') === z[0]); b.addEventListener('click', function () { deskUnzoom(true); AL.prof = z[0]; alSave(); renderDesk(); }); pf0.appendChild(b); }); if (DESK.rtb) { var rg = dk('div', 'kth krtg'); rg.appendChild(DESK.rtb); tape.appendChild(rg); } tape.appendChild(pf0); }
    var th0 = dk('div', 'kth'); th0.setAttribute('role', 'group'); th0.setAttribute('aria-label', 'Desk theme');
    DTHEMES.forEach(function (t) { var b = dk('button'); b.type = 'button'; var dot = dk('i'); dot.style.background = ca(t.vi, 1); b.appendChild(dot); b.appendChild(document.createTextNode(t.name)); b.setAttribute('aria-pressed', t === T); b.addEventListener('click', function () { put('srd-desk-theme', t.id); renderDesk(); }); th0.appendChild(b); });
    var fs = dk('button', 'kfsb', fsOn ? 'EXIT' : 'FULL SCREEN'); fs.type = 'button';
    fs.addEventListener('click', function () { try { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen(); } catch (e) {} });
    var cu = dk('button', 'kcur', dCur().c + ' ⇄'); cu.type = 'button'; cu.setAttribute('aria-label', 'Currency: ' + dCur().c + '. Switch to ' + (dCur().c === 'USD' ? 'HKD' : 'USD')); cu.title = 'USD / HKD'; cu.addEventListener('click', function () { put('srd-desk-cur', dCur().c === 'USD' ? 'HKD' : 'USD'); renderDesk(); });
    th0.insertBefore(cu, th0.firstChild); th0.appendChild(fs); if (window.LIVE) {
      var rb = dk('button', 'krtb', 'REALTIME'); rb.type = 'button'; rb.setAttribute('aria-pressed', RT.on); rb.title = 'Real-time quotes from the quote gateway on this computer';
      rb.addEventListener('click', function () {
        if (RT.on) { rtStop(); put('srd-rt-on', '0'); renderDesk(); return; }
        if (get('srd-rt-key', '')) { put('srd-rt-on', '1'); rtStart(); renderDesk(); return; }
        var inp = document.createElement('input'); inp.type = 'password'; inp.className = 'krtk'; inp.placeholder = 'Gateway key, then Enter'; inp.setAttribute('aria-label', 'Gateway WebSocket key'); inp.autocomplete = 'off';
        inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter' && inp.value) { put('srd-rt-key', inp.value); put('srd-rt-on', '1'); rtStart(); renderDesk(); } if (e.key === 'Escape') renderDesk(); });
        rb.replaceWith(inp); inp.focus();
      });
      rb.addEventListener('contextmenu', function (e) { e.preventDefault(); rtStop(); put('srd-rt-key', ''); put('srd-rt-on', '0'); renderDesk(); });
      DESK.rtb = rb;
    } else DESK.rtb = null;
    var mb = dk('button', 'kmenub', 'MENU'); mb.type = 'button'; mb.setAttribute('aria-pressed', document.body.classList.contains('kmenu')); mb.addEventListener('click', function () { mb.setAttribute('aria-pressed', document.body.classList.toggle('kmenu')); }); th0.appendChild(mb); tape.appendChild(th0); wrapEl.appendChild(tape);

    var g = dk('div', 'kgrid' + (WM ? ' wl' : '')); wrapEl.appendChild(g);
    var later = [];

    
    var w = kp('ACCOUNT', RT.on ? rtLabel() : 'LIVE' + (updAt() ? ' · ' + updAt().split(' · ')[0] : ''), 'ka'); w._t.className = 'kpt box kstat' + (RT.on ? (RT.state === 'live' ? ' rt' : ' rtw') : ''); if (RT.on && RT.bad && RT.bad.length) w._t.title = 'No real-time quote right for ' + RT.bad.join(', ') + (RT.msg ? ' (' + RT.msg + ')' : '') + '; these use the 5-minute prices';
    var big = dk('div', 'kbig ' + (last && last.v >= CAP0 ? 'up' : 'dn') + (dCur().k !== 1 ? ' long' : ''));
    if (last) { var cc = cents(last.v); big.appendChild(document.createTextNode(cc.a)); big.appendChild(dk('small', '', cc.b)); } else big.textContent = 'loading…';
    w.appendChild(big);
    var m3 = dk('div', 'km3');
    function m(l, v, c) { var d = dk('div'); d.appendChild(dk('span', '', l)); d.appendChild(dk('b', c || '', v)); m3.appendChild(d); }
    if (WM) { m('COST', usd0(WM.cost)); m('TOTAL GAIN', (WM.val >= WM.cost ? '+' : '-') + usd0(Math.abs(WM.val - WM.cost)), WM.val >= WM.cost ? 'up' : 'dn'); m('RETURN', sgn(avgOpen, 1), avgOpen >= 0 ? 'up' : 'dn'); } else { m('TRADES', PLL ? String(PLL.length) : '–'); m('WIN RATE', winR !== null ? winR.toFixed(1) + '%' : '–'); m('OPEN AVG', sgn(avgOpen, 1), avgOpen >= 0 ? 'up' : 'dn'); }
    w.appendChild(m3);
    function sinceBase(pref) { var b = null; for (var i = 0; ser && i < ser.length; i++) { if (ser[i].d < pref) b = ser[i]; else break; } return b; }
    var m4 = dk('div', 'km3 km4');
    [['TODAY', last && ser.length > 1 ? ser[ser.length - 2] : null], ['THIS MONTH', last ? sinceBase(last.d.slice(0, 7) + '-01') : null], ['THIS YEAR', last ? sinceBase(last.d.slice(0, 4) + '-01-01') : null]].forEach(function (z) { var d = dk('div'), b0 = z[1], dv = b0 ? last.v - b0.v : null; d.appendChild(dk('span', '', z[0])); var bb = dk('b', dv === null ? '' : dv >= 0 ? 'up' : 'dn', dv === null ? '–' : dmoney(dv)); if (dv !== null) bb.appendChild(dk('small', '', ' ' + sgn((last.v / b0.v - 1) * 100, 1))); d.appendChild(bb); m4.appendChild(d); });
    w.appendChild(m4);
    var use = WM ? 100 : Math.min(100, REC.hold.length * 10), ub = dk('div', 'kuse'); ub.appendChild(dk('span', '', 'CAPITAL IN USE ' + use + '%')); ub.appendChild(dk('span', '', REC.hold.length + ' POSITIONS'));
    var bar = dk('div', 'kbar'), fill = dk('i'); fill.style.width = use + '%'; bar.appendChild(fill); w.appendChild(ub); w.appendChild(bar);
    g.appendChild(w); zoomable(w, 'account');

    
    var ER = eqRange(), eq = kp('EQUITY CURVE vs S&P 500', ER + ' · — account  — S&P 500', 'ke');
    if (ser && ser.length > 2) {
      var c0 = eqCut(ER, last.d), S1 = ser.filter(function (x) { return x.d >= c0; }); if (S1.length < 2) S1 = ser.slice(-2);
      var a0 = S1[0].v, s0 = spyF(S1[0].d), A = S1.map(function (x) { return (x.v / a0 - 1) * 100; }), B = S1.map(function (x) { var s9 = spyF(x.d); return s9 && s0 ? (s9 / s0 - 1) * 100 : 0; });
      var row = dk('div', 'keqw'), ebox = dk('div', 'kbox'); row.appendChild(ebox);
      var side = dk('div', 'kside'), pk = 0, dd = 0; S1.forEach(function (x) { pk = Math.max(pk, x.v); dd = Math.min(dd, x.v / pk - 1); });
      [['ACCOUNT ' + ER, sgn(A[A.length - 1], 1), A[A.length - 1] >= 0 ? 'up' : 'dn'], ['S&P 500 ' + ER, sgn(B[B.length - 1], 1), 'vi'], ['AHEAD', sgn(A[A.length - 1] - B[B.length - 1], 1), 'gold'], ['MAX DD', sgn(dd * 100, 1), 'dn']].forEach(function (z) { var d = dk('div'); d.appendChild(dk('span', '', z[0])); d.appendChild(dk('b', z[2], z[1])); side.appendChild(d); });
      row.appendChild(side); eq.appendChild(row);
      later.push(function () {
        var W = ebox.clientWidth, Hh = ebox.clientHeight, P = 6; if (W < 20 || Hh < 20) return;
        var lo = Math.min.apply(null, A.concat(B, [0])), hi = Math.max.apply(null, A.concat(B, [0]));
        var X = function (i) { return P + i * (W - 2 * P) / (S1.length - 1); }, Y = function (v) { return P + (hi - v) * (Hh - 2 * P) / ((hi - lo) || 1); };
        var sv = svgEl('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': 'Account ' + sgn(A[A.length - 1], 1) + ', S&P 500 ' + sgn(B[B.length - 1], 1) + ' over ' + ER });
        var df = svgEl('defs', {}), lg = svgEl('linearGradient', { id: 'keqg', x1: 0, x2: 0, y1: 0, y2: 1 }); lg.appendChild(svgEl('stop', { offset: '0', 'stop-color': ca(T.up, 1), 'stop-opacity': '.35' })); lg.appendChild(svgEl('stop', { offset: '1', 'stop-color': ca(T.up, 1), 'stop-opacity': '0' })); df.appendChild(lg); sv.appendChild(df);
        [0.25, 0.5, 0.75].forEach(function (f) { sv.appendChild(svgEl('line', { x1: 0, x2: W, y1: Hh * f, y2: Hh * f, 'class': 'kgl' })); });
        sv.appendChild(svgEl('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), 'class': 'kzero' }));
        var pa = A.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join(''), pb = B.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
        sv.appendChild(svgEl('path', { d: pa + 'L' + X(A.length - 1) + ' ' + Hh + 'L' + X(0) + ' ' + Hh + 'Z', fill: 'url(#keqg)' }));
        sv.appendChild(svgEl('path', { d: pb, 'class': 'kspy' })); sv.appendChild(svgEl('path', { d: pa, 'class': 'kacc' }));
        sv.appendChild(svgEl('circle', { cx: X(A.length - 1), cy: Y(A[A.length - 1]), r: 3.5, 'class': 'kdot' }));
        ebox.appendChild(sv);
      });
    } else eq.appendChild(dk('p', 'kmuted', 'loading…'));
    g.appendChild(eq); zoomable(eq, 'equity');

    
    var cnt = {}; (SNAP.sec || []).forEach(function (s) { cnt[s.st] = (cnt[s.st] || 0) + 1; });
    
    function newsOf(per, only) { var out = []; if (window.NEWS && NEWS.t) H.forEach(function (q) { if (only && q.t !== only) return; var n = NEWS.t[q.t]; ((n && n[NL]) || []).slice(0, per).forEach(function (it) { out.push({ t: q.t, h: it[0], s: it[1], u: it[2], ts: it[3] }); }); }); return out.sort(function (a, b) { return b.ts - a.ts; }); }
    function newsRows(box, list) {
      box.textContent = ''; if (!list.length) { box.appendChild(dk('p', 'kmuted', 'No headlines in the last three days')); return; }
      list.forEach(function (n) { var a = document.createElement('a'), fresh = Date.now() - n.ts < 3600e3; a.className = 'knr'; a.href = n.u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.appendChild(dk('b', '', n.t)); var m = dk('div', 'knm'); m.appendChild(dk('time', fresh ? 'new' : '', ago(n.ts) + ' ago')); if (n.s) m.appendChild(dk('strong', '', n.s)); a.appendChild(dk('span', '', n.h)); a.appendChild(m); box.appendChild(a); });
    }
    function langBtn(host) { var b = dk('button', 'knl', NL === 'zh' ? '中文' : 'EN'); b.type = 'button'; b.title = 'Headline language'; b.addEventListener('click', function (e) { e.stopPropagation(); put('srd-news-lang', NL === 'zh' ? 'en' : 'zh'); NL = get('srd-news-lang', 'en'); if (DESK.zoom) { DESK.stale = 1; if (DESK.ui && DESK.ui.newsZ) DESK.ui.newsZ(); } else renderDesk(); }); host.appendChild(b); return b; }
    if (WM) {
      var nb = kp('NEWS', '', 'kh knb'); nb._t.textContent = ''; langBtn(nb._t);
      var nl = dk('div', 'knlist'); nb.appendChild(nl); newsRows(nl, newsOf(2)); g.appendChild(nb); zoomable(nb, 'heat');
      ui.views.wlnews = function (body, Z) {
        var v = dk('div', 'kzv'), top = dk('div', 'kzrow'), fl = dk('div', 'kchips'), list = dk('div', 'knlist big'), only = ''; body.appendChild(v); top.appendChild(fl); v.appendChild(top); v.appendChild(list);
        var lh = dk('div', 'kctl'); top.appendChild(lh);
        function draw() {
          fl.textContent = ''; lh.textContent = ''; langBtn(lh);
          [''].concat(H.map(function (q) { return q.t; })).forEach(function (t) { var b = dk('button', '', t || 'ALL'); b.type = 'button'; b.setAttribute('aria-pressed', only === t); b.addEventListener('click', function () { only = t; draw(); }); fl.appendChild(b); });
          newsRows(list, newsOf(3, only)); Z.title.textContent = 'NEWS' + (only ? ' · ' + only : '') + ' · ' + (NL === 'zh' ? 'CHINESE' : 'ENGLISH');
        }
        ui.newsZ = draw; draw();
      };
    }
    else {
    var ht = kp(WM ? 'DAILY MOVES · 30D' : 'SECTOR HEAT · 30D', 'STRONG ■ ■ WEAK', 'kh'), L = (SNAP.hist && SNAP.hist.lines) || {}, codes = (SNAP.sec || []).map(function (s) { return s.s; });
    ht._t.textContent = ''; var lg1 = dk('span', 'up', WM ? '■ up' : '■ strong'), lg3 = dk('span', 'dn', WM ? '■ down' : '■ weak'); ht._t.appendChild(lg1); ht._t.appendChild(document.createTextNode('  ')); ht._t.appendChild(lg3);
    var hg = dk('div', 'kheat');
    if (WM) H.forEach(function (q) {
      var a0 = WM.cl[q.t].slice(-31), cells = dk('div', 'khc'); hg.appendChild(dk('span', 'khl', q.t));
      for (var i = 1; i < a0.length; i++) { var c1 = dk('i'); if (a0[i] === null || a0[i - 1] === null) c1.className = 'na'; else { var mv0 = (a0[i] / a0[i - 1] - 1) * 100; c1.style.background = ca(mv0 >= 0 ? T.up : T.dn, (0.12 + 0.88 * Math.min(1, Math.abs(mv0) / 4)).toFixed(2)); } cells.appendChild(c1); }
      hg.appendChild(cells);
    });
    else codes.forEach(function (c) {
      var line = (L[c] || []).slice(-30); hg.appendChild(dk('span', 'khl', c));
      var cells = dk('div', 'khc');
      line.forEach(function (v) { var i = dk('i'); if (v === null || v === undefined) i.className = 'na'; else { var a = Math.min(1, Math.abs(v - 500) / 260); i.style.background = ca(v >= 500 ? T.up : T.dn, (0.14 + 0.86 * a).toFixed(2)); } cells.appendChild(i); });
      hg.appendChild(cells);
    });
    ht.appendChild(hg); var hax = dk('div', 'khax'); hax.appendChild(dk('span', '', '◂ 30 DAYS AGO')); hax.appendChild(dk('span', 'on', 'TODAY ▸')); ht.appendChild(hax); g.appendChild(ht); zoomable(ht, 'heat');
    }

    
    var ahead = H.filter(function (q) { return q.rel >= 0; }).length;
    var core = kp('CAPITAL ALLOCATION', WM ? H.length + ' STOCKS · NO CORE' : 'CORE ' + AL.core + '% · SATELLITE ' + (100 - AL.core) + '%', 'kc'); core._t.className = 'kpt gold';
    var cv = dk('canvas', 'kcv'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'S&P 500 core with holdings as satellites: ' + H.map(function (q) { return q.t + ' ' + sgn(q.g, 1); }).join(', ')); core.appendChild(cv);
    var ov = dk('div', 'kov'), ovA = dk('b', '', ''), ovB = dk('span', '', ''); ov.appendChild(ovA); ov.appendChild(ovB); core.appendChild(ov);
    ui.sel.push({ f: ov1 }); function ov1() { var r = ALL.filter(function (q) { return q.t === DESK.sel; })[0]; if (!r) { ovA.textContent = 'NO OPEN POSITIONS'; ovB.textContent = ''; return; } var g0 = gainOf(r), sp = spOf(r); ovA.textContent = r.t + ' · ' + sgn(g0, 1) + (r.xd ? ' · SOLD' : ''); ovB.textContent = sp === null ? '' : 'S&P 500 ' + sgn(sp, 1) + ' same days · ' + (g0 - sp >= 0 ? 'ahead ' : 'behind ') + sgn(g0 - sp, 1); }
    g.appendChild(core); zoomable(core, 'orbit');

    
    var dayAvg = H.filter(function (q) { return q.day !== null; }), dAvg = dayAvg.length ? dayAvg.reduce(function (a, q) { return a + q.day; }, 0) / dayAvg.length : null;
    var mv = kp('TODAY · HOLDINGS', 'AVG ' + sgn(dAvg), 'km'); mv._t.className = 'kpt ' + (dAvg >= 0 ? 'up' : 'dn');
    var mvl = moverList(false);
    mv.appendChild(mvl); g.appendChild(mv); zoomable(mv, 'today');

    
    var rk = kp(WM ? 'WEIGHTS' : 'SECTOR RANKING', WM ? 'WEIGHT % · RETURN · GAIN' : 'SCORE · 1M RETURN', 'kr');
    var rl = dk('div', 'krank');
    if (WM) { var mxw = Math.max.apply(null, H.map(function (q) { return q.w; })); H.slice().sort(function (x, y) { return y.w - x.w; }).forEach(function (q) {
      var r = dk('div', 'krr'); r.appendChild(dk('b', '', q.t)); r.appendChild(dk('span', 'kn', q.r.nm));
      var br2 = dk('div', 'kbar2'), f2 = dk('i', q.g >= 0 ? 'u' : 'd'), gn = q.r.sh * q.r.fx * (q.r.c - q.r.ec); f2.style.width = Math.max(2, q.w / mxw * 100) + '%'; br2.appendChild(f2); r.appendChild(br2);
      r.appendChild(dk('span', 'kv2', q.w.toFixed(1))); r.appendChild(dk('span', 'kv2 ' + (q.g >= 0 ? 'up' : 'dn'), sgn(q.g, 1))); r.appendChild(dk('span', 'kv2 ' + (gn >= 0 ? 'up' : 'dn'), dmoney(gn))); rl.appendChild(r);
    }); }
    (WM ? [] : SNAP.sec || []).slice().sort(function (x, y) { return y.sc - x.sc; }).forEach(function (s) {
      var r = dk('div', 'krr'); r.appendChild(dk('b', '', s.s)); r.appendChild(dk('span', 'kn', secName(s.s)));
      var br2 = dk('div', 'kbar2'), f2 = dk('i', 'gold'); f2.style.width = Math.max(2, Math.min(100, s.sc * 100)) + '%'; br2.appendChild(f2); r.appendChild(br2);
      r.appendChild(dk('span', 'kv2', num(s.sc) ? s.sc.toFixed(2) : '–')); r.appendChild(dk('span', 'kv2 ' + (s.r20 >= 0 ? 'up' : 'dn'), sgn(s.r20, 1)));
      r.appendChild(dk('span', 'kst ' + ({ Leading: 'gold', Improving: 'up', Weakening: 'vi', Lagging: 'dn' }[s.st] || ''), (s.st || '–').toUpperCase())); rl.appendChild(r);
    });
    rk.appendChild(rl); g.appendChild(rk); zoomable(rk, 'rank');

    
    var ch = dk('section', 'kp kch'), chh = dk('header', 'kph'), chT = dk('h3', '', ''), ctl = dk('div', 'kctl');
    var cm1 = dk('span', 'kcm'); ctl.appendChild(cm1); stepBtns(ctl); chh.appendChild(chT); chh.appendChild(ctl); ch.appendChild(chh); if (H.length <= 10) ch.appendChild(chipRow(false));
    var info = dk('div', 'kinfo'), cbox = dk('div', 'kbox'); ch.appendChild(info); ch.appendChild(cbox);
    function chart1() {
      var selR = ALL.filter(function (r) { return r.t === DESK.sel; })[0]; info.textContent = ''; cbox.textContent = '';
      if (!selR) { chT.textContent = 'CHART'; cm1.textContent = ''; return; }
      chT.textContent = selR.t + ' · ' + nameF(selR).toUpperCase() + (selR.xd ? ' · SOLD' : ''); modeBtns(cm1, selR.t);
      var x = WM ? { cl: closesOf(selR.t) } : sxGet(selR.t); if (!x || !x.cl || x.cl.length < 6) { cbox.appendChild(dk('p', 'kmuted', 'No chart stored')); return; }
      var cl = x.cl.slice(WM ? -Math.max(60, Math.min(250, (daysF(selR.d) || 0) + 15)) : -60); while (cl.length > 2 && cl[0] === null) cl.shift(); stockInfo(info, selR, x, cl); if (chartMode(selR.t) === 'L') liveSvg(cbox, selR, idOf(selR.t)); else stockSvg(cbox, selR, cl);
    }
    ui.sel.push({ f: chart1 });
    g.appendChild(ch); zoomable(ch, 'chart');

    
    if (!WM) {
    var bs = dk('div', 'kbs');
    function orderBox(kind, title, items) {
      var p = kp(title, String(items.length), 'kob ' + kind), l = dk('div', 'kol'); p._t.className = 'kpt ' + (kind === 'buy' ? 'up' : 'dn');
      items.forEach(function (it) { var known = ALL.some(function (r) { return r.t === it.t; }), b = dk(known ? 'button' : 'div', 'kor'); if (known) { b.type = 'button'; pressable(b, it.t); } b.appendChild(dk('b', '', it.t)); b.appendChild(dk('span', 'mu', it.a)); b.appendChild(dk('em', it.c, it.b)); l.appendChild(b); });
      if (!items.length) l.appendChild(dk('p', 'kmuted', 'No signal'));
      p.appendChild(l); bs.appendChild(p); zoomable(p, kind);
    }
    var BUYS = d5ok ? TOP.concat(LATE).filter(function (p) { return ageOf(p) === 5 && isHot(r5Of(p)); }) : TOP;
    
    var nyD = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date()), PR = window.PREP && PREP.date === nyD && PREP.date > (SNAP.asof || '') ? PREP : null;
    if (PR) orderBox('buy', 'PREPARE TO BUY', PR.buy.map(function (it) { return { t: it.t, a: it.a, b: it.b, c: 'gold' }; }));
    else orderBox('buy', 'BUY', BUYS.map(function (p) { return { t: p.t, a: p.sec, b: px(p.c), c: 'up' }; }));
    orderBox('sell', 'SELL', (PR ? PR.sell.map(function (it) { return { t: it.t, a: 'PREPARE', b: it.b, c: 'gold' }; }) : []).concat(REC.sold.filter(function (r) { return r.xd >= RECENT10; }).map(function (r) { var g0 = gainOf(r); return { t: r.t, a: dm(r.xd).slice(0, 5), b: sgn(g0, 1), c: g0 >= 0 ? 'up' : 'dn' }; })));
    g.appendChild(bs);
    }

    
    var ps = kp('POSITIONS', WM ? REC.hold.length + ' HOLDINGS' : REC.hold.length + ' HOLD ⇄ SOLD', 'kps');
    var pls = dk('div', 'kpos'), psort = get('srd-desk-psort2', ''), pctl = dk('div', 'kctl'), popts = WM ? [['w', 'WEIGHT'], ['r', 'RETURN']] : [['d', 'NEWEST'], ['r', 'RETURN']];
    if (!popts.some(function (o) { return o[0] === psort; })) psort = 'r';
    popts.forEach(function (o) { var b = dk('button', '', o[1]); b.type = 'button'; b.setAttribute('aria-pressed', psort === o[0]); b.addEventListener('click', function () { put('srd-desk-psort2', o[0]); renderDesk(); }); pctl.appendChild(b); });
    ps.querySelector('.kph').appendChild(pctl);
    var holdS = REC.hold.slice(); if (psort === 'r') holdS.sort(function (x, y) { return gainOf(y) - gainOf(x); }); else if (psort === 'w') holdS.sort(function (x, y) { return y.sh * y.fx * y.c - x.sh * x.fx * x.c; });
    holdS.concat(REC.sold.slice(0, Math.max(2, 11 - REC.hold.length))).slice(0, WM ? 16 : 12).forEach(function (r) {
      var sold = !!r.xd, gp = gainOf(r), dn = daysF(r.d, r.xd || LAST), b3 = dk('button', 'kcard ' + (sold ? (gp >= 0 ? 'win' : 'loss') : 'hold')); b3.type = 'button';
      b3.appendChild(dk('span', 'ktag ' + (sold ? (gp >= 0 ? 'up' : 'dn') : 'cy'), sold ? 'SOLD' : 'HOLD')); b3.appendChild(dk('b', '', r.t));
      b3.appendChild(dk('span', 'k2', (WM ? (r.sh * r.fx * r.c / WM.val * 100).toFixed(1) + '% · ' : '') + (sold ? dm(r.xd) : (dn === null ? '?' : dn) + 'd') + ' · ' + px(r.ec) + ' → ' + px(sold ? r.xc : r.c)));
      b3.appendChild(dk('em', gp >= 0 ? 'up' : 'dn', sgn(gp, 1)));
      pressable(b3, r.t); pls.appendChild(b3);
    });
    if (!pls.firstChild) pls.appendChild(dk('p', 'kmuted', 'No positions'));
    ps.appendChild(pls); g.appendChild(ps); zoomable(ps, 'pos');

    
    var ex = kp('EXPOSURE', 'AVG ' + sgn(avgOpen, 1), 'kx'); ex._t.className = 'kpt ' + (avgOpen >= 0 ? 'up' : 'dn');
    var xbox = dk('div', 'kbox'); ex.appendChild(xbox);
    function expo1() { expoSvg(xbox); }
    ui.sel.push({ f: expo1 });
    g.appendChild(ex); zoomable(ex, 'expo');

    function orbitOpt() { return WM ? { hub: 'PORTFOLIO', day: (WM.val / WM.cost - 1) * 100, sub: 'TODAY ' + sgn(myDay), core: false } : { hub: 'S&P 500', day: spyDay, core: true }; }
    function eqDraw(box, S1, nm) {
      box.textContent = ''; var W = box.clientWidth, Hh = box.clientHeight, pL = 8, pR = 64, pT = 10, pB = 22; if (W < 80 || Hh < 60 || S1.length < 2) return;
      var a0 = S1[0].v, s0 = spyF(S1[0].d), A = S1.map(function (x) { return (x.v / a0 - 1) * 100; }), B = S1.map(function (x) { var s9 = spyF(x.d); return s9 && s0 ? (s9 / s0 - 1) * 100 : 0; });
      var lo = Math.min.apply(null, A.concat(B, [0])), hi = Math.max.apply(null, A.concat(B, [0])), X = function (i) { return pL + i * (W - pL - pR) / (S1.length - 1); }, Y = function (v) { return pT + (hi - v) * (Hh - pT - pB) / ((hi - lo) || 1); };
      var sv = svgEl('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': (nm || 'Account') + ' ' + sgn(A[A.length - 1], 1) + ', S&P 500 ' + sgn(B[B.length - 1], 1) });
      var df = svgEl('defs', {}), lg = svgEl('linearGradient', { id: 'keqg2', x1: 0, x2: 0, y1: 0, y2: 1 }); lg.appendChild(svgEl('stop', { offset: '0', 'stop-color': ca(T.up, 1), 'stop-opacity': '.3' })); lg.appendChild(svgEl('stop', { offset: '1', 'stop-color': ca(T.up, 1), 'stop-opacity': '0' })); df.appendChild(lg); sv.appendChild(df);
      for (var k = 0; k <= 4; k++) { var vv = hi - k * (hi - lo) / 4; sv.appendChild(svgEl('line', { x1: pL, x2: W - pR, y1: Y(vv), y2: Y(vv), 'class': 'kxg' })); sv.appendChild(svgText({ x: W - pR + 8, y: Y(vv) + 4, 'class': 'kax' }, sgn(vv, 0))); }
      sv.appendChild(svgEl('line', { x1: pL, x2: W - pR, y1: Y(0), y2: Y(0), 'class': 'kxz' }));
      [0, Math.floor((S1.length - 1) / 2), S1.length - 1].forEach(function (i, j) { sv.appendChild(svgText({ x: X(i), y: Hh - 5, 'text-anchor': j === 0 ? 'start' : j === 1 ? 'middle' : 'end', 'class': 'kax' }, dm(S1[i].d))); });
      var pa = A.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join(''), pb = B.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
      sv.appendChild(svgEl('path', { d: pa + 'L' + X(A.length - 1) + ' ' + Y(lo) + 'L' + X(0) + ' ' + Y(lo) + 'Z', fill: 'url(#keqg2)' })); sv.appendChild(svgEl('path', { d: pb, 'class': 'kspy' })); sv.appendChild(svgEl('path', { d: pa, 'class': 'kacc' }));
      sv.appendChild(svgEl('circle', { cx: X(A.length - 1), cy: Y(A[A.length - 1]), r: 4, 'class': 'kdot' })); box.appendChild(sv);
    }
    if (WM) {
      
      function liveTable(pn) { var sc = pn.closest('.kzb'), y = sc ? sc.scrollTop : 0, sx = pn.querySelector('.tablewrap, .tw'), x = sx ? sx.scrollLeft : 0; pn.textContent = ''; renderWatchlist(pn); if (sc) sc.scrollTop = y; sx = pn.querySelector('.tablewrap, .tw'); if (sx) sx.scrollLeft = x; }
      ui.views.wltable = function (body) { var pn = dk('div', 'panel'); body.appendChild(pn); renderWatchlist(pn); ui.sel.push({ f: function () { liveTable(pn); }, z: true }); };
      ui.views.wlweights = function (body) {
        var v = dk('div', 'kzw'), pb = dk('div', 'kbox kpie'), pn = dk('div', 'panel'); v.appendChild(pb); v.appendChild(pn); body.appendChild(v); renderWatchlist(pn);
        ui.sel.push({ f: function () { liveTable(pn); pie(); }, z: true }); pie();
        function pie() {
        pb.textContent = ''; var W = pb.clientWidth, Hh = pb.clientHeight; if (W < 120 || Hh < 120) return;
        var L = (wlModel() || WM).hold.map(function (r) { return { t: r.t, v: r.sh * r.fx * r.c, g: (r.c / r.ec - 1) * 100 }; }).sort(function (a, b) { return b.v - a.v; }), tot = L.reduce(function (a, x) { return a + x.v; }, 0);
        var cx = W / 2, cy = Hh / 2, Ro = Math.max(40, Math.min(W / 2 - 62, Hh / 2 - 22)), Ri = Ro * 0.6, a = -Math.PI / 2;
        var sv = svgEl('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': 'Weights of ' + L.length + ' positions; largest ' + L[0].t + ' ' + (L[0].v / tot * 100).toFixed(1) + '%' });
        L.forEach(function (x, i) {
          var fr = x.v / tot, a1 = a + fr * 2 * Math.PI, big = fr > 0.5 ? 1 : 0, P = function (r, t) { return (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1); };
          var p = svgEl('path', { d: 'M' + P(Ro, a) + 'A' + Ro + ' ' + Ro + ' 0 ' + big + ' 1 ' + P(Ro, a1) + 'L' + P(Ri, a1) + 'A' + Ri + ' ' + Ri + ' 0 ' + big + ' 0 ' + P(Ri, a) + 'Z', 'class': 'kpsl ' + (x.g >= 0 ? 'kcu' : 'kcd'), 'fill-opacity': i % 2 ? 0.62 : 0.95 });
          var tt = svgEl('title', {}); tt.textContent = x.t + ' · ' + (fr * 100).toFixed(1) + '% of value · ' + sgn(x.g, 1); p.appendChild(tt); sv.appendChild(p);
          if (fr >= 0.035) { var m = (a + a1) / 2, lx = cx + (Ro + 10) * Math.cos(m), ly = cy + (Ro + 10) * Math.sin(m); sv.appendChild(svgText({ x: lx, y: ly + 4, 'text-anchor': Math.cos(m) > 0.25 ? 'start' : Math.cos(m) < -0.25 ? 'end' : 'middle', 'class': 'kpl' }, x.t + ' ' + (fr * 100).toFixed(0) + '%')); }
          a = a1;
        });
        sv.appendChild(svgText({ x: cx, y: cy - 2, 'text-anchor': 'middle', 'class': 'kpc' }, usd0(tot))); sv.appendChild(svgText({ x: cx, y: cy + 16, 'text-anchor': 'middle', 'class': 'kax' }, L.length + ' POSITIONS'));
        pb.appendChild(sv);
        }
      };
      ui.views.wlequity = function (body) {
        var v = dk('div', 'kzv'), top = dk('div', 'kzrow'), f = dk('div', 'kzf'), ctl2 = dk('div', 'kctl'), bx = dk('div', 'kbox'), rg = get('srd-wl-range', 'ALL'); body.appendChild(v);
        function draw() {
          var n = ser.length, c9 = eqCut(rg, ser[n - 1].d), S1 = ser.filter(function (x) { return x.d >= c9; }); if (S1.length < 2) S1 = ser.slice(-2); var a1 = S1[0], z1 = S1[S1.length - 1], sA = spyF(a1.d), sZ = spyF(z1.d), ra = (z1.v / a1.v - 1) * 100, rs = sA && sZ ? (sZ / sA - 1) * 100 : null, pk = 0, dd = 0;
          S1.forEach(function (x) { pk = Math.max(pk, x.v); dd = Math.min(dd, x.v / pk - 1); }); f.textContent = '';
          [['ACCOUNT VALUE', usd0(z1.v), ''], ['CAPITAL (EST.)', usd0(WM.cost), ''], ['P&L · ' + rg, (z1.v >= a1.v ? '+' : '-') + usd0(Math.abs(z1.v - a1.v)), z1.v >= a1.v ? 'up' : 'dn'], ['RETURN · ' + rg, sgn(ra), ra >= 0 ? 'up' : 'dn'], ['S&P 500 · ' + rg, sgn(rs), 'vi'], ['AHEAD', rs === null ? '–' : sgn(ra - rs), ra - rs >= 0 ? 'gold' : 'dn'], ['MAX DRAWDOWN', sgn(dd * 100, 1), 'dn']].forEach(function (z) { var d = dk('div'); d.appendChild(dk('span', '', z[0])); d.appendChild(dk('b', z[2], z[1])); f.appendChild(d); });
          eqDraw(bx, S1); Array.prototype.forEach.call(ctl2.children, function (b) { b.setAttribute('aria-pressed', b.textContent === rg); });
        }
        ['1W', '1M', '3M', '6M', '1Y', 'ALL'].forEach(function (r) { var b = dk('button', '', r); b.type = 'button'; b.addEventListener('click', function () { rg = r; put('srd-wl-range', r); draw(); }); ctl2.appendChild(b); });
        top.appendChild(f); top.appendChild(ctl2); v.appendChild(top); v.appendChild(bx); draw();
      };
      
      ui.views.wlaccount = function (body, Z) { if (!root.classList.contains('kfitmode')) ui.views.wlequity(body, Z); ui.views.wlmonth(body, Z); };
      ui.views.wlmonth = function (body) {
        var v = dk('div', 'kzv kzflow'), mBase = last ? sinceBase(last.d.slice(0, 7) + '-01') : null; body.appendChild(v);
        zfacts(v, [['ACCOUNT VALUE', usd0(WM.val), ''], ['CAPITAL (EST.)', usd0(WM.cost), ''], ['TOTAL GAIN', (WM.val >= WM.cost ? '+' : '-') + usd0(Math.abs(WM.val - WM.cost)), WM.val >= WM.cost ? 'up' : 'dn'], ['RETURN', sgn((WM.val / WM.cost - 1) * 100), WM.val >= WM.cost ? 'up' : 'dn'], ['THIS MONTH', mBase ? (last.v >= mBase.v ? '+' : '-') + usd0(Math.abs(last.v - mBase.v)) : '–', mBase && last.v >= mBase.v ? 'up' : 'dn']]);
        var mo = {}, order = [], prevV = WM.cost; ser.forEach(function (x) { var k = x.d.slice(0, 7); if (!mo[k]) { mo[k] = { k: k, v0: prevV }; order.push(k); } mo[k].v1 = x.v; prevV = x.v; });
        var pn = dk('div', 'panel'), yrs = {}; order.forEach(function (k) { (yrs[k.slice(0, 4)] = yrs[k.slice(0, 4)] || []).push(mo[k]); });
        Object.keys(yrs).sort().reverse().forEach(function (y) {
          var sec = dk('section'), tot = yrs[y][yrs[y].length - 1].v1 - yrs[y][0].v0, gr = dk('div', 'calgrid'); sec.appendChild(dk('h2', '', y + ' · ' + (tot >= 0 ? '+' : '-') + usd0(Math.abs(tot)) + ' (' + sgn((yrs[y][yrs[y].length - 1].v1 / yrs[y][0].v0 - 1) * 100) + ')'));
          yrs[y].forEach(function (m0) { var d = m0.v1 - m0.v0, pc = (m0.v1 / m0.v0 - 1) * 100, c = dk('div', 'calc ' + (d > 0.5 ? 'up' : d < -0.5 ? 'dn' : 'none')); c.style.setProperty('--k', Math.min(60, 12 + Math.abs(pc) * 6).toFixed(0)); c.style.cursor = 'default'; c.appendChild(dk('em', '', ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][+m0.k.slice(5) - 1])); c.appendChild(dk('b', '', (d >= 0 ? '+' : '-') + usd0(Math.abs(d)))); c.appendChild(dk('small', '', sgn(pc))); gr.appendChild(c); });
          sec.appendChild(gr); pn.appendChild(sec);
        });
        v.appendChild(pn);
      };
    }
    
    ui.views.alloc = function (body) {
      var v = dk('div', 'kzv kzflow'), b1 = pick('g', 1), w1 = pick('g', -1), inP = H.filter(function (q) { return q.g >= 0; }).length; body.appendChild(v);
      zfacts(v, [WM ? ['TOTAL VALUE', usd0(WM.val), 'cy'] : ['CORE', AL.core + '% · ' + AL.asset, 'cy'], WM ? ['TOTAL COST', usd0(WM.cost), 'gold'] : ['SATELLITE', (100 - AL.core) + '% · ' + H.length + ' holdings', 'gold'], ['IN PROFIT', inP + ' / ' + H.length, 'up'], ['BEST', b1 ? b1.t + ' ' + sgn(b1.g, 1) : '–', 'up'], ['WEAKEST', w1 ? w1.t + ' ' + sgn(w1.g, 1) : '–', w1 && w1.g < 0 ? 'dn' : 'up']]);
      var sp = dk('div', 'kzs kzfix'), c2 = dk('canvas', 'kcv'); c2.setAttribute('role', 'img'); c2.setAttribute('aria-label', 'S&P 500 core with holdings as satellites'); sp.appendChild(c2);
      sp.appendChild(holdTable(H.slice().sort(function (x, y) { return y.g - x.g; }))); v.appendChild(sp); deskCore(c2, H, orbitOpt());
      var slot = dk('div', 'kzslot'); v.appendChild(slot); return slot;
    };
    ui.views.today = function (body, Z) {
      var v = dk('div', 'kzv'), top = dk('div', 'kzrow'), ctl2 = dk('div', 'kctl'), cm2 = dk('span', 'kcm'); body.appendChild(v);
      top.appendChild(chipRow(true)); ctl2.appendChild(cm2); stepBtns(ctl2); top.appendChild(ctl2); v.appendChild(top);
      var f = dk('div', 'kzf'), sp = dk('div', 'kzs kz2'), c1 = dk('div', 'kzc'), c2 = dk('div', 'kzc'), k1 = dk('span', 'kcap', ''), k2 = dk('span', 'kcap', ''), b1 = dk('div', 'kbox'), b2 = dk('div', 'kbox');
      c1.appendChild(k1); c1.appendChild(b1); c2.appendChild(k2); c2.appendChild(b2); sp.appendChild(c1); sp.appendChild(c2); v.appendChild(f); v.appendChild(sp);
      function d2() {
        var q = H.filter(function (z) { return z.t === DESK.sel; })[0], selR = q && q.r; f.textContent = ''; b1.textContent = ''; b2.textContent = ''; if (!selR) return;
        Z.title.textContent = 'TODAY · ' + selR.t + ' · ' + nameF(selR).toUpperCase(); modeBtns(cm2, selR.t);
        var g0 = gainOf(selR), sp0 = spOf(selR), N = liveNow(selR), dy = N ? N.day : q.day, pn = N ? N.pnl : (selR.sh && selR.pc ? selR.sh * (selR.fx || 1) * (selR.c - selR.pc) : null);
        [['TODAY', sgn(dy, 2), dy >= 0 ? 'up' : 'dn'], ['S&P 500 TODAY', sgn(spyDay, 2), 'vi'], ['AHEAD TODAY', dy === null || spyDay === null ? '–' : sgn(dy - spyDay, 2), dy - spyDay >= 0 ? 'gold' : 'dn']].concat(pn === null ? [] : [['TODAY P&L', dmoney(pn), pn >= 0 ? 'up' : 'dn']], [['SINCE ENTRY', sgn(g0, 2), g0 >= 0 ? 'up' : 'dn'], ['S&P 500 SAME DAYS', sgn(sp0, 1), 'vi'], ['AHEAD', sp0 === null ? '–' : sgn(g0 - sp0, 1), g0 - sp0 >= 0 ? 'gold' : 'dn']]).forEach(function (z) { var d = dk('div'); d.appendChild(dk('span', '', z[0])); d.appendChild(dk('b', z[2], z[1])); f.appendChild(d); });
        var cl = closesOf(selR.t) || [], D = DATES, S1 = [];
        for (var i = 0; i < cl.length; i++) { var dd = D[D.length - cl.length + i]; if (dd && dd >= selR.d && cl[i] !== null && cl[i] !== undefined) S1.push({ d: dd, v: dd === selR.d ? selR.ec : cl[i] }); }
        if (S1.length && S1[0].d !== selR.d && spyF(selR.d)) S1.unshift({ d: selR.d, v: selR.ec });
        k1.textContent = selR.t + ' vs S&P 500 SINCE ENTRY · — ' + selR.t + '  — S&P 500';
        if (S1.length > 1) eqDraw(b1, S1, selR.t); else b1.appendChild(dk('p', 'kmuted', 'Bought today: no history yet'));
        var live = chartMode(selR.t) === 'L'; k2.textContent = live ? 'TODAY · 5-MINUTE · ' + idOf(selR.t).name : 'DAILY CHART';
        var x = WM ? { cl: cl } : sxGet(selR.t);
        if (live) liveSvg(b2, selR, idOf(selR.t)); else if (x && x.cl && x.cl.length >= 6) { var c9 = x.cl.slice(WM ? -Math.max(60, (daysF(selR.d) || 0) + 20) : -120); while (c9.length > 2 && c9[0] === null) c9.shift(); stockSvg(b2, selR, c9); } else b2.appendChild(dk('p', 'kmuted', 'No chart stored'));
      }
      ui.sel.push({ f: d2, z: true }); d2();
    };
    ui.views.expo = function (body) {
      var v = dk('div', 'kzv'), b1 = pick('g', 1), w1 = pick('g', -1); body.appendChild(v);
      zfacts(v, [['OPEN POSITIONS', String(H.length), 'cy'], ['AVERAGE RETURN', sgn(avgOpen, 1), avgOpen >= 0 ? 'up' : 'dn'], ['BEST', b1 ? b1.t + ' ' + sgn(b1.g, 1) : '–', 'up'], ['WEAKEST', w1 ? w1.t + ' ' + sgn(w1.g, 1) : '–', w1 && w1.g < 0 ? 'dn' : 'up'], ['CAPITAL IN USE', use + '%', 'gold']]);
      var sp = dk('div', 'kzs'), xb = dk('div', 'kbox'); sp.appendChild(xb); sp.appendChild(holdTable(H.slice().sort(function (x, y) { return y.g - x.g; }))); v.appendChild(sp);
      function d2() { expoSvg(xb); } ui.sel.push({ f: d2, z: true }); d2();
    };
    ui.views.chart = function (body, Z) {
      var v = dk('div', 'kzv'), top = dk('div', 'kzrow'), ctl2 = dk('div', 'kctl'); body.appendChild(v);
      top.appendChild(chipRow(true)); var cm2 = dk('span', 'kcm'); ctl2.appendChild(cm2); stepBtns(ctl2); top.appendChild(ctl2); v.appendChild(top);
      var f = dk('div', 'kzf'), cb = dk('div', 'kbox'); v.appendChild(f); v.appendChild(cb);
      function d2() {
        var selR = ALL.filter(function (r) { return r.t === DESK.sel; })[0]; f.textContent = ''; cb.textContent = ''; if (!selR) return;
        Z.title.textContent = selR.t + ' · ' + nameF(selR).toUpperCase() + (selR.xd ? ' · SOLD' : ''); modeBtns(cm2, selR.t);
        var x = WM ? { cl: closesOf(selR.t) } : sxGet(selR.t), g0 = gainOf(selR), sp0 = spOf(selR), dh = daysF(selR.d, selR.xd || LAST);
        var N = liveNow(selR);
        (N ? [['LAST', px(N.last), ''], [N.L.refLabel, px(N.ref), ''], ['CHANGE', sgn(N.chg, 2), N.chg >= 0 ? 'up' : 'dn'], ['TODAY P&L', N.pnl === null ? '–' : dmoney(N.pnl), N.pnl >= 0 ? 'up' : 'dn'], ['SESSION', N.L.name, 'cy']] : [['RETURN', sgn(g0, 2), g0 >= 0 ? 'up' : 'dn'], ['S&P 500 SAME DAYS', sgn(sp0, 1), 'vi'], ['AHEAD', sp0 === null ? '–' : sgn(g0 - sp0, 1), g0 - sp0 >= 0 ? 'gold' : 'dn'], ['ENTRY', px(selR.ec), ''], [selR.xd ? 'SOLD AT' : 'LAST', px(selR.xd ? selR.xc : selR.c), ''], ['DAYS HELD', dh === null ? '–' : String(dh), ''], WM ? ['SHARES', selR.sh.toLocaleString('en-US'), ''] : ['TARGET', x && num(x.tp) ? px(x.tp) : '–', ''], WM ? ['VALUE', usd0(selR.sh * selR.fx * selR.c), 'gold'] : ['FAIR VALUE', x && num(x.fv) ? px(x.fv) : '–', '']]).forEach(function (z) { var d = dk('div'); d.appendChild(dk('span', '', z[0])); d.appendChild(dk('b', z[2], z[1])); f.appendChild(d); });
        if (!x || !x.cl || x.cl.length < 6) { cb.appendChild(dk('p', 'kmuted', 'No chart stored')); return; }
        var cl2 = x.cl.slice(WM ? -Math.max(120, (daysF(selR.d) || 0) + 30) : -250); while (cl2.length > 2 && cl2[0] === null) cl2.shift(); if (chartMode(selR.t) === 'L') liveSvg(cb, selR, idOf(selR.t)); else stockSvg(cb, selR, cl2);
      }
      ui.sel.push({ f: d2, z: true }); d2();
    };

    later.forEach(function (f) { f(); });
    chart1(); expo1(); ov1();
    deskCore(cv, H, orbitOpt());
    if (DESK.zoom) { var zz = DESK.zoom; zz.el.classList.add('snap'); zPlace(zz.el, null); zz.el.getBoundingClientRect(); zz.el.classList.remove('snap'); if (zz.ready) zFill(); }
  }

  
  function deskCore(cv, sats, opt) {
    var T = dTheme(), ctx = cv.getContext('2d'), K = 72, M = 40, i, still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var stars = []; for (i = 0; i < 70; i++) stars.push([Math.random(), Math.random(), Math.random()]);
    var N = 220, pts = []; for (i = 0; i < N; i++) { var yv = 1 - 2 * (i + 0.5) / N, rr = Math.sqrt(1 - yv * yv), an0 = i * 2.399963; pts.push([Math.cos(an0) * rr, yv, Math.sin(an0) * rr]); }
    var gMax = Math.max.apply(null, [10].concat(sats.map(function (q) { return Math.abs(q.g || 0); })));
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.clientWidth, y: (e.clientY - r.top) / r.height * cv.clientHeight }; }
    function near(p) { var best = null, bd = 24; (cv._hit || []).forEach(function (h) { var d = Math.hypot(h.x - p.x, h.y - p.y); if (d < bd) { bd = d; best = h; } }); return best; }
    cv.onclick = function (e) { var h = near(pos(e)); if (h) { e.stopPropagation(); deskSelect(h.t); } };
    cv.onmousemove = function (e) { cv.style.cursor = near(pos(e)) ? 'pointer' : ''; };
    function ecg(u) { if (u < 0.1) return 0; if (u < 0.18) return 0.12 * Math.sin((u - 0.1) / 0.08 * Math.PI); if (u < 0.26) return 0; if (u < 0.29) return -0.15 * (u - 0.26) / 0.03; if (u < 0.32) return -0.15 + 1.15 * (u - 0.29) / 0.03; if (u < 0.36) return 1 - 1.3 * (u - 0.32) / 0.04; if (u < 0.39) return -0.3 + 0.3 * (u - 0.36) / 0.03; if (u < 0.5) return 0; if (u < 0.66) return 0.22 * Math.sin((u - 0.5) / 0.16 * Math.PI); return 0; }
    function backdrop(t, w, h, cx, cy) {
      var sc = Math.min(w * 0.25, h * 0.4), a = still ? 0.6 : t / 9000, k, m2, x0;
      if (T.core === 'pulse') {
        var rows = 4, sp = still ? 0.3 : t / 5200;
        ctx.strokeStyle = ca(T.vi, 0.25); ctx.lineWidth = 1; ctx.beginPath(); for (x0 = 0; x0 < w; x0 += 24) { ctx.moveTo(x0, 0); ctx.lineTo(x0, h); } for (x0 = 0; x0 < h; x0 += 24) { ctx.moveTo(0, x0); ctx.lineTo(w, x0); } ctx.stroke();
        for (var r = 0; r < rows; r++) {
          var base = h * (r + 0.72) / (rows + 0.3), amp = h / (rows + 0.3) * 0.5, head = ((sp + r * 0.31) % 1) * w, col = r % 2 ? T.cy : T.up, py = base; ctx.lineWidth = 1.6;
          for (x0 = 3; x0 <= w; x0 += 3) { var yy = base - ecg((x0 / w * 3.4 + r * 0.23) % 1) * amp, al = 1 - ((head - x0 + w) % w) / w; ctx.strokeStyle = ca(col, (0.05 + 0.9 * al * al).toFixed(3)); ctx.beginPath(); ctx.moveTo(x0 - 3, py); ctx.lineTo(x0, yy); ctx.stroke(); py = yy; }
        }
      } else if (T.core === 'knot') {
        var cA = Math.cos(a * 1.3), sA = Math.sin(a * 1.3), c5 = Math.cos(0.5), s5 = Math.sin(0.5), ks = sc * 1.7;
        for (k = 0; k < 9; k++) {
          var off = (k - 4) * 0.03; ctx.beginPath();
          for (m2 = 0; m2 <= 240; m2++) { var tt = m2 / 240 * Math.PI * 2, kx = (Math.sin(tt) + 2 * Math.sin(2 * tt)) / 3 * (1 + off), ky = (Math.cos(tt) - 2 * Math.cos(2 * tt)) / 3 * (1 + off), kz = -Math.sin(3 * tt) / 3 + off, x1 = kx * cA + kz * sA, z1 = -kx * sA + kz * cA, y1 = ky * c5 - z1 * s5; if (m2) ctx.lineTo(cx + x1 * ks * 1.4, cy + y1 * ks); else ctx.moveTo(cx + x1 * ks * 1.4, cy + y1 * ks); }
          ctx.strokeStyle = ca(T.go, (0.55 - Math.abs(k - 4) * 0.1).toFixed(2)); ctx.lineWidth = 1; ctx.stroke();
        }
      } else if (T.core === 'sphere') {
        var cB = Math.cos(a * 1.2), sB = Math.sin(a * 1.2), c4 = Math.cos(0.4), s4 = Math.sin(0.4), rs = Math.min(w * 0.34, h * 0.46), P = pts.map(function (p) { var x1 = p[0] * cB + p[2] * sB, z1 = -p[0] * sB + p[2] * cB, y1 = p[1] * c4 - z1 * s4, z2 = p[1] * s4 + z1 * c4, q = 2.8 / (2.8 + z2 * 0.5); return [cx + x1 * rs * q * 1.3, cy + y1 * rs * q]; });
        ctx.strokeStyle = ca(T.cy, 0.3); ctx.lineWidth = 0.7; ctx.beginPath();
        for (k = 0; k < N; k++) [1, 8, 13, 21].forEach(function (d) { if (k + d < N) { ctx.moveTo(P[k][0], P[k][1]); ctx.lineTo(P[k + d][0], P[k + d][1]); } });
        ctx.stroke();
      } else {
        var tilt = 1.05 + Math.sin(t / 7000) * 0.08, r0 = 0.48, cT = Math.cos(a), sT = Math.sin(a), ct = Math.cos(tilt), stt = Math.sin(tilt);
        for (k = 0; k < K; k++) {
          var th = k / K * Math.PI * 2 + a * 0.6; ctx.beginPath();
          for (m2 = 0; m2 <= M; m2++) { var ph = m2 / M * Math.PI * 2, tx = (1 + r0 * Math.cos(ph)) * Math.cos(th), ty = (1 + r0 * Math.cos(ph)) * Math.sin(th), tz = r0 * Math.sin(ph), ax = tx * cT - ty * sT, ay = tx * sT + ty * cT, by = ay * ct - tz * stt, bz = ay * stt + tz * ct, q2 = 2.6 / (2.6 + bz * 0.6); if (m2) ctx.lineTo(cx + ax * sc * q2 * 1.5, cy + by * sc * q2 * 1.15); else ctx.moveTo(cx + ax * sc * q2 * 1.5, cy + by * sc * q2 * 1.15); }
          ctx.strokeStyle = k % 6 === 0 ? ca(T.go, 0.6) : ca(T.cy, 0.3); ctx.lineWidth = 0.8; ctx.stroke();
        }
      }
    }
    function frame(t) {
      if ($('p-desk').hidden || !cv.isConnected) return;
      var dpr = Math.min(2.5, (window.devicePixelRatio || 1) * Math.max(1, DESK.s)), w = cv.clientWidth, h = cv.clientHeight;
      if (w < 10 || h < 10) { requestAnimationFrame(frame); return; }
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      var cx = w / 2, cy = h / 2, fk = Math.max(1, Math.min(1.7, h / 240)), MONO = '"JetBrains Mono",ui-monospace,monospace';
      ctx.globalCompositeOperation = 'lighter';
      stars.forEach(function (st) { ctx.fillStyle = ca(T.cy, 0.12 + 0.3 * st[2]); ctx.fillRect(st[0] * w, st[1] * h, 1.2, 1.2); });
      ctx.globalAlpha = 0.3; backdrop(t, w, h, cx, cy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      
      var Rh = h / 2 - 22, ex = Math.max(1, Math.min(2, (w / 2 - 64 * fk) / Rh)), rIn = Rh * 0.34, r0b = Rh * 0.64, rOut = Rh;
      function ring(r, col, dash, lw) { ctx.setLineDash(dash); ctx.strokeStyle = col; ctx.lineWidth = lw || 1; ctx.beginPath(); ctx.ellipse(cx, cy, r * ex, r, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
      ring(rOut, ca(T.cy, 0.12), []); ring(rIn, ca(T.cy, 0.12), []); ring(r0b, ca(T.cy, 0.7), [5, 5], 1.2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '600 ' + (9 * fk) + 'px ' + MONO;
      ctx.fillStyle = ca(T.cy, 0.9); ctx.fillText('BREAK-EVEN', cx, cy - r0b - 7 * fk);
      ctx.fillStyle = ca(T.up, 0.75); ctx.fillText('▲ PROFIT', cx, cy + (r0b + rOut) / 2);
      ctx.fillStyle = ca(T.dn, 0.75); ctx.fillText('▼ LOSS', cx, cy - (rIn + r0b) / 2);
      var rot = still ? 0.4 : t / 70000 * Math.PI * 2, hit = [];
      sats.forEach(function (q, i2) {
        var f = Math.max(-1, Math.min(1, (q.g || 0) / gMax)), r = f >= 0 ? r0b + f * (rOut - r0b) : r0b + f * (r0b - rIn), an = rot + i2 / sats.length * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(an) * r * ex, y = cy + Math.sin(an) * r, col = q.g >= 0 ? T.up : T.dn, on = q.t === DESK.sel, rad = (q.w !== undefined ? 3 + Math.sqrt(q.w) * 1.5 : 4 + Math.min(5, Math.abs(q.g) / 4)) * fk;
        ctx.strokeStyle = ca(col, 0.14); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
        ctx.strokeStyle = ca(col, 0.55); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx, cy, r * ex, r, 0, an - 0.45, an); ctx.stroke();
        var gl = ctx.createRadialGradient(x, y, 0, x, y, rad * 3.2); gl.addColorStop(0, ca(col, 0.55)); gl.addColorStop(1, ca(col, 0)); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, rad * 3.2, 0, 7); ctx.fill();
        ctx.fillStyle = ca(col, 1); ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
        if (on) { ctx.strokeStyle = ca(T.go, 1); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, rad + 5, 0, 7); ctx.stroke(); }
        var right = x >= cx, lx = x + (right ? 1 : -1) * (rad + (on ? 9 : 6)); ctx.textAlign = right ? 'left' : 'right';
        ctx.font = (on ? '700 ' + (12 * fk) + 'px ' : '600 ' + (10.5 * fk) + 'px ') + MONO; ctx.fillStyle = on ? ca(T.go, 1) : '#dbe5ee'; ctx.fillText(q.t, lx, y - 5 * fk);
        ctx.font = '500 ' + (9.5 * fk) + 'px ' + MONO; ctx.fillStyle = ca(col, 1); ctx.fillText(sgn(q.g, 1), lx, y + 7 * fk);
        hit.push({ t: q.t, x: x, y: y });
      });
      cv._hit = hit;
      
      var pc = opt.day === null ? T.cy : opt.day >= 0 ? T.up : T.dn, cr = Rh * 0.3 * (1 + (still ? 0 : 0.05 * Math.sin(t / 600)));
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, Rh * 0.2, 0, 7); ctx.fill();
      var cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, cr); cg.addColorStop(0, ca(pc, 0.75)); cg.addColorStop(0.45, ca(pc, 0.28)); cg.addColorStop(1, ca(pc, 0)); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '600 ' + (8 * fk) + 'px ' + MONO; ctx.fillStyle = 'rgba(255,255,255,.7)'; if (opt.core) ctx.fillText('CORE', cx, cy - 15 * fk); ctx.fillStyle = '#fff'; ctx.font = '700 ' + ((opt.core ? 11 : 9.5) * fk) + 'px ' + MONO; ctx.fillText(opt.hub, cx, cy - (opt.core ? 3 : 6) * fk); ctx.font = '600 ' + (10.5 * fk) + 'px ' + MONO; ctx.fillText(sgn(opt.day, opt.sub ? 1 : 2), cx, cy + (opt.core ? 10 : 7) * fk); if (opt.sub) { ctx.font = '500 ' + (7.5 * fk) + 'px ' + MONO; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText(opt.sub, cx, cy + 19 * fk); }
      if (!sats.length) { ctx.fillStyle = '#5f7080'; ctx.fillText('NO OPEN POSITIONS', cx, cy + rOut - 4); }
      if (!still) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  
  function livePoll() {
    if (document.hidden) return;
    if (DESK.stale && !DESK.zoom && !$('p-desk').hidden) { DESK.stale = 0; renderDesk(); }
    var s = document.createElement('script'), was = window.WL && WL.at;
    s.src = 'wl.js?t=' + Date.now();
    s.onload = function () { s.remove(); if (!window.WL || WL.at === was) return; if (!DESK.zoom && !$('p-desk').hidden) renderDesk(); else DESK.stale = 1; };
    s.onerror = function () { s.remove(); };
    document.head.appendChild(s);
    var s3 = document.createElement('script'), was3 = window.ID && ID.at;
    s3.src = 'intraday.js?t=' + Date.now();
    s3.onload = function () { s3.remove(); if (!window.ID || ID.at === was3 || !DESK.ui || $('p-desk').hidden) return; DESK.ui.sel.forEach(function (o) { o.f(); }); };
    s3.onerror = function () { s3.remove(); };
    document.head.appendChild(s3);
    var s5 = document.createElement('script'), was5 = window.NEWS && NEWS.at;
    s5.src = 'news.js?t=' + Date.now();
    s5.onload = function () { s5.remove(); if ((window.NEWS && NEWS.at) === was5) return; if (!DESK.zoom && !$('p-desk').hidden) renderDesk(); else DESK.stale = 1; };
    s5.onerror = function () { s5.remove(); };
    document.head.appendChild(s5);
    var s4 = document.createElement('script'), was4 = window.PREP && PREP.at;
    s4.src = 'prep.js?t=' + Date.now();
    s4.onload = function () { s4.remove(); if ((window.PREP && PREP.at) === was4) return; if (!DESK.zoom && !$('p-desk').hidden) renderDesk(); else DESK.stale = 1; };
    s4.onerror = function () { s4.remove(); };
    document.head.appendChild(s4);
    
    var me = document.querySelector('script[src^="app.js"]'), mv = me && (/v=([a-z0-9]+)/.exec(me.getAttribute('src')) || [])[1];
    if (mv && window.fetch && !DESK.zoom) fetch('index.html?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { var m = /app\.js\?v=([a-z0-9]+)/.exec(t); if (m && m[1] !== mv) location.reload(); }).catch(function () {});
    
    if (window.fetch) fetch('data.js?t=' + Date.now()).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { var m = /'at':'([^']+)'/.exec(t); if (m && SNAP.at && m[1] !== SNAP.at && !DESK.zoom) location.reload(); }).catch(function () {});
  }
  if (window.LIVE && get('srd-rt-on', '0') === '1' && get('srd-rt-key', '')) setTimeout(rtStart, 1500);
  if (window.LIVE) { setInterval(livePoll, (window.LIVE.every || 60) * 1000); document.addEventListener('visibilitychange', function () { if (!document.hidden) livePoll(); }); window.addEventListener('pageshow', function (e) { if (e.persisted) livePoll(); }); }
  function deskRefit() { clearTimeout(DESK.rz); DESK.rz = setTimeout(function () { if (!$('p-desk').hidden) renderDesk(); }, 140); }
  window.addEventListener('resize', deskRefit); document.addEventListener('fullscreenchange', deskRefit);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !$('p-desk').hidden) deskRefit(); });
  document.addEventListener('keydown', function (e) { if ($('p-desk').hidden || e.altKey || e.ctrlKey || e.metaKey) return; var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') return; if (e.key === 'Escape' && DESK.zoom) { deskUnzoom(); e.preventDefault(); } else if (e.key === 'ArrowRight') { deskStep(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { deskStep(-1); e.preventDefault(); } });
  var TABS = ['pl', 'picks', 'sectors', 'alloc', 'desk'];
  function show(t) { if (TABS.indexOf(t) < 0) t = 'pl'; TABS.forEach(function (k) { $('p-' + k).hidden = k !== t; $('tab-' + k).setAttribute('aria-selected', k === t); }); put('srd-tab', t); if ($('pageH')) $('pageH').textContent = t === 'sectors' ? 'Sectors' : t === 'pl' ? 'Portfolio' : t === 'alloc' ? 'Capital Allocation' : t === 'desk' ? 'Desk' : 'Recommendation'; document.body.classList.toggle('deskon', t === 'desk'); deskUnzoom(true); $('pageH').appendChild(document.createTextNode('')); var bt0 = $('pageH').querySelector('.beta'); if (bt0) bt0.remove(); if (t === 'sectors') { var bb = el('span', 'beta', 'Beta'); $('pageH').appendChild(bb); } if (t === 'sectors') drawSec(); if (t === 'pl') renderPL(); if (t === 'alloc') renderAlloc(); if (t === 'desk') renderDesk(); }
  TABS.forEach(function (k) { $('tab-' + k).addEventListener('click', function () { show(k); try { history.replaceState(null, '', '#' + k); } catch (e) {} }); });
  window.addEventListener('hashchange', function () { show(location.hash.slice(1)); });

  $('stamp').textContent = 'Last scan: ' + (SNAP.at ? new Date(SNAP.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : dm(SNAP.asof));
  if (!NEW) { var m0 = $('msg'); m0.hidden = false; m0.textContent = ''; }
  renderPicks(); show(location.hash.slice(1) || 'pl');
  function setMkt(m) { var ix = m === 'ix'; put('srd-mkt', ix ? 'ix' : 'stocks'); Array.prototype.forEach.call($('mkt').children, function (b) { b.setAttribute('aria-pressed', (b.dataset.m === 'ix') === ix); }); document.querySelector('.tabs').hidden = ix; $('p-ix').hidden = !ix; if (ix) TABS.forEach(function (k) { $('p-' + k).hidden = true; }); else show(get('srd-tab', 'picks')); }
  Array.prototype.forEach.call($('mkt').children, function (b) { b.addEventListener('click', function () { setMkt(b.dataset.m); }); });
  setMkt($('mkt').hidden ? 'stocks' : get('srd-mkt', 'stocks'));

  
  var TRIG = 'trig_01SyhWhYykBCSDMWt17jeFkQ', SRV = 'Claude Code Remote';
  function say(text, bad) { var m = $('msg'); m.hidden = !text; m.textContent = text || ''; m.className = 'msg' + (bad ? ' bad' : ''); }
  function explain(e) {
    var c = e && e.code;
    if (c === 'server_not_connected' || c === 'capability_disabled' || c === 'not_granted') return 'This view cannot start an update. Open the page signed in to Claude, or run the scheduled task "Sector Rotation Desk daily scan" from the Claude app.';
    if (c === 'not_in_manifest' || c === 'approval_required' || c === 'consent_required') return 'Starting an update needs your permission for this page. Press the button again and allow it.';
    if (c === 'blocked_by_policy') return 'Your account does not allow this page to start scheduled tasks. Run "Sector Rotation Desk daily scan" from the Claude app instead.';
    if (c === 'server_unavailable' || c === 'rate_limited') return 'Claude did not answer in time. Try again in a minute.';
    return 'The update could not be started' + (e && e.message ? ' (' + e.message + ')' : '') + '. It may have started anyway; check back in a few minutes before trying again.';
  }
  if (window.claude && window.claude.use) {
    window.claude.use('mcp').then(function (m) {
      if (!m) return; var b = $('refresh'); b.hidden = false;
      b.addEventListener('click', function () {
        b.disabled = true; say('Starting an update…');
        m.callTool(SRV, 'fire_trigger', { trigger_id: TRIG }).then(function () {
          say('Update started. It takes a few minutes and only works while your home computer is on with the Claude app open. The page reloads by itself when the new data is published.');
        }).catch(function (e) { b.disabled = false; say(explain(e), true); });
      });
    }).catch(function () {});
  }
})();
