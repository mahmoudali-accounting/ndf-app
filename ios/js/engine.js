/* حساب المقارنة: اليوم مقابل امبارح + الإجماليات */
(function (global) {
  'use strict';

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var WDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  function parseISO(iso) {
    var p = String(iso).split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }
  // تاريخ اليوم بتوقيت القاهرة (مش UTC) — الفرق بيبان بعد ١٠ مساءً صيفًا
  function cairoToday() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) { return new Date().toISOString().slice(0, 10); }
  }

  function addDays(iso, n) {
    var d = new Date(parseISO(iso) + n * 86400000);
    return d.toISOString().slice(0, 10);
  }
  function dayGap(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }
  function dateLabel(iso, withDay) {
    if (global.I18N) return global.I18N.dateLabel(iso, withDay);
    if (!iso) return '—';
    var p = iso.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return (withDay ? WDAYS[d.getUTCDay()] + ' ' : '') + p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0];
  }
  function shortDate(iso) {
    if (global.I18N) return global.I18N.shortDate(iso);
    var p = iso.split('-').map(Number);
    return p[2] + ' ' + MONTHS[p[1] - 1];
  }

  function fmt(n, dec) {
    if (global.I18N) return global.I18N.num(n, dec === undefined || dec === null ? smartDec(n) : dec);
    if (n === null || n === undefined || isNaN(n)) return '—';
    var d = dec === undefined || dec === null ? (Number.isInteger(n) ? 0 : 2) : dec;
    var s = Math.abs(n).toFixed(d).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '−' : '') + s.join('.');
  }
  function fmtSigned(n, dec) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var d = dec === undefined || dec === null ? smartDec(Number(n)) : dec;
    var r = Number(Number(n).toFixed(d));
    if (r === 0) return fmt(0, 0);
    return (r > 0 ? '+' : '−') + fmt(Math.abs(r), d);
  }
  // قاعدة واحدة مع صفحات التراكينج: الصحيح من غير كسور، واللي فيه كسور بخانتين.
  function smartDec(v) { return Number.isInteger(v) ? 0 : 2; }
  function pct(n, base) {
    if (n === null || !base) return null;
    return (n / base) * 100;
  }


  /* مجموعات الآبار: التقسيم من أسماء الآبار نفسها (نفس تقسيم الشيت) */
  var GROUPS = [
    { id: 'NIDOCO', en: 'Nidoco Wells' },
    { id: 'BSW', en: 'Baltim South West' },
    { id: 'BEN', en: 'Baltim East & North' },
    { id: 'AM', en: 'Abu Madi wells' },
    { id: 'QR', en: 'Q/R wells' }
  ];
  function groupOf(name) {
    var n = String(name == null ? '' : name);
    if (/^N\//.test(n)) return 'NIDOCO';
    if (/^B\/SW/i.test(n)) return 'BSW';
    if (/^B\//i.test(n)) return 'BEN';
    if (/^A\/M/i.test(n)) return 'AM';
    if (/^Q\//i.test(n)) return 'QR';
    return null;
  }

  function sortedDays(days) { return Object.keys(days).sort(); }

  function build(data, dayIso) {
    var days = data.days || {};
    var keys = sortedDays(days);
    if (!keys.length) return null;
    var day = dayIso && days[dayIso] ? dayIso : keys[keys.length - 1];
    var idx = keys.indexOf(day);
    var prevDay = idx > 0 ? keys[idx - 1] : null;
    var gap = prevDay ? dayGap(prevDay, day) : null;

    var wells = (data.wells || []).slice();
    for (var k in days[day]) if (wells.indexOf(k) < 0) wells.push(k);

    var rows = [], everQ = {};
    keys.forEach(function (d) {
      var b = days[d] || {};
      for (var w in b) if (b[w].q !== null && b[w].q !== undefined) everQ[w] = true;
    });

    var sumQ = 0, sumQprev = 0, nQ = 0, nQprev = 0;
    var cmpQ = 0, cmpPrev = 0, nCmp = 0;
    var missingToday = [], missingPrev = [], noSource = [];

    wells.forEach(function (name) {
      var t = (days[day] || {})[name] || null;
      var y = (prevDay ? (days[prevDay] || {})[name] : null) || null;
      var q = t && t.q !== null && t.q !== undefined ? t.q : null;
      var qPrev = y && y.q !== null && y.q !== undefined ? y.q : null;
      var f = t && t.f !== null && t.f !== undefined ? t.f : null;
      var fPrev = y && y.f !== null && y.f !== undefined ? y.f : null;
      var status;
      if (!everQ[name]) status = 'no_source';
      else if (q === null) status = 'missing_today';
      else if (qPrev === null) status = 'missing_prev';
      else status = 'ok';
      if (q !== null) { sumQ += q; nQ++; }
      if (qPrev !== null) { sumQprev += qPrev; nQprev++; }
      if (q !== null && qPrev !== null) { cmpQ += q; cmpPrev += qPrev; nCmp++; }
      if (status === 'missing_today') missingToday.push(name);
      if (status === 'missing_prev' && prevDay) missingPrev.push(name);
      if (status === 'no_source') noSource.push(name);
      rows.push({
        name: name, q: q, qPrev: qPrev,
        qDiff: q !== null && qPrev !== null ? q - qPrev : null,
        f: f, fPrev: fPrev,
        fDiff: f !== null && fPrev !== null ? f - fPrev : null,
        p: t ? t.p : null, n: t && t.n !== undefined ? t.n : null, status: status
      });
    });

    var sameSet = missingToday.length === 0 && missingPrev.length === 0;
    var total = {
      q: sumQ, prev: prevDay ? sumQprev : null,
      diff: prevDay && sameSet ? sumQ - sumQprev : null,
      count: nQ, countPrev: nQprev,
      cmpQ: cmpQ, cmpPrev: cmpPrev,
      cmpDiff: nCmp ? cmpQ - cmpPrev : null,
      cmpCount: nCmp, sameSet: sameSet
    };

    var movers = rows.filter(function (r) { return r.qDiff !== null && r.qDiff !== 0; })
      .sort(function (a, b) { return b.qDiff - a.qDiff; });
    var up = movers.filter(function (r) { return r.qDiff > 0; }).slice(0, 3);
    var down = movers.filter(function (r) { return r.qDiff < 0; }).slice(-3).reverse();

    var latest = keys[keys.length - 1];
    // 5.3: التاريخ المتوقع بتوقيت القاهرة مش UTC
    var expected = addDays(cairoToday(), -1);
    var stale = latest < expected;

    return {
      day: day, prevDay: prevDay, gap: gap, isLatest: day === latest,
      latest: latest, expected: expected, stale: stale,
      rows: rows, total: total,
      missingToday: missingToday, missingPrev: missingPrev, noSource: noSource,
      up: up, down: down,
      daysList: keys.slice().reverse()
    };
  }

  function dayTotals(data) {
    var out = {};
    var keys = sortedDays(data.days || {});
    keys.forEach(function (d, i) {
      var b = data.days[d] || {}, sum = 0, n = 0;
      for (var w in b) if (b[w].q !== null && b[w].q !== undefined) { sum += b[w].q; n++; }
      var prevDay = i > 0 ? keys[i - 1] : null;
      var prevSum = null;
      if (prevDay) {
        var pb = data.days[prevDay] || {}, ps = 0, pnames = [];
        for (var w2 in pb) if (pb[w2].q !== null && pb[w2].q !== undefined) { ps += pb[w2].q; pnames.push(w2); }
        var cnames = [];
        for (var w3 in b) if (b[w3].q !== null && b[w3].q !== undefined) cnames.push(w3);
        // 5.3: المقارنة بمجموعة الآبار نفسها مش بعددها — يومين بنفس العدد وبآبار مختلفة مالهمش فرق
        if (pnames.sort().join(',') === cnames.sort().join(',')) prevSum = ps;
      }
      out[d] = { q: sum, n: n, prevDay: prevDay, prevQ: prevSum, diff: prevSum === null ? null : sum - prevSum };
    });
    return out;
  }

  function trend(data, key, rangeDays) {
    var isGroup = String(key || '').indexOf('g:') === 0;
    var gid = isGroup ? String(key).slice(2) : null;
    var keys = sortedDays((data && data.days) || {});
    if (!keys.length) return null;
    var latest = keys[keys.length - 1];
    var start = keys[0];
    if (rangeDays) {
      // آخر N قراءة متاحة (مش آخر N يوم ميلادي)، والبداية من أول يوم فيهم
      // عشان الفجوات تفضل ظاهرة على الرسم.
      var have = keys.filter(function (d) {
        var b = data.days[d] || {};
        if (key === '__total__') return Object.keys(b).some(function (w) { return b[w] && b[w].q !== null && b[w].q !== undefined; });
        if (isGroup) return Object.keys(b).some(function (w) { return groupOf(w) === gid && b[w] && b[w].q !== null && b[w].q !== undefined; });
        return b[key] && b[key].q !== null && b[key].q !== undefined;
      });
      start = have.length ? have[Math.max(0, have.length - rangeDays)] : latest;
    }
    // 5.3: لو المدى أطول من 500 يوم، بنبدأ من الأحدث ونرجع لورا — مش نقص الأحدث
    var days = [], d = start;
    var span = 0, cur = start;
    while (cur <= latest && span < 5000) { span++; cur = addDays(cur, 1); }
    if (span > 500) d = addDays(latest, -499);
    while (d <= latest) { days.push(d); d = addDays(d, 1); }
    var isTotal = key === '__total__';
    var points = days.map(function (day) {
      var b = (data.days[day]) || {};
      if (isTotal) {
        var q = 0, n = 0, fS = 0, fN = 0;
        for (var w in b) {
          var v = b[w];
          if (v.q !== null && v.q !== undefined) { q += v.q; n++; }
          if (v.f !== null && v.f !== undefined) { fS += v.f; fN++; }
        }
        return { day: day, q: n ? q : null, f: fN ? fS / fN : null, n: n };
      }
      if (isGroup) {
        var gq = 0, gn = 0, gf = 0, gfn = 0;
        for (var gw in b) {
          if (groupOf(gw) !== gid) continue;
          var gv = b[gw];
          if (gv.q !== null && gv.q !== undefined) { gq += gv.q; gn++; }
          if (gv.f !== null && gv.f !== undefined) { gf += gv.f; gfn++; }
        }
        return { day: day, q: gn ? Math.round(gq * 10) / 10 : null, f: gfn ? Math.round((gf / gfn) * 100) / 100 : null, n: gn };
      }
      var x = b[key];
      if (!x) return { day: day, q: null, f: null, n: 0 };
      return {
        day: day,
        q: (x.q === null || x.q === undefined) ? null : x.q,
        f: (x.f === null || x.f === undefined) ? null : x.f,
        n: x.n || 0
      };
    });
    return { points: points, isTotal: isTotal, key: key, latest: latest, from: days[0] };
  }

  global.Engine = {
    build: build, dayTotals: dayTotals, trend: trend, groups: GROUPS, groupOf: groupOf, fmt: fmt, fmtSigned: fmtSigned, pct: pct, smartDec: smartDec,
    dateLabel: dateLabel, shortDate: shortDate, addDays: addDays, dayGap: dayGap, sortedDays: sortedDays
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
