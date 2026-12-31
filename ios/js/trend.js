/* شاشة التريند: خطين على مقياسين — الكمية والضغط، مع زوم وكارت قراءة */
(function (global) {
  'use strict';
  var esc = global.NDFUtil.esc;
  var T = global.NDFUtil.T;
  var E = global.Engine;
  var NS = 'http://www.w3.org/2000/svg';

  function cssVar(name, dflt) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || dflt;
    } catch (e) { return dflt; }
  }
  var C_Q = '#17557F', C_P = '#C9A227', T_Q = '#9CC7E4', T_P = '#EACB6E';
  function syncColors() {
    C_Q = cssVar('--chart-q', '#17557F');
    C_P = cssVar('--chart-p', '#C9A227');
    T_Q = cssVar('--chart-q-soft', '#9CC7E4');
    T_P = cssVar('--chart-p-soft', '#EACB6E');
  }

  var W = 360, H = 236, X0 = 42, X1 = 318, Y0 = 16, Y1 = 196, MINSPAN = 4;

  function fmtQ(n) { return n === null || n === undefined ? '—' : E.fmt(n, 1); }
  function fmtP(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    return String(Math.round(n * 100) / 100);
  }
  function compact(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var a = Math.abs(n);
    if (a >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return Math.round(n / 1e3) + 'k';
    return String(Math.round(n * 10) / 10);
  }
  /* تنسيق محور الكمية: كل الـlabels بنفس الوحدة (الوحدة بتتحدد من أكبر قيمة في المحور) */
  function compactAxis(n, ref) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var r = Math.abs(ref === undefined || ref === null ? n : ref);
    if (r >= 1e6) { var m = n / 1e6; return (Math.round(m * 100) / 100) + 'M'; }
    if (r >= 1e3) {
      var k = n / 1e3;
      var d = Math.abs(k) < 10 ? (Math.round(k * 10) / 10) : Math.round(k);
      return d + 'k';
    }
    return String(Math.round(n * 10) / 10);
  }
  /* عدد الأرقام العشرية لمحور الضغط: واحد لكل المحور حسب مداه */
  function pDecimals(range) {
    var r = Math.abs(range || 0);
    if (r >= 10) return 0;
    if (r >= 1) return 1;
    return 2;
  }
  function pAxis(n, dec) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var f = Math.pow(10, dec);
    return (Math.round(n * f) / f).toFixed(dec);
  }
  function rangeOf(vals) {
    var v = vals.filter(function (x) { return x !== null && x !== undefined; });
    if (!v.length) return [0, 1];
    var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
    if (mn === mx) { var d = Math.abs(mn || 1) * 0.05; mn -= d; mx += d; }
    return [Math.max(0, mn - (mx - mn) / 3), mx];
  }
  function hasQ(t) { return t.points.some(function (p) { return p.q !== null && p.q !== undefined; }); }
  function hasF(t) { return t.points.some(function (p) { return p.f !== null && p.f !== undefined; }); }
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }

  /* هندسة الرسم — نفس الأرقام اللي بترسم ونفسها اللي بتتحوّل لمسة الصباع */
  function geom(t, za, zb) {
    var n = t.points.length;
    if (za === undefined) { za = 0; zb = n - 1; }
    if (zb - za < 0.001) { za = 0; zb = Math.max(1, n - 1); }
    var i0 = Math.max(0, Math.floor(za)), i1 = Math.min(n - 1, Math.ceil(zb));
    var qs = [], fs = [];
    for (var i = i0; i <= i1; i++) { qs.push(t.points[i].q); fs.push(t.points[i].f); }
    var qr = rangeOf(qs), fr = rangeOf(fs);
    return {
      za: za, zb: zb, i0: i0, i1: i1, qs: qs, fs: fs, qr: qr, fr: fr,
      hasQ: qs.some(function (x) { return x !== null && x !== undefined; }),
      hasF: fs.some(function (x) { return x !== null && x !== undefined; }),
      X: function (i) { return X0 + ((i - za) / (zb - za)) * (X1 - X0); },
      YQ: function (v) { return Y1 - ((v - qr[0]) / (qr[1] - qr[0])) * (Y1 - Y0); },
      YF: function (v) { return Y1 - ((v - fr[0]) / (fr[1] - fr[0])) * (Y1 - Y0); }
    };
  }

  function pathD(vals, Y, X, i0) {
    var d = '', pen = false;
    for (var k = 0; k < vals.length; k++) {
      var v = vals[k];
      if (v === null || v === undefined) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + X(i0 + k).toFixed(1) + ' ' + Y(v).toFixed(1) + ' ';
      pen = true;
    }
    return d.trim();
  }

  /* تواريخ المحور: كل ما تقرّب تظهر أكتر */
  function tickIdx(t, za, zb) {
    var first = Math.max(0, Math.ceil(za)), last = Math.min(t.points.length - 1, Math.floor(zb));
    var span = Math.max(1, last - first);
    var step = Math.max(1, Math.ceil(span / 4));
    var out = [];
    for (var i = last; i >= first; i -= step) out.push(i);
    out.reverse();
    return out;
  }

  function bodyHTML(t, za, zb) {
    var g = geom(t, za, zb);
    var s = '';
    var qRef = Math.max(Math.abs(g.qr[0]), Math.abs(g.qr[1]));
    var pDec = pDecimals(g.fr[1] - g.fr[0]);
    for (var k = 0; k <= 3; k++) {
      var y = Y0 + (k / 3) * (Y1 - Y0);
      var qv = g.qr[1] - (k / 3) * (g.qr[1] - g.qr[0]);
      var fv = g.fr[1] - (k / 3) * (g.fr[1] - g.fr[0]);
      s += '<line x1="' + X0 + '" y1="' + y.toFixed(1) + '" x2="' + X1 + '" y2="' + y.toFixed(1) + '" stroke="#E4E9F0" stroke-width="1"/>';
      if (g.hasQ) s += '<text x="' + (X1 + 6) + '" y="' + (y + 3.5).toFixed(1) + '" font-size="9" fill="' + C_Q + '" text-anchor="start" direction="ltr">' + compactAxis(qv, qRef) + '</text>';
      if (g.hasF) s += '<text x="' + (X0 - 6) + '" y="' + (y + 3.5).toFixed(1) + '" font-size="9" fill="' + C_P + '" text-anchor="end" direction="ltr">' + pAxis(fv, pDec) + '</text>';
    }
    s += '<line x1="' + X0 + '" y1="' + Y1 + '" x2="' + X1 + '" y2="' + Y1 + '" stroke="#C9D3E0" stroke-width="1"/>';

    tickIdx(t, za, zb).forEach(function (i) {
      var tx = clamp(g.X(i), X0 + 26, X1 - 26);
      s += '<text x="' + tx.toFixed(1) + '" y="' + (Y1 + 15) + '" font-size="9" fill="#64748B" text-anchor="middle">' + esc(E.shortDate(t.points[i].day)) + '</text>';
    });

    if (g.hasQ) s += '<path d="' + pathD(g.qs, g.YQ, g.X, g.i0) + '" fill="none" stroke="' + C_Q + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    if (g.hasF) s += '<path d="' + pathD(g.fs, g.YF, g.X, g.i0) + '" fill="none" stroke="' + C_P + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="' + (t.isTotal ? '4 3' : '0') + '"/>';
    return s;
  }

  function chartSVG(t, zoom) {
    var za = 0, zb = t.points.length - 1;
    if (zoom && zoom.b - zoom.a >= MINSPAN) { za = zoom.a; zb = zoom.b; }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" id="trendSvg">' +
      '<g id="trendBody">' + bodyHTML(t, za, zb) + '</g>' +
      '<g id="trendPickHost"></g>' +
      '</svg>';
  }

  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function emptyNode(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  /* نقطة مختارة + كارت صغير (tooltip) عند الصباع */
  function drawPick(t, g, host, i, touchY) {
    emptyNode(host);
    var p = t.points[i];
    if (!p) return;
    var px = g.X(i);
    host.appendChild(el('line', { x1: px, y1: Y0, x2: px, y2: Y1, stroke: '#94A3B8', 'stroke-width': 1, 'stroke-dasharray': '3 3' }));

    var cand = [];
    if (p.q !== null && p.q !== undefined && g.hasQ) cand.push({ y: g.YQ(p.q), c: C_Q, tint: T_Q, txt: T('legend_q').split(' (')[0] + ' ' + fmtQ(p.q) });
    if (p.f !== null && p.f !== undefined && g.hasF) cand.push({ y: g.YF(p.f), c: C_P, tint: T_P, txt: (t.isTotal ? T('avg_pressure') : T('legend_p').split(' (')[0]) + ' ' + fmtP(p.f) });
    cand.forEach(function (c) {
      host.appendChild(el('circle', { cx: px, cy: c.y.toFixed(1), r: 3.8, fill: c.c, stroke: '#fff', 'stroke-width': 1.8 }));
    });
    if (!cand.length) return;

    var rows = cand;
    if (touchY !== null && touchY !== undefined) {
      var near = cand.filter(function (c) { return Math.abs(c.y - touchY) <= 26; });
      if (near.length) rows = near;
      else rows = [cand.reduce(function (a, b) { return Math.abs(a.y - touchY) <= Math.abs(b.y - touchY) ? a : b; })];
    }

    var tip = el('g', { id: 'trendTip' });
    var dayT = el('text', { x: 0, y: 0, 'font-size': 10.5, 'font-weight': 700, fill: '#FFFFFF', opacity: '.88' });
    dayT.textContent = E.dateLabel(p.day, true);
    tip.appendChild(dayT);
    rows.forEach(function (r, k) {
      var tx = el('text', { x: 0, y: 15 * (k + 1), 'font-size': 10.5, 'font-weight': 700, fill: r.tint });
      tx.textContent = r.txt;
      tip.appendChild(tx);
    });
    host.appendChild(tip);

    var texts = Array.prototype.slice.call(tip.querySelectorAll('text'));
    var maxW = 0;
    texts.forEach(function (tx) { maxW = Math.max(maxW, tx.getBBox().width); });
    texts.forEach(function (tx) { tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('x', (maxW / 2).toFixed(1)); });

    var bb = tip.getBBox();
    var padX = 9, padY = 7;
    var w = Math.max(bb.width + padX * 2, 86), h = bb.height + padY * 2;
    var left = Math.max(3, Math.min(W - 3 - w, px - w / 2));
    var topY = Math.min.apply(null, rows.map(function (r) { return r.y; }));
    var botY = Math.max.apply(null, rows.map(function (r) { return r.y; }));
    var top = topY - h - 12;
    if (top < 2) top = Math.min(Y1 - h + 6, botY + 12);
    if (top < 2) top = 2;
    host.insertBefore(el('rect', { x: left.toFixed(1), y: top.toFixed(1), width: w.toFixed(1), height: h.toFixed(1), rx: 9, ry: 9, fill: '#0F2C4A', 'fill-opacity': '.95' }), tip);
    tip.setAttribute('transform', 'translate(' + (left + padX - bb.x).toFixed(1) + ',' + (top + padY - bb.y).toFixed(1) + ')');
  }

  function statsHTML(t) {
    function mm(arr) {
      var v = arr.filter(function (x) { return x !== null && x !== undefined; });
      if (!v.length) return [null, null];
      return [Math.max.apply(null, v), Math.min.apply(null, v)];
    }
    var q = mm(t.points.map(function (p) { return p.q; }));
    var f = mm(t.points.map(function (p) { return p.f; }));
    return '<div class="grid2">' +
      '<div class="stat"><div class="s-label">' + esc(T('stat_max_q')) + '</div><div class="s-value">' + fmtQ(q[0]) + '</div><div class="s-label">' + esc(T('stat_min')) + ' ' + fmtQ(q[1]) + '</div></div>' +
      '<div class="stat"><div class="s-label">' + esc(T('stat_max_p')) + '</div><div class="s-value">' + fmtP(f[0]) + '</div><div class="s-label">' + esc(T('stat_min')) + ' ' + fmtP(f[1]) + '</div></div>' +
      '</div>';
  }

  function infoHTML(t, pick) {
    var p = (pick !== null && pick !== undefined) ? t.points[pick] : t.points[t.points.length - 1];
    if (!p) return '';
    return '<span class="ti-day">' + esc(E.dateLabel(p.day, true)) + '</span>' +
      '<span class="ti-item"><i style="background:' + C_Q + '"></i>' + esc(T('legend_q').split(' (')[0]) + ' ' + fmtQ(p.q) + '</span>' +
      '<span class="ti-item"><i style="background:' + C_P + '"></i>' + esc(t.isTotal ? T('avg_pressure') : T('legend_p').split(' (')[0]) + ' ' + fmtP(p.f) + '</span>';
  }

  function groupLabel(id) {
    var gs = (E.groups || []);
    for (var i = 0; i < gs.length; i++) if (String(gs[i].id).toUpperCase() === String(id).toUpperCase()) return gs[i].en || gs[i].id;
    return id;
  }

  function view(state) {
    syncColors();
    var key = state.trendWell || '__total__';
    var range = state.trendRange === 0 ? 0 : (state.trendRange || 30);
    var t = E.trend(state.data, key, range);
    if (!t || !t.points.length) return '<div class="empty"><h3>' + esc(T('trend_empty')) + '</h3></div>';
    var title = t.isTotal ? T('total_well') : (String(key).indexOf('g:') === 0 ? groupLabel(String(key).slice(2)) : key);
    var sub = (range ? T('last_n_days', { n: range }) : T('all_period', { n: t.points.length })) +
      ' · ' + esc(E.shortDate(t.points[0].day)) + ' → ' + esc(E.shortDate(t.points[t.points.length - 1].day));
    return '<div class="card trend-card">' +
      '<div class="card-head"><div><h2>' + esc(title) + '</h2><div class="hint" style="margin-top:2px">' + sub + '</div></div>' +
      '<button class="chip" id="trendReset" data-act="trendreset" style="display:none">' + esc(T('trend_reset')) + '</button>' +
      '</div>' +
      '<div class="legend">' +
      '<span class="lg"><i style="background:' + C_Q + '"></i>' + esc(T('legend_q')) + (hasQ(t) ? '' : T('no_reading')) + '</span>' +
      '<span class="lg"><i style="background:' + C_P + '"></i>' + esc(T(t.isTotal ? 'legend_p_avg' : 'legend_p')) + (hasF(t) ? '' : T('no_reading')) + '</span>' +
      '</div>' +
      '<div id="trendChart">' + chartSVG(t, state.trendZoom) + '</div>' +
      '<div class="trend-info" id="trendInfo">' + infoHTML(t, null) + '</div>' +
      '<div class="chart-exp"><span class="ce-label">' + esc(T('chart_export')) + '</span>' +
      '<button class="chip" data-act="chartjpg">JPG</button>' +
      '<button class="chip" data-act="chartpdf">PDF</button>' +
      '</div>' +
      '</div>' +
      '<div class="segments" style="margin-top:2px">' +
      '<button class="' + (range === 30 ? 'on' : '') + '" data-act="trendrange" data-range="30">' + esc(T('range_30')) + '</button>' +
      '<button class="' + (range === 0 ? 'on' : '') + '" data-act="trendrange" data-range="0">' + esc(T('range_all')) + '</button>' +
      '</div>' +
      statsHTML(t) +
      '<div class="foot">' + esc(T('trend_hint')) + '<br>' + esc(t.isTotal ? T('trend_total_note') : T('trend_src')) + '</div>' +
      '<div class="trend-pad" aria-hidden="true"></div>';
  }

  function bind(state, update) {
    syncColors();
    var svg = document.getElementById('trendSvg');
    var host = document.getElementById('trendPickHost');
    var body = document.getElementById('trendBody');
    if (!svg || !host || !body) return;
    var t = E.trend(state.data, state.trendWell || '__total__', state.trendRange === 0 ? 0 : (state.trendRange || 30));
    var n = t.points.length;
    var z = { a: 0, b: n - 1 };
    if (state.trendZoom && state.trendZoom.b - state.trendZoom.a >= MINSPAN) { z.a = state.trendZoom.a; z.b = state.trendZoom.b; }
    var info = document.getElementById('trendInfo');
    var resetBtn = document.getElementById('trendReset');
    var pointers = {}, ids = [];
    var dragging = false, pinching = false, pinch0 = null;
    var downAt = null, moved = false;

    function g() { return geom(t, z.a, z.b); }
    function rect() { return svg.getBoundingClientRect(); }
    function idxAt(clientX) {
      var r = rect();
      if (!r.width) return z.a;
      var vx = ((clientX - r.left) / r.width) * W;
      return z.a + ((vx - X0) / (X1 - X0)) * (z.b - z.a);
    }
    function zoomed() { return z.b - z.a < n - 1.5; }
    function syncReset() { if (resetBtn) resetBtn.style.display = zoomed() ? '' : 'none'; }
    function redraw() {
      body.innerHTML = bodyHTML(t, z.a, z.b);
      emptyNode(host);
      state.trendPick = null;
      state.trendZoom = zoomed() ? { a: z.a, b: z.b } : null;
      syncReset();
      if (info) info.innerHTML = infoHTML(t, null);
    }
    function show(p) {
      state.trendPick = p.i;
      drawPick(t, g(), host, p.i, p.vy);
      if (info) info.innerHTML = infoHTML(t, p.i);
    }
    function hide() {
      state.trendPick = null;
      emptyNode(host);
      if (info) info.innerHTML = infoHTML(t, null);
    }
    syncReset();
    if (state.trendPick !== null && state.trendPick !== undefined) drawPick(t, g(), host, state.trendPick, null);

    function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy) || 1; }
    function mid(a, b) { return (a.x + b.x) / 2; }

    svg.addEventListener('pointerdown', function (e) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (ids.indexOf(e.pointerId) < 0) ids.push(e.pointerId);
      try { svg.setPointerCapture(e.pointerId); } catch (err) {}
      if (ids.length >= 2) {
        pinching = true; dragging = false; hide();
        var a = pointers[ids[0]], b = pointers[ids[1]];
        pinch0 = { d: dist(a, b), mid: mid(a, b), za: z.a, zb: z.b, midIdx: idxAt(mid(a, b)) };
      } else {
        dragging = true;
        moved = false;
        downAt = { x: e.clientX, y: e.clientY };
        var p = at(e.clientX, e.clientY);
        if (p) show(p);
      }
      e.preventDefault();
    });

    function at(clientX, clientY) {
      var r = rect();
      if (!r.width || !n) return null;
      var vy = ((clientY - r.top) / r.height) * H;
      var i = Math.round(idxAt(clientX));
      return { i: clamp(i, 0, n - 1), vy: vy };
    }

    svg.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinching && ids.length >= 2 && pinch0) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var span0 = pinch0.zb - pinch0.za;
        var span = clamp(span0 * (pinch0.d / dist(a, b)), MINSPAN, n - 1);
        var frac = (pinch0.midIdx - pinch0.za) / span0;
        var na = pinch0.midIdx - frac * span;
        var r = rect();
        if (r.width) na -= ((mid(a, b) - pinch0.mid) / r.width) * span;
        na = clamp(na, 0, n - 1 - span);
        z.a = na; z.b = na + span;
        redraw();
        e.preventDefault();
        return;
      }
      if (!dragging) return;
      if (downAt && Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y) > 8) moved = true;
      var p = at(e.clientX, e.clientY);
      if (p) show(p);
      e.preventDefault();
    });

    function up(e) {
      delete pointers[e.pointerId];
      var k = ids.indexOf(e.pointerId);
      if (k >= 0) ids.splice(k, 1);
      if (ids.length < 2) { pinching = false; pinch0 = null; }
      /* اللمسة الواحدة لازم تسيب النقطة ظاهرة: قبل كده كان pointerup بيمسحها
         في نفس اللحظة، فالصباع ما كانش بيشوف حاجة. بنمسح بس بعد سحب فعلي. */
      if (!ids.length) { dragging = false; if (moved && state.trendPick !== null) hide(); }
    }
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('lostpointercapture', up);
  }

  global.TrendUI = { view: view, bind: bind, chart: chartSVG, geom: geom };
})(typeof globalThis !== 'undefined' ? globalThis : this);
