/* الشيرينكج: الفرق = رو محطة أبو ماضي − (سيلز أبو ماضي + الفيول)
   كل القيم من فيد التراكينج (SCM)، والعرض بالمليون قدم مكعب (MMSCF). */
(function (global) {
  'use strict';
  var HKEY = 'am_track_hist_v1';
  var SCM_PER_MMSCF = 28316.8466;   /* 1 MMSCF = 1,000,000 SCF = 1e6/35.3147 SCM */

  /* أساس الفيول: 'total' = إجمالي الفيول (LPG + القارعة + الجمل)، 'abuMadi' = صف أبو ماضي لو موجود */
  var FUEL_MODE = 'total';

  function esc(s) { return global.NDFUtil ? global.NDFUtil.esc(s) : String(s == null ? '' : s); }
  function T(k, v) { return global.I18N ? global.I18N.t(k, v) : k; }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function hist() {
    try { var h = JSON.parse(localStorage.getItem(HKEY) || '{}'); return h && typeof h === 'object' ? h : {}; } catch (e) { return {}; }
  }
  function toMM(scm) { return scm === null || scm === undefined ? null : scm / SCM_PER_MMSCF; }
  function fmt1(n) { return n === null || n === undefined ? '—' : (Math.round(n * 10) / 10).toFixed(1); }
  function fmt2(n) { return n === null || n === undefined ? '—' : (Math.round(n * 100) / 100).toFixed(2); }
  function fmtInt(n) {
    if (n === null || n === undefined) return '—';
    var s = String(Math.round(n)), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) { out = s.charAt(i) + out; if (++c % 3 === 0 && i > 0 && s.charAt(i - 1) !== '-') out = ',' + out; }
    return out;
  }

  function series() {
    var h = hist(), days = Object.keys(h).sort(), out = [];
    for (var i = 0; i < days.length; i++) {
      var s = (h[days[i]] || {}).s || {};
      var raw = num(s['p:rawGas:totalAbuMadi']);
      var salesAM = num(s['p:salesGas:abuMadi']);
      var salesEL = num(s['p:salesGas:elqara']);
      var fuelLPG = num(s['p:fuelGas:lpg']);
      var fuelEL = num(s['p:fuelGas:elqara']);
      var rec = { day: days[i], raw: raw, salesAM: salesAM, salesEL: salesEL, fuelLPG: fuelLPG, fuelEL: fuelEL, diff: null, pct: null };
      if (raw !== null && salesAM !== null && salesEL !== null && fuelLPG !== null && fuelEL !== null) {
        rec.diff = raw - (salesAM + salesEL + fuelLPG + fuelEL);
        rec.pct = raw > 0 ? (rec.diff / raw) * 100 : null;
      }
      out.push(rec);
    }
    return out;
  }

  function latest() {
    var a = series();
    if (!a.length) return null;
    var cur = a[a.length - 1], prev = a.length > 1 ? a[a.length - 2] : null;
    return { cur: cur, prev: prev, days: a.length };
  }

  /* ---------------- كارت الرئيسية ---------------- */
  function cardHTML() {
    var L = latest();
    if (!L || !L.cur) return '';
    var c = L.cur, p = L.prev;
    var diffMM = toMM(c.diff), pct = c.pct;
    var ppDelta = (p && p.pct !== null && pct !== null) ? (pct - p.pct) : null;
    var arrow = ppDelta === null ? '' : (ppDelta > 0 ? '▲' : (ppDelta < 0 ? '▼' : '•'));
    var cls = ppDelta === null ? '' : (ppDelta > 0 ? 'bad' : (ppDelta < 0 ? 'ok' : ''));
    return '<div class="card shrink-card" data-act="shrinktrend">' +
      '<div class="card-head"><h2>' + esc(T('shrink_title')) + '</h2>' +
      '<span class="pill">' + esc(T('shrink_pct')) + '</span></div>' +
      '<div class="sk-row">' +
      '<div class="sk-main"><div class="sk-val" dir="ltr">' + fmt1(pct) + '%</div>' +
      '<div class="sk-sub">' + esc(T('shrink_pct_short')) + '</div></div>' +
      '<div class="sk-side"><div class="sk-num" dir="ltr">' + fmt2(diffMM) + ' MMSCF</div>' +
      '<div class="sk-sub" dir="ltr">' + fmtInt(c.diff) + ' SCM</div></div>' +
      '</div>' +
      (ppDelta !== null ? '<div class="sk-delta ' + cls + '"><span dir="ltr">' + arrow + ' ' + fmt2(Math.abs(ppDelta)) + ' ' + esc(T('shrink_pp')) + '</span> ' + esc(T('shrink_vs_prev')) + '</div>' : '') +
      '<div class="sk-note">' + esc(T('shrink_formula')) + ' · ' + esc(c.day) + '</div>' +
      '</div>';
  }

  /* ---------------- شاشة الترند ---------------- */
  var st = { za: 0, zb: 0, pick: null, which: 'pct' };

  function chartSVG(vals, days, opts) {
    opts = opts || {};
    var W = 360, H = 200, X0 = 46, X1 = 348, Y0 = 14, Y1 = 168;
    var v = [], i;
    for (i = 0; i < vals.length; i++) if (vals[i] !== null && vals[i] !== undefined) v.push(vals[i]);
    if (!v.length) return '<div class="empty">—</div>';
    var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
    var pad = (mx - mn) / 3;
    var yMin = Math.max(0, mn - pad), yMax = mx;
    if (yMax === yMin) yMax = yMin + 1;
    var n = vals.length;
    var X = function (k) { return X0 + (n <= 1 ? 0 : (k / (n - 1)) * (X1 - X0)); };
    var Y = function (val) { return Y1 - ((val - yMin) / (yMax - yMin)) * (Y1 - Y0); };
    var d = '', started = false;
    for (i = 0; i < n; i++) {
      if (vals[i] === null || vals[i] === undefined) { started = false; continue; }
      d += (started ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(vals[i]).toFixed(1) + ' ';
      started = true;
    }
    var pick = (opts.pick === null || opts.pick === undefined) ? null : opts.pick;
    var dots = '';
    for (i = 0; i < n; i++) {
      if (vals[i] === null || vals[i] === undefined) continue;
      dots += '<circle class="sk-dot" data-i="' + i + '" cx="' + X(i).toFixed(1) + '" cy="' + Y(vals[i]).toFixed(1) + '" r="' + (pick === i ? 4.6 : 3.4) + '"/>';
    }
    /* العلامة: خط رأسي + دايرة على النقطة المختارة */
    var mark = '';
    if (pick !== null && pick >= 0 && pick < n && vals[pick] !== null && vals[pick] !== undefined) {
      mark = '<line class="sk-mark" x1="' + X(pick).toFixed(1) + '" y1="' + Y0 + '" x2="' + X(pick).toFixed(1) + '" y2="' + Y1 + '"/>' +
        '<circle class="sk-markdot" cx="' + X(pick).toFixed(1) + '" cy="' + Y(vals[pick]).toFixed(1) + '" r="6.4"/>';
    }
    var ticks = '';
    [yMax, (yMax + yMin) / 2, yMin].forEach(function (tv) {
      ticks += '<line x1="' + X0 + '" y1="' + Y(tv).toFixed(1) + '" x2="' + X1 + '" y2="' + Y(tv).toFixed(1) + '" class="sk-grid"/>' +
        '<text x="' + (X0 - 6) + '" y="' + (Y(tv) + 3.5).toFixed(1) + '" class="sk-ax" text-anchor="end">' + opts.fmt(tv) + '</text>';
    });
    var lab = '';
    [0, Math.floor((n - 1) / 2), n - 1].forEach(function (k) {
      if (k < 0 || k >= n) return;
      lab += '<text x="' + X(k).toFixed(1) + '" y="' + (Y1 + 16) + '" class="sk-ax" text-anchor="middle">' + esc(String(days[k] || '').slice(5)) + '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="sk-svg" data-chart="' + esc(opts.chart || '') + '">' +
      ticks + '<path d="' + d + '" class="sk-line"/>' + dots + mark + lab + '</svg>';
  }

  function view() {
    var all = series();
    if (!all.length) return '<div class="empty"><h3>' + esc(T('no_data')) + '</h3></div>';
    var za = st.za, zb = st.zb;
    if (!zb || zb > all.length) { za = 0; zb = all.length; }
    var span = zb - za;
    if (span < 3) { za = Math.max(0, zb - 3); }
    var slice = all.slice(za, zb);
    var days = slice.map(function (r) { return r.day; });
    var diffs = slice.map(function (r) { return toMM(r.diff); });
    var pcts = slice.map(function (r) { return r.pct; });
    var L = latest();
    var head = '';
    if (L && L.cur) {
      head = '<div class="card"><div class="card-head"><h2>' + esc(T('shrink_title')) + '</h2></div>' +
        '<div class="kv"><span>' + esc(T('shrink_raw')) + '</span><b dir="ltr">' + fmtInt(L.cur.raw) + ' SCM · ' + fmt2(toMM(L.cur.raw)) + ' MMSCF</b></div>' +
        '<div class="kv"><span>' + esc(T('shrink_sales_am')) + '</span><b dir="ltr">' + fmtInt(L.cur.salesAM) + ' SCM</b></div>' +
        '<div class="kv"><span>' + esc(T('shrink_sales_el')) + '</span><b dir="ltr">' + fmtInt(L.cur.salesEL) + ' SCM</b></div>' +
        '<div class="kv"><span>' + esc(T('shrink_fuel_lpg')) + '</span><b dir="ltr">' + fmtInt(L.cur.fuelLPG) + ' SCM</b></div>' +
        '<div class="kv"><span>' + esc(T('shrink_fuel_el')) + '</span><b dir="ltr">' + fmtInt(L.cur.fuelEL) + ' SCM</b></div>' +
        '<div class="kv"><span>' + esc(T('shrink_diff')) + '</span><b dir="ltr">' + fmt2(toMM(L.cur.diff)) + ' MMSCF · ' + fmtInt(L.cur.diff) + ' SCM</b></div>' +
        '<div class="kv"><span>' + esc(T('shrink_pct')) + '</span><b dir="ltr">' + fmt1(L.cur.pct) + '%</b></div>' +
        '<div class="hint">' + esc(T('shrink_unit_note')) + '</div></div>';
    }
    st.lastSlice = { slice: slice, days: days, pcts: pcts, diffs: diffs };
    var pickTxt = pickHTML('pct', slice, st.pickPct);
    var pickTxt2 = pickHTML('diff', slice, st.pickDiff);
    var zoom = '<div class="sk-zoom"><button class="btn soft" data-act="shrinkzoom" data-z="in">+</button>' +
      '<button class="btn soft" data-act="shrinkzoom" data-z="out">−</button>' +
      '<button class="btn soft" data-act="shrinkzoom" data-z="all">' + esc(T('shrink_all')) + '</button></div>';
    return head +
      '<div class="card"><div class="card-head"><h2>' + esc(T('shrink_trend_pct')) + '</h2></div>' +
      '<div class="sk-chart" data-pick-chart="pct">' + chartSVG(pcts, days, { fmt: function (x) { return fmt1(x); }, pick: st.pickPct, chart: 'pct' }) + '</div>' +
      zoom + pickTxt + '</div>' +
      '<div class="card"><div class="card-head"><h2>' + esc(T('shrink_trend_diff')) + '</h2></div>' +
      '<div class="sk-chart" data-pick-chart="diff">' + chartSVG(diffs, days, { fmt: function (x) { return fmt2(x); }, pick: st.pickDiff, chart: 'diff' }) + '</div>' +
      pickTxt2 + '</div>' +
      '<div class="hint">' + esc(T('shrink_trend_hint')) + '</div>';
  }

  function onAct(act, el, target, ev) {
    var all = series();
    if (act === 'shrinkzoom') {
      var z = el.getAttribute('data-z');
      var za = st.za, zb = st.zb;
      if (!zb || zb > all.length) { za = 0; zb = all.length; }
      var span = zb - za;
      if (z === 'all') { za = 0; zb = all.length; }
      else if (z === 'in') { var mid = (za + zb) / 2; var ns = Math.max(3, Math.round(span / 2)); za = Math.round(mid - ns / 2); zb = za + ns; if (za < 0) { za = 0; zb = ns; } if (zb > all.length) { zb = all.length; za = Math.max(0, zb - ns); } }
      else { var ns2 = Math.min(all.length, Math.round(span * 2)); var m2 = (za + zb) / 2; za = Math.round(m2 - ns2 / 2); zb = za + ns2; if (za < 0) { za = 0; zb = ns2; } if (zb > all.length) { zb = all.length; za = Math.max(0, zb - ns2); } }
      st.za = za; st.zb = zb; st.pickPct = null; st.pickDiff = null;
      rerender();
      return;
    }
    if (act === 'shrinkpick') {
      var t = (target && target.getAttribute && target.getAttribute('data-i') !== null) ? target : null;
      var idx = t ? t.getAttribute('data-i') : null;
      /* الصباع مش لازم يصيب النقطة بالظبط: بنجيب أقرب نقطة لمكان اللمسة على
         نفس مقياس الرسم (viewBox 360×200، من x=46 لـ x=348). */
      if ((idx === null || idx === undefined || idx === '') && ev && ev.clientX !== undefined) {
        var svg = (el && el.tagName && el.tagName.toLowerCase() === 'svg') ? el : (target && target.closest ? target.closest('svg') : null);
        if (svg) {
          var r = svg.getBoundingClientRect();
          if (r && r.width) {
            var za2 = st.za, zb2 = st.zb;
            if (!zb2 || zb2 > all.length) { za2 = 0; zb2 = all.length; }
            var n2 = zb2 - za2;
            var vx = ((ev.clientX - r.left) / r.width) * 360;
            var k2 = Math.round(((vx - 46) / (348 - 46)) * (n2 - 1));
            if (k2 < 0) k2 = 0; if (k2 > n2 - 1) k2 = n2 - 1;
            idx = String(k2);
          }
        }
      }
      if (idx === null || idx === undefined || idx === '') return;
      st.pick = parseInt(idx, 10);
      rerender();
      return;
    }
  }

  /* قراية النقطة المختارة: التاريخ + القيمة + الفرق عن اليوم اللي قبله */
  function pickHTML(kind, slice, i) {
    if (i === null || i === undefined || !slice || !slice[i]) {
      return '<div class="sk-pick empty" data-pick="' + kind + '" dir="rtl">' + esc(T('shrink_tap_hint') || 'دوس على أي نقطة في الرسم تشوف قيمتها.') + '</div>';
    }
    var r = slice[i];
    var prev = i > 0 ? slice[i - 1] : null;
    var dayDiff = prev && prev.diff !== null && r.diff !== null ? toMM(r.diff) - toMM(prev.diff) : null;
    var pctDiff = prev && prev.pct !== null && r.pct !== null ? r.pct - prev.pct : null;
    var main = kind === 'pct'
      ? fmt1(r.pct) + '%'
      : fmt2(toMM(r.diff)) + ' MMSCF · ' + fmtInt(r.diff) + ' SCM';
    var delta = kind === 'pct'
      ? (pctDiff === null ? '—' : (pctDiff > 0 ? '+' : '') + fmt1(pctDiff) + '%')
      : (dayDiff === null ? '—' : (dayDiff > 0 ? '+' : '') + fmt2(dayDiff) + ' MMSCF');
    var cls = (kind === 'pct' ? pctDiff : dayDiff);
    cls = cls === null || !cls ? 'flat' : cls > 0 ? 'up' : 'down';
    return '<div class="sk-pick" data-pick="' + kind + '" dir="rtl">' +
      '<b dir="ltr">' + esc(r.day) + '</b> · <span dir="ltr">' + esc(main) + '</span>' +
      ' <span class="sk-delta ' + cls + '">' + esc(T('shrink_vs_prev')) + ' <bdi dir="ltr">' + esc(delta) + '</bdi></span>' +
      '</div>';
  }

  function idxFromX(host, clientX) {
    var S = st.lastSlice;
    var svg = host && host.querySelector ? host.querySelector('svg') : null;
    if (!S || !svg) return null;
    var r = svg.getBoundingClientRect();
    if (!r || !r.width) return null;
    var n = S.slice.length;
    if (n < 1) return null;
    var vx = ((clientX - r.left) / r.width) * 360;
    var k = Math.round(((vx - 46) / (348 - 46)) * (n - 1));
    if (k < 0) k = 0; if (k > n - 1) k = n - 1;
    return k;
  }

  function applyPick(host, clientX) {
    var kind = host.getAttribute('data-pick-chart');
    var i = idxFromX(host, clientX);
    if (i === null || (kind === 'pct' ? st.pickPct : st.pickDiff) === i) return;
    if (kind === 'pct') st.pickPct = i; else st.pickDiff = i;
    var S = st.lastSlice;
    var vals = kind === 'pct' ? S.pcts : S.diffs;
    var svg = host.querySelector('svg');
    if (svg) svg.outerHTML = chartSVG(vals, S.days, { fmt: kind === 'pct' ? fmt1 : fmt2, pick: i, chart: kind });
    var out = document.querySelector('.sk-pick[data-pick="' + kind + '"]');
    if (out) out.outerHTML = pickHTML(kind, S.slice, i);
  }

  var dragKind = null;
  document.addEventListener('pointerdown', function (e) {
    var host = e.target && e.target.closest ? e.target.closest('.sk-chart') : null;
    if (!host) return;
    dragKind = host.getAttribute('data-pick-chart');
    try { host.setPointerCapture(e.pointerId); } catch (err) {}
    applyPick(host, e.clientX);
    e.preventDefault();
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (!dragKind) return;
    var host = document.querySelector('.sk-chart[data-pick-chart="' + dragKind + '"]');
    if (host) applyPick(host, e.clientX);
    e.preventDefault();
  }, true);
  document.addEventListener('pointerup', function () { dragKind = null; }, true);
  document.addEventListener('pointercancel', function () { dragKind = null; }, true);

  function rerender() { try { if (global.__nidoco && global.__nidoco.render) global.__nidoco.render(); } catch (e) {} }

  global.ShrinkUI = { card: cardHTML, view: view, onAct: onAct, series: series, latest: latest };
})(window);
