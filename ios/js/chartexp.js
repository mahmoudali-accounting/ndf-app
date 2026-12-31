/* تصدير أي ترند في تاب التراكينج كـ JPG أو PDF
   نفس فكرة تصدير التطبيق الأم: بناخد الرسمة الـ SVG زي ما هي، بنحوّلها صورة
   على canvas، وبنلفّها في PDF صفحة واحدة. الحفظ عن طريق الجسر (أندرويد)
   أو تنزيل عادي في المتصفح. */
(function (global) {
  'use strict';

  function bridge() {
    try { return global.AndroidBridge || (global.parent && global.parent.AndroidBridge) || null; }
    catch (e) { return global.AndroidBridge || null; }
  }

  function stamp() { return new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'); }

  function utf8(s) {
    if (global.TextEncoder) return new global.TextEncoder().encode(s);
    var enc = unescape(encodeURIComponent(s)), a = new Uint8Array(enc.length);
    for (var i = 0; i < enc.length; i++) a[i] = enc.charCodeAt(i);
    return a;
  }
  function b64(bytes) {
    var s = '', CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return global.btoa(s);
  }
  function slug(s) {
    return String(s || '').replace(/[^\w\u0621-\u064A-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'trend';
  }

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
        try { global.URL.revokeObjectURL(url); } catch (e) {}
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 5000);
      return 'ok|' + name;
    } catch (e) { return 'err|' + ((e && e.message) || 'download'); }
  }

  /* الستايل جوّه الـ SVG المرسوم جاي من الـ CSS، ولما بنحوّله صورة الـ CSS مش
     بيتقرأ. فبننسخ الستايل المحسوب على كل عنصر قبل التحويل. */
  var COPY = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity',
    'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity',
    'font-family', 'font-size', 'font-weight', 'text-anchor', 'direction', 'letter-spacing'];

  function inlineStyles(src, clone) {
    var a = src.querySelectorAll('*'), b = clone.querySelectorAll('*');
    var n = Math.min(a.length, b.length);
    for (var i = 0; i < n; i++) {
      var cs;
      try { cs = global.getComputedStyle(a[i]); } catch (e) { continue; }
      if (!cs) continue;
      var out = '';
      for (var k = 0; k < COPY.length; k++) {
        var v = cs.getPropertyValue(COPY[k]);
        if (!v || v === 'none' && COPY[k] === 'fill') continue;
        if (v === 'normal' || v === 'auto') continue;
        if (COPY[k] === 'fill' && v === 'rgba(0, 0, 0, 0)') continue;
        if (COPY[k] === 'stroke' && v === 'none') continue;
        out += COPY[k] + ':' + v + ';';
      }
      if (out) {
        var old = b[i].getAttribute('style') || '';
        b[i].setAttribute('style', old + out);
      }
    }
  }

  function svgToJpeg(svg, header, scale) {
    return new global.Promise(function (resolve, reject) {
      if (!svg) { reject(new Error('nochart')); return; }
      var vb = String(svg.getAttribute('viewBox') || '0 0 380 200').split(/[\s,]+/);
      var w = parseFloat(vb[2]) || 380, h = parseFloat(vb[3]) || 200;
      var clone = svg.cloneNode(true);
      var pick = clone.querySelector('#tPickHost');
      if (pick && pick.parentNode) pick.parentNode.removeChild(pick);
      inlineStyles(svg, clone);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(w));
      clone.setAttribute('height', String(h));
      var xml = new global.XMLSerializer().serializeToString(clone);
      var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      var img = new global.Image();
      var s = scale || 3;
      var headH = header ? 34 : 0;
      img.onload = function () {
        try {
          var cv = document.createElement('canvas');
          cv.width = Math.round(w * s);
          cv.height = Math.round((h + headH) * s);
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cv.width, cv.height);
          if (header) {
            ctx.direction = 'rtl';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#0F3D5C';
            ctx.font = 'bold ' + Math.round(12 * s) + 'px "Noto Sans Arabic",Roboto,Arial,sans-serif';
            ctx.fillText(String(header[0] || ''), cv.width - 8 * s, 11 * s);
            ctx.fillStyle = '#64748B';
            ctx.font = Math.round(10 * s) + 'px "Noto Sans Arabic",Roboto,Arial,sans-serif';
            ctx.fillText(String(header[1] || ''), cv.width - 8 * s, 24 * s);
          }
          ctx.drawImage(img, 0, Math.round(headH * s), cv.width, Math.round(h * s));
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

  /* PDF بسيط: صفحة واحدة فيها صورة JPEG */
  function jpegToPdf(jpeg, w, h) {
    var pw = 595, margin = 18;
    var iw = pw - margin * 2;
    var ih = Math.round(iw * h / w);
    var pageH = ih + margin * 2;
    var chunks = [], pos = 0, offsets = {};
    function push(x) { var b = typeof x === 'string' ? utf8(x) : x; chunks.push(b); pos += b.length; }
    function obj(num, dict, stream) {
      offsets[num] = pos;
      push(num + ' 0 obj\n'); push(dict);
      if (stream) { push('\nstream\n'); push(stream); push('\nendstream'); }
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
    push('xref\n0 6\n'); push('0000000000 65535 f \n');
    for (var i = 1; i <= 5; i++) { var off = String(offsets[i] || 0); while (off.length < 10) off = '0' + off; push(off + ' 00000 n \n'); }
    push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var out = new Uint8Array(pos), at = 0;
    for (var k = 0; k < chunks.length; k++) { out.set(chunks[k], at); at += chunks[k].length; }
    return out;
  }

  function exportSvg(svg, format, title, sub) {
    return svgToJpeg(svg, [title || 'A/M Tracking', sub || ''], 3).then(function (r) {
      var name = slug(title) + '_' + stamp().slice(0, 10) + (format === 'pdf' ? '.pdf' : '.jpg');
      var bytes = format === 'pdf' ? jpegToPdf(r.bytes, r.w, r.h) : r.bytes;
      var res = save(name, format === 'pdf' ? 'application/pdf' : 'image/jpeg', bytes);
      return { ok: res.indexOf('ok|') === 0, name: name, result: res };
    });
  }

  /* -------- الأزرار على أي ترند في أي صفحة -------- */
  function label() {
    try { return String(document.documentElement.getAttribute('lang') || 'ar') === 'en' ? 'Export' : 'تصدير'; }
    catch (e) { return 'تصدير'; }
  }
  function toast(msg, bad) {
    var el = document.getElementById('cexpToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cexpToast';
      el.className = 'cexp-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'cexp-toast on' + (bad ? ' bad' : '');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.className = 'cexp-toast'; }, 2600);
  }

  function titleOf(svg) {
    var host = svg.closest('[data-cexp-title]');
    if (host) return host.getAttribute('data-cexp-title');
    var h = svg.closest('.card');
    var t = h && h.querySelector('h3, h2');
    return (t && t.textContent.trim()) || 'A/M Tracking';
  }
  function subOf(svg) {
    var day = document.querySelector('.top .day');
    var txt = day ? day.textContent.trim() : '';
    return txt;
  }

  function wire() {
    var svgs = document.querySelectorAll('#main svg.tchart, #main svg.mtsvg');
    var items = [];
    [].forEach.call(svgs, function (svg) {
      var box = svg.closest('.mt') || svg.closest('.card') || svg.parentNode;
      if (!box || box.querySelector('.chart-exp')) return;
      items.push({ svg: svg, box: box });
    });
    items.forEach(function (it) {
      var bar = document.createElement('div');
      bar.className = 'chart-exp';
      bar.innerHTML = '<span class="ce-label">' + label() + '</span>' +
        '<button class="ce-btn" type="button" data-cexp="pdf">PDF</button>' +
        '<button class="ce-btn" type="button" data-cexp="jpg">JPG</button>';
      bar.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-cexp]');
        if (!b) return;
        ev.preventDefault();
        var fmt = b.getAttribute('data-cexp');
        b.disabled = true;
        exportSvg(it.svg, fmt, titleOf(it.svg), subOf(it.svg)).then(function (r) {
          b.disabled = false;
          toast(r.ok ? 'تم الحفظ: ' + r.name : 'مش قادر أحفظ الملف', !r.ok);
        }, function () {
          b.disabled = false;
          toast('مش قادر أحفظ الملف', true);
        });
      });
      it.box.appendChild(bar);
      // هامش سفلي احتياطي (96px زي صفحات الآبار): زرار «رجوع» العائم ميوصلش لصف التصدير
      if (!it.box.querySelector('.cexp-pad')) {
        var pad = document.createElement('div');
        pad.className = 'cexp-pad';
        pad.setAttribute('aria-hidden', 'true');
        it.box.appendChild(pad);
      }
    });
  }

  global.NDFChartExport = { wire: wire, exportSvg: exportSvg, svgToJpeg: svgToJpeg, jpegToPdf: jpegToPdf, save: save };
})(typeof globalThis !== 'undefined' ? globalThis : this);
