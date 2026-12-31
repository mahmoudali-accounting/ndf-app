/* مساعدات نقية مشتركة بين ملفات الواجهة — نفس الكود اللي كان مكرر جوه كل ملف */
(function (global) {
  'use strict';
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function T(k, v) { return global.I18N ? global.I18N.t(k, v) : k; }

  /* ===== تحقق من الأرقام والأسماء الداخلة (تقرير الأمان ٢٢ ديسمبر) =====
     كل بيانات داخلة — من الفيد المشفّر أو من ملف يستورده محمود — بتعدي من هنا
     قبل ما تتخزن. الهدف: أرقام حقيقية محدودة، وأسماء مفيهاش < > & ` \\ ولا
     مفاتيح تلوّث الـprototype، ويوم بصيغة YYYY-MM-DD. */
  var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  var BAD_KEY = ['__proto__', 'prototype', 'constructor'];
  var MAX_ABS = 1e9;          // سقف أي رقم في التطبيق (SCM/bbls/MMSCF/barg)
  var MAX_NAME = 48;

  function safeKey(k) {
    var s = String(k === null || k === undefined ? '' : k);
    return !!s && BAD_KEY.indexOf(s) < 0;
  }
  function day(v) {
    var s = String(v === null || v === undefined ? '' : v).trim();
    if (!DAY_RE.test(s)) return null;
    var y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    var t = new Date(Date.UTC(y, m - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
    return s;
  }
  function well(v) {
    if (!safeKey(v)) return null;
    var s = String(v).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!s || s.length > MAX_NAME) return null;
    if (/[<>&`\\]/.test(s)) return null;
    return s;
  }
  function num(v, maxAbs) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : Number(String(v).replace(/[,\s]/g, ''));
    if (!isFinite(n)) return null;
    var cap = maxAbs || MAX_ABS;
    if (n > cap || n < -cap) return null;
    return n;
  }
  function qty(v) { var n = num(v); return n === null ? null : Math.round(n * 10) / 10; }
  function press(v) { var n = num(v); return n === null ? null : Math.round(n * 100) / 100; }
  function count(v) {
    var n = num(v, 1e6);
    return n === null || n < 0 ? null : Math.round(n);
  }

  /* فلترة قاموس أيام: { "2026-12-24": { "A/M-18": {q,f,p,n} } } */
  function days(obj, opts) {
    var out = {}, o = opts || {}, maxDays = o.maxDays || 1200, maxWells = o.maxWells || 200;
    if (!obj || typeof obj !== 'object') return out;
    var dk = Object.keys(obj);
    for (var i = 0; i < dk.length && i < maxDays; i++) {
      var d = day(dk[i]);
      if (!d) continue;
      var src = obj[dk[i]];
      if (!src || typeof src !== 'object') continue;
      var dayOut = {}, wk = Object.keys(src);
      for (var j = 0; j < wk.length && j < maxWells; j++) {
        var w = well(wk[j]);
        if (!w) continue;
        var r = src[wk[j]];
        if (!r || typeof r !== 'object') continue;
        var rec = { q: qty(r.q), f: qty(r.f), p: press(r.p), n: count(r.n) };
        if (rec.q === null && rec.f === null && rec.p === null) continue;
        if (r.src === 'import') rec.src = 'import';
        dayOut[w] = rec;
      }
      if (Object.keys(dayOut).length) out[d] = dayOut;
    }
    return out;
  }
  function wellList(arr) {
    var out = [], seen = {};
    if (!Array.isArray(arr)) return out;
    for (var i = 0; i < arr.length && out.length < 500; i++) {
      var w = well(arr[i]);
      if (w && !seen[w]) { seen[w] = 1; out.push(w); }
    }
    return out;
  }

  global.NDFUtil = { esc: esc, T: T };
  global.NDFSafe = {
    day: day, well: well, num: num, qty: qty, press: press, count: count,
    days: days, wellList: wellList, safeKey: safeKey, MAX_ABS: MAX_ABS
  };
})(this);
