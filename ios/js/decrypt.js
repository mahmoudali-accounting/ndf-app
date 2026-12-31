/* فك تشفير الفيد المشفّر — مشترك بين التطبيق الرئيسي وصفحة التراكينج.
   الرد العادي (JSON فيه tabs) بيعدّي زي ما هو. الرد المشفّر {v,alg,it,salt,iv,ct}
   بيتفك بمفتاح مشتق من الباسورد بـPBKDF2-SHA256. */
(function (global) {
  'use strict';

  function b64d(s) {
    var b = atob(s), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }

  global.NDFDecrypt = function (text, pass) {
    var s = String(text == null ? '' : text).trim();
    if (s.charAt(0) !== '{' || s.indexOf('"ct"') < 0 || s.indexOf('PBKDF2') < 0) return Promise.resolve(text);
    var env;
    try { env = JSON.parse(s); } catch (e) { return Promise.resolve(text); }
    if (!env || !env.ct || !env.salt || !env.iv) return Promise.resolve(text);
    if (!(global.crypto && global.crypto.subtle) || typeof TextDecoder === 'undefined') {
      return Promise.reject({ code: 'NO_CRYPTO' });
    }
    var key = pass || (global.AM_FEED && global.AM_FEED.pass) || '';
    var enc = new TextEncoder();
    return global.crypto.subtle.importKey('raw', enc.encode(key), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return global.crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: b64d(env.salt), iterations: env.it || 210000, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      })
      .then(function (k) {
        return global.crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(env.iv) }, k, b64d(env.ct));
      })
      .then(function (buf) { return new TextDecoder().decode(buf); })
      .catch(function () { throw { code: 'DECRYPT' }; });
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
