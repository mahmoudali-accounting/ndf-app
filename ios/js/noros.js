/* استخراج أيام وآبار تقرير NOOROS من ورقة Excel */
(function (global) {
  'use strict';

  function serialToISO(v) {
    if (typeof v === 'number') {
      if (!(v > 20000 && v < 80000)) return null;
      var days = Math.floor(v);
      return new Date(Date.UTC(1899, 11, 30) + days * 86400000).toISOString().slice(0, 10);
    }
    if (typeof v === 'string') {
      var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v);
      if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
      m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(v);
      if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    }
    return null;
  }

  function columnMap(rows) {
    var h2 = rows[1] || [], h3 = rows[2] || [], h4 = rows[3] || [], wells = [];
    for (var i = 0; i < h3.length; i++) {
      var v = h3[i];
      if (typeof v !== 'string' || v.indexOf('FTHP') < 0) continue;
      var name = null;
      for (var j = i; j >= 0; j--) {
        if (h2[j] !== undefined && h2[j] !== null && String(h2[j]).trim() !== '') { name = String(h2[j]).trim(); break; }
      }
      if (!name) continue;
      var q = null, k;
      for (k = i; k < Math.min(i + 6, h3.length); k++) {
        if (h3[k] && String(h3[k]).trim().charAt(0) === 'Q') { q = k; break; }
      }
      var p = null;
      for (k = i; k < Math.min(i + 3, h3.length); k++) {
        if (h3[k] && String(h3[k]).indexOf('Flowline') >= 0 && h4[k + 1] && String(h4[k + 1]).indexOf('P') >= 0) { p = k + 1; break; }
      }
      if (q !== null) wells.push({ name: name, fthp: i, p: p, q: q });
    }
    return wells;
  }

  function extractSheet(rows, wells) {
    var days = {}, cur = null, r, c;
    for (r = 4; r < rows.length; r++) {
      var row = rows[r] || [];
      var iso = serialToISO(row[0]);
      if (iso) cur = iso;
      if (!cur) continue;
      var hasOther = false;
      for (c = 3; c < 20; c++) { if (row[c] !== undefined && row[c] !== null) { hasOther = true; break; } }
      if (!hasOther && (row[1] === undefined || row[1] === null)) continue;
      var blk = days[cur] || (days[cur] = {});
      for (var w = 0; w < wells.length; w++) {
        var wl = wells[w], st = blk[wl.name] || (blk[wl.name] = { q: null, f: null, p: null, n: 0 });
        if (typeof row[wl.q] === 'number') { st.q = row[wl.q]; st.n++; }
        if (typeof row[wl.fthp] === 'number') { st.f = row[wl.fthp]; }
        if (wl.p !== null && typeof row[wl.p] === 'number') { st.p = row[wl.p]; }
      }
    }
    var out = {};
    for (var day in days) {
      var keep = {}, any = false;
      for (var name in days[day]) {
        var s = days[day][name];
        if (s.q === null && s.f === null) continue;
        keep[name] = { q: s.q === null ? null : Math.round(s.q * 10) / 10, f: s.f === null ? null : Math.round(s.f * 100) / 100, p: s.p === null ? null : Math.round(s.p * 100) / 100, n: s.n };
        any = true;
      }
      if (any) out[day] = keep;
    }
    return out;
  }

  function monthSheets(names) {
    var out = [];
    for (var i = 0; i < names.length; i++) {
      var m = /^(\d{1,2})-(\d{4})$/.exec(names[i].trim());
      if (m) out.push({ name: names[i], key: parseInt(m[2], 10) * 100 + parseInt(m[1], 10) });
    }
    out.sort(function (a, b) { return b.key - a.key; });
    return out.map(function (o) { return o.name; });
  }

  async function parseFile(arrayBuffer, opts) {
    opts = opts || {};
    var maxSheets = opts.maxSheets || 3;
    var wb = await global.XLSXLite.open(arrayBuffer);
    var months = monthSheets(wb.sheetNames);
    if (!months.length) throw new Error('مفيش ورقات شهرية بالشكل MM-YYYY في الملف');
    var days = {}, wells = [], warnings = [], used = [];
    for (var i = 0; i < Math.min(maxSheets, months.length); i++) {
      var sh = await wb.sheet(months[i]);
      var map = columnMap(sh.rows);
      if (!map.length) { warnings.push('الورقة ' + months[i] + ' مفيهاش أعمدة آبار معروفة'); continue; }
      used.push(months[i]);
      for (var w = 0; w < map.length; w++) if (wells.indexOf(map[w].name) < 0) wells.push(map[w].name);
      var d = extractSheet(sh.rows, map);
      for (var day in d) days[day] = d[day];
    }
    if (!wells.length) throw new Error('مقدرتش ألاقي أعمدة الضغط/الكمية في الملف');
    var keys = Object.keys(days).sort();
    if (!keys.length) throw new Error('الملف مفيهوش قراءات');
    /* تحقق نهائي قبل التسليم: أسماء آبار وأيام وأرقام سليمة بس */
    var S = global.NDFSafe;
    if (S) { days = S.days(days); wells = S.wellList(wells); keys = Object.keys(days).sort(); }
    return { wells: wells, days: days, sheets: used, latest: keys[keys.length - 1], warnings: warnings };
  }

  var Noros = { parseFile: parseFile, serialToISO: serialToISO, columnMap: columnMap, extractSheet: extractSheet };
  if (typeof module !== 'undefined' && module.exports) module.exports = Noros;
  global.Noros = Noros;
})(typeof globalThis !== 'undefined' ? globalThis : this);
