/* شاشة التفعيل: كود الجهاز + باركود + مسح بالكاميرا + إدخال يدوي */
(function (global) {
  'use strict';
  var A = global.NDFActivate;
  var done = false, resolveFn = null;

  function css() {
    var s = document.createElement('style');
    s.textContent = [
      '#ndfAct{position:fixed;inset:0;z-index:9999;background:#0b2b40;color:#fff;display:flex;align-items:center;justify-content:center;padding:18px;font-family:inherit}',
      '#ndfAct .box{max-width:420px;width:100%;background:#fff;color:#0b2b40;border-radius:16px;padding:18px}',
      '#ndfAct h2{margin:0 0 6px;font-size:19px}',
      '#ndfAct p{margin:6px 0;font-size:14px;line-height:1.6;color:#38566b}',
      '#ndfAct .dev{font:700 26px/1.2 monospace;letter-spacing:4px;text-align:center;background:#eef4f8;border-radius:10px;padding:12px;margin:10px 0}',
      '#ndfAct .qr{display:block;margin:10px auto;width:180px;height:180px;image-rendering:pixelated}',
      '#ndfAct input{width:100%;box-sizing:border-box;font:700 20px monospace;letter-spacing:3px;text-align:center;padding:12px;border:2px solid #cfdbe4;border-radius:10px;text-transform:uppercase}',
      '#ndfAct button{width:100%;margin-top:10px;padding:13px;border:0;border-radius:10px;background:#0f3d5c;color:#fff;font-size:16px;font-weight:700}',
      '#ndfAct button.ghost{background:#eef4f8;color:#0f3d5c}',
      '#ndfAct .err{color:#b3261e;font-size:13px;min-height:18px;margin-top:8px;text-align:center}',
      '#ndfAct video{width:100%;border-radius:12px;background:#000;display:none}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* رسايل الرفض بالعربي — كل سبب ليه جملة واضحة، مش «محتاج نت» */
  function reasonText(reason, tried) {
    switch (String(reason || '')) {
      case 'bad_code':
      case 'invalid_code':
      case 'bad_signature':
      case 'expired_code':
        return 'كود التفعيل مش صحيح. راجع الكود اللي جالك من المولّد واكتبه زي ما هو.';
      case 'wrong_device':
      case 'device_mismatch':
      case 'bad_dev':
        return 'الكود ده مش بيخص الجهاز ده. الكود بيشتغل على الجهاز اللي اتعمل عشانه بس.';
      case 'revoked':
      case 'blocked':
        return 'الجهاز ده متوقف. كلّم محمود يرجع التفعيل.';
      case 'not_activated':
        /* البوابة (v4) بترجّع نفس السبب للكود الغلط وللكود الغلط على الجهاز،
           فبنقول الاتنين في نفس الجملة بدل ما نقول «لسه مش مفعّل» وهو لسه بيدخّل. */
        return tried
          ? 'الكود مش صحيح، أو مش بيخص الجهاز ده. راجع الكود اللي من المولّد (١٢ حرف) واكتبه زي ما هو.'
          : 'الجهاز لسه مش مفعّل. اكتب كود التفعيل من المولّد.';
      case 'offline':
      case 'no_gate':
      case 'rate_limited':
        return 'مش قادر أوصل للسيرفر دلوقتي. جرّب تاني لما يبقى فيه نت.';
      default:
        return 'مش قادر أفعّل الجهاز دلوقتي. جرّب تاني، ولو فضلت المشكلة كلّم محمود.';
    }
  }

  function render() {
    css();
    var dev = A.deviceId();
    var gate = !!(A.gateMode && A.gateMode());
    var wrap = document.createElement('div');
    wrap.id = 'ndfAct';
    var qr = A.qrDataUrl('NDFACT:' + dev, 4);
    wrap.innerHTML =
      '<div class="box" dir="rtl">' +
      '<h2>تفعيل النسخة</h2>' +
      (gate
        ? '<p>اكتب <b>كود التفعيل</b> اللي جالك من المولّد. الكود مربوط بالجهاز ده، ومحتاجش PIN ولا نت بعد كده.</p>'
        : '<p>ابعت الكود ده لمحمود، وهو هيرجعلك كود تفعيل ١٢ حرف، أو امسح الباركود اللي هيبعته.</p>') +
      '<div class="dev">' + dev + '</div>' +
      (qr ? '<img class="qr" alt="QR" src="' + qr + '">' : '') +
      (gate
        ? '<input id="actCode" placeholder="كود التفعيل" maxlength="24" autocomplete="off">'
        : '<button class="ghost" id="actScan">امسح باركود التفعيل</button>' +
          '<video id="actVideo" playsinline muted></video>' +
          '<button class="ghost" id="actPhoto">صوّر الباركود بالكاميرا</button>' +
          '<input id="actPhotoFile" type="file" accept="image/*" capture="environment" style="display:none">' +
          '<input id="actCode" placeholder="كود التفعيل (١٢ حرف)" maxlength="16" autocomplete="off">') +
      '<button id="actGo">تفعيل</button>' +
      '<div class="err" id="actErr"></div>' +
      '</div>';
    document.body.appendChild(wrap);
    var inp = wrap.querySelector('#actCode');
    var err = wrap.querySelector('#actErr');
    wrap.querySelector('#actGo').addEventListener('click', function () {
      err.textContent = '';
      if (gate) {
        var code = String(inp.value || '').trim();
        if (!code) { err.textContent = 'اكتب كود التفعيل الأول.'; return; }
        err.textContent = 'بيتحقق…';
        A.enrollWithCode(code).then(function (r) {
          if (r && r.ok) { finish(true); return; }
          err.textContent = reasonText(r && r.reason, true);
        }, function () { err.textContent = reasonText('offline'); });
        return;
      }
      A.activate(inp.value).then(function (ok) {
        if (ok) { finish(true); return; }
        err.textContent = 'الكود غلط أو مش بتاع الجهاز ده.';
      }).catch(function () { err.textContent = 'مش قادر أتحقق من الكود على الجهاز ده.'; });
    });
    if (!gate) wrap.querySelector('#actScan').addEventListener('click', scan);
    var pf = wrap.querySelector('#actPhotoFile');
    if (!gate) wrap.querySelector('#actPhoto').addEventListener('click', function () { err.textContent = ''; pf.click(); });
    if (pf) pf.addEventListener('change', function () {
      var f = pf.files && pf.files[0];
      if (!f) return;
      err.textContent = 'بفك الباركود...';
      decodeFile(f).then(function (code) {
        if (!code) { err.textContent = 'مش لاقي باركود واضح في الصورة — جرّب تاني أو اكتب الكود.'; return; }
        A.activate(code).then(function (ok) {
          if (ok) { finish(true); return; }
          err.textContent = 'الباركود مش بتاع الجهاز ده.';
        });
      });
    });
  }

  function scan() {
    var v = document.getElementById('actVideo');
    var err = document.getElementById('actErr');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      err.textContent = 'مفيش كاميرا حية هنا — دوس «صوّر الباركود بالكاميرا» أو اكتب الكود.';
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (stream) {
      v.style.display = 'block'; v.srcObject = stream;
      v.play();
      var canvas = document.createElement('canvas');
      var tick = function () {
        if (!v.videoWidth) { requestAnimationFrame(tick); return; }
        canvas.width = v.videoWidth; canvas.height = v.videoHeight;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        var img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        if (global.jsQR) {
          var r = global.jsQR(img.data, img.width, img.height);
          if (r && r.data) {
            var code = String(r.data).replace(/^NDFACT:/i, '').trim();
            var m = code.match(/[A-Z0-9]{12}/i);
            if (m) {
              stream.getTracks().forEach(function (t) { t.stop(); });
              A.activate(m[0]).then(function (ok) {
                if (ok) finish(true);
                else err.textContent = 'الباركود مش بتاع الجهاز ده.';
              });
              return;
            }
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }).catch(function () {
      err.textContent = 'مش قادر أفتح الكاميرا هنا — دوس «صوّر الباركود بالكاميرا» أو اكتب الكود.';
    });
  }

  // فك الباركود من صورة (شغال جوه الـAPK من غير صلاحية كاميرا)
  function photo(fileInput) {
    var err = document.getElementById('actErr');
    if (!fileInput) { if (err) err.textContent = 'اكتب الكود بإيدك.'; return; }
    fileInput.value = '';
    fileInput.click();
  }

  function decodeFile(file) {
    var err = document.getElementById('actErr');
    return new Promise(function (res) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var sizes = [1200, 800, 1600, 2000], i = 0;
          function attempt() {
            if (i >= sizes.length) { res(null); return; }
            var max = sizes[i++];
            var sc = Math.min(1, max / Math.max(img.width, img.height));
            var w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
            var c = document.createElement('canvas'); c.width = w; c.height = h;
            var x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
            var d = x.getImageData(0, 0, w, h);
            var r = global.jsQR ? global.jsQR(d.data, w, h) : null;
            if (r && r.data) {
              var code = String(r.data).replace(/^NDFACT:/i, '').trim();
              var m = code.match(/[A-Z0-9]{12}/i);
              if (m) { res(m[0].toUpperCase()); return; }
            }
            attempt();
          }
          attempt();
        };
        img.onerror = function () { if (err) err.textContent = 'مش قادر أقرا الصورة.'; res(null); };
        img.src = fr.result;
      };
      fr.onerror = function () { res(null); };
      fr.readAsDataURL(file);
    });
  }

  function finish(ok) {
    if (done) return;
    done = true;
    var el = document.getElementById('ndfAct');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    if (resolveFn) resolveFn(ok);
  }

  global.__activationReady = new Promise(function (res) {
    resolveFn = res;
    function start() {
      if (A.isActivated()) { done = true; res(true); return; }
      render();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  });
})(this);
