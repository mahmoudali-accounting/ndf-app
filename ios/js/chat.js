/* شات بوت أوفلاين بثلاث لغات: بيحسب من بيانات التطبيق بس */
(function (global) {
  'use strict';
  var esc = global.NDFUtil.esc;
  var T = global.NDFUtil.T;
  var E = global.Engine;
  var LAST = null; /* آخر متوسط اتحسب في المحادثة دي */
  function I() { return global.I18N; }

  var MON = {
    ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
  };
  var WD = {
    ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    it: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
  };
  var MONTH_KEYS = {
    'يناير': 1, 'فبراير': 2, 'مارس': 3, 'ابريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'اغسطس': 8, 'سبتمبر': 9, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12,
    'january': 1, 'february': 2, 'march': 3, 'april': 4, 'may': 5, 'june': 6, 'july': 7, 'august': 8, 'september': 9, 'october': 10, 'november': 11, 'december': 12,
    'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'jun': 6, 'jul': 7, 'aug': 8, 'sep': 9, 'sept': 9, 'oct': 10, 'nov': 11, 'dec': 12,
    'gennaio': 1, 'febbraio': 2, 'marzo': 3, 'aprile': 4, 'maggio': 5, 'giugno': 6, 'luglio': 7, 'agosto': 8, 'settembre': 9, 'ottobre': 10, 'novembre': 11, 'dicembre': 12,
    'gen': 1, 'mag': 5, 'giu': 6, 'lug': 7, 'ago': 8, 'set': 9, 'ott': 10, 'dic': 12
  };
  var MONTH_RE = Object.keys(MONTH_KEYS).sort(function (a, b) { return b.length - a.length; }).join('|');

  var WN = {
    ar: { 'واحد': 1, 'اتنين': 2, 'اثنين': 2, 'تلاته': 3, 'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'تسعه': 9, 'عشره': 10 },
    en: { 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10 },
    it: { 'uno': 1, 'due': 2, 'tre': 3, 'quattro': 4, 'cinque': 5, 'sei': 6, 'sette': 7, 'otto': 8, 'nove': 9, 'dieci': 10 }
  };
  function words2num(s) {
    var out = ' ' + s + ' ';
    Object.keys(WN).forEach(function (l) {
      Object.keys(WN[l]).forEach(function (w) {
        out = out.replace(new RegExp('([\\s\u0648])' + w + '(\\s)', 'g'), function (m, a, b) { return a + WN[l][w] + b; });
      });
    });
    return out.replace(/\s+/g, ' ').trim();
  }
  function norm(s) { return words2num(norm0(s)); }
  function norm0(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[؟?،,;؛:!«»"'()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function nfmt(v, dec, lang) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    var d = dec === undefined ? 1 : dec;
    var s = Math.abs(v).toFixed(d), p = s.split('.');
    if (lang === 'it') { p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); s = p.join(','); }
    else { p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); }
    return (v < 0 ? '−' : '') + s;
  }
  function ntrim(v, dec, lang) { return nfmt(v, dec === undefined ? 2 : dec, lang).replace(/[.,]0+$/, ''); }
  function sgnf(v, dec, lang) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    if (Math.abs(v) < 0.0000001) return '0';
    return (v > 0 ? '+' : '−') + nfmt(Math.abs(v), dec, lang);
  }
  function dlbl(iso, lang, withDay) {
    if (!iso) return '—';
    var p = iso.split('-').map(Number);
    var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return (withDay ? WD[lang][dt.getUTCDay()] + ' ' : '') + p[2] + ' ' + MON[lang][p[1] - 1] + ' ' + p[0];
  }
  function sdlbl(iso, lang) {
    if (!iso) return '—';
    var p = iso.split('-').map(Number);
    return p[2] + ' ' + MON[lang][p[1] - 1];
  }

  /* ---------- لغة السؤال ---------- */
  function detect(s) {
    if (/[\u0600-\u06FF]/.test(s)) return 'ar';
    var it = /\b(quantita|produzione|pressione|totale|media|massimo|massima|minimo|differenza|ieri|oggi|pozzo|pozzi|giorni|giorno|ultimi|dal|del|della|che|quanto|era|sono|perche|calato|calata|aumentato|aumentata|diminuito|diminuita|cresciuto|previsione|perdita)\b/.test(s);
    var en = /\b(quantity|production|pressure|total|average|mean|max|min|highest|lowest|difference|yesterday|today|well|wells|days|day|last|what|was|were|the|of)\b/.test(s);
    if (it && !en) return 'it';
    if (en) return 'en';
    return I() ? I().lang : 'ar';
  }

  /* ---------- نصوص الإجابات ---------- */
  var S = {
    value: { ar: '{t} يوم {d} كانت {v} {u}.', en: '{t} on {d} was {v} {u}.', it: '{t} il {d} era {v} {u}.' },
    valueBoth: { ar: '{t} يوم {d}: الكمية {v} SCMD والضغط {p} بار.', en: '{t} on {d}: quantity {v} SCMD and pressure {p} bar.', it: '{t} il {d}: quantità {v} SCMD e pressione {p} bar.' },
    vsPrev: { ar: ' عن {d}: {x}', en: ' Versus {d}: {x}', it: ' Rispetto a {d}: {x}' },
    noReading: { ar: 'مفيش قراءة {m} مسجّلة لـ {t} يوم {d}.', en: 'No {m} reading recorded for {t} on {d}.', it: 'Nessuna lettura di {m} registrata per {t} il {d}.' },
    nearest: { ar: ' (أقرب يوم فيه بيانات هو {d})', en: ' (nearest day with data is {d})', it: ' (il giorno più vicino con dati è {d})' },
    noNear: { ar: 'مفيش بيانات قريبة من التاريخ ده. البيانات من {a} لـ {b}.', en: 'No data near that date. The data runs from {a} to {b}.', it: 'Nessun dato vicino a quella data. I dati vanno da {a} a {b}.' },
    diffUp: { ar: '{t} {m} زادت {x} {u} بين {a} و {b}', en: '{t} {m} rose by {x} {u} between {a} and {b}', it: '{t} {m} è aumentata di {x} {u} tra {a} e {b}' },
    diffDown: { ar: '{t} {m} قلّت {x} {u} بين {a} و {b}', en: '{t} {m} fell by {x} {u} between {a} and {b}', it: '{t} {m} è diminuita di {x} {u} tra {a} e {b}' },
    diffFlat: { ar: '{t} {m} ما اتغيرتش بين {a} و {b}', en: '{t} {m} did not change between {a} and {b}', it: '{t} {m} non è cambiata tra {a} e {b}' },
    pctPart: { ar: ' (بنسبة {p}%)', en: ' ({p}%)', it: ' ({p}%)' },
    sameDay: { ar: 'التاريخين بيرجعوا لنفس اليوم ({d}) فمفيش فرق.', en: 'Both dates point to the same day ({d}), so there is no difference.', it: 'Le due date coincidono ({d}), quindi nessuna differenza.' },
    diffNoData: { ar: 'في يوم من اليومين مفيش قراءة {m} لـ {t}، فمش هينفع أحسب فرق.', en: 'One of the two days has no {m} reading for {t}, so I cannot compute a difference.', it: 'Uno dei due giorni non ha una lettura di {m} per {t}, quindi non posso calcolare la differenza.' },
    avgLine: { ar: 'متوسط {m} {t} من {a} لـ {b} ({n} يوم) = {v} {u}.', en: 'Average {m} for {t} from {a} to {b} ({n} days) = {v} {u}.', it: 'Media {m} di {t} da {a} a {b} ({n} giorni) = {v} {u}.' },
    maxLine: { ar: 'أعلى {m} لـ {t} من {a} لـ {b} كانت {v} {u} يوم {d}.', en: 'Highest {m} for {t} from {a} to {b} was {v} {u} on {d}.', it: 'Il valore massimo di {m} per {t} da {a} a {b} è stato {v} {u} il {d}.' },
    minLine: { ar: 'أقل {m} لـ {t} من {a} لـ {b} كانت {v} {u} يوم {d}.', en: 'Lowest {m} for {t} from {a} to {b} was {v} {u} on {d}.', it: 'Il valore minimo di {m} per {t} da {a} a {b} è stato {v} {u} il {d}.' },
    summary: { ar: 'ملخص {m} {t} من {a} لـ {b} ({n} يوم): المتوسط {av}، أعلى {mx} يوم {md}، أقل {mn} يوم {nd}، والتغيير من أول الفترة لآخرها {ch}.',
      en: 'Summary of {m} for {t} from {a} to {b} ({n} days): average {av}, highest {mx} on {md}, lowest {mn} on {nd}, change over the period {ch}.',
      it: 'Riepilogo {m} di {t} da {a} a {b} ({n} giorni): media {av}, massimo {mx} il {md}, minimo {mn} il {nd}, variazione nel periodo {ch}.' },
    moverUp: { ar: 'أكبر زيادة في {m} بين {a} و {b} كانت في {w}: {x} {u}.', en: 'Biggest {m} increase between {a} and {b} was {w}: {x} {u}.', it: 'Il maggiore aumento di {m} tra {a} e {b} è stato {w}: {x} {u}.' },
    moverDown: { ar: 'أكبر نقص في {m} بين {a} و {b} كانت في {w}: {x} {u}.', en: 'Biggest {m} drop between {a} and {b} was {w}: {x} {u}.', it: 'Il maggiore calo di {m} tra {a} e {b} è stato {w}: {x} {u}.' },
    moverNone: { ar: 'مفيش بئر {dir} {m} بين {a} و {b}.', en: 'No well {dir} {m} between {a} and {b}.', it: 'Nessun pozzo {dir} {m} tra {a} e {b}.' },
    needTwo: { ar: 'محتاج يومين على الأقل عشان أحسب أكبر زيادة أو نقص.', en: 'I need at least two days to compute the biggest rise or drop.', it: 'Servono almeno due giorni per calcolare il maggiore aumento o calo.' },
    noDays: { ar: 'مفيش أيام في الفترة دي.', en: 'There are no days in that period.', it: 'Non ci sono giorni in quel periodo.' },
    noVals: { ar: 'مفيش قراءات {m} في الفترة دي لـ {t}.', en: 'No {m} readings for {t} in that period.', it: 'Nessuna lettura di {m} per {t} in quel periodo.' },
    help: { ar: 'أنا بحسب من أرقام التقرير اللي جوه التطبيق بس: كمية وضغط أي بئر أو الإجمالي في أي يوم، والفرق بين يومين، والمتوسط والأعلى والأقل في فترة، وأكبر زيادة أو نقص.',
      en: 'I only work from the numbers stored in this app: quantity and pressure for any well or the total on any day, the difference between two days, averages, highs and lows over a period, and the biggest rise or drop.',
      it: 'Lavoro solo con i numeri salvati nell\u2019app: quantità e pressione di ogni pozzo o del totale in un giorno, la differenza tra due giorni, medie, massimi e minimi in un periodo, e la maggiore variazione.' },
    outScope: { ar: 'ده مش متاح ليّا: أنا مش بعمل توقعات ولا بفسّر أسباب، بحسب من بيانات التقرير المسجّلة في التطبيق بس. أقدر أقولك قيمة يوم معيّن، أو الفرق بين يومين، أو متوسط/أعلى/أقل فترة، أو أكبر زيادة ونقص.',
      en: 'That is outside what I can do: I do not forecast or explain causes, I only compute from the report data stored in the app. I can give you a day\u2019s value, the difference between two days, an average / high / low for a period, or the biggest rise and drop.',
      it: 'Non posso: non faccio previsioni né spiego le cause, calcolo solo dai dati del report salvati nell\u2019app. Posso darti il valore di un giorno, la differenza tra due giorni, media / massimo / minimo di un periodo, o la maggiore variazione.' },
    src: { ar: 'محسوب من بيانات التطبيق · {n} يوم من {a} لـ {b}', en: 'Computed from app data · {n} days from {a} to {b}', it: 'Calcolato dai dati dell\u2019app · {n} giorni da {a} a {b}' },
    noData: { ar: 'مفيش بيانات محمّلة في التطبيق لحد دلوقتي.', en: 'No data loaded in the app yet.', it: 'Nessun dato caricato nell\u2019app.' },
    askWhich: { ar: 'الفرق بين إيه وإيه؟ قولي التاريخين.', en: 'Difference between which two dates?', it: 'Differenza tra quali due date?' },
    rowDay: { ar: 'اليوم', en: 'Day', it: 'Giorno' },
    rowQty: { ar: 'الكمية', en: 'Quantity', it: 'Quantità' },
    rowPres: { ar: 'الضغط', en: 'Pressure', it: 'Pressione' },
    rowDiff: { ar: 'الفرق', en: 'Difference', it: 'Differenza' },
    rowPct: { ar: 'النسبة', en: 'Percent', it: 'Percentuale' },
    rowAvg: { ar: 'المتوسط', en: 'Average', it: 'Media' },
    rowMax: { ar: 'أعلى', en: 'Highest', it: 'Massimo' },
    rowMin: { ar: 'أقل', en: 'Lowest', it: 'Minimo' },
    rowChange: { ar: 'التغيير', en: 'Change', it: 'Variazione' },
    rowPeriod: { ar: 'الفترة', en: 'Period', it: 'Periodo' },
    mQty: { ar: 'الكمية', en: 'quantity', it: 'quantità' },
    mPres: { ar: 'الضغط', en: 'pressure', it: 'pressione' },
    up: { ar: 'زاد', en: 'rose', it: 'salito' },
    down: { ar: 'نقص', en: 'fell', it: 'sceso' },
    dayTop: { ar: '', en: 'Highest {m} on {d} was {w}: {v} {u}.', it: 'Il valore massimo di {m} il {d} è stato {w}: {v} {u}.' },
    dayLow: { ar: '', en: 'Lowest {m} on {d} was {w}: {v} {u}.', it: 'Il valore minimo di {m} il {d} è stato {w}: {v} {u}.' },
    total: { ar: 'الإجمالي', en: 'the total', it: 'il totale' },
    avgPeriod: {
      ar: 'متوسط {t} اليومي من {a} لـ {b} = {v} {u}، محسوب على {n} أيام فيها بيانات من أصل {d} يوم في المدة.',
      en: 'Daily average of {t} from {a} to {b} = {v} {u}, over {n} days with data out of {d} days in the period.',
      it: 'Media giornaliera per {t} da {a} a {b} = {v} {u}, su {n} giorni con dati su {d} giorni del periodo.'
    },
    summaryPeriod: {
      ar: 'ملخص {t} من {a} لـ {b}: المتوسط اليومي {v} {u} على {n} أيام فيها بيانات من أصل {d} يوم في المدة.',
      en: 'Summary of {t} from {a} to {b}: daily average {v} {u} over {n} days with data out of {d} days in the period.',
      it: 'Riepilogo per {t} da {a} a {b}: media giornaliera {v} {u} su {n} giorni con dati su {d} giorni del periodo.'
    },
    changeLine: {
      ar: 'أول قراءة {fa} كانت {fv}، وآخر قراءة {la} كانت {lv}، والفرق بينهم {ch} {u}{pc}.',
      en: 'First reading on {fa} was {fv}, last reading on {la} was {lv}, change {ch} {u}{pc}.',
      it: 'Prima lettura il {fa}: {fv}, ultima lettura il {la}: {lv}, variazione {ch} {u}{pc}.'
    },
    avgPeriodFull: {
      ar: 'متوسط {t} اليومي من {a} لـ {b} = {v} {u}، على {n} أيام فيها بيانات (كل أيام المدة).',
      en: 'Daily average of {t} from {a} to {b} = {v} {u}, over {n} days with data (every day in the period).',
      it: 'Media giornaliera per {t} da {a} a {b} = {v} {u}, su {n} giorni con dati (tutti i giorni del periodo).'
    },
    summaryPeriodFull: {
      ar: 'ملخص {t} من {a} لـ {b}: المتوسط اليومي {v} {u} على {n} أيام فيها بيانات (كل أيام المدة).',
      en: 'Summary of {t} from {a} to {b}: daily average {v} {u} over {n} days with data (every day in the period).',
      it: 'Riepilogo per {t} da {a} a {b}: media giornaliera {v} {u} su {n} giorni con dati (tutti i giorni del periodo).'
    },
    pctLine: { ar: ' ({p}%)', en: ' ({p}%)', it: ' ({p}%)' },
    rowFrom: { ar: 'من تاريخ', en: 'From', it: 'Dal' },
    rowTo: { ar: 'لتاريخ', en: 'To', it: 'Al' },
    rowDaysInPeriod: { ar: 'أيام المدة', en: 'Days in period', it: 'Giorni del periodo' },
    rowDataDays: { ar: 'أيام فيها بيانات', en: 'Days with data', it: 'Giorni con dati' },
    rowFirst: { ar: 'أول قراءة', en: 'First reading', it: 'Prima lettura' },
    rowLast: { ar: 'آخر قراءة', en: 'Last reading', it: 'Ultima lettura' },
    perWellTitle: { ar: 'المتوسط اليومي لكل بئر', en: 'Daily average per well', it: 'Media giornaliera per pozzo' },
    dayShort: { ar: 'أيام', en: 'days', it: 'giorni' },
    dayProd: {
      ar: 'إنتاج يوم {d}: {v} {u} من {n} بئر.',
      en: 'Production on {d}: {v} {u} from {n} wells.',
      it: 'Produzione del {d}: {v} {u} da {n} pozzi.'
    },
    dayProdWell: {
      ar: 'إنتاج {t} يوم {d}: {v} {u}.',
      en: '{t} on {d}: {v} {u}.',
      it: '{t} il {d}: {v} {u}.'
    },
    dayNoData: {
      ar: 'مفيش قراءة مسجّلة يوم {d} — اليوم ده مش موجود في بيانات التطبيق.',
      en: 'No reading recorded on {d} — that day is not in the app data.',
      it: 'Nessuna lettura registrata il {d} — quel giorno non è nei dati.'
    },
    dayNoDataNear: {
      ar: 'مفيش قراءة مسجّلة يوم {d}. أقرب يوم فيه بيانات هو {n}.',
      en: 'No reading recorded on {d}. The nearest day with data is {n}.',
      it: 'Nessuna lettura il {d}. Il giorno piu vicino con dati e {n}.'
    },
    dayWellTitle: {
      ar: 'إنتاج كل بئر في اليوم',
      en: 'Production per well that day',
      it: 'Produzione per pozzo quel giorno'
    },
    rowWellCount: { ar: 'عدد الآبار', en: 'Wells', it: 'Pozzi' },
    rowSum: { ar: 'الإجمالي', en: 'Total', it: 'Totale' },
    rowAvgPeriod: { ar: 'فترة المتوسط', en: 'Average period', it: 'Periodo della media' },
    rowPrevDay: { ar: 'عن اليوم السابق', en: 'vs previous day', it: 'vs giorno prima' },
    cmpNoAvg: {
      ar: 'لسه مفيش متوسط محسوب في المحادثة دي. اسألني الأول مثلاً «متوسط آخر ١٠ أيام»، وبعدها «قارن المتوسط بإنتاج يوم ٧ ديسمبر».',
      en: 'No average has been computed in this conversation yet. Ask me something like "average of the last 10 days" first, then "compare the average with production on 7 December".',
      it: 'Nessuna media calcolata in questa conversazione. Chiedimi prima "media degli ultimi 10 giorni", poi "confronta la media con la produzione del 7 dicembre".'
    },
    cmpAvg: {
      ar: 'متوسط {a} لـ {b} كان {av} {u}، وإنتاج {d} كان {v} {u} — الفرق {ch} {u} ({pc})، يعني اليوم {dir} المتوسط.',
      en: 'The average for {a} to {b} was {av} {u}, production on {d} was {v} {u} — a difference of {ch} {u} ({pc}), so that day is {dir} the average.',
      it: 'La media da {a} a {b} era {av} {u}, la produzione del {d} era {v} {u} — differenza {ch} {u} ({pc}), quindi quel giorno e {dir} la media.'
    },
    cmpDayMissing: {
      ar: 'مفيش قراءة لليوم ده، فمش هينفع أقارنه بالمتوسط.',
      en: 'That day has no reading, so I cannot compare it with the average.',
      it: 'Quel giorno non ha letture, quindi non posso confrontarlo con la media.'
    },
    above: { ar: 'فوق', en: 'above', it: 'sopra' },
    below: { ar: 'تحت', en: 'below', it: 'sotto' },
    equal: { ar: 'على', en: 'at', it: 'a' },
    rowAvgUsed: { ar: 'المتوسط', en: 'Average', it: 'Media' },
    rowDayProd: { ar: 'إنتاج اليوم', en: 'Day production', it: 'Produzione del giorno' },
    rowAvgDays: { ar: 'أيام المتوسط', en: 'Days in average', it: 'Giorni della media' },
    wellCmpTitle: {
      ar: 'كل بئر: متوسط {a} → {b} مقابل إنتاج {d}',
      en: 'Each well: average {a} → {b} vs production on {d}',
      it: 'Ogni pozzo: media {a} → {b} rispetto alla produzione del {d}'
    },
    colWell: { ar: 'البئر', en: 'Well', it: 'Pozzo' },
    colAvg: { ar: 'المتوسط', en: 'Avg', it: 'Media' },
    colDay: { ar: 'اليوم', en: 'Day', it: 'Giorno' },
    colDiff: { ar: 'الفرق', en: 'Diff', it: 'Diff.' },
    noReadShort: { ar: 'مفيش قراءة', en: 'no reading', it: 'nessuna lettura' },
    wellsNoPeriod: {
      ar: 'و{n} بئر مفيهاش بيانات في الفترة (مش ظاهرة فوق).',
      en: 'Plus {n} well(s) with no data in the period (not shown above).',
      it: 'Più {n} pozzo/i senza dati nel periodo (non mostrati sopra).'
    },
    wellsNoDay: {
      ar: 'و{n} بئر مفيهاش قراءة في {d} (متوسطها موجود فوق).',
      en: 'Plus {n} well(s) with no reading on {d} (their average is shown above).',
      it: 'Più {n} pozzo/i senza lettura il {d} (la media è sopra).'
    },
    askPeriod: {
      ar: 'أي فترة أحسب عليها المتوسط؟ قولي مثلاً «آخر ١٠ أيام» أو «الشهر ده» أو «من ١ إلى ٧ ديسمبر».',
      en: 'Which period should I average? For example "last 10 days", "this month" or "from 1 to 7 December".',
      it: 'Su quale periodo calcolo la media? Per esempio "ultimi 10 giorni", "questo mese" o "da 1 a 7 dicembre".'
    },
    cmpAskPeriod: {
      ar: 'محتاج أعرف المتوسط على أي فترة. قولي مثلاً «متوسط آخر ١٠ أيام» وبعدها «قارن المتوسط بإنتاج يوم ٧ ديسمبر»، أو على طول «قارن متوسط آخر ٥ أيام بإنتاج يوم ٧ ديسمبر».',
      en: 'I need the period the average is for. Say for example "average of the last 10 days" then "compare the average with production on 7 December", or directly "compare the average of the last 5 days with production on 7 December".',
      it: 'Mi serve il periodo della media. Per esempio "media degli ultimi 10 giorni" poi "confronta la media con la produzione del 7 dicembre", oppure direttamente "confronta la media degli ultimi 5 giorni con la produzione del 7 dicembre".'
    }
  };
  /* صيغ عربية أدق: بتمنع تراكيب زي «الإجمالي الكمية» */
  var AR2 = {
    value: '{t} يوم {d}: {v} {u}.',
    valueBoth: '{t} يوم {d}: {v} SCMD والضغط {p} بار.',
    noReading: 'مفيش قراءة مسجّلة يوم {d}.',
    diffUp: 'الفرق في {t}: +{x} {u} بين {a} و {b}',
    diffDown: 'الفرق في {t}: -{x} {u} بين {a} و {b}',
    diffFlat: '{t} ما اتغيرش بين {a} و {b}',
    avgLine: 'متوسط {t} من {a} لـ {b} ({n} يوم) = {v} {u}.',
    maxLine: 'أعلى قيمة في {t} بين {a} و {b}: {v} {u} يوم {d}.',
    minLine: 'أقل قيمة في {t} بين {a} و {b}: {v} {u} يوم {d}.',
    summary: 'ملخص {t} من {a} لـ {b} ({n} يوم): المتوسط {av}، أعلى {mx} يوم {md}، أقل {mn} يوم {nd}، والتغيير من أول الفترة لآخرها {ch}.',
    moverUp: 'أكبر زيادة في {t} بين {a} و {b} كانت في {w}: {x} {u}.',
    moverDown: 'أكبر نقص في {t} بين {a} و {b} كانت في {w}: {x} {u}.',
    moverNone: 'مفيش بئر {dir} في {t} بين {a} و {b}.',
    noVals: 'مفيش قراءات في الفترة دي.',
    dayTop: 'أعلى بئر يوم {d} من ناحية {m}: {w} بـ {v} {u}.',
    dayLow: 'أقل بئر يوم {d} من ناحية {m}: {w} بـ {v} {u}.'
  };
  function say(key, lang, vars) {
    var row = S[key];
    var s = (lang === 'ar' && AR2[key]) ? AR2[key] : (row ? (row[lang] || row.ar) : key);
    if (vars) for (var k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
    return s;
  }
  function unitOf(metric, lang) { return metric === 'f' ? (lang === 'it' ? 'bar' : 'bar') : 'SCMD'; }

  /* ---------- قراءة البيانات ---------- */
  function dayVals(data, day, target, metric) {
    var b = (data.days || {})[day] || {};
    if (target === 'total') {
      var sq = 0, nq = 0, sf = 0, nf = 0;
      for (var w in b) {
        if (b[w].q !== null && b[w].q !== undefined) { sq += b[w].q; nq++; }
        if (b[w].f !== null && b[w].f !== undefined) { sf += b[w].f; nf++; }
      }
      return { q: nq ? sq : null, f: nf ? sf / nf : null };
    }
    var x = b[target];
    return { q: x && x.q !== null && x.q !== undefined ? x.q : null, f: x && x.f !== null && x.f !== undefined ? x.f : null };
  }
  function pickVal(v, metric) { return metric === 'f' ? v.f : v.q; }
  function nearestDay(keys, iso) {
    var best = null, bd = 1e9;
    keys.forEach(function (k) { var d = Math.abs(E.dayGap(iso, k)); if (d < bd) { bd = d; best = k; } });
    return { day: best, gap: bd };
  }

  /* ---------- المدد: من تاريخ لتاريخ، آخر N يوم، الشهر، الأسبوع ---------- */
  function monthStart(iso) { return iso.slice(0, 7) + '-01'; }
  function prevMonthEnd(iso) {
    var p = iso.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, 0)).toISOString().slice(0, 10);
  }

  /* «من 1 لـ 15 ديسمبر» / «بين 1/12 و 15/12» / «from 1 Dec to 15 Dec» */
  function spanExplicit(s, keys, latest) {
    var m = /(?:^|\s)(?:من|from|dal|da)\s+(.+?)\s+(?:الي|الى|لحد|حتي|لغايه|ل|to|al)\s*(.+)$/.exec(s);
    if (!m) m = /(?:^|\s)(?:بين|between|tra)\s+(.+?)\s+(?:و|وبين|and|e)\s*(.+)$/.exec(s);
    if (!m) return null;
    var ra = resolve(parseOne(m[1], keys, latest), keys, latest);
    var rb = resolve(parseOne(m[2], keys, latest), keys, latest);
    if (!rb || !rb.iso) return null;
    if (!ra || !ra.iso) {
      if (/^\s*\d{1,2}\s*$/.test(m[1])) ra = { iso: rb.iso.slice(0, 7) + '-' + pad(+m[1]) };
      else return null;
    }
    var d1 = ra.iso, d2 = rb.iso;
    if (d2 < d1) {
      if (E.dayGap(d2, d1) > 180) d2 = (+d2.slice(0, 4) + 1) + d2.slice(4);   /* مدة عابرة للسنة */
      else { var t = d1; d1 = d2; d2 = t; }
    }
    return { from: d1, to: d2, kind: 'explicit' };
  }

  /* «آخر 30 يوم» / «الشهر ده» / «الشهر اللي فات» / «الأسبوع» / «أسبوعين» */
  function spanWords(s, latest) {
    var m;
    if ((m = /(?:اخر|اخرين|اخيره|last|past|ultim[oi])\s*(\d{1,3})\s*(?:يوم|ايام|days?|giorni)/.exec(s))) {
      var n = +m[1];
      if (n > 0 && n <= 366) return { from: E.addDays(latest, -(n - 1)), to: latest, days: n, kind: 'lastDays' };
    }
    if (/(?:اخر|last|past|ultimo)\s*(?:شهر|month|mese)/.test(s)) return { from: E.addDays(latest, -29), to: latest, days: 30, kind: 'lastDays' };
    if (/اسبوعين|fortnight|due settimane|quindicina/.test(s)) return { from: E.addDays(latest, -13), to: latest, days: 14, kind: 'lastDays' };
    if (/(?:الاسبوع|اسبوع|week|settimana)\s*(?:اللي فات|الماضي|السابق|فات)/.test(s) || /last week|settimana scorsa/.test(s)) {
      return { from: E.addDays(latest, -13), to: E.addDays(latest, -7), days: 7, kind: 'lastWeek' };
    }
    if (/(?:الشهر|شهر|month|mese)\s*(?:اللي فات|الماضي|السابق|فات)/.test(s) || /last month|mese scorso/.test(s)) {
      var e2 = prevMonthEnd(latest);
      return { from: monthStart(e2), to: e2, kind: 'lastMonth' };
    }
    if (/(?:الشهر ده|الشهر دا|هذا الشهر|الشهر الحالي|الشهر|this month|questo mese)/.test(s)) {
      return { from: monthStart(latest), to: latest, kind: 'thisMonth' };
    }
    if (/(?:الاسبوع ده|الاسبوع دا|هذا الاسبوع|الاسبوع الحالي|this week|questa settimana)/.test(s)) {
      return { from: E.addDays(latest, -6), to: latest, days: 7, kind: 'thisWeek' };
    }
    if (/(?:^|\s)(?:ال)?(?:اسبوع|week|settimana)(?:\s|$)/.test(s)) return { from: E.addDays(latest, -6), to: latest, days: 7, kind: 'lastDays' };
    return null;
  }

  /* إحصائيات مدة: المتوسط على أيام البيانات الفعلية + أول/آخر قراءة والفرق */
  function periodStats(data, target, metric, from, to) {
    var keys = E.sortedDays(data.days || {}).filter(function (k) { return k >= from && k <= to; });
    var pts = keys.map(function (k) { return { day: k, v: pickVal(dayVals(data, k, target, metric), metric) }; });
    var vals = pts.filter(function (x) { return x.v !== null && x.v !== undefined; });
    var out = { from: from, to: to, keys: keys, vals: vals, n: vals.length, periodDays: E.dayGap(from, to) + 1 };
    if (!vals.length) return out;
    var sum = 0, mx = vals[0], mn = vals[0];
    vals.forEach(function (x) { sum += x.v; if (x.v > mx.v) mx = x; if (x.v < mn.v) mn = x; });
    out.avg = sum / vals.length;
    out.max = mx;
    out.min = mn;
    out.first = vals[0];
    out.last = vals[vals.length - 1];
    out.change = out.last.v - out.first.v;
    out.pct = out.first.v ? (out.change / out.first.v) * 100 : null;
    return out;
  }

  /* كارت كل بئر: متوسط الفترة مقابل إنتاج يوم واحد، مرتب بالفرق (الأعلى فوق) */
  function wellCmpCard(data, metric, range, day, p) {
    var dec = metric === 'f' ? 2 : 1, rows = [], noPeriod = 0, noDay = 0;
    (data.wells || []).forEach(function (w) {
      var s = periodStats(data, w, metric, range.from, range.to);
      if (!s.n) { noPeriod++; return; }
      var x = (data.days[day] || {})[w];
      var dv = (x && x[metric] !== null && x[metric] !== undefined) ? x[metric] : null;
      if (dv === null) noDay++;
      rows.push({ w: w, avg: s.avg, dv: dv, d: dv === null ? null : dv - s.avg, pct: (dv === null || !s.avg) ? null : ((dv - s.avg) / s.avg) * 100 });
    });
    if (!rows.length) return '';
    rows.sort(function (a, b) {
      if (a.d === null && b.d === null) return b.avg - a.avg;
      if (a.d === null) return 1;
      if (b.d === null) return -1;
      return b.d - a.d;
    });
    var head = '<div class="cb-w cb-wh"><span class="wn">' + esc(say('colWell', p.lang)) + '</span>' +
      '<span class="nv">' + esc(say('colAvg', p.lang)) + '</span>' +
      '<span class="nv">' + esc(say('colDay', p.lang)) + '</span>' +
      '<span class="df">' + esc(say('colDiff', p.lang)) + '</span></div>';
    var body = rows.map(function (r) {
      var df = r.d === null ? '<span class="df">—</span>'
        : '<span class="df ' + (r.d > 0 ? 'up' : (r.d < 0 ? 'down' : '')) + '">' + esc(sgnf(r.d, dec, p.lang)) +
          (r.pct === null ? '' : '<small>' + esc(sgnf(r.pct, 2, p.lang) + '%') + '</small>') + '</span>';
      return '<div class="cb-w"><span class="wn">' + esc(r.w) + '</span>' +
        '<span class="nv">' + esc(nfmt(r.avg, dec, p.lang)) + '</span>' +
        (r.dv === null ? '<span class="nv mut">' + esc(say('noReadShort', p.lang)) + '</span>'
                       : '<span class="nv">' + esc(nfmt(r.dv, dec, p.lang)) + '</span>') + df + '</div>';
    }).join('');
    var notes = '';
    if (noDay) notes += '<div class="cb-note">' + esc(say('wellsNoDay', p.lang, { n: noDay, d: dlbl(day, p.lang, true) })) + '</div>';
    if (noPeriod) notes += '<div class="cb-note">' + esc(say('wellsNoPeriod', p.lang, { n: noPeriod })) + '</div>';
    return '<div class="cb-card">' +
      '<div class="cb-row cb-head"><span>' + esc(say('wellCmpTitle', p.lang, { a: sdlbl(range.from, p.lang), b: sdlbl(range.to, p.lang), d: dlbl(day, p.lang, true) })) + '</span><b></b></div>' +
      head + body + notes + '</div>';
  }

  /* كارت إنتاج كل بئر في يوم واحد */
  function dayWellCard(data, day, metric, p) {
    var dec = metric === 'f' ? 2 : 1, u = unitOf(metric, p.lang), rows = [];
    (data.wells || []).forEach(function (w) {
      var x = (data.days[day] || {})[w];
      if (!x || x[metric] === null || x[metric] === undefined) return;
      rows.push({ w: w, v: x[metric] });
    });
    if (!rows.length) return '';
    rows.sort(function (a, b) { return b.v - a.v; });
    return '<div class="cb-card"><div class="cb-row cb-head"><span>' + esc(say('dayWellTitle', p.lang)) + '</span><b></b></div>' +
      rows.map(function (r) {
        return '<div class="cb-row"><span>' + esc(r.w) + '</span><b>' + esc(nfmt(r.v, dec, p.lang) + ' ' + u) + '</b></div>';
      }).join('') + '</div>';
  }

  /* إنتاج يوم واحد: المجموع + كل بئر، وإجابة صريحة لو اليوم ملهوش قراءة */
  function answerDayProd(p, data) {
    var metric = p.metric === 'f' ? 'f' : 'q';
    var day = p.d1 || p.latest;
    var dec = metric === 'f' ? 2 : 1, u = unitOf(metric, p.lang);
    var val = pickVal(dayVals(data, day, p.target, metric), metric);
    if (val === null || val === undefined) {
      var nd = nearestDay(p.keys, day);
      var msg = (nd.day && nd.gap <= 45)
        ? say('dayNoDataNear', p.lang, { d: dlbl(day, p.lang, true), n: dlbl(nd.day, p.lang, true) })
        : say('dayNoData', p.lang, { d: dlbl(day, p.lang, true) });
      return { say: msg, card: '' };
    }
    var rows = [[say('rowDay', p.lang), dlbl(day, p.lang, true)]];
    var txt;
    if (p.target === 'total') {
      var cnt = 0, b = data.days[day] || {};
      for (var w in b) { var x = b[w]; if (x && x[metric] !== null && x[metric] !== undefined) cnt++; }
      txt = say('dayProd', p.lang, { d: dlbl(day, p.lang, true), v: nfmt(val, dec, p.lang), u: u, n: cnt });
      rows.push([say('rowWellCount', p.lang), String(cnt)]);
      rows.push([say('rowSum', p.lang), nfmt(val, dec, p.lang) + ' ' + u]);
    } else {
      txt = say('dayProdWell', p.lang, { t: tgtName(p, metric), d: dlbl(day, p.lang, true), v: nfmt(val, dec, p.lang), u: u });
      rows.push([mName(p, metric), nfmt(val, dec, p.lang) + ' ' + u]);
    }
    var idx = p.keys.indexOf(day);
    if (idx > 0) {
      var prevDay = p.keys[idx - 1];
      var pv = pickVal(dayVals(data, prevDay, p.target, metric), metric);
      if (pv !== null && pv !== undefined) {
        var d = val - pv;
        rows.push([say('rowPrevDay', p.lang) + ' · ' + sdlbl(prevDay, p.lang), sgnf(d, dec, p.lang), d > 0 ? 'up' : (d < 0 ? 'down' : '')]);
      }
    }
    var card = cardHTML(rows);
    if (p.target === 'total') card += dayWellCard(data, day, metric, p);
    return { say: txt, card: card };
  }

  /* مقارنة آخر متوسط اتحسب في المحادثة بإنتاج يوم */
  function answerCmpAvg(p, data) {
    var day = p.d1 || p.latest;
    var base = null;
    /* لو الجملة فيها فترة محددة، نحسبها هي (مش نعتمد على الذاكرة) */
    if (p.range) {
      var m0 = p.metric === 'f' ? 'f' : 'q';
      var t0 = p.target !== 'total' ? p.target : (LAST ? LAST.target : 'total');
      var s0 = periodStats(data, t0, m0, p.range.from, p.range.to);
      if (s0.n) base = { from: s0.from, to: s0.to, target: t0, metric: m0, value: s0.avg, n: s0.n };
    }
    if (!base && LAST) base = LAST;
    if (!base) return { say: say('cmpAskPeriod', p.lang), card: '' };
    LAST = base;
    var metric = base.metric === 'f' ? 'f' : 'q';
    var target = p.target !== 'total' ? p.target : base.target;
    var u = unitOf(metric, p.lang), dec = metric === 'f' ? 2 : 1;
    var v = pickVal(dayVals(data, day, target, metric), metric);
    if (v === null || v === undefined) {
      return { say: say('dayNoData', p.lang, { d: dlbl(day, p.lang, true) }) + ' ' + say('cmpDayMissing', p.lang), card: '' };
    }
    var d = v - base.value;
    var pct = base.value ? (d / base.value) * 100 : null;
    var dir = d > 0 ? say('above', p.lang) : (d < 0 ? say('below', p.lang) : say('equal', p.lang));
    var txt = say('cmpAvg', p.lang, {
      a: sdlbl(base.from, p.lang), b: sdlbl(base.to, p.lang), av: nfmt(base.value, dec, p.lang),
      d: dlbl(day, p.lang, true), v: nfmt(v, dec, p.lang), u: u,
      ch: sgnf(d, dec, p.lang),
      pc: pct === null ? '—' : nfmt(Math.abs(pct), 2, p.lang) + '%',
      dir: dir
    });
    var rows = [
      [say('rowAvgUsed', p.lang), nfmt(base.value, dec, p.lang) + ' ' + u],
      [say('rowAvgPeriod', p.lang), sdlbl(base.from, p.lang) + ' → ' + sdlbl(base.to, p.lang)],
      [say('rowDayProd', p.lang), nfmt(v, dec, p.lang) + ' ' + u],
      [say('rowDiff', p.lang), sgnf(d, dec, p.lang), d > 0 ? 'up' : (d < 0 ? 'down' : '')],
      [say('rowPct', p.lang), pct === null ? '—' : sgnf(pct, 2, p.lang) + '%'],
      [say('rowAvgDays', p.lang), String(base.n)]
    ];
    var card = cardHTML(rows);
    if (target === 'total') card += wellCmpCard(data, metric, { from: base.from, to: base.to }, day, p);
    return { say: txt, card: card };
  }

  /* ---------- تحليل ---------- */
  function findWell(s, data) {
    var wells = (data.wells || []).slice(), hit = null;
    wells.forEach(function (w) {
      var full = w.toLowerCase().replace(/\s+/g, '');
      if (s.indexOf(full) >= 0 && (!hit || full.length > hit.full.length)) hit = { name: w, full: full };
    });
    if (hit) return hit.name;
    var tail = null;
    wells.forEach(function (w) {
      var suf = w.toLowerCase().replace(/\s+/g, '').split('/').pop();
      if (s.indexOf(suf) >= 0) {
        var c = wells.filter(function (x) { return x.toLowerCase().replace(/\s+/g, '').split('/').pop() === suf; }).length;
        if (c === 1) tail = w;
      }
    });
    return tail;
  }

  function parseOne(str, keys, latest) {
    var s = ' ' + str + ' ';
    var m;
    if ((m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return { iso: m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]) };
    if ((m = /(?:^|[^\d\/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?![\d\/])/.exec(s))) {
      var mm = +m[2], dd = +m[1], yy = m[3] ? +m[3] : +latest.slice(0, 4);
      if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return { iso: yy + '-' + pad(mm) + '-' + pad(dd) };
    }
    var reDM = new RegExp('(\\d{1,2})\\s*(?:of\\s*)?(' + MONTH_RE + ')');
    var reMD = new RegExp('(' + MONTH_RE + ')\\s*(\\d{1,2})');
    if ((m = reDM.exec(s))) return { iso: latest.slice(0, 4) + '-' + pad(MONTH_KEYS[m[2]]) + '-' + pad(+m[1]) };
    if ((m = reMD.exec(s))) return { iso: latest.slice(0, 4) + '-' + pad(MONTH_KEYS[m[1]]) + '-' + pad(+m[2]) };
    if (/(?:اخر|last|ultimo)\s*(?:يوم|giorno|day)(?:\s|$)/.test(s)) return { iso: latest };
    if (/day before yesterday|avantieri|l altro ieri|قبل امبارح/.test(s)) return { idx: -2 };
    if (/\byesterday\b|\bieri\b|امبارح|\bامس\b/.test(s)) return { idx: -1 };
    if (/\btoday\b|\boggi\b|النهارده|النهاردة|\bاليوم\b|دلوقتي/.test(s)) return { idx: 0 };
    if (/start of the month|beginning of the month|inizio del mese|primo del mese|اول الشهر|بدايه الشهر/.test(s)) return { firstOfMonth: true };
    if (/end of the month|fine del mese|اخر الشهر|نهايه الشهر/.test(s)) return { lastOfMonth: true };
    var mAgo = /(\d{1,2})\s*(?:days? ago|giorni fa|giorno fa|يوم فاتوا|ايام فاتوا|ايام فاتت|يوم فاتت)/.exec(s);
    if (mAgo) return { backDays: +mAgo[1] };
    var mAgo2 = /(?:قبل|من|since|from)\s*(\d{1,2})\s*(?:يوم|ايام|days?|giorni)/.exec(s);
    if (mAgo2 && !/last|اخر|ultim/.test(s)) return { backDays: +mAgo2[1] };
    var mLast = /(?:last|اخر|اخرين|ultim[oi])\s*(\d{1,2})\s*(?:days?|giorni|يوم|ايام)/.exec(s);
    if (mLast) return { rangeBack: +mLast[1] };
    if (/fortnight|due settimane|اسبوعين/.test(s)) return { backDays: 14 };
    if (/\bweek\b|settimana|اسبوع/.test(s)) return { backDays: 7 };
    if ((m = /(?:day|giorno|يوم|تاريخ)\s*(\d{1,2})/.exec(s))) {
      return { iso: latest.slice(0, 4) + '-' + latest.slice(5, 7) + '-' + pad(+m[1]) };
    }
    return null;
  }
  function resolve(part, keys, latest) {
    if (!part) return null;
    if (part.iso) return { iso: part.iso };
    if (part.idx !== undefined) {
      var i = keys.length - 1 + part.idx;
      return i >= 0 ? { iso: keys[i] } : null;
    }
    if (part.backDays !== undefined) return { iso: E.addDays(latest, -part.backDays) };
    if (part.rangeBack !== undefined) return { from: keys[Math.max(0, keys.length - part.rangeBack)], to: latest };
    if (part.firstOfMonth) {
      var ym = latest.slice(0, 7);
      var f = keys.filter(function (k) { return k.slice(0, 7) === ym; })[0];
      return { iso: f || keys[0] };
    }
    if (part.lastOfMonth) {
      var ym2 = latest.slice(0, 7);
      var l = keys.filter(function (k) { return k.slice(0, 7) === ym2; }).pop();
      return { iso: l || latest };
    }
    return null;
  }

  function parse(text, data) {
    var raw = String(text || '');
    var s = norm(raw);
    var keys = E.sortedDays(data.days || {});
    if (!keys.length) return null;
    var latest = keys[keys.length - 1], first = keys[0];
    var lang = detect(s);
    var p = { s: s, keys: keys, latest: latest, first: first, lang: lang, target: 'total', metric: 'q', intent: null };

    if (/pressione|pressure|ضغط|fthp|\bbar\b|(^|[\s(])بار([\s).،]|$)/.test(s)) p.metric = 'f';
    if (/quantita|produzione|quantity|production|\bqty\b|scmd|كميه|كميات|انتاج/.test(s)) p.metric = 'q';
    if (/pressione|pressure|ضغط/.test(s) && /quantita|quantity|كميه|كميات/.test(s)) p.metric = 'both';

    var well = findWell(s, data);
    if (well) p.target = well;
    if (!well && /totale|total|all wells|tutti i pozzi|اجمالي|مجموع|كل الابار|نيدوكو|nidoco/.test(s)) p.target = 'total';

    var avgRef = /(?:متوسط|معدل|افريج|average|media|mean|\bavg\b)/.test(s);
    var defAvg = /(?:المتوسط|المعدل|الافريج|the average|la media)/.test(s);
    var cmpWord = /(?:الفرق|فرق|قارن|مقارن|مقابل|ضد|يفرق|نسبه|فوق|تحت|يزيد|يقل|compare|confront|rispetto|differenza)/.test(s);
    var dayRef = /(?:\d{1,2}\s*(?:يناير|فبراير|مارس|ابريل|مايو|يونيو|يوليو|اغسطس|سبتمبر|اكتوبر|نوفمبر|ديسمبر|january|february|march|april|may|june|july|august|september|october|november|december))|(?:(?:يوم|تاريخ|day|giorno)\s*\d{1,2})|(?:اخر يوم|امبارح|النهارده|yesterday|today|last day)/.test(s);
    if ((avgRef && cmpWord) || (defAvg && dayRef)) p.intent = 'cmpAvg';
    else if (/biggest (increase|rise)|largest (increase|rise)|maggiore aumento|aumento piu grande|اكبر زياده|اكتر بئر زاد|مين زاد/.test(s)) p.intent = 'moverUp';
    else if (/biggest (drop|decrease|fall)|largest (drop|decrease|fall)|maggiore calo|calo piu grande|اكبر نقص|اكتر بئر نقص|مين نقص/.test(s)) p.intent = 'moverDown';
    else if (/average|\bavg\b|\bmean\b|media|mediamente|متوسط|افريج|معدل/.test(s)) p.intent = 'avg';
    else if (/\bmax\b|highest|maximum|\btop\b|massimo|piu alto|piu alta|اعلي|اكبر|اقصي/.test(s)) p.intent = 'max';
    else if (/\bmin\b|lowest|minimum|minimo|piu basso|piu bassa|اقل|ادني/.test(s)) p.intent = 'min';
    else if (/difference|diff|change|differenza|variazione|cambiamento|الفرق|فرق|كام زاد|كام نقص|التغيير/.test(s)) p.intent = 'diff';

    if (!p.intent && /(?:انتاج|كاميات|كميات|ضخ|production|produzione)/.test(s)) p.intent = 'dayProd';

    /* مدة صريحة «من … لـ …» أو «بين … و …» */
    var sp = spanExplicit(s, keys, latest);
    if (sp) {
      if (p.intent === 'diff' || !p.intent) {
        p.d1 = sp.from;
        p.d2 = sp.to;
        if (!p.intent) p.intent = 'diff';
      } else {
        p.range = sp;
      }
    }
    /* مدد نسبية: آخر N يوم، الشهر ده، الشهر اللي فات، الأسبوع، أسبوعين */
    if (!p.range && !p.d1) {
      var wd = spanWords(s, latest);
      if (wd) p.range = wd;
    }
    if (!p.d1 && !p.range) {
      var one = resolve(parseOne(s, keys, latest), keys, latest);
      if (one && one.iso) p.d1 = one.iso;
      else if (one && one.from) p.range = { from: one.from, to: one.to };
    }
    if (p.d1 && p.d2 && p.d1 > p.d2) { var tmp = p.d1; p.d1 = p.d2; p.d2 = tmp; }
    return p;
  }

  /* ---------- إجابات ---------- */
  function srcLine(p) {
    return '<div class="cb-src">' + esc(say('src', p.lang, { n: p.keys.length, a: sdlbl(p.first, p.lang), b: sdlbl(p.latest, p.lang) })) + '</div>';
  }
  function cardHTML(rows) {
    if (!rows || !rows.length) return '';
    return '<div class="cb-card">' + rows.map(function (r) {
      return '<div class="cb-row"><span>' + esc(r[0]) + '</span><b class="' + (r[2] || '') + '">' + esc(r[1]) + '</b></div>';
    }).join('') + '</div>';
  }
  function tgtName(p, metric) {
    var f = metric === 'f';
    if (p.lang === 'ar') {
      if (p.target === 'total') return f ? 'إجمالي الضغط' : 'إجمالي الكمية';
      return (f ? 'ضغط ' : 'كمية ') + p.target;
    }
    return p.target === 'total' ? say('total', p.lang) : p.target;
  }
  function mName(p, metric) { return metric === 'f' ? say('mPres', p.lang) : say('mQty', p.lang); }

  function answerValue(p, data) {
    if (!p.d1) p.d1 = p.latest;
    var nd = nearestDay(p.keys, p.d1);
    if (nd.gap > 3) return { say: say('noNear', p.lang, { a: sdlbl(p.first, p.lang), b: sdlbl(p.latest, p.lang) }), card: '' };
    var day = nd.day;
    var v = dayVals(data, day, p.target, p.metric === 'both' ? 'q' : p.metric);
    var note = E.dayGap(p.d1, day) !== 0 ? say('nearest', p.lang, { d: dlbl(day, p.lang, true) }) : '';
    var rows = [['', '']];
    rows = [[say('rowDay', p.lang), dlbl(day, p.lang, true)]];
    if (p.metric === 'both') {
      if (v.q === null && v.f === null) return { say: say('noReading', p.lang, { m: mName(p, 'q'), t: tgtName(p, 'q'), d: dlbl(day, p.lang, true) }) + note, card: '' };
      rows.push([say('rowQty', p.lang), nfmt(v.q, 1, p.lang) + ' SCMD']);
      rows.push([say('rowPres', p.lang), ntrim(v.f, 2, p.lang) + ' bar']);
      return { say: say('valueBoth', p.lang, { t: tgtName(p, 'q'), d: dlbl(day, p.lang, true), v: nfmt(v.q, 1, p.lang), p: ntrim(v.f, 2, p.lang) }) + note, card: cardHTML(rows) };
    }
    var metric = p.metric;
    var val = pickVal(v, metric);
    if (val === null || val === undefined) {
      return { say: say('noReading', p.lang, { m: mName(p, metric), t: tgtName(p, metric), d: dlbl(day, p.lang, true) }) + note, card: '' };
    }
    var dec = metric === 'f' ? 2 : 1;
    var txt = say('value', p.lang, { t: tgtName(p, metric), d: dlbl(day, p.lang, true), v: nfmt(val, dec, p.lang), u: unitOf(metric, p.lang) });
    rows.push([mName(p, metric), nfmt(val, dec, p.lang) + ' ' + unitOf(metric, p.lang)]);
    var idx = p.keys.indexOf(day);
    if (idx > 0) {
      var prevDay = p.keys[idx - 1];
      var pv = pickVal(dayVals(data, prevDay, p.target, metric), metric);
      if (pv !== null && pv !== undefined) {
        var d = val - pv;
        txt += say('vsPrev', p.lang, { d: sdlbl(prevDay, p.lang), x: sgnf(d, dec, p.lang) });
        rows.push([sdlbl(prevDay, p.lang), sgnf(d, dec, p.lang), d > 0 ? 'up' : (d < 0 ? 'down' : '')]);
      }
    }
    return { say: txt + note, card: cardHTML(rows) };
  }

  function answerDiff(p, data) {
    var nd1 = nearestDay(p.keys, p.d1), nd2 = nearestDay(p.keys, p.d2);
    if (nd1.gap > 3 || nd2.gap > 3) return { say: say('noNear', p.lang, { a: sdlbl(p.first, p.lang), b: sdlbl(p.latest, p.lang) }), card: '' };
    var d1 = nd1.day, d2 = nd2.day;
    if (d1 === d2) return { say: say('sameDay', p.lang, { d: dlbl(d1, p.lang, true) }), card: '' };
    var metric = p.metric === 'both' ? 'q' : p.metric;
    var v1 = pickVal(dayVals(data, d1, p.target, metric), metric);
    var v2 = pickVal(dayVals(data, d2, p.target, metric), metric);
    if (v1 === null || v2 === null) return { say: say('diffNoData', p.lang, { m: mName(p, metric), t: tgtName(p, metric) }), card: '' };
    var d = v2 - v1, dec = metric === 'f' ? 2 : 1;
    var pct = v1 ? (d / v1) * 100 : null;
    var key = d > 0 ? 'diffUp' : (d < 0 ? 'diffDown' : 'diffFlat');
    var txt = say(key, p.lang, { t: tgtName(p, metric), m: mName(p, metric), x: nfmt(Math.abs(d), dec, p.lang), u: unitOf(metric, p.lang), a: sdlbl(d1, p.lang), b: sdlbl(d2, p.lang) });
    if (pct !== null && Math.abs(pct) >= 0.005) txt += say('pctPart', p.lang, { p: nfmt(Math.abs(pct), 2, p.lang) });
    txt += '.';
    var rows = [
      [sdlbl(d1, p.lang), nfmt(v1, dec, p.lang)],
      [sdlbl(d2, p.lang), nfmt(v2, dec, p.lang)],
      [say('rowDiff', p.lang), sgnf(d, dec, p.lang), d > 0 ? 'up' : (d < 0 ? 'down' : '')]
    ];
    if (pct !== null) rows.push([say('rowPct', p.lang), sgnf(pct, 2, p.lang) + '%']);
    return { say: txt, card: cardHTML(rows) };
  }

  function rangeKeys(p) {
    var from = p.range ? p.range.from : p.keys[Math.max(0, p.keys.length - 7)];
    var to = p.range ? p.range.to : p.latest;
    return p.keys.filter(function (k) { return k >= from && k <= to; });
  }
  function answerDayExtreme(p, data, mode) {
    var nd = nearestDay(p.keys, p.d1);
    if (nd.gap > 3) return { say: say('noNear', p.lang, { a: sdlbl(p.first, p.lang), b: sdlbl(p.latest, p.lang) }), card: '' };
    var day = nd.day, metric = p.metric === 'both' ? 'q' : p.metric, rows = [];
    (data.wells || []).forEach(function (w) {
      var v = pickVal(dayVals(data, day, w, metric), metric);
      if (v !== null && v !== undefined) rows.push({ w: w, v: v });
    });
    if (!rows.length) return { say: say('noVals', p.lang, { m: mName(p, metric), t: tgtName(p, metric) }), card: '' };
    rows.sort(function (x, y) { return mode === 'max' ? y.v - x.v : x.v - y.v; });
    var dec = metric === 'f' ? 2 : 1, top = rows[0];
    return {
      say: say(mode === 'max' ? 'dayTop' : 'dayLow', p.lang, { m: mName(p, metric), d: dlbl(day, p.lang, true), w: top.w, v: nfmt(top.v, dec, p.lang), u: unitOf(metric, p.lang) }),
      card: cardHTML(rows.slice(0, 3).map(function (r) { return [r.w, nfmt(r.v, dec, p.lang) + ' ' + unitOf(metric, p.lang)]; }))
    };
  }
  function answerStat(p, data, mode) {
    if (p.d1 && !p.range && (mode === 'max' || mode === 'min')) return answerDayExtreme(p, data, mode);
    var metric = p.metric === 'both' ? 'q' : p.metric;
    if (!p.range && p.d1) return answerValue(p, data);
    if (!p.range) return { say: say('askPeriod', p.lang), card: '' };
    var from = p.range.from, to = p.range.to;
    var st = periodStats(data, p.target, metric, from, to);
    if (!st.keys.length) return { say: say('noDays', p.lang), card: '' };
    if (!st.n) return { say: say('noVals', p.lang, { m: mName(p, metric), t: tgtName(p, metric) }), card: '' };
    var dec = metric === 'f' ? 2 : 1, u = unitOf(metric, p.lang);
    var a = sdlbl(from, p.lang), b = sdlbl(to, p.lang);
    var chgTxt = sgnf(st.change, dec, p.lang);
    var pc = (st.pct !== null && Math.abs(st.pct) >= 0.005) ? say('pctLine', p.lang, { p: nfmt(Math.abs(st.pct), 2, p.lang) }) : '';
    var full = st.n === st.periodDays;
    var kbase = mode === 'avg' ? 'avgPeriod' : 'summaryPeriod';
    var txt = say(full ? kbase + 'Full' : kbase, p.lang,
      { t: tgtName(p, metric), a: a, b: b, v: nfmt(st.avg, dec, p.lang), u: u, n: st.n, d: st.periodDays });
    if (mode === 'max' || mode === 'min') {
      var x0 = mode === 'max' ? st.max : st.min;
      txt = say(mode === 'max' ? 'maxLine' : 'minLine', p.lang,
        { m: mName(p, metric), t: tgtName(p, metric), a: a, b: b, v: nfmt(x0.v, dec, p.lang), u: u, d: dlbl(x0.day, p.lang, true) }) + ' ' + txt;
    }
    txt += ' ' + say('changeLine', p.lang, {
      fa: sdlbl(st.first.day, p.lang), fv: nfmt(st.first.v, dec, p.lang),
      la: sdlbl(st.last.day, p.lang), lv: nfmt(st.last.v, dec, p.lang),
      ch: chgTxt, u: u, pc: pc
    });
    var rows = [
      [say('rowFrom', p.lang), dlbl(from, p.lang, true)],
      [say('rowTo', p.lang), dlbl(to, p.lang, true)],
      [say('rowDaysInPeriod', p.lang), String(st.periodDays)],
      [say('rowDataDays', p.lang), String(st.n)],
      [say('rowAvg', p.lang), nfmt(st.avg, dec, p.lang) + ' ' + u],
      [say('rowFirst', p.lang), nfmt(st.first.v, dec, p.lang) + ' · ' + sdlbl(st.first.day, p.lang)],
      [say('rowLast', p.lang), nfmt(st.last.v, dec, p.lang) + ' · ' + sdlbl(st.last.day, p.lang)],
      [say('rowChange', p.lang), chgTxt + (pc ? pc.trim().replace(/^\(/, ' (') : ''), st.change > 0 ? 'up' : (st.change < 0 ? 'down' : '')],
      [say('rowMax', p.lang), nfmt(st.max.v, dec, p.lang) + ' · ' + sdlbl(st.max.day, p.lang)],
      [say('rowMin', p.lang), nfmt(st.min.v, dec, p.lang) + ' · ' + sdlbl(st.min.day, p.lang)]
    ];
    if (mode === 'avg' || mode === 'summary') LAST = { from: from, to: to, target: p.target, metric: metric, value: st.avg, n: st.n };
    var card = cardHTML(rows);
    if (p.target === 'total') card += wellCmpCard(data, metric, { from: from, to: to }, st.last.day, p);
    return { say: txt, card: card };
  }

  function answerMover(p, data, dir) {
    var ks = rangeKeys(p);
    var metric = p.metric === 'both' ? 'q' : p.metric;
    if (ks.length < 2) return { say: say('needTwo', p.lang), card: '' };
    var a = ks[0], b = ks[ks.length - 1];
    if (!p.range) { a = ks[ks.length - 2]; b = ks[ks.length - 1]; }
    var rows = [];
    (data.wells || []).forEach(function (w) {
      var v1 = pickVal(dayVals(data, a, w, metric), metric);
      var v2 = pickVal(dayVals(data, b, w, metric), metric);
      if (v1 === null || v2 === null) return;
      rows.push({ w: w, d: v2 - v1 });
    });
    if (!rows.length) return { say: say('noVals', p.lang, { m: mName(p, metric), t: say('total', p.lang) }), card: '' };
    rows.sort(function (x, y) { return dir === 'up' ? y.d - x.d : x.d - y.d; });
    var top = rows[0], dec = metric === 'f' ? 2 : 1;
    if ((dir === 'up' && top.d <= 0) || (dir === 'down' && top.d >= 0)) {
      return { say: say('moverNone', p.lang, { dir: dir === 'up' ? say('up', p.lang) : say('down', p.lang), m: mName(p, metric), a: sdlbl(a, p.lang), b: sdlbl(b, p.lang) }), card: '' };
    }
    return {
      say: say(dir === 'up' ? 'moverUp' : 'moverDown', p.lang, { m: mName(p, metric), t: tgtName(p, metric), a: sdlbl(a, p.lang), b: sdlbl(b, p.lang), w: top.w, x: sgnf(top.d, dec, p.lang), u: unitOf(metric, p.lang) }),
      card: cardHTML(rows.slice(0, 3).map(function (r) { return [r.w, sgnf(r.d, dec, p.lang), r.d > 0 ? 'up' : 'down']; }))
    };
  }

  /* الأرقام داخل النص العربي لازم تتعزل عشان ما تتقلبش */
  function isoNums(html) {
    return String(html).replace(/(^|[^\w>])(-?\d[\d.,]*)/g, function (m, pre, num) {
      return pre + '<span class="num">' + num + '</span>';
    });
  }
  function ask(text, data) {
    var p = parse(text, data);
    if (!p) return { say: say('noData', global.I18N ? global.I18N.lang : 'ar'), card: '', plain: say('noData', 'en'), lang: 'en' };
    var lang = p.lang, s = p.s, res;
    if (/why|forecast|predict|expect|reason|perche|prevision|preved|motivo|causa|ليه|لماذا|سبب|توقع|متوقع|هيحصل|رأيك|رايك|تحليل|تنصح/.test(s)) {
      res = { say: say('outScope', lang), card: '' };
    } else if (!s || s.length < 2) res = { say: say('help', lang), card: '' };
    else if (p.intent === 'cmpAvg') res = answerCmpAvg(p, data);
    else if (p.intent === 'dayProd') res = p.range ? answerStat(p, data, 'summary') : answerDayProd(p, data);
    else if (p.intent === 'moverUp') res = answerMover(p, data, 'up');
    else if (p.intent === 'moverDown') res = answerMover(p, data, 'down');
    else if (p.d1 && p.d2) res = answerDiff(p, data);
    else if (p.intent === 'avg') res = answerStat(p, data, 'avg');
    else if (p.intent === 'max') res = answerStat(p, data, 'max');
    else if (p.intent === 'min') res = answerStat(p, data, 'min');
    else if (p.intent === 'diff' && p.range) res = answerStat(p, data, 'summary');
    else if (p.range) res = answerStat(p, data, 'summary');
    else if (p.d1) res = answerValue(p, data);
    else if (p.intent === 'diff') res = { say: say('askWhich', lang), card: '' };
    else if (p.target !== 'total' || /quantita|quantity|كميه|ضغط|pressure|pressione|كام|much|quanto/.test(s)) res = answerValue(p, data);
    else res = { say: say('help', lang), card: '' };
    var plain = res.say.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    return { say: isoNums(res.say + srcLine(p)), card: res.card, plain: plain, lang: lang };
  }

  /* ---------- الواجهة ---------- */
  var CHIPS = {
    ar: ['السيلز جاز النهاردة', 'بلطيم ساوث ويست', 'ضغط مصنع القرة', 'متوسط آخر ٣٠ يوم', 'إنتاج يوم ٧ ديسمبر', 'الفرق بين ١ و ١٥ ديسمبر', 'ضغط بئر الأسبوع'],
    en: ['Sales gas today', 'Baltim South West', 'Average Nidoco wells last 7 days', 'Total quantity yesterday', 'Average of the last 10 days', 'Pressure of a well this week'],
    it: ['Sales gas oggi', 'Baltim South West', 'Media pozzi Nidoco ultimi 7 giorni', 'Quantità totale ieri', 'Pressione di un pozzo questa settimana']
  };
  function chips() { var l = global.I18N ? global.I18N.lang : 'ar'; return CHIPS[l] || CHIPS.ar; }

  function seed(state) {
    LAST = null;
    state.chatMsgs = [{ who: 'bot', text: esc(T('chat_greeting')), card: '', lang: global.I18N ? global.I18N.lang : 'ar' }];
  }
  function bubble(m, i) {
    if (m.who === 'me') return '<div class="cb cb-me"><div class="cb-body">' + esc(m.text) + '</div></div>';
    return '<div class="cb cb-bot"><div class="cb-ico">' + (global.SVG ? global.SVG.bot : '') + '</div>' +
      '<div class="cb-body">' + m.text + (m.card || '') +
      '<div class="cb-actions"><button class="cb-spk" data-act="speak" data-i="' + i + '" title="' + esc(T('chat_speak')) + '">' + (global.SVG ? global.SVG.spk : '') + '</button></div>' +
      '</div></div>';
  }
  function view(state) {
    var msgs = state.chatMsgs || [];
    return '<div class="chat-wrap"><div class="chat-list" id="chatList">' + msgs.map(bubble).join('') + '</div></div>';
  }
  function composer(state) {
    var listening = state.voice === 'listening';
    return '<div class="chat-composer">' +
      '<div class="chips">' + chips().map(function (c) {
        return '<button class="chip-ask" data-act="chatask" data-q="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('') + '</div>' +
      '<div class="chat-row">' +
      '<input id="chatInput" class="chat-input" type="text" placeholder="' + esc(T('chat_placeholder')) + '" autocomplete="off">' +
      '<button class="chat-mic' + (listening ? ' on' : '') + '" data-act="mic" title="' + esc(T('chat_listen')) + '">' + (global.SVG ? global.SVG.mic : '') + '</button>' +
      '<button class="chat-send" data-act="chatsend">' + esc(T('chat_send')) + '</button>' +
      '</div>' + (listening ? '<div class="chat-hint">' + esc(T('chat_listening')) + '</div>' : '') + '</div>';
  }
  function send(state, text, rerender) {
    var t = String(text || '').trim();
    if (!t) return;
    state.chatMsgs = state.chatMsgs || [];
    state.chatMsgs.push({ who: 'me', text: t });
    /* التذكيرات: لو الرسالة طلب تذكير نفهمها هنا ونعملها في تابة التذكيرات */
    var rl = global.I18N ? global.I18N.lang : 'ar';
    var rn = null;
    try { if (global.RemindNLU) rn = global.RemindNLU.handle(t, state, rl); } catch (e) { rn = null; }
    if (rn) {
      state.chatMsgs.push({ who: 'bot', text: rn.say, card: rn.card || '', plain: rn.say, lang: rl });
      rerender();
      return;
    }
    /* توسيع الاختصارات والأسئلة الخاصة (شيرينكج/تذكيرات/أكبر بئر/الحقل) قبل محرك الشيت */
    var ax = null;
    try { if (global.AskX) ax = global.AskX.handle(t, rl); } catch (e) { ax = null; }
    if (ax) {
      state.chatMsgs.push({ who: 'bot', text: ax.say, card: ax.card || '', plain: ax.plain || ax.say, lang: rl });
      rerender();
      return;
    }
    var tq = t;
    try { if (global.AskX && global.AskX.expand) tq = global.AskX.expand(String(t).toLowerCase()); } catch (e) { tq = t; }
    var a = ask(tq, state.data);
    var lang = global.I18N ? global.I18N.lang : 'ar';
    var am = null;
    try { am = global.AMAsk ? global.AMAsk.ask(tq, lang) : null; } catch (e) { am = null; }
    if (am && am.ok) {
      a = { say: am.say, card: am.card, plain: am.plain, lang: lang };
    } else if (am && (am.reason === 'weak' || am.reason === 'nomatch' || am.reason === 'empty')) {
      var nf = null;
      try { nf = global.AMAsk.notFound(tq, lang); } catch (e) { nf = null; }
      if (nf && nf.itemish) a = { say: nf.say, card: nf.card, plain: nf.plain, lang: lang };
    }
    state.chatMsgs.push({ who: 'bot', text: a.say, card: a.card, plain: a.plain, lang: a.lang });
    rerender();
  }
  function bind(state, rerender) {
    var input = document.getElementById('chatInput');
    if (input) input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); send(state, input.value, rerender); }
    });
  }

  global.ChatUI = { view: view, bind: bind, send: send, ask: ask, parse: parse, composer: composer, seed: seed, chips: chips };
})(typeof globalThis !== 'undefined' ? globalThis : this);
