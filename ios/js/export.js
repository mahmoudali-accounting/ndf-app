/* نسخة احتياطية للبيانات + تصدير الرسم البياني JPG و PDF */
(function (global) {
  'use strict';
  var LS_PREFIX = 'nidoco.';
  var APP = 'NDF tracking app - Mahmoud Ali';

  function bridge() { return global.AndroidBridge || null; }

  function stamp() { return new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'); }

  function utf8(s) {
    if (global.TextEncoder) return new global.TextEncoder().encode(s);
    var enc = unescape(encodeURIComponent(s)), a = new Uint8Array(enc.length);
    for (var i = 0; i < enc.length; i++) a[i] = enc.charCodeAt(i);
    return a;
  }
  function b64(bytes) {
    var s = '', CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    }
    return global.btoa(s);
  }
  function slug(s) {
    return String(s || '').replace(/[^\w\u0621-\u064A-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'chart';
  }

  /* الحفظ: على الأندرويد عبر الجسر، وفي المتصفح بتنزيل عادي */
  function save(name, mime, bytes) {
    var b = bridge();
    if (b && b.saveFile) {
      try { return String(b.saveFile(name, mime, b64(bytes))); }
      catch (e) { return 'err|' + ((e && e.message) || 'bridge'); }
    }
    try {
      var blob = new global.Blob([bytes], { type: mime });
      var url = global.URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a); a.click();
      global.setTimeout(function () {
        global.URL.revokeObjectURL(url);
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 5000);
      return 'ok|' + name;
    } catch (e) { return 'err|' + ((e && e.message) || 'download'); }
  }

  /* ---------------- النسخة الاحتياطية ---------------- */
  function backup() {
    var keys = {}, i, k;
    try {
      for (i = 0; i < global.localStorage.length; i++) {
        k = global.localStorage.key(i);
        if (k && k.indexOf(LS_PREFIX) === 0) keys[k] = global.localStorage.getItem(k);
      }
    } catch (e) {}
    var payload = { app: APP, kind: 'ndf-backup', version: 1, at: new Date().toISOString(), keys: keys };
    var bytes = utf8(JSON.stringify(payload));
    var name = 'ndf-backup-' + stamp() + '.json';
    var res = save(name, 'application/json', bytes);
    return { ok: res.indexOf('ok|') === 0, name: name, result: res, size: bytes.length, days: countDays(keys) };
  }
  function countDays(keys) {
    try {
      var raw = keys['nidoco.v1'];
      if (!raw) return 0;
      var d = JSON.parse(raw);
      return d && d.days ? Object.keys(d.days).length : 0;
    } catch (e) { return 0; }
  }
  function readBackup(text) {
    var o = JSON.parse(text);
    if (!o || o.kind !== 'ndf-backup' || !o.keys || typeof o.keys !== 'object') throw new Error('bad');
    if (!o.keys['nidoco.v1']) throw new Error('empty');
    return o;
  }
  function restore(o) {
    var n = 0;
    Object.keys(o.keys).forEach(function (k) {
      if (k.indexOf(LS_PREFIX) !== 0) return;
      try { global.localStorage.setItem(k, o.keys[k]); n++; } catch (e) {}
    });
    return n;
  }
  function backupInfo(o) {
    var days = 0, wells = 0;
    try {
      var d = JSON.parse(o.keys['nidoco.v1'] || '{}');
      days = d && d.days ? Object.keys(d.days).length : 0;
      wells = d && d.wells ? d.wells.length : 0;
    } catch (e) {}
    return { at: o.at || '', days: days, wells: wells };
  }

  /* ---------------- الرسم البياني ---------------- */
  function cardColor(sel, prop, dflt) {
    try {
      var el = document.querySelector(sel);
      if (!el) return dflt;
      var v = getComputedStyle(el)[prop];
      return v && v !== 'rgba(0, 0, 0, 0)' && v !== 'transparent' ? v : dflt;
    } catch (e) { return dflt; }
  }

  function chartJpeg(scale, header, el) {
    return new global.Promise(function (resolve, reject) {
      var src = el || document.getElementById('trendSvg');
      if (!src) { reject(new Error('nochart')); return; }
      var vb = String(src.getAttribute('viewBox') || '0 0 360 236').split(/[\s,]+/);
      var w = parseFloat(vb[2]) || 360, h = parseFloat(vb[3]) || 236;
      var headH = header ? 36 : 0;
      var clone = src.cloneNode(true);
      var pick = clone.querySelector('#trendPickHost');
      if (pick && pick.parentNode) pick.parentNode.removeChild(pick);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(w));
      clone.setAttribute('height', String(h));
      var style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      style.textContent = 'text{font-family:"Noto Sans Arabic","Noto Naskh Arabic",Roboto,Arial,sans-serif}';
      clone.insertBefore(style, clone.firstChild);
      var xml = new global.XMLSerializer().serializeToString(clone);
      var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      var img = new global.Image();
      img.onload = function () {
        try {
          var cv = document.createElement('canvas');
          cv.width = Math.round(w * scale);
          cv.height = Math.round((h + headH) * scale);
          var ctx = cv.getContext('2d');
          var bg = cardColor('.trend-card', 'backgroundColor', '#ffffff');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, cv.width, cv.height);
          if (header) {
            var c1 = cardColor('.topbar h1', 'color', '#0F3D5C');
            var c2 = cardColor('.topbar .tb-sub', 'color', '#64748B');
            ctx.direction = 'rtl';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = c1;
            ctx.font = 'bold ' + Math.round(13 * scale) + 'px "Noto Sans Arabic",Roboto,Arial,sans-serif';
            ctx.fillText(String(header[0]), cv.width - 10 * scale, 12 * scale);
            ctx.fillStyle = c2;
            ctx.font = Math.round(10.5 * scale) + 'px "Noto Sans Arabic",Roboto,Arial,sans-serif';
            ctx.fillText(String(header[1] || ''), cv.width - 10 * scale, 26 * scale);
          }
          ctx.drawImage(img, 0, Math.round(headH * scale), cv.width, Math.round(h * scale));
          var dataUrl = cv.toDataURL('image/jpeg', 0.92);
          var bin = global.atob(dataUrl.split(',')[1]);
          var out = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
          resolve({ bytes: out, w: cv.width, h: cv.height });
        } catch (e) { reject(e); }
      };
      img.onerror = function () { reject(new Error('svg')); };
      img.src = url;
    });
  }

  /* PDF بسيط: صفحة واحدة فيها صورة JPEG (DCTDecode) */
  function jpegToPdf(jpeg, w, h, title) {
    var pw = 595, margin = 18;
    var iw = pw - margin * 2;
    var ih = Math.round(iw * h / w);
    var pageH = ih + margin * 2;
    var chunks = [], pos = 0, offsets = {};
    function push(x) {
      var b = typeof x === 'string' ? utf8(x) : x;
      chunks.push(b);
      pos += b.length;
    }
    function obj(num, dict, stream) {
      offsets[num] = pos;
      push(num + ' 0 obj\n');
      push(dict);
      if (stream) {
        push('\nstream\n');
        push(stream);
        push('\nendstream');
      }
      push('\nendobj\n');
    }
    push('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + pageH + '] ' +
      '/Resources << /XObject << /Im0 4 0 R >> /ProcSet [/PDF /ImageC] >> /Contents 5 0 R >>');
    obj(4, '<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>', jpeg);
    var content = 'q ' + iw + ' 0 0 ' + ih + ' ' + margin + ' ' + margin + ' cm /Im0 Do Q\n';
    obj(5, '<< /Length ' + utf8(content).length + ' >>', content);
    var xref = pos;
    push('xref\n0 6\n');
    push('0000000000 65535 f \n');
    for (var i = 1; i <= 5; i++) {
      var off = String(offsets[i] || 0);
      while (off.length < 10) off = '0' + off;
      push(off + ' 00000 n \n');
    }
    push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var out = new Uint8Array(pos), at = 0;
    for (var k = 0; k < chunks.length; k++) { out.set(chunks[k], at); at += chunks[k].length; }
    return out;
  }

  function exportChart(format, header, el) {
    return chartJpeg(2, header, el).then(function (r) {
      var nm = (header && header[2]) ? slug(header[2]) + '_' + String(header[3] || stamp().slice(0, 10)) : ('ndf-chart-' + stamp());
      var name = nm + (format === 'pdf' ? '.pdf' : '.jpg');
      var bytes = format === 'pdf' ? jpegToPdf(r.bytes, r.w, r.h) : r.bytes;
      var mime = format === 'pdf' ? 'application/pdf' : 'image/jpeg';
      var res = save(name, mime, bytes);
      return { ok: res.indexOf('ok|') === 0, name: name, result: res, size: bytes.length };
    });
  }

  global.NDFExport = {
    backup: backup, readBackup: readBackup, restore: restore, backupInfo: backupInfo,
    chartJpeg: chartJpeg, jpegToPdf: jpegToPdf, exportChart: exportChart,
    save: save, stamp: stamp, utf8: utf8, b64: b64, APP: APP
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
