/* فهم طلبات التذكير من الشات: «فكّرني الساعة ٧ بكرة» / "remind me at 8" / "ricordami alle 9".
   بارس محلي بالكامل — مفيش سيرفر ومفيش نت. */
(function (global) {
  'use strict';
  var AR_NUM = { 'واحد': 1, 'واحده': 1, 'اتنين': 2, 'اثنين': 2, 'تلاته': 3, 'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'تمنيه': 8, 'تسعه': 9, 'عشره': 10, 'احدعشر': 11, 'اتناشر': 12, 'اثناشر': 12, 'نص': 30 };
  var PERIOD = [
    [/(بالصبح|الصبح|صباحا|صباحاً)/, '08:00'],
    [/(بالظهر|الظهر|ظهرا|ظهراً)/, '12:00'],
    [/(بالعصر|العصر|عصرا|عصراً)/, '15:30'],
    [/(بالمغرب|المغرب|مغربا)/, '18:00'],
    [/(بالليل|الليل|بالمسا|مساءً|مساء)/, '20:00'],
    [/(الفجر|فجرا)/, '05:00'],
    [/\b(morning)\b/, '08:00'], [/\b(noon|midday)\b/, '12:00'], [/\b(afternoon)\b/, '15:30'], [/\b(evening|night)\b/, '20:00'],
    [/\b(mattina)\b/, '08:00'], [/\b(mezzogiorno)\b/, '12:00'], [/\b(pomeriggio)\b/, '15:30'], [/\b(sera|notte)\b/, '20:00']
  ];
  /* كلمات أسئلة البيانات: وجودها من غير كلمة تذكير معناه إن الرسالة سؤال بيانات مش تذكير */
  var DATA = /(انتاج|كمية|كميه|ضغط|ابار|آبار|well|wells|production|pressure|flow|مجموع|فرق|شيرينكج|shrink|trend|ترند|معدل|average|اليوم السابق|امبارح|أمس|yesterday)/;
  var TRIG = /(تذكير|تذكيري|ذكرني|فكرني|فكّرني|نبهني|فاكس|remind|reminder|ricordami|promemoria|ricordare)/;
  var DAILY = /(كل يوم|يوميا|يومياً|every day|everyday|daily|ogni giorno|quotidiano)/;
  var DAY_TODAY = /(النهارده|النهاردة|اليوم|today|oggi)/;
  var DAY_TOMORROW = /(بكره|بكرة|غدا|غداً|tomorrow|domani)/;
  var DAY_AFTER = /(بعد بكره|بعد بكرة|بعد غد|day after tomorrow|dopodomani)/;
  var FILLER = /(اعمل لي|اعملي|اعمل|من فضلك|لو سمحت|ممكن|عايز|عاوز|please|for me|fammi|crea|aggiungi)/g;
  var EN_IT_TRIM = /^(me|to|di|a|alle|ore|at|the|il|la|lo)\s+/;

  function n0(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[؟?،,؛!«»"']/g, ' ')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function valid(h, m) { return h >= 0 && h <= 23 && m >= 0 && m <= 59; }

  /* يرجع {time:'HH:MM'} أو null */
  function findTime(s) {
    var m;
    /* 8:30 / 08:30 */
    m = s.match(/\b(\d{1,2}):(\d{2})\b/);
    if (m && valid(+m[1], +m[2])) return { time: pad(+m[1]) + ':' + pad(+m[2]) };
    /* الساعة 7 / at 8 / alle 9 / ore 10 — مع ونص / وربع / إلا ربع */
    m = s.match(/(?:الساعه|الساعة|at|alle|ore)\s*(\d{1,2}|[^\s]+)(?:\s*(ونص|وربع|الا ربع|half|quarter))?/);
    if (m) {
      var num = parseInt(m[1], 10);
      if (isNaN(num) && AR_NUM[m[1]] !== undefined) num = AR_NUM[m[1]];
      if (!isNaN(num) && num >= 0 && num <= 23) {
        var mm = 0;
        if (m[2]) {
          if (/ونص|half/.test(m[2])) mm = 30;
          else if (/وربع|quarter/.test(m[2])) mm = 15;
          else if (/الا ربع/.test(m[2])) { mm = 45; num = (num + 23) % 24; }
        }
        var hh = num;
        if (hh <= 12) {
          if (/(مساء|بالليل|الليل|evening|night|sera|notte)/.test(s) && hh < 12) hh += 12;
          if (/(الصبح|صباحا|morning|mattina)/.test(s) && hh === 12) hh = 0;
        }
        return { time: pad(hh) + ':' + pad(mm) };
      }
    }
    /* ٧ ونص من غير «الساعة» */
    m = s.match(/\b(\d{1,2})\s*(ونص|وربع)\b/);
    if (m) {
      var h2 = parseInt(m[1], 10);
      if (!isNaN(h2) && h2 <= 23) return { time: pad(h2) + ':' + (/ونص/.test(m[2]) ? '30' : '15') };
    }
    /* كلمة فترة (الظهر/العصر/... ) */
    for (var i = 0; i < PERIOD.length; i++) if (PERIOD[i][0].test(s)) return { time: PERIOD[i][1], periodOnly: true };
    return null;
  }

  /* ---------- المهلة الافتراضية للتذكير المسبق ---------- */
  var LEAD_DEFAULT = 30;
  var LEAD_PAT = [
    [/(قبل(?:ها|ه|\s*الموعد|\s*الميعاد)?\s*(?:ب\s*)?نص(?:ف)?\s*ساع[هة])/, 30],
    [/(قبل(?:ها|ه|\s*الموعد|\s*الميعاد)?\s*(?:ب\s*)?ربع\s*ساع[هة])/, 15],
    [/(قبل(?:ها|ه|\s*الموعد|\s*الميعاد)?\s*(?:ب\s*)?ساع[هة])/, 60],
    [/(قبل(?:ها|ه|\s*الموعد|\s*الميعاد)?\s*(?:ب\s*)?(\d{1,3})\s*(?:دقيق[هة]|دقايق|دقيق))/, 0],
    [/(half\s*an?\s*hour\s*before)/i, 30],
    [/((?:an?|one)\s*hour\s*before)/i, 60],
    [/(\d{1,3})\s*(?:minutes?|mins?)\s*before/i, 0],
    [/(mezz'?ora\s*prima)/i, 30],
    [/(un'?\s*ora\s*prima)/i, 60],
    [/(\d{1,3})\s*minuti\s*prima/i, 0]
  ];
  function parseLead(s) {
    var str = String(s || '');
    var alt = n0(str);
    for (var i = 0; i < LEAD_PAT.length; i++) {
      var m = str.match(LEAD_PAT[i][0]) || alt.match(LEAD_PAT[i][0]);
      if (m) {
        if (LEAD_PAT[i][1]) return LEAD_PAT[i][1];
        var n = parseInt(m[2] || m[1], 10);
        if (!isNaN(n) && n > 0 && n <= 240) return n;
      }
    }
    return null;
  }
  function stripLead(s) {
    var out = String(s);
    LEAD_PAT.forEach(function (p) {
      out = out.replace(p[0], ' ');
      out = out.replace(new RegExp(p[0].source.replace(/\\s\*/g, '\\s*'), 'g'), ' ');
    });
    /* لو النص متطبع (ه/ة) نجرّب نفس الأنماط على النسخة المتطبعة ونشيل المقابل منها */
    var norm = n0(out);
    if (norm !== out) {
      var hit = null;
      LEAD_PAT.forEach(function (p) { if (!hit && p[0].test(norm)) hit = p[0]; });
      if (hit) {
        /* استبدال تقريبي: نشيل من الأصل أول جزء مطابق بعد التطبيع */
        out = out.replace(/قبل[^\s]*\s*(?:ب\s*)?(?:ساع[هة]|نص(?:ف)?\s*ساع[هة]|ربع\s*ساع[هة]|\d{1,3}\s*(?:دقيق[هة]|دقايق))/g, ' ');
      }
    }
    return out;
  }
  function leadText(min, lang) {
    if (min === 60) return lang === 'en' ? 'an hour' : (lang === 'it' ? 'un ora' : 'ساعة');
    if (min === 30) return lang === 'en' ? 'half an hour' : (lang === 'it' ? 'mezz ora' : 'نصف ساعة');
    if (min === 15) return lang === 'en' ? '15 minutes' : (lang === 'it' ? '15 minuti' : '15 دقيقة');
    return lang === 'en' ? (min + ' minutes') : (lang === 'it' ? (min + ' minuti') : (min + ' دقيقة'));
  }

  function cleanNote(text) {
    var s = stripLead(String(text || ''));
    s = s.replace(/(قبل(?:ها|ه)?\s*(?:ب\s*)?(?:[\u0660-\u0669\d]{1,3}\s*(?:دقيق[هة]|دقايق)|ساع[هة]|نص(?:ف)?\s*ساع[هة]|ربع\s*ساع[هة]))/g, ' ');
    s = s.replace(TRIG, ' ');
    s = s.replace(DAILY, ' ');
    s = s.replace(DAY_AFTER, ' ').replace(DAY_TOMORROW, ' ').replace(DAY_TODAY, ' ');
    s = s.replace(/\b\d{1,2}:\d{2}\b/g, ' ');
    s = s.replace(/(?:الساعه|الساعة|at|alle|ore)\s*(\d{1,2}|[^\s]+)(?:\s*(ونص|وربع|الا ربع|half|quarter))?/g, ' ');
    s = s.replace(/\b\d{1,2}\s*(ونص|وربع|الا ربع)\b/g, ' ');
    PERIOD.forEach(function (p) { s = s.replace(p[0], ' '); });
    s = s.replace(FILLER, ' ');
    s = s.replace(/(الساعه|الساعة|about|around|circa|alle|ore)/g, ' ');
    s = s.replace(/\b(in|on|the)\b/gi, ' ');
    s = s.replace(/\b(a\.?m\.?|p\.?m\.?)\b/gi, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    for (var k = 0; k < 4; k++) s = s.replace(/^(لي|ليا|me|to|di|a|il|la|lo|the)\s+/i, '').trim();
    s = s.replace(/^[-–:،,.]+|[-–:،,.]+$/g, '').trim();
    if (/^(me|to|di|a|il|la|lo|the|لي|ليا)$/i.test(s)) s = '';
    return s;
  }

  function dayOffset(s) {
    if (DAY_AFTER.test(s)) return 2;
    if (DAY_TOMORROW.test(s)) return 1;
    if (DAY_TODAY.test(s)) return 0;
    return null;
  }

  function nextOccurrence(time, offsetDays) {
    var parts = String(time).split(':');
    var h = parseInt(parts[0], 10), m = parseInt(parts[1], 10);
    var now = new Date();
    var at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
    if (offsetDays === null || offsetDays === undefined) {
      if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
    } else {
      at.setDate(at.getDate() + offsetDays);
      if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
    }
    return at;
  }

  function say(lang, kind, o) {
    o = o || {};
    if (lang === 'en') {
      if (kind === 'created') return 'Reminder set: ' + o.note + ' at ' + o.time + ' (' + (o.repeat === 'once' ? 'once' : 'every day') + '). It is in the Reminders tab.';
      if (kind === 'needTime') return 'What time should I remind you? Say something like "at 8 pm".';
      if (kind === 'needDay') return 'Which day for "' + o.note + '"? Today or tomorrow?';
      if (kind === 'cancelled') return 'OK, I did not set a reminder.';
      return 'Tell me the note and the time, for example: remind me at 7 tomorrow to check the report.';
    }
    if (lang === 'it') {
      if (kind === 'created') return 'Promemoria impostato: ' + o.note + ' alle ' + o.time + ' (' + (o.repeat === 'once' ? 'una volta' : 'ogni giorno') + '). E nella scheda Promemoria.';
      if (kind === 'needTime') return 'A che ora devo ricordartelo? Per esempio "alle 8 di sera".';
      if (kind === 'needDay') return 'Per quale giorno: oggi o domani?';
      if (kind === 'cancelled') return 'Va bene, nessun promemoria.';
      return 'Dimmi la nota e l ora, per esempio: ricordami alle 7 di domani di controllare il report.';
    }
    if (kind === 'created') return 'اتعمل تذكير: ' + o.note + ' — الساعة ' + o.time + ' (' + (o.repeat === 'once' ? 'مرة واحدة' : 'كل يوم') + '). موجود في تابة التذكيرات.';
    if (kind === 'needTime') return 'الساعة كام؟ اكتب مثلًا «الساعة ٨ بالليل».';
    if (kind === 'needDay') return '«' + o.note + '» أنهي يوم؟ النهاردة ولا بكرة؟';
    if (kind === 'cancelled') return 'تمام، مفيش تذكير.';
    return 'اكتب النوت والوقت، مثلًا: فكّرني الساعة ٧ بكرة أقرأ التقرير.';
  }

  function stampDate(time, offsetDays) {
    var at = nextOccurrence(time, offsetDays);
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return at.getFullYear() + '-' + p2(at.getMonth() + 1) + '-' + p2(at.getDate());
  }

  /* التذكير المسبق: بياخد وقت الموعد الفعلي ويعمل صف تاني قبله */
  function makePre(note, at, lead, lang) {
    if (!at || !(at instanceof Date) || isNaN(at.getTime())) return null;
    var now = new Date();
    var preAt = new Date(at.getTime() - lead * 60000);
    var minutesToEvent = Math.round((at.getTime() - now.getTime()) / 60000);
    var immediate = false;
    if (preAt.getTime() <= now.getTime()) {
      /* الموعد قريب: تذكير فوري لو باقي أكتر من ٥ دقايق، وإلا نتخطاه */
      if (minutesToEvent > 5) { immediate = true; preAt = new Date(now.getTime() + 60000); }
      else return { skipped: true };
    }
    /* ما نعملش تذكيرين في نفس اللحظة */
    if (Math.abs(preAt.getTime() - at.getTime()) < 60000) return { skipped: true };
    var txt = lang === 'en'
      ? ('Reminder ' + note + ' — before the time (' + leadText(lead, lang) + ' to go)')
      : (lang === 'it'
        ? ('Promemoria ' + note + ' — prima dell orario (mancano ' + leadText(lead, lang) + ')')
        : ('تذكير ' + note + ' — قبل الموعد (باقي عليه ' + leadText(lead, lang) + ')'));
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    var item = add({
      text: txt,
      time: p2(preAt.getHours()) + ':' + p2(preAt.getMinutes()),
      sound: true,
      repeat: 'once',
      date: preAt.getFullYear() + '-' + p2(preAt.getMonth() + 1) + '-' + p2(preAt.getDate())
    });
    if (!item) return null;
    return { item: item, immediate: immediate, lead: lead };
  }

  function created(lang, main, note, time, repeat, pre) {
    var base = say(lang, 'created', { note: note, time: time, repeat: repeat });
    if (!pre || pre.skipped) return { say: base, card: '' };
    var extra;
    if (lang === 'en') extra = pre.immediate ? ' I also set the pre-reminder now (the time is close).' : (' Pre-reminder set ' + leadText(pre.lead, lang) + ' before: ' + pre.item.time + '.');
    else if (lang === 'it') extra = pre.immediate ? ' Ho impostato anche il pre-promemoria subito (orario vicino).' : (' Pre-promemoria impostato ' + leadText(pre.lead, lang) + ' prima: ' + pre.item.time + '.');
    else extra = pre.immediate ? ' وعملت التذكير المسبق دلوقتي (الموعد قريب).' : (' والتذكير المسبق قبل الموعد بـ' + leadText(pre.lead, lang) + ': ' + pre.item.time + '.');
    return { say: base + extra, card: '' };
  }

  function add(rem) {
    try {
      if (global.RemindersUI && global.RemindersUI.add) return global.RemindersUI.add(rem);
    } catch (e) {}
    return null;
  }

  /* المعالجة الرئيسية: ترجع {say, card} لو الرسالة طلب تذكير، أو null لو مش تذكير */
  function handle(text, state, lang) {
    var raw = String(text || '');
    var s = n0(raw);
    var pending = state && state.remPending ? state.remPending : null;

    /* 1) رد على سؤال توضيحي سابق */
    if (pending) {
      var t2 = findTime(s);
      var d2 = dayOffset(s);
      if (t2) pending.time = t2.time;
      if (d2 !== null) pending.day = d2;
      if (pending.time && pending.day !== undefined && pending.day !== null) {
        state.remPending = null;
        var rp = add({ text: pending.note, time: pending.time, sound: true, repeat: pending.repeat || 'daily', date: stampDate(pending.time, pending.day) });
        if (rp) {
          var pre1 = rp.repeat === 'once' ? makePre(pending.note, nextOccurrence(pending.time, pending.day), parseLead(raw) || LEAD_DEFAULT, lang) : null;
          return created(lang, rp, rp.text, rp.time, rp.repeat, pre1);
        }
      }
      if (pending.time && (d2 === null || d2 === undefined)) {
        state.remPending = null;
        var rp2 = add({ text: pending.note, time: pending.time, sound: true, repeat: pending.repeat || 'daily', date: stampDate(pending.time, pending.day) });
        if (rp2) {
          var pre2 = rp2.repeat === 'once' ? makePre(pending.note, nextOccurrence(pending.time, pending.day), parseLead(raw) || LEAD_DEFAULT, lang) : null;
          return created(lang, rp2, rp2.text, rp2.time, rp2.repeat, pre2);
        }
      }
      if (/^(لا|لغى|الغاء|بلاش|cancel|no|annulla)/.test(s)) { state.remPending = null; return { say: say(lang, 'cancelled'), card: '' }; }
      /* مش رد مفيد: نسأل تاني مرة واحدة وبعدها نلغي */
      if (pending.tries >= 1) { state.remPending = null; return { say: say(lang, 'cancelled'), card: '' }; }
      pending.tries = (pending.tries || 0) + 1;
      return { say: say(lang, pending.need === 'time' ? 'needTime' : 'needDay', { note: pending.note }), card: '' };
    }

    /* 2) مش طلب تذكير؟ */
    var trig = TRIG.test(s);
    var daily = DAILY.test(s);
    var tt0 = findTime(s);
    if (!trig) {
      /* من غير كلمة تذكير: نقبلها لو فيها وقت/فترة ومالهاش طابع سؤال بيانات */
      if (!tt0 || DATA.test(s)) { if (!(daily && tt0)) return null; }
      if (!daily && !/(اجتماع|مكالمه|مكالمة|موعد|ميعاد|meeting|call|appointment|riunione|chiamata|appuntamento)/.test(s)) return null;
    }

    var tt = findTime(s);
    var day = dayOffset(s);
    var note = cleanNote(raw) || (lang === 'it' ? 'Promemoria' : (lang === 'en' ? 'Reminder' : 'تذكير'));

    if (!tt) {
      state.remPending = { note: note, time: null, day: day, repeat: daily ? 'daily' : null, need: 'time', tries: 0 };
      return { say: say(lang, 'needTime'), card: '' };
    }
    /* فترة من غير ساعة وبدون يوم → نسأل اليوم */
    if (tt.periodOnly && day === null) {
      state.remPending = { note: note, time: tt.time, day: null, repeat: daily ? 'daily' : 'once', need: 'day', tries: 0 };
      return { say: say(lang, 'needDay', { note: note }), card: '' };
    }
    var repeat = daily ? 'daily' : (day === null ? 'daily' : 'once');
    var r = add({ text: note, time: tt.time, sound: true, repeat: repeat, date: repeat === 'once' ? stampDate(tt.time, day) : '' });
    if (!r) return null;
    var pre = repeat === 'once' ? makePre(note, nextOccurrence(tt.time, day), parseLead(raw) || LEAD_DEFAULT, lang) : null;
    return created(lang, r, r.text, r.time, r.repeat, pre);
  }

  global.RemindNLU = { handle: handle, findTime: findTime, cleanNote: cleanNote, nextOccurrence: nextOccurrence, n0: n0, parseLead: parseLead, makePre: makePre };
})(window);
