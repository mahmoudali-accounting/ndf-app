/* تفعيل النسخة: كود جهاز ٨ حروف + كود تفعيل ١٢ حرف (HMAC)، والتحقق أوفلاين جوه التطبيق. */
(function (global) {
  'use strict';

  var LS_DEV = 'ndf_device_id';
  var LS_ACT = 'ndf_activated';
  var ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // من غير I/O/0/1
  var APP_ID = 'ndf-wells';

  function b32(bytes, n) {
    var out = '';
    for (var i = 0; i < bytes.length && out.length < n; i++) out += ALPHA[bytes[i] % ALPHA.length];
    return out;
  }
  function rnd(n) {
    var a = new Uint8Array(n);
    if (global.crypto && global.crypto.getRandomValues) global.crypto.getRandomValues(a);
    else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return a;
  }
  // كود الجهاز: لو التطبيق بيوفر ANDROID_ID نشتق منه كود ثابت، وإلا (الويب) كود عشوائي محفوظ.
  function stable8(txt) {
    var h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995, i, c;
    for (i = 0; i < txt.length; i++) {
      c = txt.charCodeAt(i);
      h1 = (h1 ^ c) >>> 0; h1 = (h1 * 16777619) >>> 0;
      h2 = (h2 + c * (i + 7)) >>> 0; h2 = (h2 ^ (h2 << 5)) >>> 0; h2 = (h2 >>> 3) >>> 0;
    }
    var out = '';
    for (i = 0; i < 8; i++) {
      var mix = (i < 4 ? (h1 >>> (i * 5)) : (h2 >>> ((i - 4) * 5))) >>> 0;
      out += ALPHA[((mix ^ (i * 37 + 11)) >>> 0) % ALPHA.length];
    }
    return out;
  }
  function nativeId() {
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.getDeviceId === 'function') {
        return String(global.AndroidBridge.getDeviceId() || '');
      }
    } catch (e) {}
    return '';
  }
  function deviceId() {
    var nat = nativeId();
    if (nat) {
      var st = stable8(nat + '|com.mahmoud.nidoco');
      try { if (localStorage.getItem(LS_DEV) !== st) localStorage.setItem(LS_DEV, st); } catch (e) {}
      return st;
    }
    var v = null;
    try { v = localStorage.getItem(LS_DEV); } catch (e) {}
    if (v && /^[A-Z0-9]{8}$/.test(v)) return v;
    v = b32(rnd(8), 8);
    try { localStorage.setItem(LS_DEV, v); } catch (e) {}
    return v;
  }
  function norm(s) {
    return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }
  function hmac12(secret, dev, appId) {
    var enc = new TextEncoder();
    var keyData = enc.encode(secret);
    var msg = enc.encode((appId || APP_ID) + ':' + dev);
    if (!(global.crypto && global.crypto.subtle)) return Promise.reject({ code: 'NO_CRYPTO' });
    return global.crypto.subtle.importKey('raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
      .then(function (k) { return global.crypto.subtle.sign('HMAC', k, msg); })
      .then(function (sig) { return b32(new Uint8Array(sig), 12); });
  }
  function secret() {
    /* الأولوية لمفتاح البوابة (لو ردّت)، وإلا المفتاح الجوّه — احتياطي المرحلة الانتقالية */
    var k = '';
    try { if (global.NDFGateNet && global.NDFGateNet.key) k = String(global.NDFGateNet.key() || ''); } catch (e) { k = ''; }
    if (!k) k = (global.NDF_ACT_KEY || '');
    return String(k).trim();
  }
  function verify(code, dev) {
    var c = norm(code);
    if (c.length !== 12) return Promise.resolve(false);
    var s = secret();
    if (!s) return Promise.resolve(false);
    return hmac12(s, norm(dev)).then(function (want) { return want === c; });
  }
  /* هل البوابة مضبوطة؟ (رابط Apps Script موجود) */
  function gateMode() {
    try { return !!(global.NDFGateNet && global.NDFGateNet.url && global.NDFGateNet.url()); } catch (e) { return false; }
  }
  /* تسجيل الجهاز على البوابة بكود التفعيل من المولّد (مفيش PIN ومفيش شيت أجهزة) */
  function enrollWithCode(code) {
    var dev = deviceId();
    if (!gateMode()) return Promise.resolve({ ok: false, reason: 'no_gate' });
    var c = norm(code);
    if (!c || c.length < 8) return Promise.resolve({ ok: false, reason: 'bad_code' });
    return global.NDFGateNet.enroll(dev, c).then(function (r) {
      if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || 'bad_code' };
      try { localStorage.setItem(LS_ACT, JSON.stringify({ dev: dev, mode: 'gate', at: new Date().toISOString() })); } catch (e) {}
      return { ok: true, reason: '' };
    }, function () { return { ok: false, reason: 'offline' }; });
  }
  function isActivated() {
    /* وضع البوابة: التفعيل = توكن جهاز موجود والبوابة مش رافضة الجهاز */
    if (gateMode()) {
      try {
        var g = global.NDFGateNet.state();
        if (g && g.blocked) return false;
        if (g && g.ok) return true;
        if (global.NDFGateNet.token()) return true;
      } catch (e) {}
      return false;
    }
    var rec = null;
    try { rec = JSON.parse(localStorage.getItem(LS_ACT) || 'null'); } catch (e) {}
    return !!(rec && rec.dev === deviceId() && norm(rec.code).length === 12);
  }
  function activate(code) {
    var dev = deviceId();
    return verify(code, dev).then(function (ok) {
      if (!ok) return false;
      try { localStorage.setItem(LS_ACT, JSON.stringify({ dev: dev, code: norm(code), at: new Date().toISOString() })); } catch (e) {}
      return true;
    });
  }
  function qrDataUrl(text, size) {
    try {
      if (!global.qrcode) return null;
      var q = global.qrcode(0, 'M');
      q.addData(text);
      q.make();
      return q.createDataURL(size || 4, 8);
    } catch (e) { return null; }
  }

  global.NDFActivate = {
    deviceId: deviceId, verify: verify, activate: activate, isActivated: isActivated,
    qrDataUrl: qrDataUrl, secret: secret, norm: norm,
    gateMode: gateMode, enrollWithCode: enrollWithCode, enrollWithPin: enrollWithCode
  };
})(this);
