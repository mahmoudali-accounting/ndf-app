/* تخزين البيانات على الجهاز */
(function (global) {
  'use strict';
  var KEY = 'nidoco.v1';

  function blank() {
    return { wells: [], days: {}, meta: { imports: [] } };
  }
  // 5.3: مفيش أي بيانات مدمجة في التطبيق — أول فتحة بتيجي من الفيد المشفّر
  function fromSeed() {
    return blank();
  }
  /* أي بيانات داخلة (من التخزين أو من ملف) بتعدي من هنا: أرقام حقيقية، أسماء آمنة،
     أيام بصيغة صحيحة. بيرجّع نفس الشكل، وأي حقل مش سليم بيتشال. */
  function clean(d) {
    var S = global.NDFSafe;
    if (!d || typeof d !== 'object') return blank();
    var out = { wells: [], days: {}, meta: d.meta && typeof d.meta === 'object' ? d.meta : { imports: [] } };
    if (!S) { out.wells = Array.isArray(d.wells) ? d.wells : []; out.days = d.days || {}; return out; }
    out.days = S.days(d.days || {});
    out.wells = S.wellList(d.wells);
    Object.keys(out.days).forEach(function (day) {
      Object.keys(out.days[day]).forEach(function (w) {
        if (out.wells.indexOf(w) < 0) out.wells.push(w);
      });
    });
    if (!Array.isArray(out.meta.imports)) out.meta.imports = [];
    return out;
  }
  function withDefaults(d) {
    if (!d.meta) d.meta = { imports: [] };
    if (!d.meta.imports) d.meta.imports = [];
    if (!d.meta.feedUrl) d.meta.feedUrl = (global.Feed && global.Feed.DEFAULT_URL) || '';
    return d;
  }
  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) return withDefaults(fromSeed());
      var d = JSON.parse(raw);
      if (!d || !d.days || !Object.keys(d.days).length) return withDefaults(fromSeed());
      return withDefaults(clean(d));
    } catch (e) { return withDefaults(fromSeed()); }
  }
  function mergeFeed(data, records) {
    var S = global.NDFSafe;
    var byDay = {}, added = 0, updated = 0;
    records = (records || []).filter(function (r) {
      if (!r) return false;
      if (S) { if (!S.day(r.date) || !S.well(r.well)) return false; }
      return true;
    });
    records.forEach(function (r) {
      var day = byDay[r.date] || (byDay[r.date] = {});
      var prev = (data.days[r.date] || {})[r.well] || {};
      day[r.well] = {
        q: r.q === undefined ? null : r.q,
        f: r.f === undefined ? null : r.f,
        p: prev.p === undefined ? null : prev.p,
        // عدد القراءات: لو المصدر مش بيقولها تفضل null («—»)، مش صفر.
        n: r.n === undefined || r.n === null ? null : r.n
      };
    });
    var wells = data.wells.slice();
    Object.keys(byDay).forEach(function (d) {
      var cur = data.days[d];
      if (!cur) { cur = data.days[d] = {}; added++; } else updated++;
      // بنمسح اللي جه من الفيد قبل كده بس: بئر اختفى من الفيد لازم يختفي،
      // لكن سطور الاستيراد (نوروس) بتفضل مكانها.
      Object.keys(cur).forEach(function (w) {
        if ((cur[w].src || 'feed') === 'feed') delete cur[w];
      });
      Object.keys(byDay[d]).forEach(function (w) {
        // بئر جه من استيراد نوروس: الفيد بياخد الكمية، لكن القراءات
        // والضغط وعلامة الاستيراد بتفضل من الاستيراد.
        // بئر جه من استيراد نوروس: الفيد بياخد الكمية والضغط، لكن عدد
        // القراءات وعلامة الاستيراد بيفضلوا من الاستيراد (الفيد مش بيجيبهم).
        if (cur[w] && cur[w].src === 'import') {
          var merged = Object.assign({}, cur[w]);
          ['q', 'f', 'p', 'n'].forEach(function (k) {
            if (byDay[d][w][k] != null) merged[k] = byDay[d][w][k];
          });
          merged.src = 'import';
          cur[w] = merged;
        } else {
          cur[w] = byDay[d][w];
        }
        if (wells.indexOf(w) < 0) wells.push(w);
      });
    });
    data.wells = wells;
    var keys = Object.keys(data.days).sort();
    return { added: added, updated: updated, latest: keys[keys.length - 1] };
  }
  function save(data) {
    try { global.localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (e) { return false; }
  }
  function merge(data, parsed, fileName) {
    var S = global.NDFSafe;
    if (S && parsed) {
      parsed = { wells: S.wellList(parsed.wells || []), days: S.days(parsed.days || {}) };
    }
    var wells = data.wells.slice();
    parsed.wells.forEach(function (w) { if (wells.indexOf(w) < 0) wells.push(w); });
    var days = data.days;
    var added = 0, updated = 0;
    Object.keys(parsed.days).forEach(function (d) {
      if (days[d]) updated++; else added++;
      // الاستيراد بيدمج في اليوم مش بيمسحه، وبيعلّم سطوره عشان الفيد ميمسحهاش.
      var day = days[d] || (days[d] = {});
      Object.keys(parsed.days[d] || {}).forEach(function (w) {
        day[w] = parsed.days[d][w];
        day[w].src = 'import';
      });
    });
    var keys = Object.keys(days).sort();
    data.wells = wells;
    data.meta.imports = data.meta.imports || [];
    data.meta.imports.unshift({ at: new Date().toISOString(), name: fileName || '', latest: keys[keys.length - 1], sheets: parsed.sheets });
    data.meta.imports = data.meta.imports.slice(0, 8);
    data.meta.lastImport = data.meta.imports[0];
    return { added: added, updated: updated, latest: keys[keys.length - 1], total: keys.length };
  }
  function reset() {
    try { global.localStorage.removeItem(KEY); } catch (e) {}
    return withDefaults(fromSeed());
  }
  function clearAll() {
    try { global.localStorage.removeItem(KEY); } catch (e) {}
    return blank();
  }
  global.Store = { load: load, save: save, merge: merge, mergeFeed: mergeFeed, reset: reset, clearAll: clearAll, fromSeed: fromSeed };
})(typeof globalThis !== 'undefined' ? globalThis : this);
