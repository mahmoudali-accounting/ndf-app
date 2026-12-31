/* تذكيرات يومية بالنوت: نوت + وقت + تكرار يومي + ألارم بصوت أو من غير صوت.
   مستقلة تمامًا عن الفيد والنت: النوتات محفوظة على الجهاز. */
(function (global) {
  'use strict';
  var KEY = 'nidoco.reminders.v1';
  var FIRED = 'nidoco.reminders.fired.v1';
  function T(k, v) { return global.I18N ? global.I18N.t(k, v) : k; }
  function esc(s) { return global.NDFUtil ? global.NDFUtil.esc(s) : String(s == null ? '' : s); }

  /* ---------- التخزين ---------- */
  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function persist(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    sync();
  }
  function firedMap() {
    try { var m = JSON.parse(localStorage.getItem(FIRED) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; }
  }
  function setFired(id, day) {
    var m = firedMap(); m[id] = day;
    try { localStorage.setItem(FIRED, JSON.stringify(m)); } catch (e) {}
  }
  function stamp(d) {
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function hhmm(d) { function p(n) { return (n < 10 ? '0' : '') + n; } return p(d.getHours()) + ':' + p(d.getMinutes()); }

  /* ---------- الجسر الأندرويدي ---------- */
  function nbridge() { return global.ReminderBridge || null; }
  function nativeOk() {
    var b = nbridge();
    try { return !!(b && b.supported && String(b.supported()) === '1'); } catch (e) { return false; }
  }
  function payload(list) {
    return JSON.stringify(list.map(function (r) {
      return { id: String(r.id), text: String(r.text || ''), time: String(r.time || ''), sound: !!r.sound, repeat: (r.repeat === 'once' ? 'once' : 'daily'), date: String(r.date || '') };
    }));
  }
  function sync() {
    var b = nbridge();
    if (!b || !b.sync) return;
    try { b.sync(payload(load())); } catch (e) {}
  }
  function askPerms() {
    var b = nbridge();
    if (b && b.ask) { try { b.ask(); } catch (e) {} }
  }
  function nativeStatus() {
    var b = nbridge();
    if (!b || !b.status) return null;
    try { return String(b.status()); } catch (e) { return null; }
  }
  function testFire(id) {
    var b = nbridge();
    if (b && b.test) { try { b.test(String(id)); return true; } catch (e) {} }
    return false;
  }

  /* ---------- الصوت ---------- */
  function speak(text) {
    var ab = global.AndroidBridge;
    if (ab && ab.speak) {
      try { ab.speak(String(text), 'ar-EG'); return 'ok'; } catch (e) {}
    }
    try {
      if (global.speechSynthesis && global.SpeechSynthesisUtterance) {
        var u = new global.SpeechSynthesisUtterance(String(text));
        u.lang = 'ar-EG'; u.rate = 0.95;
        global.speechSynthesis.speak(u);
        return 'ok';
      }
    } catch (e) {}
    return 'none';
  }

  /* ---------- الإشعار على الويب (لو مسموح) ---------- */
  function webNotify(r) {
    try {
      if (!global.Notification || global.Notification.permission !== 'granted') return false;
      new global.Notification('تذكير ' + r.time, { body: r.text, tag: 'ndf-rem-' + r.id, renotify: true });
      return true;
    } catch (e) { return false; }
  }

  /* ---------- كارت الألارم جوه التطبيق ---------- */
  function showAlarm(r) {
    try {
      var old = document.getElementById('remAlarm');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var d = document.createElement('div');
      d.id = 'remAlarm';
      d.className = 'rem-alarm';
      d.innerHTML = '<div class="ra-time" dir="ltr">' + esc(r.time) + '</div>' +
        '<div class="ra-text">' + esc(r.text) + '</div>' +
        '<div class="btn-row"><button class="btn primary" data-act="rem_close_alarm">' + esc(T('rem_ok')) + '</button></div>';
      document.body.appendChild(d);
    } catch (e) {}
  }
  function closeAlarm() {
    var el = document.getElementById('remAlarm');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  /* ---------- المؤقّت ---------- */
  var timer = null;
  var lastNative = '';
  function tick() {
    var now = new Date();
    var list = load();
    if (nativeOk()) {
      // الألارم بيتضرب من أندرويد؛ هنا بنعرض الكارت جوه التطبيق لما يوصل.
      var b = nbridge();
      var lf = '';
      try { lf = String(b.lastFired ? b.lastFired() : ''); } catch (e) { lf = ''; }
      if (lf && lf !== lastNative) {
        lastNative = lf;
        var parts = lf.split('|');
        var rid = parts[0];
        for (var i = 0; i < list.length; i++) {
          if (String(list[i].id) === rid) { showAlarm(list[i]); break; }
        }
      }
      return;
    }
    // نسخة الويب: شغال بس والتطبيق مفتوح.
    var day = stamp(now), hm = hhmm(now), fm = firedMap();
    for (var j = 0; j < list.length; j++) {
      var r = list[j];
      if (String(r.time) !== hm) continue;
      if (fm[r.id] === day) continue;
      setFired(r.id, day);
      if (r.sound) speak(r.text);
      webNotify(r);
      showAlarm(r);
    }
  }
  function start() {
    sync();
    try { lastNative = String(nbridge() && nbridge().lastFired ? nbridge().lastFired() : ''); } catch (e) {}
    if (timer) clearInterval(timer);
    timer = setInterval(tick, 15000);
    tick();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { sync(); tick(); }
    });
  }

  /* ---------- الواجهة ---------- */
  function rowHTML(r) {
    return '<div class="rem-row" data-id="' + esc(r.id) + '">' +
      '<div class="rem-time" dir="ltr">' + esc(r.time) + '</div>' +
      '<div class="rem-main"><div class="rem-text">' + esc(r.text) + '</div>' +
      '<div class="rem-sub">' + esc(r.sound ? T('rem_sound_on') : T('rem_sound_off')) + ' · ' + esc(r.repeat === 'once' ? T('rem_once') : T('rem_daily')) + '</div></div>' +
      '<button class="icon-btn" data-act="rem_sound" data-id="' + esc(r.id) + '" title="' + esc(T('rem_sound_toggle')) + '">' + (r.sound ? global.SVG.spk : global.SVG.mute) + '</button>' +
      '<button class="icon-btn" data-act="rem_test" data-id="' + esc(r.id) + '" title="' + esc(T('rem_test')) + '">' + global.SVG.play + '</button>' +
      '<button class="icon-btn rem-del" data-act="rem_del" data-id="' + esc(r.id) + '" title="' + esc(T('rem_delete')) + '">' + global.SVG.trash + '</button>' +
      '</div>';
  }

  function view() {
    var list = load();
    var nat = nativeOk();
    var st = nativeStatus() || '';
    var permLine = '';
    if (nat) {
      var noNotif = st.indexOf('notif:0') >= 0;
      var noExact = st.indexOf('exact:0') >= 0;
      permLine = '<div class="hint">' + esc(T('rem_native_ok')) + '</div>';
      if (noNotif || noExact) {
        permLine += '<div class="hint warn-hint">' + esc(noNotif ? T('rem_need_notif') : T('rem_need_exact')) + '</div>' +
          '<button class="btn soft block" data-act="rem_perm" style="margin-top:8px">' + esc(T('rem_allow')) + '</button>';
      }
    } else {
      permLine = '<div class="hint">' + esc(T('rem_web_only')) + '</div>';
    }
    var rows = list.length
      ? list.slice().sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); }).map(rowHTML).join('')
      : '<div class="rem-empty">' + esc(T('rem_empty')) + '</div>';

    return '<div class="card"><div class="card-head"><h2>' + esc(T('rem_add')) + '</h2></div>' +
      '<div class="field"><label>' + esc(T('rem_note')) + '</label>' +
      '<textarea class="input" id="remText" rows="2" maxlength="200" placeholder="' + esc(T('rem_note_ph')) + '"></textarea></div>' +
      '<div class="field"><label>' + esc(T('rem_time')) + '</label>' +
      '<input class="input" id="remTime" type="time" dir="ltr" value="08:00"></div>' +
      '<label class="rem-chk"><input type="checkbox" id="remSound" checked> <span>' + esc(T('rem_with_sound')) + '</span></label>' +
      '<button class="btn primary block" data-act="rem_add" style="margin-top:12px">' + esc(T('rem_save')) + '</button>' +
      '</div>' +
      '<div class="card"><div class="card-head"><h2>' + esc(T('rem_list')) + ' · ' + list.length + '</h2></div>' + rows + '</div>' +
      '<div class="card">' + permLine + '</div>';
  }

  function onAct(act, el) {
    var list = load();
    var id = el ? el.getAttribute('data-id') : null;
    if (act === 'rem_add') {
      var tEl = document.getElementById('remText');
      var mEl = document.getElementById('remTime');
      var sEl = document.getElementById('remSound');
      var text = tEl ? String(tEl.value || '').trim() : '';
      var time = mEl ? String(mEl.value || '').trim() : '';
      if (!text) { if (global.__nidocoToast) global.__nidocoToast(T('rem_need_note'), true); return; }
      if (!/^\d{1,2}:\d{2}$/.test(time)) { if (global.__nidocoToast) global.__nidocoToast(T('rem_need_time'), true); return; }
      var pp = time.split(':');
      time = (pp[0].length < 2 ? '0' + pp[0] : pp[0]) + ':' + pp[1];
      list.push({ id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: text, time: time, sound: !!(sEl && sEl.checked) });
      persist(list);
      if (nativeOk()) askPerms();
      rerender();
      return;
    }
    if (act === 'rem_del') {
      persist(list.filter(function (r) { return String(r.id) !== String(id); }));
      rerender();
      return;
    }
    if (act === 'rem_sound') {
      list.forEach(function (r) { if (String(r.id) === String(id)) r.sound = !r.sound; });
      persist(list);
      rerender();
      return;
    }
    if (act === 'rem_test') {
      var r = null;
      list.forEach(function (x) { if (String(x.id) === String(id)) r = x; });
      if (!r) return;
      if (!testFire(r.id)) {
        if (r.sound) speak(r.text);
        webNotify(r);
        showAlarm(r);
      }
      return;
    }
    if (act === 'rem_perm') {
      if (global.Notification && global.Notification.requestPermission) {
        try { global.Notification.requestPermission(); } catch (e) {}
      }
      askPerms();
      setTimeout(rerender, 600);
      return;
    }
    if (act === 'rem_close_alarm') { closeAlarm(); return; }
  }

  function rerender() {
    try { if (global.__nidoco && global.__nidoco.render) global.__nidoco.render(); } catch (e) {}
  }

  /* إضافة تذكير من الشات أو من أي مكان: {text, time, sound, repeat} */
  function add(rem) {
    if (!rem || !rem.text || !/^\d{1,2}:\d{2}$/.test(String(rem.time || ''))) return null;
    var list = load();
    var item = {
      id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text: String(rem.text).slice(0, 200),
      time: String(rem.time),
      sound: rem.sound === undefined ? true : !!rem.sound,
      repeat: rem.repeat === 'once' ? 'once' : 'daily',
      date: rem.repeat === 'once' ? String(rem.date || '') : ''
    };
    list.push(item);
    persist(list);
    if (nativeOk()) askPerms();
    return item;
  }

  global.RemindersUI = {
    view: view, onAct: onAct, start: start, sync: sync, add: add,
    list: load, native: nativeOk, tick: tick, showAlarm: showAlarm
  };
})(window);
