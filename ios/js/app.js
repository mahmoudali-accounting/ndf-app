/* واجهة تطبيق آبار نيدوكو */
(function () {
  'use strict';
  var esc = window.NDFUtil.esc;
  var E = window.Engine, S = window.Store, I = window.I18N;
  function T(k, v) { return I ? I.t(k, v) : k; }

  // نسخة العرض: نفس الكود، بس مفيش استيراد ولا تصدير ولا مسح ولا تعديل.
  var RO = !!(window.AM_FEED && window.AM_FEED.readonly);
  var RO_BLOCKED = {
    import: 1, doimport: 1, backupimport: 1, backupexport: 1,
    reset: 1, clear: 1, saveamfeed: 1, saveurl: 1
  };

  var state = {
    tab: 'home', day: null, data: null, model: null, pending: null, sync: { status: 'idle' },
    trendWell: null, trendRange: 30, trendPick: null, trendZoom: null, group: null,
    chatMsgs: [], voice: null
  };

  var SVG = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
    days: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>',
    import: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11"/><path d="M7.5 9.5 12 14l4.5-4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15l4-5 3 3 4-6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H8l-4 3v-6.5A8 8 0 0 1 12 4h1a8 8 0 0 1 8 8z"/><path d="M8.5 11h7"/><path d="M8.5 14.5h4"/></svg>',
    bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4"/><circle cx="9.5" cy="13" r="1"/><circle cx="14.5" cy="13" r="1"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>',
    spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5a4 4 0 0 1 0 5"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="9"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.5 20a1.8 1.8 0 0 0 3 0"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5"/><path d="M21 9.5l-5 5"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4.5l12 7.5-12 7.5z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/></svg>'
  };
  window.SVG = SVG;

  function fmtTrim(n) { return I ? I.trimNum(n, 2) : String(n); }
  function q(n) { return n === null || n === undefined ? '—' : E.fmt(n); }
  function unit(n, one, many) { return T(n === 1 ? one : many); }
  function diffCls(n) { return n === null || n === undefined ? '' : n > 0 ? 'ok' : n < 0 ? 'bad' : ''; }

  /* ---------------- مجموعات الآبار — كل الأرقام من شيت نورس ---------------- */
  function groupName(id) {
    var gs = (E.groups || []);
    for (var i = 0; i < gs.length; i++) if (gs[i].id === id) return gs[i].en;
    return id || '';
  }
  function groupStats() {
    var data = state.data || {}, days = data.days || {};
    var keys = Object.keys(days).sort();
    if (!keys.length) return { list: [], day: null, prevDay: null };
    var day = (state.model && state.model.day && days[state.model.day]) ? state.model.day : keys[keys.length - 1];
    var idx = keys.indexOf(day);
    var prev = idx > 0 ? keys[idx - 1] : null;
    var b = days[day] || {}, pb = prev ? (days[prev] || {}) : {};
    var list = (E.groups || []).map(function (g) {
      return { id: g.id, name: g.en, wells: [], q: 0, n: 0, prevQ: 0, nPrev: 0 };
    });
    var byId = {};
    list.forEach(function (o) { byId[o.id] = o; });
    Object.keys(b).sort().forEach(function (w) {
      var gid = E.groupOf(w);
      if (!gid || !byId[gid]) return;
      byId[gid].wells.push(w);
      var v = b[w];
      if (v && v.q !== null && v.q !== undefined) { byId[gid].q += v.q; byId[gid].n++; }
    });
    list.forEach(function (o) {
      o.wells.forEach(function (w) {
        var pv = pb[w];
        if (pv && pv.q !== null && pv.q !== undefined) { o.prevQ += pv.q; o.nPrev++; }
      });
      o.q = Math.round(o.q * 10) / 10;
      o.prevQ = Math.round(o.prevQ * 10) / 10;
      o.diff = (o.n && o.nPrev === o.n) ? Math.round((o.q - o.prevQ) * 10) / 10 : null;
    });
    return { list: list, day: day, prevDay: prev };
  }
  function sparkSVG(vals, w, h) {
    var pts = [], v = [];
    for (var i = 0; i < vals.length; i++) if (vals[i] !== null && vals[i] !== undefined) v.push(vals[i]);
    if (v.length < 2) return '';
    var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
    if (mn === mx) { mn -= 1; mx += 1; }
    mn = Math.max(0, mn - (mx - mn) / 3);
    for (var k = 0; k < vals.length; k++) {
      var x = (vals.length === 1 ? 0 : (k / (vals.length - 1))) * (w - 3) + 1.5;
      if (vals[k] === null || vals[k] === undefined) continue;
      var y = h - 2 - ((vals[k] - mn) / (mx - mn)) * (h - 4);
      pts.push(x.toFixed(1) + ',' + y.toFixed(1));
    }
    if (pts.length < 2) return '';
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  }
  function groupChart(gid) {
    var t = E.trend(state.data, 'g:' + gid, 30);
    if (!t) return '';
    var pts = [];
    for (var i = 0; i < t.points.length; i++) if (t.points[i].q !== null && t.points[i].q !== undefined) pts.push(t.points[i]);
    if (pts.length < 2) return '';
    var W = 320, H = 96, vals = pts.map(function (p) { return p.q; });
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    if (mn === mx) { mn -= 1; mx += 1; }
    mn = Math.max(0, mn - (mx - mn) / 3);
    var d = '', area = '';
    pts.forEach(function (p, k) {
      var x = 96 + (k / (pts.length - 1)) * (W - 112);
      var y = H - 14 - ((p.q - mn) / (mx - mn)) * (H - 30);
      d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
    });
    area = d + 'L' + (96 + (W - 112)).toFixed(1) + ' ' + (H - 14) + ' L96 ' + (H - 14) + ' Z';
    return '<div class="grp-chart"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="96" direction="ltr">' +
      '<path d="' + area + '" fill="var(--chart-q-soft, #9CC7E4)" opacity="0.35" stroke="none"/>' +
      '<path d="' + d.trim() + '" fill="none" stroke="var(--p)" stroke-width="2" stroke-linejoin="round"/>' +
      '<text x="4" y="11" class="grp-axis" text-anchor="start" direction="ltr">' + esc(E.fmt(mx)) + '</text>' +
      '<text x="4" y="' + (H - 24) + '" class="grp-axis" text-anchor="start" direction="ltr">' + esc(E.fmt(mn)) + '</text>' +
      '<text x="96" y="' + (H - 4) + '" class="grp-axis" text-anchor="start" direction="ltr">' + esc(E.shortDate(pts[0].day)) + '</text>' +
      '<text x="' + (W - 6) + '" y="' + (H - 3) + '" class="grp-axis" text-anchor="end" direction="ltr">' + esc(E.shortDate(pts[pts.length - 1].day)) + '</text>' +
      '</svg></div>';
  }
  function groupsHTML() {
    var st = groupStats();
    if (!st.list.length) return '';
    return '<div class="hero2 grp-grid">' + st.list.map(function (g) {
      if (g.n > 0) {
        return heroCard({
          title: g.name,
          sub: T('grp_wells_n', { n: g.n }),
          q: g.q,
          prev: g.nPrev === g.n ? g.prevQ : null,
          diff: g.diff,
          day: st.day,
          href: '#/group/' + g.id,
          act: 'group',
          icon: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v8M8 12h8'
        }).replace('<a class="blk hero', '<a data-group="' + g.id + '" class="blk hero').replace(/ href="[^"]*"/, '');
      }
      // مجموعة مش موجودة في تقرير نوروس (بلطيم / أبو ماضي): بنعرض آخر رقم من تقرير التراكينج
      var t = trackGroupTotals(g.id);
      return heroCard({
        title: g.name,
        sub: T('grp_from_track'),
        q: t.q, prev: t.prev,
        diff: (t.q !== null && t.q !== undefined && t.prev !== null && t.prev !== undefined) ? Math.round((t.q - t.prev) * 10) / 10 : null,
        day: t.day,
        href: 'tracking/index.html?embed=1#/wells/' + String(g.id).toLowerCase(),
        icon: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v8M8 12h8'
      });
    }).join('') + '</div>';
  }
  function groupHTML(m) {
    var gid = state.group;
    var st = groupStats();
    var g = null;
    for (var i = 0; i < st.list.length; i++) if (st.list[i].id === gid) g = st.list[i];
    if (!g) return '<div class="empty"><h3>' + esc(T('no_data')) + '</h3></div>';
    var cls = g.diff === null || !g.diff ? 'flat' : g.diff > 0 ? 'up' : 'down';
    var days = (state.data && state.data.days) || {};
    var b = days[st.day] || {}, pb = st.prevDay ? (days[st.prevDay] || {}) : {};
    var h = '<div class="card grp-card">' +
      '<div class="card-head"><h2>' + esc(g.name) + '</h2>' +
      '<span class="grp-n">' + esc(T('grp_wells_n', { n: g.n })) + '</span>' +
      '<button class="chip grp-trend" data-act="trend" data-well="g:' + esc(gid) + '" title="' + esc(T('trend_month')) + '">' + SVG.chart + '</button></div>' +
      '<div class="grp-total"><span class="grp-v">' + q(g.q) + '<small>SCM</small></span>' +
      '<span class="b-d ' + cls + '">' + (g.diff === null ? '—' : E.fmtSigned(g.diff)) + '</span>' +
      '</div>' +
      '<div class="grp-day">' + esc(st.day ? E.dateLabel(st.day) : '—') + '</div>' +
      groupChart(gid) +
      '<div class="grp-src">' + esc(T('grp_from_noros')) + '</div>' +
      '</div>';
    h += '<div class="section-title">' + esc(T('grp_wells_title')) + ' · ' + esc(String(g.wells.length)) + '</div>';
    h += '<div class="list">' + g.wells.map(function (w) {
      var v = b[w] || {}, pv = pb[w] || {};
      var qv = v.q === undefined ? null : v.q, pvv = pv.q === undefined ? null : pv.q;
      var d = (qv !== null && pvv !== null) ? Math.round((qv - pvv) * 10) / 10 : null;
      return '<div class="row"><span class="r-main"><span class="r-title">' + esc(w) + '</span>' +
        '<span class="r-sub">' + esc(T('grp_prev')) + ': ' + q(pvv) + '</span></span>' +
        '<span class="r-end"><span class="r-amount">' + q(qv) + '</span>' +
        (d === null ? '' : '<span class="wrow-diff ' + diffCls(d) + '">' + E.fmtSigned(d) + '</span>') + '</span>' +
        '<button class="wrow-trend" data-act="trend" data-well="' + esc(w) + '" title="' + esc(T('trend_month')) + '">' + SVG.chart + '</button></div>';
    }).join('') + '</div>';
    return h;
  }

  // الحفظ ممكن يفشل (مساحة الجهاز مليانة). اللي بينده بيقول للمستخدم، عشان
  // رسالة النجاح متغطّيش التحذير.
  function saveData() { return S.save(state.data); }

  function toast(msg, bad) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.className = 'toast'; }, 2800);
  }

  function refresh() { state.model = E.build(state.data, state.day); }

  /* ---------------- التحديث الأوتوماتيك ---------------- */
  function whenLabel(iso) { return iso ? I.timeLabel(iso) : '—'; }
  function reasonText(e) {
    var c = e && e.code;
    if (c === 'NO_NET') return T('r_no_net');
    if (c === 'TIMEOUT') return T('r_timeout');
    if (c === 'HTTP') return T('r_http', { d: e.detail || '' });
    if (c === 'EMPTY') return T('r_empty');
    if (c === 'PARSE') return T('r_parse');
    if (c === 'NO_URL') return T('r_nourl');
    if (c === 'NOT_FEED') return T('r_notfeed');
    if (c === 'REVOKED') return T('r_revoked');
    if (c === 'DECRYPT') return T('r_decrypt');
    if (c === 'NO_CRYPTO') return T('r_decrypt');
    return T('r_bad');
  }
  function feedUrl() {
    if (window.AM_FEED && window.AM_FEED.url) return window.AM_FEED.url;
    return (state.data && state.data.meta && state.data.meta.feedUrl) || (window.Feed ? window.Feed.DEFAULT_URL : '');
  }
  function syncBar() {
    var s = state.sync || { status: 'idle' }, cls = 'syncbar', txt;
    if (s.status === 'busy') { cls += ' busy'; txt = T('sync_busy'); }
    else if (s.status === 'ok') { cls += ' ok'; txt = T('sync_ok', { t: whenLabel(s.at) }); }
    else if (s.status === 'fail') { cls += ' warn'; txt = T('sync_fail', { r: reasonText(s.err) }); }
    else txt = T('sync_idle');
    return '<button class="' + cls + '" data-act="sync"><span class="dot"></span><span class="sb-txt">' + esc(txt) + '</span></button>';
  }
  function syncStatusText() {
    var s = state.sync || { status: 'idle' };
    var last = state.data.meta && state.data.meta.lastSync;
    if (s.status === 'busy') return T('sync_doing');
    if (s.status === 'ok') return T('sync_done', { t: whenLabel(s.at), a: s.added, u: s.updated });
    if (s.status === 'fail') return T('sync_failed', { r: reasonText(s.err) }) + (last ? T('sync_lastok', { t: whenLabel(last) }) : '');
    return last ? T('sync_lastok_only', { t: whenLabel(last) }) : T('sync_never');
  }
  function syncNow(manual, isRetry) {
    if (state.sync && state.sync.status === 'busy') return;
    var url = feedUrl();
    state.sync = { status: 'busy' };
    if (state.tab === 'home') render();
    window.Feed.fetch(url).then(function (text) {
      var parsed = window.Feed.parse(text, state.data.wells);
      if (!parsed.records.length) throw { code: 'EMPTY' };
      var anyQty = parsed.records.some(function (r) { return r.q !== null && r.q !== undefined; });
      if (!anyQty) throw { code: 'PARSE' };
      var out = S.mergeFeed(state.data, parsed.records);
      state.data.meta.feedUrl = url;
      state.data.meta.lastSync = new Date().toISOString();
      var saved = saveData();
      state.sync = { status: 'ok', at: state.data.meta.lastSync, added: out.added, updated: out.updated, latest: out.latest, saved: saved };
      if (manual || !state.day) state.day = null;
      refresh(); render();
      if (!saved) toast(T('save_failed'), true);
      else if (manual) toast(T('updated_feed', { n: out.added }));
    }).catch(function (e) {
      /* مفتاح الفيد ممكن يكون قديم (البوابة غيّرت المفتاح). في وضع البوابة بنسأل
         السيرفر فورًا مرة واحدة ونجرب تاني — التوكن موجود، فمفيش PIN ومفيش مسح بيانات. */
      if (!isRetry && e && (e.code === 'DECRYPT' || e.code === 'NOT_ENCRYPTED' || e.code === 'NO_KEY') &&
          window.NDFGateNet && NDFGateNet.url && NDFGateNet.url() && NDFGateNet.token && NDFGateNet.token()) {
        state.sync = { status: 'busy' };
        if (state.tab === 'home') render();
        NDFGateNet.refresh(window.NDFActivate && NDFActivate.deviceId ? NDFActivate.deviceId() : '')
          .then(function (r) {
            if (r && r.ok) { state.sync = { status: 'idle' }; syncNow(manual, true); return; }
            fail(e);
          }, function () { fail(e); });
        return;
      }
      fail(e);
    });
    function fail(e) {
      state.sync = { status: 'fail', err: e };
      render();
      if (manual) toast(reasonText(e), true);
    }
  }

  function brandBar() {
    return '<header class="topbar brandonly"><div class="tb-text"><div class="tb-brand">' + esc(T('app_title')) + '</div>' +
      '<div class="tb-by">' + esc(T('app_by')) + '</div></div></header>';
  }

  function topbar() {
    var m = state.model, title, sub = '';
    if (state.tab === 'home') { title = T('sub_report'); sub = m ? E.dateLabel(m.day, true) : T('no_data'); }
    else if (state.tab === 'days') { title = T('tab_days'); }
    else if (state.tab === 'group') { title = groupName(state.group); sub = T('grp_sub'); }
    else if (state.tab === 'chat') { title = T('tab_chat'); }
    else if (state.tab === 'reminders') { title = T('tab_reminders'); }
    else if (state.tab === 'shrink') { title = T('shrink_title'); }
    else if (state.tab === 'trend') {
      var tw = state.trendWell;
      if (!tw || tw === 'null' || tw === 'undefined') tw = '__total__';
      if (String(tw).indexOf('g:') === 0) title = T('trend_grp', { w: groupName(String(tw).slice(2)) });
      else if (tw === '__total__') title = T('hero_trend');
      else title = T('trend_well', { w: tw });
      sub = T('trend_sub');
    } else { title = T('settings'); }
    var extra = '';
    if (state.tab === 'home' && m && !m.isLatest) extra = '<button class="icon-btn" data-act="latest" title="' + esc(T('last_report')) + '">' + SVG.days + '</button>';
    var back = state.tab === 'home' ? '' : '<button class="icon-btn" data-act="backhome" title="' + esc(T('back')) + '">' + SVG.back + '</button>';
    return '<header class="topbar">' + back +
      '<div class="tb-text">' + (state.tab === 'tracking' ? '' : '<div class="tb-brand">' + esc(T('app_title')) + '</div><div class="tb-by">' + esc(T('app_by')) + '</div>') + '<h1>' + esc(title) + '</h1>' +
      (sub ? '<p class="tb-sub">' + esc(sub) + '</p>' : '') + '</div>' +
      extra +
      (state.tab === 'trend' || state.tab === 'chat' ? '' : '<button class="icon-btn" data-act="import" title="' + esc(T('import_report')) + '">' + SVG.import + '</button>') +
      '</header>';
  }

  // رقم نيدوكو واحد في كل مكان: المطبوع من التراكينج لو متاح، وإلا مجموع الموديل.
  // آبار التراكينج (بلطيم / أبو ماضي / Q-R): آخر يومين من كاش تابة التراكينج
  function trackWellSeries() {
    var txt = null;
    try { txt = localStorage.getItem('am_track_feed_cache_v1'); } catch (e) { txt = null; }
    var out = { days: [], vals: {} };
    if (!txt) return out;
    var lines = String(txt).replace(/\r/g, '').split('\n');
    var days = {};
    for (var i = 1; i < lines.length; i++) {
      var c = lines[i].split(',');
      if (c.length < 6) continue;
      var day = (c[0] || '').replace(/"/g, '');
      var kind = (c[1] || '').replace(/"/g, '');
      var name = (c[3] || '').replace(/"/g, '');
      var val = parseFloat((c[4] || '').replace(/"/g, ''));
      if (kind !== 'well' || !day || !name || !isFinite(val)) continue;
      days[day] = 1;
      (out.vals[name] = out.vals[name] || {})[day] = val;
    }
    out.days = Object.keys(days).sort();
    return out;
  }
  // كل الآبار: نوروس (آخر يوم عنده) + آبار التراكينج اللي مش في نوروس (آخر يوم عند التراكينج)
  function allMovers(m) {
    var rows = [], seen = {};
    (m.rows || []).forEach(function (r) {
      seen[r.name] = 1;
      if (r.qDiff !== null && r.qDiff !== undefined && r.qDiff !== 0) {
        rows.push({ name: r.name, diff: r.qDiff, day: m.day, src: 'noros' });
      }
    });
    var t = trackWellSeries();
    if (t.days.length > 1) {
      var d1 = t.days[t.days.length - 1], d0 = t.days[t.days.length - 2];
      Object.keys(t.vals).forEach(function (w) {
        if (seen[w]) return;
        var a = t.vals[w][d1], b = t.vals[w][d0];
        if (a === undefined || b === undefined) return;
        var d = Math.round((a - b) * 10) / 10;
        if (d !== 0) rows.push({ name: w, diff: d, day: d1, src: 'track' });
      });
    }
    return rows;
  }
  function moversHTML(m) {
    var rows = allMovers(m);
    if (!rows.length) return '';
    var up = rows.filter(function (r) { return r.diff > 0; }).sort(function (a, b) { return b.diff - a.diff; }).slice(0, 3);
    var down = rows.filter(function (r) { return r.diff < 0; }).sort(function (a, b) { return a.diff - b.diff; }).slice(0, 3);
    function line(r, dir) {
      return '<div class="mv"><span class="mv-name">' + esc(r.name) +
        '<small class="mv-day">' + esc(E.shortDate(r.day)) + '</small></span>' +
        '<span class="mv-val ' + (dir > 0 ? 'ok' : 'bad') + '">' + E.fmtSigned(r.diff) + '</span></div>';
    }
    var h = '<div class="card"><div class="card-head"><h2>' + esc(T('biggest_move')) + '</h2>' +
      '<span class="mv-note">' + esc(T('movers_note')) + '</span></div>';
    if (up.length) h += '<div class="mv-head ok">' + esc(T('up')) + '</div>' + up.map(function (r) { return line(r, 1); }).join('');
    if (down.length) h += '<div class="mv-head bad">' + esc(T('down')) + '</div>' + down.map(function (r) { return line(r, -1); }).join('');
    return h + '</div>';
  }

  function wellRow(r) {
    var sub;
    if (r.status === 'no_source') sub = T('no_source_qty');
    else if (r.status === 'missing_today') sub = T('missing_today');
    else if (r.status === 'missing_prev') sub = T('missing_prev');
    else sub = T('qty_yesterday', { v: q(r.qPrev) });
    var press = (r.f !== null || r.fPrev !== null)
      ? (r.fPrev !== null ? T('pressure_prev', { v: fmtTrim(r.f), p: fmtTrim(r.fPrev) }) : T('pressure', { v: fmtTrim(r.f) }))
      : T('pressure_none');
    var badge = '';
    if (r.status === 'missing_today') badge = '<span class="pill warn">' + esc(T('badge_missing')) + '</span>';
    else if (r.status === 'no_source') badge = '<span class="pill">' + esc(T('badge_noqty')) + '</span>';
    else if (r.qDiff !== null) badge = '<span class="wrow-diff ' + diffCls(r.qDiff) + '">' + E.fmtSigned(r.qDiff) + '</span>';
    return '<div class="wrow-wrap"><button class="row wrow" data-act="well" data-well="' + esc(r.name) + '">' +
      '<span class="r-main"><span class="r-title">' + esc(r.name) + ' ' + badge + '</span>' +
      '<span class="r-sub">' + esc(press) + ' · ' + esc(sub) + '</span></span>' +
      '<span class="r-end"><span class="r-amount">' + q(r.q) + '</span>' +
      '<span class="r-sub r-n">' + (r.n ? r.n + ' ' + unit(r.n, 'unit_reading', 'unit_readings') : (r.status === 'missing_today' && r.qPrev !== null ? T('yesterday') + ' ' + q(r.qPrev) : '—')) + '</span></span>' +
      '</button>' +
      '<button class="wrow-trend" data-act="trend" data-well="' + esc(r.name) + '" title="' + esc(T('trend_month')) + '">' + SVG.chart + '</button></div>';
  }

  var TEN = function (k, v) { return window.I18N && window.I18N.tEn ? window.I18N.tEn(k, v) : T(k, v); };

  // Sheet totals for one well group, straight out of the tracking module's own
  // day history (the number the tracking card shows), latest two days.
  // مجموع المجموعة: الأولوية لتاريخ التطبيق، ولو لسه مفيش تاريخ (جهاز جديد أو
  // أول تشغيل) بنقراه من نفس تبويب التراكينج اللي صفحة التراكينج بتحفظه، عشان
  // الكارت يقرأ نفس الرقم المطبوع في الشيت مش شرطة.
  // أرقام البلوكات (سيلز جاز / رو جاز ...) من نفس كاش الفيد، عشان الكارت
  // اللي فوق يورّي الكمية زي صفحة التراكينج.
  function feedBlockTotals(id) {
    var out = { q: null, prev: null, day: null };
    var txt = null;
    try { txt = localStorage.getItem('am_track_feed_cache_v1'); } catch (e) { txt = null; }
    if (!txt) return out;
    var byDay = {};
    var lines = String(txt).replace(/\r/g, '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      var p = lines[i].split(',').map(function (x) { return x.replace(/^"|"$/g, '').trim(); });
      if (p.length < 5 || p[1] !== 'block' || p[3] !== id) continue;
      var v = parseFloat(p[4]);
      if (!isFinite(v)) continue;
      byDay[p[0]] = v;
    }
    var days = Object.keys(byDay).sort();
    if (!days.length) return out;
    out.day = days[days.length - 1];
    out.q = byDay[out.day];
    if (days.length > 1) out.prev = byDay[days[days.length - 2]];
    return out;
  }

  function feedGroupTotals(id) {
    var out = { q: null, prev: null, day: null };
    var txt = null;
    try { txt = localStorage.getItem('am_track_feed_cache_v1'); } catch (e) { txt = null; }
    if (!txt) return out;
    var byDay = {};
    var lines = String(txt).replace(/\r/g, '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      var p = lines[i].split(',').map(function (x) { return x.replace(/^"|"$/g, '').trim(); });
      if (p.length < 5 || p[1] !== 'group' || p[2] !== id) continue;
      var v = parseFloat(p[4]);
      if (!isFinite(v)) continue;
      byDay[p[0]] = v;
    }
    var days = Object.keys(byDay).sort();
    if (!days.length) return out;
    out.day = days[days.length - 1];
    out.q = byDay[out.day];
    if (days.length > 1) out.prev = byDay[days[days.length - 2]];
    return out;
  }

  function trackGroupTotals(id) {
    var out = { q: null, prev: null, day: null };
    try {
      var h = JSON.parse(localStorage.getItem('am_track_hist_v1') || '{}');
      var days = Object.keys(h)
        .filter(function (d) {
          var t = h[d] && h[d].totals ? h[d].totals[id] : null;
          return t !== null && t !== undefined && isFinite(t);
        })
        .sort();
      if (days.length) {
        out.day = days[days.length - 1];
        out.q = h[out.day].totals[id];
        if (days.length > 1) out.prev = h[days[days.length - 2]].totals[id];
      }
    } catch (e) {}
    if (out.q === null || out.q === undefined) {
      try { out = feedGroupTotals(id); } catch (e2) {}
    }
    return out;
  }

  // سطر واحد من فيد التراكينج (بلوك أو صف) بأحدث يوم واليوم اللي قبله.
  function feedSeries(kind, group, name) {
    var out = { q: null, prev: null, day: null };
    var txt = null;
    try { txt = localStorage.getItem('am_track_feed_cache_v1'); } catch (e) { txt = null; }
    if (!txt) return out;
    var byDay = {};
    var lines = String(txt).replace(/\r/g, '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      var p = lines[i].split(',').map(function (x) { return x.replace(/^"|"$/g, '').trim(); });
      if (p.length < 5 || p[1] !== kind || p[2] !== group || p[3] !== name) continue;
      var v = parseFloat(p[4]);
      if (!isFinite(v)) continue;
      byDay[p[0]] = v;
    }
    var days = Object.keys(byDay).sort();
    if (!days.length) return out;
    out.day = days[days.length - 1];
    out.q = byDay[out.day];
    if (days.length > 1) out.prev = byDay[days[days.length - 2]];
    return out;
  }

  // One shape for the two top cards: quantity, its date, and the change on
  // yesterday with the same colour language as the rest of the app.
  function heroCard(o) {
    var diff = o.diff !== undefined ? o.diff
      : (o.q !== null && o.q !== undefined && o.prev !== null && o.prev !== undefined ? o.q - o.prev : null);
    var cls = diff === null || !diff ? 'flat' : diff > 0 ? 'up' : 'down';
    return '<a class="blk hero' + (o.cls ? ' ' + o.cls : '') + '" href="' + o.href + '"' + (o.act ? ' data-act="' + o.act + '"' : '') + '>' +
      '<span class="b-ico"><svg viewBox="0 0 24 24"><path d="' + o.icon + '"/></svg></span>' +
      '<span class="b-main"><span class="b-t">' + esc(o.title) + '</span>' +
      '<span class="b-s">' + esc(o.sub) + '</span></span>' +
      '<span class="b-v' + (o.q === null || o.q === undefined ? ' missing' : '') + '">' + (o.q === null || o.q === undefined ? esc(T('grp_missing')) : q(o.q)) +
      '<small>' + esc(o.day ? E.dateLabel(o.day) : '—') + '</small></span>' +
      '<span class="b-d ' + cls + '">' + (diff === null ? '—' : E.fmtSigned(diff)) + '</span></a>';
  }

  function blocksHTML(m) {
    var base = trackUrl('');
    var ico = function (d) { return '<span class="b-ico"><svg viewBox="0 0 24 24"><path d="' + d + '"/></svg></span>'; };
    var rawGas = feedBlockTotals('rawGas');
    var items = [
      ['wells', 'blk_wells', 'blk_wells_sub', '#/wells', 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v8M8 12h8'],
      ['flared', 'blk_flared', 'blk_flared_sub', '#/flared', 'M12 3c3 4 5 6 5 9a5 5 0 01-10 0c0-3 2-5 5-9z'],
      ['diagram', 'blk_diag', 'blk_diag_sub', '#/diagram', 'M3 4h7v5H3zM14 15h7v5h-7zM10 6.5h4a3 3 0 013 3V15'],
      ['trend', 'blk_trend', 'blk_trend_sub', '#/trend/g/nidoco', 'M4 19V5m0 14h16M7 15l3-4 3 2 5-7']
    ];
    return '<div class="hero2">' +
      salesCard(base) +
      heroCard({
        title: TEN('blk_raw'), sub: T('blk_raw_sub'),
        q: rawGas.q, prev: rawGas.prev, diff: rawGas.q !== null && rawGas.prev !== null ? rawGas.q - rawGas.prev : null,
        day: rawGas.day, href: base + '#/raw', cls: 'span2 widehero', icon: 'M4 6h16M4 12h16M4 18h10'
      }) +
      '</div>' +
      groupsHTML() +
      '<div class="blocks">' +
      items.map(function (it) {
        return '<a class="blk" href="' + base + it[3] + '">' + ico(it[4]) +
          '<span class="b-t">' + esc(TEN(it[1])) + '</span>' +
          '<span class="b-s">' + esc(T(it[2])) + '</span></a>';
      }).join('') +
      '</div>';
  }

  // كارت السيلز: السيلز جاز (بالقدم) وتحته الكوندنسيت وتحته الـLPG، وقصاد كل
  // رقم الفرق عن اليوم اللي قبله. الأرقام من نفس سطور الشيت المطبوعة.
  function salesCard(base) {
    var sg = feedSeries('block', '', 'gas');                              // MMSCF
    var cd = feedSeries('row', 'production', 'production:condActual:Total'); // bbls
    var lp = feedSeries('row', 'production', 'production:lpgActual:');    // tons
    function row(label, o, u) {
      var d = o.q !== null && o.prev !== null ? o.q - o.prev : null;
      var cls = d === null || !d ? 'flat' : d > 0 ? 'up' : 'down';
      return '<span class="s-row"><span class="s-l">' + esc(label) + '</span>' +
        '<span class="s-v">' + (o.q === null ? '—' : E.fmt(o.q)) + (o.q === null ? '' : '<small>' + esc(u) + '</small>') + '</span>' +
        '<span class="b-d ' + cls + '">' + (d === null ? '—' : E.fmtSigned(d)) + '</span></span>';
    }
    var day = sg.day || cd.day || lp.day;
    return '<a class="blk hero sales span2" href="' + base + '#/production">' +
      '<span class="s-head">' + '<span class="b-ico"><svg viewBox="0 0 24 24"><path d="M4 19V5m0 14h16M8 15l3-4 3 2 4-6"/></svg></span>' +
      '<span class="b-main"><span class="b-t">' + esc(TEN('blk_prod')) + '</span>' +
      '<span class="b-s">' + esc(T('blk_prod_sub')) + '</span></span></span>' +
      '<span class="s-rows">' +
      row('Sales Gas', sg, 'MMSCF') +
      row('Condensate', cd, 'bbls') +
      row('LPG', lp, 'tons') +
      '</span>' +
      '<span class="s-day">' + esc(day ? E.dateLabel(day) : '—') + '</span></a>';
  }

  function homeHTML(m) {
    if (!m) return '<div class="empty"><h3>' + esc(T('no_data')) + '</h3><p>' + esc(T('import_first')) + '</p></div>';
    var h = syncBar();
    if (m.stale) h += '<div class="notice">' + SVG.warn + '<div>' + esc(T('stale', { d: E.dateLabel(m.latest) })) + '</div></div>';
    if (!m.isLatest) h += '<div class="notice info">' + SVG.warn + '<div>' + esc(T('not_latest', { d: E.dateLabel(m.day) })) + '</div></div>';
    h += blocksHTML(m);
    if (m.prevDay && m.gap > 1) h += '<div class="notice info">' + SVG.warn + '<div>' + esc(T('gap_note', { n: m.gap - 1, a: E.dateLabel(m.prevDay), b: E.dateLabel(m.day) })) + '</div></div>';
    try { if (window.ShrinkUI) h += window.ShrinkUI.card(); } catch (e) {}
    h += moversHTML(m);
    if (m.missingToday.length) h += '<div class="notice">' + SVG.warn + '<div>' + esc(T('missing_list')) +
      m.missingToday.map(function (w) { return '<span class="nm">' + esc(w) + '</span>'; }).join('، ') + '</div></div>';
    if (!m.total.sameSet && m.prevDay) h += '<div class="notice info">' + SVG.warn + '<div>' + esc(T('cmp_note', {
      n: m.total.cmpCount, a: q(m.total.cmpQ), b: q(m.total.cmpPrev), d: E.fmtSigned(m.total.cmpDiff)
    })) + '</div></div>';
    h += '<div class="foot">' + esc(T('foot_qty')) + '<br>' + esc(T('foot_total')) + '</div>';
    return h;
  }

  function daysHTML() {
    var t = E.dayTotals(state.data || { days: {}, wells: [] });
    var keys = Object.keys(t).sort().reverse();
    if (!keys.length) return '<div class="empty"><h3>' + esc(T('no_days')) + '</h3></div>';
    return '<div class="list">' + keys.map(function (d) {
      var x = t[d];
      return '<button class="row" data-act="day" data-day="' + d + '">' +
        '<span class="r-main"><span class="r-title">' + esc(E.dateLabel(d, true)) + '</span>' +
        '<span class="r-sub">' + (x.n === null || x.n === undefined ? '—' : x.n + ' ' + unit(x.n, 'unit_well', 'unit_wells')) + (x.prevDay ? ' · ' + esc(T('days_vs', { d: E.shortDate(x.prevDay) })) : '') + '</span></span>' +
        '<span class="r-end"><span class="r-amount">' + q(x.q) + '</span>' +
        (x.diff !== null ? '<span class="wrow-diff ' + diffCls(x.diff) + '">' + E.fmtSigned(x.diff) + '</span>' : '') +
        '</span></button>';
    }).join('') + '</div>';
  }

  function settingsHTML() {
    var sw = [['navy', '#0F3D5C'], ['emerald', '#0B5D4B'], ['maroon', '#6B1D33'], ['indigo', '#2E2A6B'], ['graphite', '#26303B'], ['dark', '#0B1220']];
    var langs = [['ar', 'العربية'], ['en', 'English'], ['it', 'Italiano']];
    return '<div class="card"><div class="card-head"><h2>' + esc(T('appearance')) + '</h2></div>' +
      '<div class="field-label">' + esc(T('language')) + '</div>' +
      '<div class="segments">' + langs.map(function (l) {
        return '<button class="' + (I.lang === l[0] ? 'on' : '') + '" data-act="lang" data-lang="' + l[0] + '">' + l[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="field-label" style="margin-top:14px">' + esc(T('theme')) + '</div>' +
      '<div class="swatches">' + sw.map(function (s) {
        return '<button class="sw ' + (I.theme === s[0] ? 'on' : '') + '" data-act="theme" data-theme="' + s[0] + '">' +
          '<i style="background:' + s[1] + '"></i><span>' + esc(T('theme_' + s[0])) + '</span></button>';
      }).join('') + '</div></div>';
  }

  function moreHTML() {
    var d = state.data || { days: {}, wells: [], meta: {} }, meta = d.meta || {};
    var keys = Object.keys(d.days).sort();
    var last = meta.lastImport;
    return settingsHTML() +
      '<div class="card"><div class="card-head"><h2>' + esc(T('auto_update')) + '</h2></div>' +
      '<p class="p">' + esc(T('auto_update_desc')) + '</p>' +
      '<div class="btn-row" style="margin-top:10px"><button class="btn primary" data-act="sync">' + esc(T('refresh_now')) + '</button></div>' +
      '<div class="hint">' + esc(syncStatusText()) + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>' + esc(T('manual_update')) + '</h2></div>' +
      '<p class="p">' + esc(T('manual_desc')) + '</p>' +
      '<button class="btn primary block" data-act="import">' + SVG.import + ' ' + esc(T('import_btn')) + '</button>' +
      '<div class="hint">' + esc(T('import_hint')) + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>' + esc(T('data_status')) + '</h2></div>' +
      '<div class="kv"><span>' + esc(T('last_day')) + '</span><b>' + esc(keys.length ? E.dateLabel(keys[keys.length - 1], true) : '—') + '</b></div>' +
      '<div class="kv"><span>' + esc(T('days_count')) + '</span><b>' + keys.length + '</b></div>' +
      '<div class="kv"><span>' + esc(T('wells_count')) + '</span><b>' + d.wells.length + '</b></div>' +
      '<div class="kv"><span>' + esc(T('last_import')) + '</span><b>' + esc(last ? (last.name || T('last_import')) + ' · ' + String(last.at).slice(0, 10) : T('base_data')) + '</b></div>' +
      '</div>' +
      '<div class="card"><div class="card-head"><h2>' + esc(T('backup_title')) + '</h2></div>' +
      '<p class="p">' + esc(T('backup_desc')) + '</p>' +
      '<div class="btn-row" style="margin-top:10px"><button class="btn primary" data-act="backupexport">' + esc(T('backup_export')) + '</button>' +
      '<button class="btn" data-act="backupimport">' + esc(T('backup_import')) + '</button></div>' +
      '<div class="hint">' + esc(T('backup_hint')) + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>' + esc(T('about_title')) + '</h2></div>' +
      '<div class="kv"><span>' + esc(T('about_name')) + '</span><b>' + esc(T('app_title')) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('about_ver')) + '</span><b dir="ltr">' + esc(appVer()) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('about_items')) + '</span><b>' + esc(askItems()) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('about_sheet')) + '</span><b>' + esc(sheetStateText()) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('about_pkg')) + '</span><b dir="ltr">com.mahmoud.nidoco</b></div>' +
      '</div>' +
      '<div class="card"><div class="card-head"><h2>' + esc(T('how_calc')) + '</h2></div><ul class="ul">' +
      ['how_1', 'how_2', 'how_3', 'how_4', 'how_5'].map(function (k) { return '<li>' + esc(T(k)) + '</li>'; }).join('') +
      '</ul></div>' +
      (RO ? '' :
      '<div class="card"><div class="card-head"><h2>' + esc(T('reset_title')) + '</h2></div>' +
      '<div class="btn-row"><button class="btn soft" data-act="reset">' + esc(T('reset_btn')) + '</button>' +
      '<button class="btn danger" data-act="clear">' + esc(T('clear_btn')) + '</button></div></div>') +
      '<div class="foot">' + esc(T('footer_note', { v: appVer() })) + '</div>';
  }

  // رقم الإصدار الحقيقي: طابع البناء اللي بيكتبه build.py، وبعده الجسر، وبعده شرطة.
  function appVer() {
    var b = window.APP_BUILD;
    if (b && b.name) return b.name + (b.code ? ' (' + b.code + ')' : '');
    try { if (window.AndroidBridge && window.AndroidBridge.appVersion) return String(window.AndroidBridge.appVersion()); } catch (e) {}
    return '\u2014';
  }
  function sheetStateText() {
    var st = state.askStatus;
    if (st && st.ok) return T('ask_sheet_ok', { d: st.day || '' });
    if (st && st.state === 'pending') return T('ask_sheet_loading');
    return T('ask_sheet_no');
  }
  function askItems() {
    try {
      var c = window.AMAsk && window.AMAsk.coverage();
      if (c && c.total) return String(c.total);
      var idx = window.AMAsk && window.AMAsk.index();
      return idx && idx.items ? String(idx.items.length) : '\u2014';
    } catch (e) { return '\u2014'; }
  }
  function wellSheet(name) {
    var m = state.model, r = null;
    m.rows.forEach(function (x) { if (x.name === name) r = x; });
    if (!r) return;
    var days = Object.keys(state.data.days).sort().reverse().filter(function (d) {
      var b = state.data.days[d][name];
      return b && b.q !== null && b.q !== undefined;
    }).slice(0, 7);
    var hist = days.map(function (d, i) {
      var cur = state.data.days[d][name].q;
      var prev = days[i + 1] ? state.data.days[days[i + 1]][name].q : null;
      var df = (prev === null || prev === undefined) ? null : cur - prev;
      return '<div class="kv"><span>' + esc(E.dateLabel(d, true)) + '</span><b>' + q(cur) +
        ' <i class="' + diffCls(df) + '">' + (df === null ? '' : E.fmtSigned(df)) + '</i></b></div>';
    }).join('');
    document.getElementById('sheetRoot').innerHTML = '<div class="sheet-back" data-act="closesheet"><div class="sheet" data-stop="1">' +
      '<div class="sheet-head"><h3>' + esc(name) + '</h3>' +
      '<div class="hint">' + esc(E.dateLabel(m.day, true)) + (m.prevDay ? ' ' + esc(T('vs', { d: E.dateLabel(m.prevDay, true) })) : '') + '</div></div>' +
      '<div class="sheet-body"><div class="card tight"><div class="pad">' +
      '<div class="kv"><span>' + esc(T('qty_today')) + '</span><b>' + q(r.q) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('qty_yest')) + '</span><b>' + q(r.qPrev) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('diff')) + '</span><b class="' + diffCls(r.qDiff) + '">' + (r.qDiff === null ? '—' : E.fmtSigned(r.qDiff)) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('p_today')) + '</span><b>' + fmtTrim(r.f) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('p_yest')) + '</span><b>' + fmtTrim(r.fPrev) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('p_diff')) + '</span><b class="' + diffCls(r.fDiff) + '">' + (r.fDiff === null ? '—' : E.fmtSigned(r.fDiff, 2)) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('fl_today')) + '</span><b>' + fmtTrim(r.p) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('readings_today')) + '</span><b>' + (r.n === null || r.n === undefined ? '—' : r.n) + '</b></div>' +
      '</div></div>' +
      '<div class="pad-x"><button class="btn primary block" data-act="trend" data-well="' + esc(name) + '">' + SVG.chart + ' ' + esc(T('trend_month')) + '</button></div>' +
      (hist ? '<div class="section-title">' + esc(T('last_days')) + '</div><div class="card tight"><div class="pad">' + hist + '</div></div>' : '') +
      '</div></div></div>';
  }
  function closeSheet() { document.getElementById('sheetRoot').innerHTML = ''; }

  function importSheet(info) {
    document.getElementById('sheetRoot').innerHTML = '<div class="sheet-back" data-act="closesheet"><div class="sheet" data-stop="1">' +
      '<div class="sheet-head"><h3>' + esc(T('import_title')) + '</h3><div class="hint">' + esc(info.fileName) + '</div></div>' +
      '<div class="sheet-body"><div class="card tight"><div class="pad">' +
      '<div class="kv"><span>' + esc(T('sheets_read')) + '</span><b>' + esc(info.sheets.join(' · ')) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('days_with_readings')) + '</span><b>' + info.dayCount + ' ' + unit(info.dayCount, 'unit_day', 'unit_days') + '</b></div>' +
      '<div class="kv"><span>' + esc(T('last_day')) + '</span><b>' + esc(E.dateLabel(info.latest, true)) + '</b></div>' +
      '<div class="kv"><span>' + esc(T('wells_count')) + '</span><b>' + info.wells.length + '</b></div>' +
      (info.warnings && info.warnings.length ? '<div class="errors">' + esc(info.warnings.join(' · ')) + '</div>' : '') +
      '</div></div><div class="pad-x">' +
      '<button class="btn primary block" data-act="doimport">' + esc(T('import_do')) + '</button>' +
      '<button class="btn block" data-act="closesheet" style="margin-top:8px">' + esc(T('cancel')) + '</button>' +
      '</div></div></div></div>';
  }

  function pickFile() { var inp = document.getElementById('fileIn'); inp.value = ''; inp.click(); }

  /* حد لحجم ونوع أي ملف داخل (فحص ١٨): ١٥ ميجا وامتدادات معروفة بس */
  var MAX_IMPORT = 15 * 1024 * 1024;
  var OK_IMPORT = /\.(xlsx|xls|json)$/i;

  function importGuard(file) {
    if (!file) return false;
    if (!OK_IMPORT.test(file.name || '')) {
      toast('الملف لازم يكون xlsx أو json.', true); return false;
    }
    if (file.size && file.size > MAX_IMPORT) {
      toast('الملف أكبر من ١٥ ميجا — مش هيتقرأ.', true); return false;
    }
    return true;
  }

  async function handleFile(file) {
    if (RO) { toast(T('ro_blocked'), true); return; }
    if (!file) return;
    if (!importGuard(file)) return;
    if (/\.json$/i.test(file.name || '') || /json/i.test(file.type || '')) { await handleBackupFile(file); return; }
    toast(T('reading_file'));
    try {
      var buf = await file.arrayBuffer();
      var res = await window.Noros.parseFile(buf, { maxSheets: 3 });
      state.pending = { res: res, fileName: file.name };
      importSheet({
        fileName: file.name, sheets: res.sheets, dayCount: Object.keys(res.days).length,
        latest: res.latest, wells: res.wells, warnings: res.warnings
      });
    } catch (e) {
      toast(T('read_fail', { e: (e && e.message ? e.message : '?') }), true);
    }
  }

  function doImport() {
    if (RO) { toast(T('ro_blocked'), true); return; }
    var p = state.pending;
    if (!p) return;
    var out = S.merge(state.data, p.res, p.fileName);
    var saved = S.save(state.data);
    state.pending = null;
    closeSheet();
    state.tab = 'home';
    state.day = out.latest;
    refresh(); render();
    toast(saved ? T('imported', { d: E.dateLabel(out.latest), n: out.added }) : T('save_failed'), !saved);
  }

  /* ---------------- النسخة الاحتياطية وتصدير الرسم ---------------- */
  function backupExport() {
    var X = window.NDFExport;
    if (!X) { toast(T('backup_failed', { e: 'NDFExport' }), true); return; }
    var r = X.backup();
    if (r.ok) toast(T('backup_saved', { n: r.days, f: r.name }));
    else toast(T('backup_failed', { e: String(r.result).replace(/^err\|/, '') }), true);
  }

  function readTextFile(file) {
    return new Promise(function (resolve, reject) {
      try {
        var fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result || '')); };
        fr.onerror = function () { reject(fr.error || new Error('read')); };
        fr.readAsText(file);
      } catch (e) { reject(e); }
    });
  }

  async function handleBackupFile(file) {
    if (RO) { toast(T('ro_blocked'), true); return; }
    var X = window.NDFExport;
    try {
      var text = await readTextFile(file);
      var o = X.readBackup(text);
      var info = X.backupInfo(o);
      if (!confirm(T('backup_confirm', { d: info.days }))) return;
      X.restore(o);
      state.data = S.load();
      state.day = null;
      state.chatMsgs = [];
      if (window.ChatUI) window.ChatUI.seed(state);
      refresh(); render();
      toast(T('backup_restored', { n: info.days, w: info.wells }));
    } catch (e) {
      toast(T('backup_bad'), true);
    }
  }

  var CHART_ELS = [];
  /* أزرار تصدير PDF/JPG على كل رسم في كل التابات */
  function wireChartExports() {
    CHART_ELS = [];
    var svgs = document.querySelectorAll('.card svg, .trend-card svg, .grp-chart svg, .sk-svg');
    var todo = [];
    // pass 1: كل القياسات الأول (من غير أي كتابة في الصفحة) عشان مفيش reflow لكل رسمة
    [].forEach.call(svgs, function (svg) {
      var card = svg.closest('.card') || svg.closest('.trend-card') || svg.closest('.grp-chart') || svg.parentNode;
      if (!card || card.querySelector('.chart-exp')) return;
      if (svg.closest('button, .btn, .b-ico, .ico-wrap, .tabbar, .bottom')) return;
      var w = 0, h = 0;
      try { var r = svg.getBoundingClientRect(); w = r.width || 0; h = r.height || 0; } catch (e) { w = 0; h = 0; }
      if (w && w < 100) return;
      if (h && h < 40) return;
      todo.push({ svg: svg, card: card });
    });
    // pass 2: الكتابة مرة واحدة
    todo.forEach(function (it) {
      var svg = it.svg, card = it.card;
      var h2 = card.querySelector('h2, .card-head h2, .grp-title');
      var title = (h2 && h2.textContent) || (state.trendWell ? String(state.trendWell) : '') || T('chart_export');
      var day = (state.day || (state.data && state.data.meta && String(state.data.meta.lastSync || '').slice(0, 10)) || '');
      svg.setAttribute('data-title', title);
      svg.setAttribute('data-day', day);
      var idx = CHART_ELS.length;
      CHART_ELS.push(svg);
      var bar = document.createElement('div');
      bar.className = 'chart-exp';
      bar.innerHTML = '<span class="ce-label">' + esc(T('chart_export')) + '</span>' +
        '<button class="btn tiny" data-act="chartpdf" data-idx="' + idx + '">PDF</button>' +
        '<button class="btn tiny" data-act="chartjpg" data-idx="' + idx + '">JPG</button>';
      card.appendChild(bar);
    });
  }

  function exportChartNow(fmt, el, idx) {
    var X = window.NDFExport;
    if (!X) { toast(T('chart_failed', { e: 'NDFExport' }), true); return; }
    var key, ascii, sub, day;
    if (el && el.getAttribute) {
      key = el.getAttribute('data-title') || T('chart_export');
      ascii = key.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'chart';
      day = el.getAttribute('data-day') || '';
      sub = el.getAttribute('data-sub') || day;
    } else {
      key = state.trendWell === '__total__' ? T('total_well') : (state.trendWell || '');
      ascii = state.trendWell === '__total__' ? 'total' : String(state.trendWell || '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      var range = state.trendRange === 0 ? T('range_all') : T('last_n_days', { n: state.trendRange || 30 });
      sub = key + ' · ' + range;
      day = (state.data && state.data.meta && state.data.meta.lastSync || '').slice(0, 10);
    }
    /* اسم الملف لازم يكون بحروف لاتينية: أسماء عربية بتوصل للمتصفح كـ «download» */
    if (!ascii || ascii === 'chart') ascii = (state.tab || 'chart') + '-' + ((idx === undefined || idx === null ? 0 : idx) + 1);
    X.exportChart(fmt, [T('app_title'), sub, ascii, day], el || null).then(function (r) {
      if (r.ok) toast(T('chart_saved', { f: r.name }));
      else toast(T('chart_failed', { e: String(r.result).replace(/^err\|/, '') }), true);
    }).catch(function (e) {
      toast(T('chart_failed', { e: (e && e.message) || '?' }), true);
    });
  }

  /* ---------------- الصوت ---------------- */
  function bridge() { return window.AndroidBridge || null; }
  function langTag() { return I.lang === 'ar' ? 'ar-EG' : (I.lang === 'it' ? 'it-IT' : 'en-US'); }
  function startVoice() {
    var b = bridge();
    if (!b || !b.listen) { toast(T('chat_mic_off'), true); return; }
    var res;
    try { res = String(b.listen(langTag())); } catch (e) { res = 'unavailable'; }
    if (res === 'perm') toast(T('chat_mic_perm'), true);
    else if (res === 'unavailable') toast(T('chat_mic_lang'), true);
    else if (res === 'ok') { state.voice = 'listening'; render(); }
    else if (res === 'noapi') toast(T('chat_mic_off'), true);
  }
  function speakMsg(idx) {
    var m = (state.chatMsgs || [])[idx];
    if (!m) return;
    var b = bridge();
    if (!b || !b.speak) { toast(T('chat_tts_off'), true); return; }
    var tag = m.lang === 'ar' ? 'ar-EG' : (m.lang === 'it' ? 'it-IT' : 'en-US');
    var res;
    try { res = String(b.speak(m.plain || m.text, tag)); } catch (e) { res = 'noaudio'; }
    if (res === 'noaudio' || res === 'noengine') toast(T('chat_tts_off'), true);
  }
  window.__voice = function (payload) {
    state.voice = null;
    if (payload && payload.text) {
      if (window.ChatUI) window.ChatUI.send(state, payload.text, render);
      else render();
    } else {
      render();
      toast(T('chat_mic_err'), true);
    }
  };
  window.__ttsState = function () {};

  /* إطار التراكينج الواحد: بيتحمّل مرة واحدة في وقت الفراغ، والتاب بيعرضه بدل ما يحمّله من جديد */
  var trackFrame = null, trackHost = null;
  /* مفتاح الفيد الحالي (من البوابة). الصفحة الرئيسية بتمرّره لصفحة التراكينج
     في الرابط وبالـpostMessage، لأن الـWebView ممكن ما يشاركش التخزين المحلي
     بين file:// index.html و file:// tracking/index.html. */
  function gateKey() {
    try { return window.NDFGateNet && NDFGateNet.key ? String(NDFGateNet.key() || '') : ''; } catch (e) { return ''; }
  }
  function trackUrl(hash) {
    var k = gateKey();
    return 'tracking/index.html?embed=1' + (k ? '&k=' + encodeURIComponent(k) : '') + (hash || '');
  }
  function pushTrackData(frame) {
    try {
      var w = frame && frame.contentWindow;
      if (!w) return;
      var k = gateKey();
      var raw = (window.Feed && window.Feed.lastRaw) || '';
      if (raw) w.postMessage({ type: 'ndf:feed', raw: raw, key: k }, '*');
      else if (k) w.postMessage({ type: 'ndf:key', key: k }, '*');
    } catch (e) {}
  }

  function ensureTrackFrame() {
    if (trackFrame) return trackFrame;
    try {
      trackHost = document.createElement('div');
      trackHost.className = 'track-keep';
      trackHost.id = 'trackKeep';
      trackFrame = document.createElement('iframe');
      trackFrame.className = 'trackframe';
      trackFrame.setAttribute('src', trackUrl(''));
      trackFrame.setAttribute('title', 'A/M Tracking');
      trackFrame.addEventListener('load', function () { pushTrackData(trackFrame); });
      trackHost.appendChild(trackFrame);
      document.body.appendChild(trackHost);
    } catch (e) { trackFrame = null; }
    return trackFrame;
  }
  function syncTrackFrame() {
    var on = state.tab === 'tracking';
    if (!on && !trackFrame) return;
    var host = document.getElementById('trackKeep');
    if (!host) return;
    if (on) host.classList.add('on'); else host.classList.remove('on');
  }

  function trackingHTML() {
    ensureTrackFrame();
    return '<div class="track-ph"></div>';
  }

  window.addEventListener('popstate', function (e) {
    var nt = e.state && e.state.tab ? e.state.tab : 'home';
    var ng = e.state && e.state.group ? e.state.group : null;
    if (nt !== state.tab || (nt === 'group' && ng !== state.group)) { state.tab = nt; state.group = ng; render(); }
  });

  function sheetNotice() {
    var st = state.askStatus;
    if (!st || st.ok) return '';
    var msg = st.state === 'pending' ? T('ask_sheet_loading') : T('ask_sheet_no');
    return '<div class="sheet-note">' + esc(msg) + '</div>';
  }

  function gateLockHTML() {
    return '<div class="card" style="margin:18px 14px;text-align:center" dir="rtl">' +
      '<div style="font-size:40px;line-height:1">🔒</div>' +
      '<h3 style="margin:10px 0 6px">النسخة موقوفة على الجهاز ده</h3>' +
      '<p style="color:#38566b;font-size:14px;line-height:1.7;margin:0 0 10px">السيرفر رفض تفعيل الجهاز، فالأرقام مش هتظهر. كلّم محمود عشان يرجّع التفعيل.</p>' +
      '<button class="btn" data-act="retrygate">حاول تاني</button></div>';
  }

  function render() {
    if (state.gateBlocked) {
      document.body.classList.remove('tracking-mode');
      try { document.getElementById('topbarHost').innerHTML = brandBar(); } catch (e) {}
      try { document.getElementById('view').innerHTML = gateLockHTML(); } catch (e) {}
      try { document.getElementById('tabbar').innerHTML = ''; } catch (e) {}
      return;
    }
    if (state.tab === 'tracking') {
      // keep the embedded app alive across host re-renders (sync, toasts, ...)
      document.body.classList.add('tracking-mode');
      document.getElementById('topbarHost').innerHTML = '';
      if (!document.querySelector('.trackframe')) document.getElementById('view').innerHTML = trackingHTML();
      try { syncTrackFrame(); } catch (e) {}
      return;
    }
    document.body.classList.remove('tracking-mode');
    var tb = document.getElementById('topbarHost');
    // الصفحة الرئيسية مالهاش عنوان، بس اسم البرنامج بيفضل ثابت فوق في كل الصفحات.
    tb.innerHTML = state.tab === 'home' ? brandBar() : topbar();
    var v = document.getElementById('view');
    if (state.tab === 'home') v.innerHTML = homeHTML(state.model);
    else if (state.tab === 'days') v.innerHTML = daysHTML();
    else if (state.tab === 'group') v.innerHTML = groupHTML(state.model);
    else if (state.tab === 'trend') v.innerHTML = window.TrendUI.view(state);
    else if (state.tab === 'tracking') v.innerHTML = trackingHTML();
    else if (state.tab === 'chat') v.innerHTML = sheetNotice() + window.ChatUI.view(state) + window.ChatUI.composer(state);
    else if (state.tab === 'reminders') v.innerHTML = window.RemindersUI.view(state);
    else if (state.tab === 'shrink') v.innerHTML = window.ShrinkUI.view(state);
    else v.innerHTML = moreHTML();
    var tabs = [['home', T('tab_home'), SVG.home], ['chat', T('tab_chat'), SVG.chat], ['reminders', T('tab_reminders'), SVG.bell], ['days', T('tab_days'), SVG.days], ['more', T('tab_more'), SVG.more]];
    document.getElementById('tabbar').innerHTML = tabs.map(function (t) {
      return '<button class="' + (state.tab === t[0] ? 'on' : '') + '" data-act="tab" data-tab="' + t[0] + '">' +
        '<span class="ico-wrap">' + t[2] + '</span><span>' + esc(t[1]) + '</span></button>';
    }).join('');
    try { wireChartExports(); } catch (e) {}
    try { syncTrackFrame(); } catch (e) {}
    try { if (trackFrame) pushTrackData(trackFrame); } catch (e) {}
    if (state.tab === 'trend' && window.TrendUI) window.TrendUI.bind(state);
    if (state.tab === 'chat' && window.ChatUI) { window.ChatUI.bind(state, render); if (!(state.askStatus && state.askStatus.state === 'ok')) { try { ensureAskData(); } catch (e) {} } }
    if (state.tab === 'chat') v.scrollTop = v.scrollHeight;
    else v.scrollTop = 0;
  }

  function onClick(e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    // 5.3: النقر جوه الشيت مش بيقفله — بنشوف أقرب عنصر عليه data-stop (مش العنصر نفسه بس)
    if (act === 'closesheet' && e.target && e.target.closest && e.target.closest('[data-stop]')) return;
    if (RO && RO_BLOCKED[act]) { toast(T('ro_blocked'), true); return; }
    if (act === 'retrygate') {
      if (!window.NDFGateNet || !window.NDFActivate) return;
      NDFGateNet.check(NDFActivate.deviceId()).then(function (r) {
        if (r && r.ok) { state.gateBlocked = false; render(); }
        else toast('لسه موقوفة', true);
      }, function () { toast('مفيش نت', true); });
      return;
    }
    if (act === 'tab') {
      var nt = t.getAttribute('data-tab');
      if (nt !== state.tab) { try { history.pushState({ tab: nt }, ''); } catch (e) {} }
      state.tab = nt; render();
    }
    else if (act === 'tracking') {
      try { history.pushState({ tab: 'tracking' }, ''); } catch (e) {}
      state.tab = 'tracking'; render();
    }
    else if (act === 'scroll-wells') {
      var wl = document.getElementById('home-wells');
      if (wl) { wl.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
    else if (act === 'saveamfeed') {
      var af = document.getElementById('amFeedUrl');
      var av = af ? af.value.trim() : '';
      if (av && !/^https?:\/\//i.test(av)) { toast(T('bad_url'), true); return; }
      try { if (av) localStorage.setItem('am_track_feed_url', av); else localStorage.removeItem('am_track_feed_url'); } catch (e) {}
      toast(T('url_saved'));
    }
    else if (act.indexOf('shrink') === 0 && window.ShrinkUI) { if (act === 'shrinktrend') { state.tab = 'shrink'; try { history.pushState({ tab: 'shrink' }, ''); } catch (e) {} render(); } else window.ShrinkUI.onAct(act, t, e.target, e); }
    else if (act.indexOf('rem_') === 0 && window.RemindersUI) { window.RemindersUI.onAct(act, t); }
    else if (act === 'day') { state.day = t.getAttribute('data-day'); state.tab = 'home'; refresh(); render(); }
    else if (act === 'latest') { state.day = null; refresh(); render(); }
    else if (act === 'well') { wellSheet(t.getAttribute('data-well')); }
    else if (act === 'closesheet') { closeSheet(); }
    else if (act === 'import') { pickFile(); }
    else if (act === 'lang') { I.setLang(t.getAttribute('data-lang')); state.chatMsgs = []; if (window.ChatUI) window.ChatUI.seed(state); render(); }
    else if (act === 'theme') { I.setTheme(t.getAttribute('data-theme')); render(); }
    else if (act === 'group') {
      state.group = t.getAttribute('data-group') || 'NIDOCO';
      state.tab = 'group';
      try { history.pushState({ tab: 'group', group: state.group }, ''); } catch (e) {}
      render();
    }
    else if (act === 'trend') {
      closeSheet();
      state.trendWell = t.getAttribute('data-well') || '__total__';
      state.trendPick = null;
      state.trendZoom = null;
      state.tab = 'trend';
      render();
    }
    else if (act === 'trendrange') {
      state.trendRange = parseInt(t.getAttribute('data-range'), 10);
      state.trendPick = null;
      state.trendZoom = null;
      render();
    }
    else if (act === 'trendreset') { state.trendZoom = null; state.trendPick = null; render(); }
    else if (act === 'backhome') {
      if (history.state && history.state.tab) history.back();
      else { state.tab = 'home'; render(); }
    }
    else if (act === 'chatsend') {
      var ci = document.getElementById('chatInput');
      if (window.ChatUI) window.ChatUI.send(state, ci ? ci.value : '', render);
    }
    else if (act === 'chatask') {
      if (window.ChatUI) window.ChatUI.send(state, t.getAttribute('data-q') || '', render);
    }
    else if (act === 'mic') { startVoice(); }
    else if (act === 'speak') { speakMsg(parseInt(t.getAttribute('data-i'), 10)); }
    else if (act === 'sync') { syncNow(true); }
    else if (act === 'saveurl') {
      var el = document.getElementById('feedUrl');
      var v = el ? el.value.trim() : '';
      if (!/^https?:\/\//i.test(v)) { toast(T('bad_url'), true); return; }
      state.data.meta.feedUrl = v;
      var savedUrl = saveData();
      toast(savedUrl ? T('url_saved') : T('save_failed'), !savedUrl);
      syncNow(true);
    }
    else if (act === 'doimport') { doImport(); }
    else if (act === 'backupexport') { backupExport(); }
    else if (act === 'backupimport') { pickFile(); }
    else if (act === 'chartjpg' || act === 'chartpdf') {
      var ix = +t.getAttribute('data-idx');
      var elx = CHART_ELS[ix] || null;
      exportChartNow(act === 'chartpdf' ? 'pdf' : 'jpg', elx, ix);
    }
    else if (act === 'reset') {
      if (confirm(T('confirm_reset'))) {
        state.data = S.reset(); state.day = null; refresh(); render(); toast(T('reset_done'));
      }
    } else if (act === 'clear') {
      if (confirm(T('confirm_clear'))) {
        state.data = S.clearAll(); state.day = null; refresh(); render(); toast(T('cleared'));
      }
    }
  }

  // محرك الأسئلة بيقرأ لقطة الشيت اللي بيحفظها تاب التراكينج. لو المستخدم فتح «اسأل»
  // قبل ما يفتح التراكينج، مكنش بيلاقي داتا ويرجع للمحرك القديم. هنا بنجيب الشيت مرة
  // واحدة في إطار مخفي (مرة كل يوم بيانات جديد) ونسلّم اللقطة للمحرك.
  var askTried = false;
  function ensureAskData() {
    if (!window.AMAsk) return;
    if (askTried && state.askStatus && state.askStatus.state === 'ok') return;
    if (!state.askStatus) { state.askStatus = { ok: false, state: 'pending', day: null }; if (state.tab === 'chat') render(); }
    var want = (state.data && Object.keys(state.data.days || {}).sort().pop()) || null;
    var snap = null;
    try { snap = JSON.parse(localStorage.getItem('am_snapshot_v1') || 'null'); } catch (e) { snap = null; }
    /* أي نسخة محفوظة بتشتغل على طول، والشاشة بتقول يومها. لو مش نفس يوم التطبيق
       بنكمل في الخلفية نجيب اليوم الأحدث، من غير ما التاب يفضل «بيحمّل». */
    var accepted = false;
    if (snap && snap.data) {
      try { window.AMAsk.setData(snap); } catch (e) {}
      state.askStatus = { ok: true, state: 'ok', day: snap.day || null };
      accepted = true;
      if (state.tab === 'chat' || state.tab === 'more' || state.tab === 'home') { try { refresh(); render(); } catch (e) {} }
      if (!want || snap.day === want) return;
    }
    askTried = true;
    var f = null, tries = 0;
    try {
      f = document.createElement('iframe');
      f.style.cssText = 'position:absolute;width:1px;height:1px;left:-9999px;top:0;border:0;opacity:0';
      f.src = 'tracking/index.html?embed=1#/production';
      document.body.appendChild(f);
    } catch (e) { return; }
    var t = setInterval(function () {
      tries++;
      var s = null;
      try { s = JSON.parse(localStorage.getItem('am_snapshot_v1') || 'null'); } catch (e) { s = null; }
      var ready = s && s.data && (!want || s.day === want);
      if (!ready && tries < 24) return;
      clearInterval(t);
      try { if (f && f.parentNode) f.parentNode.removeChild(f); } catch (e) {}
      if (ready) state.askStatus = { ok: true, state: 'ok', day: (s && s.day) || null };
      else if (!accepted) state.askStatus = { ok: false, state: 'failed', day: null };
      if (ready) { try { window.AMAsk.setData(s); } catch (e) {} }
      if (state.tab === 'more' || state.tab === 'chat') render();
    }, 500);
  }

  function init() {
    // 5.4: مفيش أرقام ومفيش سحب فيد قبل التفعيل
    if (window.__activationReady && window.__activationReady.then) {
      window.__activationReady.then(function (ok) { if (ok) initNow(); }, function () {});
      return;
    }
    initNow();
  }

  function initNow() {
    if (RO) { try { document.documentElement.classList.add('ro'); } catch (e) {} }
    if (I) I.init();
    state.data = S.load();
    if (window.ChatUI) window.ChatUI.seed(state);
    refresh();
    render();
    try { window.__nidoco.ready = true; } catch (e) {}
    document.addEventListener('click', onClick);
    try { if (window.RemindersUI) window.RemindersUI.start(); } catch (e) {}
    /* الأداء: مفيش شبكة ولا إطار مخفي قبل أول رسمة — بنأجلهم لوقت الفراغ */
    function later(fn, ms) {
      if (window.requestIdleCallback) { window.requestIdleCallback(function () { fn(); }, { timeout: ms || 2500 }); }
      else { setTimeout(fn, Math.min(ms || 2500, 1200)); }
    }
    later(function () { if (!navigator.onLine) return; syncNow(false); }, 3000);
    /* بنجهّز بيانات «اسأل» في الخلفية بدري، عشان التاب يفتح بأرقام على طول */
    later(function () { try { ensureAskData(); } catch (e) {} }, 4500);
    /* بوابة التفعيل: بتتأكد من كود الجهاز. لو ردّت «متوقف» بنقفل القراءة. لو مش رادّة بنكمل بالمفتاح الجوّه. */
    later(function () {
      try {
        if (!window.NDFGateNet || !window.NDFActivate || !NDFGateNet.url()) return;
        NDFGateNet.check(NDFActivate.deviceId()).then(function (r) {
          /* الرفض المؤكد من السيرفر بيقفل القراءة. «مش متسجل» بيقفل بس في نسخة
             البوابة فقط (مفيش احتياطي مدمج)، عشان التفعيل القديم يفضل شغال
             لحد ما البوابة تتأكد. */
          /* rate_limited مش سبب لقفل جهاز متفعّل — بس مش بنكمل نطلب منه مفتاح جديد. */
          var deny = !!(r && r.ok === false && (
            r.reason === 'revoked' || r.reason === 'bad_token' || r.reason === 'expired_token' ||
            (r.reason === 'not_activated' && !NDFGateNet.allowEmbedded())));
          if (deny) {
            state.gateBlocked = true;
            try { localStorage.removeItem('ndf_activated'); } catch (e) {}
            render();
          } else if (r && r.ok && state.gateBlocked) {
            state.gateBlocked = false;
            render();
          }
        }, function () {});
      } catch (e) {}
    }, 4000);
    /* الأداء: إطار التراكينج ولقطة «اسأل» بيتبنوا وقت ما التاب يتفتح، مش مع كل فتحة للتطبيق */
    // كارت مجموعة B/SW بيقرأ من بيانات بتكتبها صفحة التراكينج في الإطار المخفي،
    // فأول رسمة على جهاز جديد بتطلع قبلها. بنعيد الرسمة كام مرة لحد ما تلحق.
    [1400, 2600, 4200].forEach(function (ms) {
      setTimeout(function () {
        if (state.tab !== 'home') return;
        var g = trackGroupTotals('BSW');
        if (g.q === null || g.q === undefined) { refresh(); render(); }
      }, ms);
    });
    /* الرجوع للتطبيق بيسحب الفيد، بس بحد أدنى ١٠ دقايق بين السحبتين:
       قبل كده كان كل فتح للشاشة بيعمل فك تشفير كامل + دمج + حفظ + رسمة. */
    var lastAutoSync = 0;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      if (Date.now() - lastAutoSync < 600000) return;
      lastAutoSync = Date.now();
      syncNow(false);
    });
    document.getElementById('fileIn').addEventListener('change', function (ev) {
      var f = ev.target.files && ev.target.files[0];
      handleFile(f);
    });
    window.addEventListener('message', function (e) {
      if (e && e.data === 'ndf:needfeed') {
        var fr = document.querySelector('.trackframe');
        if (fr) pushTrackData(fr);
      }
      if (e && e.data === 'ndf:back' && state.tab === 'tracking') leaveTracking();
      if (e && e.data === 'ndf:snap' && state.tab === 'home') { refresh(); render(); }
    });
    function leaveTracking() {
      // step back through the tab we came from, so the phone's back button does
      // not land on the tracking tab again
      if (history.state && history.state.tab === 'tracking') { try { history.back(); return; } catch (e) {} }
      state.tab = 'more'; render();
    }
    window.__androidBack = function () {
      if (state.tab === 'tracking') {
        var f = document.querySelector('.trackframe');
        var handled = false;
        try {
          if (f && f.contentWindow && typeof f.contentWindow.__androidBack === 'function') {
            handled = f.contentWindow.__androidBack() === true;
          }
        } catch (e) {}
        if (!handled) leaveTracking();
        return true;
      }
      if (document.getElementById('sheetRoot').innerHTML) { closeSheet(); return true; }
      if (state.tab !== 'home') { state.tab = 'home'; render(); return true; }
      return false;
    };
  }

  document.addEventListener('DOMContentLoaded', init);
  window.__nidoco = { state: state, render: render, refresh: refresh, ready: false };
  window.__nidocoToast = toast;
})();
