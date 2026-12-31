/* بوابة التفعيل (Apps Script): توكن لكل جهاز + كاش بتاريخ انتهاء واضح — الإصدار الثالث.
   - أول مرة: كود الجهاز + PIN (بيحطه صاحب الحساب في تاب Devices) → توكن + مفتاح الفيد.
   - بعد كده: كود الجهاز + التوكن → مفتاح الفيد.
   - الكاش: صلاحية صريحة (exp) من السيرفر، وسقف محلي ٧٢ ساعة، وبعدها لازم نت.
   - الرفض المؤكد (متوقف/توكن غلط/منتهي/مش مسجل) بيتنفّذ فورًا: مفيش مفتاح ومفيش بيانات.
   - الاحتياطي المدمج (NDF_ACT_KEY) شغال بس لو NDF_ALLOW_EMBEDDED_FALLBACK مش false.
     في نسخة «البوابة فقط» البناء بيشيل المفتاح ويحط العلامة false، فمفيش مفتاح جوّه الـAPK. */
(function (global) {
  'use strict';
  var LS = 'ndf_gate_v3';
  var LS_OLD = 'ndf_gate_v2';
  var LS_TOKEN = 'ndf_dev_token';
  var MAX_OFFLINE = 72 * 3600 * 1000;   // أقصى مدة نشتغل من غير ما نسأل السيرفر
  var REVALIDATE = 6 * 3600 * 1000;     // كل ٦ ساعات بنسأل تاني، عشان الإيقاف يتنفّذ بسرعة
  var TIMEOUT = 7000;

  /* قائمة العناوين: NDF_GATE_URLS لو موجودة، وإلا الرابط الواحد القديم. */
  function urls() {
    var list = [];
    try {
      var arr = global.NDF_GATE_URLS;
      if (arr && typeof arr.length === 'number') {
        for (var i = 0; i < arr.length; i++) {
          var u = String(arr[i] || '').trim();
          if (u && list.indexOf(u) < 0) list.push(u);
        }
      }
    } catch (e) {}
    var one = String(global.NDF_GATE_URL || '').trim();
    if (one && list.indexOf(one) < 0) list.push(one);
    return list;
  }
  function url() { var l = urls(); return l.length ? l[0] : ''; }
  function allowEmbedded() { return global.NDF_ALLOW_EMBEDDED_FALLBACK !== false; }
  function embedded() { return allowEmbedded() ? String(global.NDF_ACT_KEY || '') : ''; }

  function read() {
    try {
      var raw = localStorage.getItem(LS) || localStorage.getItem(LS_OLD);
      return JSON.parse(raw || 'null');
    } catch (e) { return null; }
  }
  function write(r) { try { localStorage.setItem(LS, JSON.stringify(r)); } catch (e) {} }
  function clear() { try { localStorage.removeItem(LS); } catch (e) {} }
  function token() { try { return String(localStorage.getItem(LS_TOKEN) || ''); } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(LS_TOKEN, String(t)); } catch (e) {} }

  /* صلاحية الكاش: exp من السيرفر، ومحدود بـ٧٢ ساعة من وقت الاستلام */
  function cacheExpiry(rec) {
    if (!rec) return 0;
    var hard = (rec.at || 0) + MAX_OFFLINE;
    var srv = rec.exp || 0;
    return srv ? Math.min(srv, hard) : hard;
  }
  function valid(rec) {
    if (!rec || !rec.ok) return false;
    return Date.now() < cacheExpiry(rec);
  }

  /* rate_limited مش رفض: معناها السيرفر مش بيرد دلوقتي (حد النداءات). جهاز متفعّل
     بيكمل من الكاش الصالح لحد ٧٢ ساعة — ملاحظة ٢٦ ديسمبر. */
  var DENY = ['revoked', 'bad_token', 'expired_token', 'not_activated', 'bad_pin', 'bad_app'];
  function definiteDenial(rec) {
    return !!(rec && rec.ok === false && DENY.indexOf(rec.reason) >= 0);
  }
  function blocked() {
    var rec = read();
    if (!rec) return false;
    if (definiteDenial(rec)) return true;
    /* كاش منتهي ومش قادرين نتأكد ومفيش احتياطي مسموح: بنمنع لحد ما نتأكد */
    return !valid(rec) && !embedded();
  }

  /* المفتاح: من البوابة لو معانا نتيجة صالحة. لو رفض مؤكد → فاضي (الرفض بيتنفّذ).
     لو البوابة ما ردّتش (نت/مهلة) → الاحتياطي المدمج، ولو مش مسموح → فاضي. */
  function key() {
    var rec = read();
    if (valid(rec) && rec.key) return String(rec.key);
    if (blocked()) return '';
    return embedded();
  }
  function revoked() {
    var rec = read();
    return !!(rec && rec.reason === 'revoked');
  }
  function state() {
    var rec = read();
    return {
      ok: !!(rec && rec.ok),
      reason: (rec && rec.reason) || '',
      source: rec ? (valid(rec) ? 'cache' : 'stale') : 'none',
      expiresAt: cacheExpiry(rec),
      keyId: (rec && rec.keyId) || '',
      hasToken: !!token(),
      gate: !!url(),
      fallback: allowEmbedded(),
      blocked: blocked()
    };
  }

  function call(params) {
    var list = urls();
    if (!list.length) return Promise.resolve({ ok: false, reason: 'no_gate', at: Date.now() });
    var i = 0;
    /* بنجرّب العناوين بالترتيب. بننزل للتالي بس لو العنوان مش رادّ أو رده مش مفهوم،
       مش لو رفض الجهاز (رفض = إجابة). */
    function next() {
      if (i >= list.length) return Promise.resolve({ ok: false, reason: 'offline', at: Date.now() });
      var base = list[i++];
      return callOne(base, params).then(function (r) {
        if (r && (r.reason === 'offline' || r.reason === 'bad_answer')) return next();
        return r;
      });
    }
    return next();
  }

  function callOne(base, params) {
    var qs = Object.keys(params).map(function (k) {
      return k + '=' + encodeURIComponent(params[k]);
    }).join('&');
    var full = base + (base.indexOf('?') >= 0 ? '&' : '?') + qs + '&app=ndf-wells';
    var ctrl = null, timer = null;
    try { ctrl = new AbortController(); timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, TIMEOUT); } catch (e) {}
    return fetch(full, { method: 'GET', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        if (timer) clearTimeout(timer);
        var j = null;
        try { j = JSON.parse(txt); } catch (e) { j = null; }
        if (!j || typeof j.ok === 'undefined') return { ok: false, reason: 'bad_answer', at: Date.now() };
        var rec = { ok: !!j.ok, key: j.key || '', keyId: j.keyId || '', exp: j.exp || 0, reason: j.reason || '', day: j.day || '', at: Date.now() };
        /* الردود اللي معناها «مش قادرين نتأكد دلوقتي» (حد النداءات/رد غريب) مبنكتبهاش
           فوق كاش صالح: كانت بتضيّع التوكن الصالح وتقفل الجهاز بعد كده. */
        var soft = !j.ok && (rec.reason === 'rate_limited' || rec.reason === 'bad_answer' || rec.reason === 'no_gate');
        if (!soft) write(rec);
        if (j.token) setToken(j.token);
        return rec;
      })
      .catch(function () { if (timer) clearTimeout(timer); return { ok: false, reason: 'offline', at: Date.now() }; });
  }

  /* فحص/تجديد: بيرجّع {ok, reason, source, expiresAt, blocked} */
  function check(dev) {
    var rec = read();
    var fresh = rec && rec.at && (Date.now() - rec.at) < REVALIDATE;
    if (valid(rec) && fresh) {
      return Promise.resolve({ ok: true, reason: '', source: 'cache', expiresAt: cacheExpiry(rec), blocked: false });
    }
    var t = token();
    if (!t) {
      var s = { ok: false, reason: url() ? 'not_activated' : 'no_gate', source: 'none', expiresAt: cacheExpiry(rec), blocked: blocked() };
      return Promise.resolve(s);
    }
    return call({ dev: dev, token: t }).then(function (r) {
      if (r.reason === 'offline' || r.reason === 'no_gate' || r.reason === 'bad_answer' || r.reason === 'rate_limited') {
        /* الشبكة وقعت: نكمل بالكاش الصالح لحد ٧٢ ساعة، وبعدها نقفل */
        if (valid(rec)) return { ok: true, reason: r.reason, source: 'cache', expiresAt: cacheExpiry(rec), blocked: false };
        return { ok: false, reason: r.reason, source: 'none', expiresAt: cacheExpiry(rec), blocked: blocked() };
      }
      return { ok: r.ok, reason: r.reason || '', source: 'server', expiresAt: cacheExpiry(r), blocked: blocked() };
    });
  }

  /* إعادة تحقق فورية (بتتخطى نافذة الـ٦ ساعات): بتتستخدم لما فك تشفير الفيد يفشل
     ومحتاجين مفتاح جديد من السيرفر — من غير PIN (التوكن موجود) ومن غير ما نمسح بيانات. */
  function refresh(dev) {
    var t = token();
    if (!t) return Promise.resolve({ ok: false, reason: url() ? 'not_activated' : 'no_gate' });
    if (!url()) return Promise.resolve({ ok: false, reason: 'no_gate' });
    return call({ dev: dev || '', token: t }).then(function (r) {
      if (r.reason === 'offline' || r.reason === 'rate_limited' || r.reason === 'bad_answer' || r.reason === 'no_gate') {
        return { ok: false, reason: r.reason };
      }
      return { ok: !!r.ok, reason: r.reason || '', key: r.key || '' };
    });
  }

  /* تسجيل أول مرة بكود التفعيل من المولّد (مفيش PIN).
     بنبعت الكود في code و act مع بعض، عشان البوابة تقراه بأي اسم من الاتنين. */
  function enroll(dev, code) {
    var c = String(code || '').trim().toUpperCase();
    return call({ dev: dev, code: c, act: c }).then(function (r) {
      return { ok: !!r.ok, reason: r.reason || '', key: r.key || '', source: 'server', expiresAt: cacheExpiry(r), blocked: blocked() };
    });
  }

  /* خروج/إلغاء محلي */
  function forget() { clear(); try { localStorage.removeItem(LS_TOKEN); } catch (e) {} }

  global.NDFGateNet = {
    check: check, enroll: enroll, refresh: refresh, key: key, revoked: revoked, state: state, blocked: blocked,
    definiteDenial: definiteDenial, url: url, urls: urls, token: token, forget: forget,
    allowEmbedded: allowEmbedded, expiresAt: function () { return cacheExpiry(read()); }
  };
})(this);
