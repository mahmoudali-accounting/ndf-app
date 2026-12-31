/* جلب ملف البيانات من رابط ثابت + قراءة CSV/JSON */
(function (global) {
  'use strict';

  // المسار المحمي: ملف JSON واحد فيه تبويبي Data و AM Tracking، وبيتحدّث من غير
  // ما الرابط يتغير. لو AM_FEED مش موجود (نسخة قديمة) بيرجع لرابط الشيت القديم.
  var SECURE = global.AM_FEED || null;
  // الفيد بقى مشفّر: الباسورد هنا هو مفتاح فك التشفير (بيتحدد من secure.js)
  // مفتاح التطبيق بييجي من secure.js (بيتكتب وقت البناء) — مفيش مفتاح مكتوب هنا.
  var FEED_PASS_EMBEDDED = (SECURE && SECURE.pass) || '';
  /* المفتاح وقت الحاجة: البوابة الأول (توكن جهاز)، وبعدها المفتاح المدمج لو البوابة
     ما ردّتش وNDF_ALLOW_EMBEDDED_FALLBACK مش false. نسخة «البوابة فقط» مفيهاش مفتاح مدمج. */
  function feedPass() {
    var g = '';
    try {
      /* مفتاح البوابة بيفوز لما البوابة مضبوطة (وبيتجدد مع تدوير المفتاح) */
      if (global.NDFGateNet && global.NDFGateNet.url && global.NDFGateNet.url()) {
        g = String(global.NDFGateNet.key() || '');
      }
    } catch (e) { g = ''; }
    if (g) return g;
    if (global.NDF_ALLOW_EMBEDDED_FALLBACK === false) return '';
    return FEED_PASS_EMBEDDED;
  }

  // لو الرد ملف مشفّر {v,alg,it,salt,iv,ct} بنفكّه قبل التحليل. أي رد تاني بيرجع زي ما هو.
  function isEnvelope(t) {
    var s = String(t == null ? '' : t).trim();
    return s.charAt(0) === '{' && s.indexOf('"ct"') > 0 && s.indexOf('PBKDF2') > 0;
  }

  function maybeDecrypt(text, gated) {
    // مسار البوابة (feed.json) بييجي مفكوك من gate.js — مفيش مفتاح في صفحة الويب
    if (gated) return Promise.resolve(text);
    var pass = feedPass();
    if (!pass) return Promise.reject({ code: 'NO_KEY' });
    // 5.3: أي رد على الشبكة لازم يكون مظروف مشفّر
    if (!isEnvelope(text)) return Promise.reject({ code: 'NOT_ENCRYPTED' });
    if (global.NDFDecrypt) return global.NDFDecrypt(text, pass);
    var s = String(text == null ? '' : text).trim();
    if (s.charAt(0) !== '{' || s.indexOf('"ct"') < 0 || s.indexOf('PBKDF2') < 0) return Promise.resolve(text);
    var env;
    try { env = JSON.parse(s); } catch (e) { return Promise.resolve(text); }
    if (!env || !env.ct || !env.salt || !env.iv) return Promise.resolve(text);
    if (!(global.crypto && global.crypto.subtle) || typeof TextDecoder === 'undefined') {
      return Promise.reject({ code: 'NO_CRYPTO' });
    }
    function b64d(str) {
      var b = atob(str), u = new Uint8Array(b.length);
      for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      return u;
    }
    var enc = new TextEncoder();
    return global.crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return global.crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: b64d(env.salt), iterations: env.it || 210000, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      })
      .then(function (key) {
        return global.crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(env.iv) }, key, b64d(env.ct));
      })
      .then(function (buf) { return new TextDecoder().decode(buf); })
      .catch(function () { throw { code: 'DECRYPT' }; });
  }

  /* مفيش مسار احتياطي مكشوف: الفيد من الملف المشفّر بس (٢٥ ديسمبر — فحص ٢١/٢٢) */
  var DEFAULT_URL = (SECURE && SECURE.url) || '';

  // الرد لازم يكون تغذية التطبيق نفسها: أي حاجة تانية (صفحة تسجيل دخول من جوجل
  // لما الرابط يتوقف، أو صفحة خطأ) بترجع رفض، مش أرقام.
  function unwrapFeed(text) {
    var s = String(text == null ? '' : text).trim();
    if (!s) throw { code: 'EMPTY' };
    if (s.charAt(0) !== '{') throw { code: 'NOT_FEED' };
    var o;
    try { o = JSON.parse(s); } catch (e) { throw { code: 'NOT_FEED' }; }
    if (!o || !o.tabs || typeof o.tabs.data !== 'string') throw { code: 'NOT_FEED' };
    if (SECURE && Number(o.rev) < Number(SECURE.minRev || 1)) throw { code: 'REVOKED' };
    // تابة التراكينج بتيجي في نفس الملف؛ بنحفظها في الكاش اللي الرئيسية بتقرأ منه
    // (نفس الكاش اللي صفحة التراكينج بتكتبه) عشان كروت الرئيسية تقول أرقام الشيت.
    try {
      if (typeof o.tabs.am === 'string' && o.tabs.am) {
        localStorage.setItem('am_track_feed_cache_v1', o.tabs.am);
        try { localStorage.setItem('am_track_feed_cache_at_v1', JSON.stringify({ at: Date.now(), ok: true, rev: o.rev || null })); } catch (e2) {}
      }
    } catch (e) {}
    // HIST_SEED: تاريخ كل الأيام المتاحة جاي مع الفيد. بنحطه في مخزن التراكينج
    // المحلي هنا كمان (مش بس في صفحة التراكينج) عشان الترندات تلاقي الأيام
    // كاملة من أول فتح، حتى لو الصفحة اشتغلت من الكاش. القيم المحفوظة مش بتتغيّر.
    try {
      /* الأداء: دمج التاريخ بيتعمل مرة واحدة لكل إصدار فيد (rev)، مش مع كل سحب.
         قبل كده كان كل فتح للتطبيق بيعيد parse + stringify للتاريخ كله. */
      var seenRev = '';
      try { seenRev = localStorage.getItem('am_feed_hist_rev_v1') || ''; } catch (e4) {}
      var thisRev = String(o.rev === undefined || o.rev === null ? '' : o.rev);
      if (thisRev && thisRev === seenRev && localStorage.getItem('am_track_hist_v1')) {
        o.hist = null;
      }
    } catch (e0) {}
    try {
      if (o.hist && typeof o.hist === 'object') {
        var HK = 'am_track_hist_v1';
        var hh = {};
        try { hh = JSON.parse(localStorage.getItem(HK) || '{}') || {}; } catch (e5) { hh = {}; }
        var changed = false;
        Object.keys(o.hist).forEach(function (day) {
          var src = o.hist[day] || {};
          if (!hh[day]) { hh[day] = { wells: {}, totals: {}, s: {} }; changed = true; }
          var dst = hh[day];
          ['wells', 'totals', 's'].forEach(function (part) {
            if (!dst[part]) dst[part] = {};
            var from = src[part] || {};
            Object.keys(from).forEach(function (k) {
              var v = from[k];
              if (typeof v !== 'number' || !isFinite(v)) return;
              if (dst[part][k] === null || dst[part][k] === undefined) { dst[part][k] = v; changed = true; }
            });
          });
        });
        if (changed) localStorage.setItem(HK, JSON.stringify(hh));
        try { if (thisRev) localStorage.setItem('am_feed_hist_rev_v1', thisRev); } catch (e7) {}
      }
    } catch (e6) {}
    return o.tabs.data;
  }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var FA = '۰۱۲۳۴۵۶۷۸۹';

  function toLatin(s) {
    return String(s)
      .replace(/[٠-٩]/g, function (d) { return String(AR.indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String(FA.indexOf(d)); });
  }
  function pad(x) { return ('0' + x).slice(-2); }

  function normNum(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return isNaN(v) ? null : v;
    var s = toLatin(String(v)).trim();
    if (!s || s === '-' || s === '—' || s === '–') return null;
    s = s.replace(/[\s\u00a0]/g, '');
    // فاصلة واحدة وبعدها ١-٢ رقم = فاصلة عشرية (19,8) · غير كده = فواصل آلاف (5,744,913)
    var commas = (s.match(/,/g) || []).length;
    if (commas === 1 && s.indexOf('.') < 0 && /,\d{1,2}$/.test(s)) s = s.replace(',', '.');
    else s = s.replace(/,/g, '');
    var n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  function normDate(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') {
      if (v > 20000 && v < 80000) {
        return new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000).toISOString().slice(0, 10);
      }
      return null;
    }
    var s = toLatin(String(v)).trim();
    if (/^\d{5}$/.test(s)) {
      var serial = parseInt(s, 10);
      if (serial > 20000 && serial < 80000) {
        return new Date(Date.UTC(1899, 11, 30) + serial * 86400000).toISOString().slice(0, 10);
      }
    }
    var m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s);
    if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
    m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(s);
    if (m) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
    return null;
  }

  function wellKey(s) { return String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  function wellMap(known) {
    var m = {};
    (known || []).forEach(function (w) { m[wellKey(w)] = w; });
    return m;
  }
  function canonWell(raw, map) {
    var t = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!t) return null;
    var k = wellKey(t);
    return map[k] || t;
  }

  /* ---- CSV ---- */
  function detectDelim(line) {
    var c = 0, s = 0, q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') q = !q;
      else if (!q && ch === ',') c++;
      else if (!q && ch === ';') s++;
    }
    return s > c ? ';' : ',';
  }

  function splitLine(line, d) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (q) {
        if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === d) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out.map(function (x) { return x.trim(); });
  }

  var ALIAS = {
    date: ['date', 'day', 'تاريخ', 'التاريخ', 'date_iso'],
    well: ['well', 'well_name', 'wellname', 'name', 'بئر', 'البئر', 'اسم البئر'],
    q: ['qty', 'qty_scmd', 'quantity_scmd', 'q', 'q_scmd', 'quantity', 'scmd', 'الكمية', 'كمية'],
    f: ['pressure_bar', 'fthp', 'pressure', 'fthp_bar', 'الضغط', 'ضغط'],
    n: ['readings', 'n', 'count', 'عدد القراءات', 'قراءات']
  };
  function headerMap(cells) {
    var idx = {}, lower = cells.map(function (c) { return String(c || '').toLowerCase().trim(); });
    Object.keys(ALIAS).forEach(function (k) {
      for (var a = 0; a < ALIAS[k].length; a++) {
        var i = lower.indexOf(ALIAS[k][a]);
        if (i >= 0) { idx[k] = i; return; }
      }
    });
    return idx;
  }

  function recordsFromRows(rows, known) {
    if (!rows.length) return { records: [], header: null };
    var head = headerMap(rows[0]);
    if (head.date === undefined || head.well === undefined) {
      throw { code: 'PARSE', message: 'مفيش عمود date و well في أول سطر' };
    }
    var map = wellMap(known), out = [];
    for (var r = 1; r < rows.length; r++) {
      var c = rows[r];
      if (!c || !c.length) continue;
      if (String(c[0] || '').charAt(0) === '#') continue;
      var date = normDate(c[head.date]);
      var well = canonWell(c[head.well], map);
      if (!date || !well) continue;
      out.push({
        date: date, well: well,
        q: head.q === undefined ? null : normNum(c[head.q]),
        f: head.f === undefined ? null : normNum(c[head.f]),
        n: head.n === undefined ? null : normNum(c[head.n])
      });
    }
    return { records: out, header: rows[0] };
  }

  function parseCSV(text, known) {
    var lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    var start = 0;
    while (start < lines.length && !lines[start].trim()) start++;
    if (start >= lines.length) throw { code: 'PARSE', message: 'الملف فاضي' };
    var d = detectDelim(lines[start]);
    var rows = [];
    for (var i = start; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      rows.push(splitLine(lines[i], d));
    }
    return recordsFromRows(rows, known);
  }

  /* ---- JSON ---- */
  function pick(o, keys) {
    for (var i = 0; i < keys.length; i++) {
      if (o[keys[i]] !== undefined && o[keys[i]] !== null && o[keys[i]] !== '') return o[keys[i]];
    }
    return undefined;
  }

  function parseJSON(text, known) {
    var data = JSON.parse(text);
    var arr = Array.isArray(data) ? data : (data.rows || data.data || (data.days ? null : null));
    var map = wellMap(known), out = [];
    if (arr) {
      arr.forEach(function (o) {
        var date = normDate(o.date || o.day || o['تاريخ']);
        var well = canonWell(o.well || o.well_name || o.name || o['بئر'], map);
        if (!date || !well) return;
        out.push({
          date: date, well: well,
          q: normNum(pick(o, ['qty', 'qty_scmd', 'quantity_scmd', 'q', 'quantity', 'scmd', 'الكمية'])),
          f: normNum(pick(o, ['pressure', 'pressure_bar', 'fthp', 'fthp_bar', 'f', 'الضغط'])),
          n: normNum(o.readings !== undefined ? o.readings : o.n)
        });
      });
      return { records: out, header: null };
    }
    if (data.days) {
      Object.keys(data.days).forEach(function (d) {
        var date = normDate(d);
        if (!date) return;
        Object.keys(data.days[d]).forEach(function (w) {
          var v = data.days[d][w] || {};
          var well = canonWell(w, map);
          if (!well) return;
          out.push({ date: date, well: well, q: normNum(v.q), f: normNum(v.f), n: normNum(v.n) });
        });
      });
      return { records: out, header: null };
    }
    throw { code: 'PARSE', message: 'صيغة JSON مش مفهومة' };
  }

  function parse(text, known) {
    var t = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!t) throw { code: 'EMPTY', message: 'الرابط رجع فاضي' };
    var res;
    var S = global.NDFSafe;
    if (t.charAt(0) === '[' || t.charAt(0) === '{') {
      try { res = parseJSON(t, known); }
      catch (e) { if (e && e.code) throw e; res = parseCSV(t, known); }
    } else {
      res = parseCSV(t, known);
    }
    /* تحقق من كل سطر داخل قبل ما يتحسب: يوم صحيح، اسم بئر آمن، رقم حقيقي محدود */
    if (S) {
      res.records = res.records.filter(function (r) {
        if (!r || !S.day(r.date) || !S.well(r.well)) return false;
        r.date = S.day(r.date); r.well = S.well(r.well);
        r.q = S.qty(r.q); r.f = S.press(r.f); r.n = S.count(r.n);
        return r.q !== null || r.f !== null;
      });
    }
    var days = {}, wells = {};
    res.records.forEach(function (r) { days[r.date] = 1; wells[r.well] = 1; });
    res.dayCount = Object.keys(days).length;
    res.wellCount = Object.keys(wells).length;
    res.latest = Object.keys(days).sort().pop() || null;
    return res;
  }

  /* ---- fetch ---- */
  function cacheBust(url) {
    var sep = url.indexOf('?') >= 0 ? '&' : '?';
    return url + sep + '_=' + Date.now();
  }

  var pending = {};
  function nativeFetch(url) {
    return new Promise(function (resolve, reject) {
      if (!global.AndroidBridge || typeof global.AndroidBridge.fetchUrl !== 'function') {
        reject({ code: 'NO_BRIDGE' });
        return;
      }
      var id = 'f' + Date.now() + Math.random().toString(36).slice(2, 7);
      var timer = setTimeout(function () {
        if (pending[id]) { delete pending[id]; reject({ code: 'TIMEOUT' }); }
      }, 20000);
      pending[id] = { resolve: resolve, reject: reject, timer: timer };
      try { global.AndroidBridge.fetchUrl(id, url); }
      catch (e) { clearTimeout(timer); delete pending[id]; reject({ code: 'BRIDGE_ERR' }); }
    });
  }

  global.__feedDone = function (id, status, body) {
    var p = pending[id];
    if (!p) return;
    clearTimeout(p.timer);
    delete pending[id];
    if (status === 'OK') p.resolve(body);
    else p.reject({ code: String(status || 'ERR').indexOf('HTTP') === 0 ? 'HTTP' : 'NET', detail: status });
  };

  function jsFetch(url) {
    return new Promise(function (resolve, reject) {
      if (global.navigator && global.navigator.onLine === false) { reject({ code: 'NO_NET' }); return; }
      if (typeof global.fetch !== 'function') { reject({ code: 'NO_FETCH' }); return; }
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      global.fetch(cacheBust(url), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) {
          clearTimeout(timer);
          if (!r.ok) { reject({ code: 'HTTP', detail: r.status }); return; }
          return r.text().then(resolve);
        })
        .catch(function (e) {
          clearTimeout(timer);
          reject({ code: (e && e.name === 'AbortError') ? 'TIMEOUT' : 'NET', detail: e && e.message });
        });
    });
  }

  // قائمة المسارات: الأساسي، وبعده نسخ احتياطية محجوزة للتبديل من غير إعادة بناء.
  function feedCandidates(url) {
    var list = [];
    if (SECURE && SECURE.url) list.push(SECURE.url);
    if (url && list.indexOf(url) < 0) list.push(url);
    /* نسخ درايف الاحتياطية اتشالت: كانت بتجيب ملف غير مشفّر من خارج الموقع */
    // 5.3: مفيش http:// خالص — https، أو مسار البوابة النسبي feed.json
    return list.filter(function (u) { return /^https:\/\//i.test(u) || /(^|\/)feed\.json(\?|$)/.test(u); });
  }

  function fetchOne(u) {
    return nativeFetch(u)
      .catch(function (e) {
        if (e && e.code === 'NO_BRIDGE') return jsFetch(u);
        throw e;
      })
      .then(function (t) {
        try { global.Feed.lastRaw = t; } catch (e) {}
        return maybeDecrypt(t, /(^|\/)feed\.json(\?|$)/.test(u));
      })
      .then(function (text) { return unwrapFeed(text); });
  }

  function fetchText(url) {
    if (!url && !(SECURE && SECURE.url)) return Promise.reject({ code: 'NO_URL' });
    var list = feedCandidates(url);
    var i = 0;
    function next(lastErr) {
      if (i >= list.length) return Promise.reject(lastErr || { code: 'NO_URL' });
      return fetchOne(list[i++]).catch(next);
    }
    return next();
  }

  global.Feed = {
    DEFAULT_URL: DEFAULT_URL,
    fetch: fetchText,
    parse: parse,
    parseCSV: parseCSV,
    parseJSON: parseJSON,
    normDate: normDate,
    normNum: normNum,
    wellKey: wellKey
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
