/* محرك أسئلة على شيت التراكينج: فهرس لكل بنود الداتا + إحصائيات.
   عربي / إنجليزي / إيطالي. كل رقم بييجي من نفس الداتا اللي صفحات التراكينج بتقراها. */
(function (global) {
  'use strict';
  var esc = global.NDFUtil.esc;

  var SNAP = 'am_snapshot_v1';
  var HIST = 'am_track_hist_v1';
  var DATA = null;

  /* ---------------- نصوص ---------------- */
  function norm0(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
      .replace(/[\u064B-\u0655\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ئ/g, 'ي')
      .replace(/(^|\s)ال(?=[\u0600-\u06FF])/g, '$1')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[٠-٩]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .normalize('NFD')
      .replace(/[\u0300-\u036f\u0653-\u0655]/g, '')
      .toLowerCase()
      .replace(/[\\/|,;:!?"'«»()\[\]{}]/g, ' ')
      .replace(/[-–—_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function norm(s) { return norm0(s); }
  function squash(s) { return norm0(s).replace(/\s+/g, ''); }
  // مفتاح صوتي: بيوحّد الحروف اللي بتتكتب أو بتتنطق بشكل مختلف (ث/س، ذ/ظ/ز، ط/ت، ض/د، ق/ك)
  // وبيشيل حروف المد (ا و ي)، فـ«سوا سويسست» و«ساوث ويست» بيطلعوا نفس المفتاح.
  function snd(s) {
    return norm0(s)
      .replace(/\u062b/g, '\u0633')
      .replace(/[\u0630\u0638]/g, '\u0632')
      .replace(/\u0632/g, '\u0633')
      .replace(/\u0637/g, '\u062a')
      .replace(/\u0636/g, '\u062f')
      .replace(/\u0642/g, '\u0643')
      .replace(/[\u0627\u0648\u064a]/g, '')
      .replace(/\s+/g, '');
  }

  function nfmt(v, dec, lang) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    var d = dec === undefined ? 0 : dec;
    var s = Math.abs(v).toFixed(d), p = s.split('.');
    if (lang === 'it') { p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); s = p.join(','); }
    else { p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); }
    return (v < 0 ? '−' : '') + s;
  }
  function sgnf(v, dec, lang) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    if (Math.abs(v) < 1e-9) return '0';
    return (v > 0 ? '+' : '−') + nfmt(Math.abs(v), dec, lang);
  }
  function decOf(unit) {
    if (unit === 'MMSCF' || unit === 'MMSCM' || unit === 'barg') return 2;
    if (unit === 'tons') return 2;
    return 0;
  }
  function fmtV(v, unit, lang) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    if (unit === 'tons' && Math.abs(v - Math.round(v)) < 1e-9) return nfmt(v, 0, lang);
    var d = decOf(unit);
    var out = nfmt(v, d, lang);
    if (d > 0) {
      var sep = lang === 'it' ? ',' : '.';
      if (out.indexOf(sep) >= 0) {
        out = out.replace(new RegExp('\\' + sep + '0+$'), '');
        if (out.slice(-1) === sep) out = out.slice(0, -1);
      }
    }
    return out;
  }

  function dmy(iso, lang) {
    if (!iso) return '—';
    var p = String(iso).split('-').map(Number);
    var M = {
      ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
      en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
    }[lang] || null;
    if (!M) M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return p[2] + ' ' + M[p[1] - 1] + ' ' + p[0];
  }

  var TXT = {
    ar: {
      day: 'يوم',
      cur: 'القيمة',
      yest: 'امبارح',
      diff: 'الفرق عن امبارح',
      avg: 'المتوسط',
      diffAvg: 'الفرق عن المتوسط',
      min: 'أقل قيمة',
      max: 'أكبر قيمة',
      last: 'آخر يوم',
      days: 'أيام فيها بيانات',
      none: 'مفيش هيستوري كفاية للبند ده لحد الآن. البند بيتسجل من يوم ما تفتح الشيت، فالمتوسط وأقل وأكبر قيمة بيحتاجوا يومين على الأقل.',
      one: 'مفيش غير قراءة واحدة للبند ده في الهيستوري، فمقدرش أحسب متوسط أو أقل وأكبر.',
      notFound: 'مش لاقي بند بالاسم ده في الشيت.',
      noDay: 'مفيش قراءة محفوظة للبند ده في اليوم المطلوب.',
      noValue: 'البند معروف عندي، بس مفيش قراءة لسه: الشيت ما وصلش للتطبيق. أول ما يتحمّل هتظهر القيمة.',
      dayNote: 'القراءات في الجدول تحت.',
      suggest: 'البنود القريبة:',
      source: '',
      trend: 'آخر القيم',
      noItem: 'اسأل عن أي بند في الشيت: بئر، مجموعة آبار، السيلز جاز، الرو جاس، الفليرد، الفيول، المتكثفات، LPG، أي عداد FQI، أو قراءة من الدياجرام.',
      depAskPeriod: 'Depletion rate — عن أي فترة أحسب؟ قولي مثلاً: آخر ١٠ أيام، آخر شهر، أو من ١ لـ٣٠.',
      ambig: 'في أكتر من بند بالاسم ده. أنهي واحد؟',
      range: 'آخر',
      count: 'عدد البنود في الفهرس'
    },
    en: {
      day: 'day',
      cur: 'Value',
      yest: 'Yesterday',
      diff: 'Change vs yesterday',
      avg: 'Average',
      diffAvg: 'Change vs average',
      min: 'Lowest',
      max: 'Highest',
      last: 'Last day',
      days: 'days with data',
      none: 'No history for this item yet. History starts the first day you open the sheet, so average / min / max need at least two days.',
      one: 'Only one reading in history, so average / min / max cannot be computed.',
      notFound: 'I could not find that item in the sheet.',
      noDay: 'No saved reading for that item on the day you asked for.',
      noValue: 'I know this item, but there is no reading yet: the sheet has not reached the app.',
      dayNote: 'Readings are in the table below.',
      suggest: 'Closest items:',
      source: '',
      trend: 'Latest values',
      noItem: 'Ask about any item in the sheet: a well, a well group, sales gas, raw gas, flared, fuel, condensate, LPG, any FQI meter, or a diagram reading.',
      depAskPeriod: 'Depletion rate — over which period? For example: last 10 days, last month, or from the 1st to the 30th.',
      ambig: 'More than one item matches. Which one?',
      range: 'last',
      count: 'Items in the index'
    },
    it: {
      day: 'giorno',
      cur: 'Valore',
      yest: 'Ieri',
      diff: 'Variazione vs ieri',
      avg: 'Media',
      diffAvg: 'Variazione vs media',
      min: 'Minimo',
      max: 'Massimo',
      last: 'Ultimo giorno',
      days: 'giorni con dati',
      none: 'Nessuno storico per questo elemento: parte dal primo giorno in cui apri il foglio, quindi media / min / max richiedono almeno due giorni.',
      one: 'Una sola lettura nello storico: media / min / max non calcolabili.',
      notFound: 'Non trovo questo elemento nel foglio.',
      noDay: 'Nessuna lettura salvata per quel giorno.',
      noValue: 'Conosco questo elemento, ma non c\u2019\u00e8 ancora una lettura: il foglio non \u00e8 arrivato all\u2019app.',
      dayNote: 'Le letture sono nella tabella sotto.',
      suggest: 'Elementi più vicini:',
      source: '',
      trend: 'Ultimi valori',
      noItem: 'Chiedi di qualsiasi elemento del foglio: un pozzo, un gruppo di pozzi, sales gas, raw gas, flaring, fuel, condensato, LPG, un contatore FQI o una lettura del diagramma.',
      depAskPeriod: 'Depletion rate — su quale periodo? Per esempio: ultimi 10 giorni, ultimo mese, o dal 1 al 30.',
      ambig: 'Più elementi corrispondono. Quale?',
      range: 'ultimi',
      count: 'Elementi nell\'indice'
    }
  };
  function t(lang, k) { var m = TXT[lang] || TXT.ar; return m[k] !== undefined ? m[k] : TXT.ar[k]; }

  /* ---------------- الداتا ---------------- */
  function loadData() {
    if (DATA) return DATA;
    try {
      var raw = global.localStorage.getItem(SNAP);
      if (raw) { DATA = JSON.parse(raw); if (DATA && DATA.data) return DATA; }
    } catch (e) {}
    return null;
  }
  function fetchData(cb) {
    var d = loadData();
    if (d) { cb(d); return; }
    cb(null); // مفيش بيانات مدمجة — الفيد المشفّر هو المصدر الوحيد
  }

  /* ---------------- أسماء ---------------- */
  var PLANT_AR = { 'abu madi': ['ابو ماضي', 'أبو ماضي'], 'elgamil': ['الجمل', 'الجمل'], 'elqar\'a': ['القرة', 'القره', 'القرعة'], 'elqara': ['القرة', 'القره'], 'total': ['التوتال', 'الاجمالي', 'الإجمالي'], 'lpg': ['الجاز المسال', 'غاز مسال', 'ال بي جي'] };
  function plantAliases(p) {
    if (!p) return [];
    var k = norm(p), out = [k];
    Object.keys(PLANT_AR).forEach(function (key) { if (k.indexOf(norm(key)) >= 0) out = out.concat(PLANT_AR[key]); });
    return out;
  }

  function rowName(block, r) {
    if (block === 'production') return r.label + (r.plant ? ' · ' + r.plant : '');
    if (block === 'salesGas') return 'Sales gas · ' + r.label;
    if (block === 'flaredGas') return 'Flared gas · ' + r.label;
    if (block === 'fuelGas') return 'Fuel gas · ' + r.label;
    var m = r.meter && r.meter !== 'Sum' && r.meter !== 'calculated' ? ' (' + r.meter + ')' : '';
    if (block === 'rawGas' && /^total$/i.test(String(r.label || '').trim())) return 'Raw Gas · ' + r.label + m;
    return r.label + m;
  }
  function unitOfRow(block, r) {
    if (block === 'production') {
      if (r.key === 'gas') return 'MMSCF';
      if (r.key === 'condActual' || r.key === 'condReported') return 'bbls';
      if (r.key === 'lpgActual' || r.key === 'lpgReported') return 'tons';
    }
    return 'SCM';
  }
  function rowAliases(block, r) {
    var out = [];
    var lbl = norm(r.label);
    if (block === 'production') {
      if (r.key === 'gas') out.push('غاز', 'انتاج الغاز', 'الجاس', 'gas mmscf', 'gas', 'produzione gas', 'gas prodotto');
      if (r.key === 'condActual' || r.key === 'condReported') out.push('متكثفات', 'كوندنسيت', 'condensate', 'cond', 'condensato', 'condensati', 'olio', 'oli');
      if (r.key === 'lpgActual' || r.key === 'lpgReported') out.push('غاز مسال', 'جاز مسال', 'lpg', 'ال بي جي', 'gpl', 'gas di petrolio liquefatto');
      out = out.concat(plantAliases(r.plant));
    } else if (block === 'salesGas') {
      out.push('سيلز جاز', 'سيلز', 'مبيعات الغاز', 'sales gas', 'sales', 'venduto', 'venduta', 'vendita', 'gas venduto', 'gas venduto totale');
      out = out.concat(plantAliases(r.label));
    } else if (block === 'flaredGas') {
      out.push('فليرد', 'غاز محروق', 'flared', 'flaring', 'bruciato', 'bruciata', 'gas bruciato', 'torcia');
    } else if (block === 'fuelGas') {
      out.push('فيول', 'وقود', 'fuel', 'combustibile', 'gas combustibile', 'carburante');
      out = out.concat(plantAliases(r.label));
    } else if (block === 'rawGas') {
      out.push('رو جاس', 'رو جاز', 'الجاز الخام', 'raw gas', 'raw', 'gas grezzo', 'grezzo', 'الرو', 'الرو جاس', 'الرو جاز');
      if (r.key === 'total') out.push('الرو', 'رو', 'رو جاس', 'رو جاز', 'اجمالي الرو', 'إجمالي الرو', 'total raw gas', 'raw gas total');
      if (r.meter && r.meter !== 'Sum' && r.meter !== 'calculated') out.push(r.meter, 'عداد', 'meter', 'contatore');
      // أرقام العدادات زي ما هي مطبوعة في ليجند الشيت
      if (/FQI-002/.test(r.meter || '')) out.push('عداد 5', 'meter 5', 'contatore 5');
      if (/FQI-001\/B|FQI-007/.test(r.meter || '')) out.push('عداد 3', 'meter 3', 'contatore 3');
      if (/baltim/i.test(r.label)) out.push('بلطيم', 'baltim');
      if (/abu madi/i.test(r.label)) out.push('ابو ماضي', 'abu madi');
      if (/elgamil/i.test(r.label)) out.push('الجمل', 'elgamil');
      if (/whs/i.test(r.label)) out.push('whs', 'دبليو اتش اس');
      if (/^am wells/i.test(r.label)) out.push('ابار ابو ماضي', 'a m wells', 'am wells');
    }
    out.push(lbl);
    return out;
  }

  var GROUP_ALIAS = {
    AM: ['ابار ابو ماضي', 'ابو ماضي', 'abu madi wells', 'am wells', 'pozzi abu madi', 'ايه ام'],
    QR: ['q r', 'كيو ار', 'ابار كيو ار', 'qr wells', 'قرة', 'قره'],
    NIDOCO: ['نيدوكو', 'nidoco', 'nidoco wells', 'pozzi nidoco', 'nd'],
    BEN: ['بلطيم ايست ونورث', 'شرق وشمال بلطيم', 'baltim east', 'baltim east and north', 'b e n', 'ben', 'baltim est e nord', 'بي اي ان'],
    BSW: ['بلطيم ساوث ويست', 'جنوب غرب بلطيم', 'baltim south west', 'baltim sw', 'b sw', 'bsw', 'baltim sud ovest', 'بي اس دبليو', 'بى اس دبليو', 'سوث ويست', 'سوا سويسست', 'سويسست', 'ساوث وست', 'بلطيم سوا']
  };
  var WELL_PREFIX_AR = {
    'a m': ['ابو ماضي', 'abu madi', 'ايه ام', 'أم'],
    'b sw': ['بلطيم ساوث ويست', 'بلطيم جنوب غرب', 'baltim south west', 'بي اس دبليو', 'بى اس دبليو', 'سوث ويست'],
    'b e': ['بلطيم ايست', 'بلطيم شرق', 'baltim east', 'بي اي', 'بى اى'],
    'b n': ['بلطيم نورث', 'بلطيم شمال', 'baltim north', 'بي ان', 'بى ان'],
    'b s': ['بلطيم ساوث', 'baltim south', 'بي اس', 'بى اس'],
    'n': ['نيدوكو', 'nidoco'],
    'q': ['قرة', 'قره', 'q r', 'q', 'كيو ار', 'كيو'],
    'bsh': ['بلطيم شط', 'bsh', 'بي اس اتش']
  };
  // نطق الحروف اللاتينية بالعربي: NW = ان دبليو، SW = اس دبليو، AM = ايه ام.
  // بنولّد الشكل ده من اسم البئر نفسه، فأي تركيبة (NNW / NW / BSH/SW ...) بتشتغل
  // من غير ما نضيف كل بئر بخط إيدها.
  var LETTER_AR = {
    a: 'ايه', b: 'بي', c: 'سي', d: 'دي', e: 'اي', f: 'اف', g: 'جي', h: 'اتش',
    i: 'اي', j: 'جيه', k: 'كيه', l: 'ال', m: 'ام', n: 'ان', o: 'او', p: 'بي',
    q: 'كيو', r: 'ار', s: 'اس', t: 'تي', u: 'يو', v: 'في', w: 'دبليو', x: 'اكس',
    y: 'واي', z: 'زد'
  };
  function arSpell(tok) {
    var out = [];
    for (var i = 0; i < tok.length; i++) {
      var ch = tok.charAt(i).toLowerCase();
      if (LETTER_AR[ch]) out.push(LETTER_AR[ch]);
    }
    return out.join(' ');
  }
  // أشكال عربي لمقدمة البئر: كل مقطع لوحده + المقطع كله حروف
  function arPrefixForms(pre) {
    var out = [];
    var parts = String(pre || '').toLowerCase().split(/[^a-z]+/).filter(Boolean);
    if (!parts.length) return out;
    var PART_ALT = { bsh: ['بي اس اتش', 'بي ش'] };
    var perPart = parts.map(function (pt) { return (PART_ALT[pt] || [arSpell(pt)])[0]; }).filter(Boolean);
    if (perPart.length) {
      out.push(perPart.join(' '));
      out.push(perPart.join(''));
      out.push(perPart.join(' و '));
      var alt = parts.map(function (pt) { return PART_ALT[pt] || [arSpell(pt)]; });
      var combos = alt.reduce(function (acc, list) {
        var next = [];
        acc.forEach(function (a) { list.forEach(function (b) { next.push(a + ' ' + b); }); });
        return next;
      }, ['']);
      combos.forEach(function (c) { if (c.trim()) out.push(c.trim()); });
    }
    var whole = arSpell(parts.join(''));
    if (whole) out.push(whole);
    // «بي ش» = BSH، و«بي اس اتش» كذلك
    if (parts.join('') === 'bsh') out.push('بي ش');
    if (parts.join('') === 'nnw') out.push('ان ان دبليو', 'ان ان دبليو');
    return out;
  }

  function wellAliases(name) {
    var n = String(name || '');
    var out = [n, n.replace(/[\/\-]/g, ' '), n.replace(/[\/\-]/g, '')];
    var compact = n.replace(/[\/\-]/g, '');        // مثال: حروف البئر من غير الشرطة والمسافة
    var spaced = n.replace(/[\/\-]+/g, ' ');       // مثال: حروف البئر بمسافات
    out.push(compact, spaced, n.replace(/\//g, ' '), n.replace(/\//g, ''));
    var m = n.match(/^([A-Za-z\/]+)[\s\-]*(\d+[A-Za-z]?)$/);
    if (m) {
      var pre = norm(m[1]).replace(/\s+/g, ' ').trim();
      var num = m[2];
      arPrefixForms(m[1]).forEach(function (a) {
        out.push(a + ' ' + num);
        out.push(a + '-' + num);
        out.push(a + num);
      });
      Object.keys(WELL_PREFIX_AR).forEach(function (k) {
        if (pre === k || pre.replace(/\s/g, '') === k.replace(/\s/g, '')) {
          WELL_PREFIX_AR[k].forEach(function (a) { out.push(a + ' ' + num); });
        }
      });
    }
    return out;
  }

  var SUBTOTAL_AR = {
    'Total spill': ['سبيل', 'فقد', 'spill'],
    'Total MP N/D': ['ام بي نيدوكو', 'mp nd', 'medium pressure nidoco'],
    'Total N/D': ['نيدوكو', 'n d', 'nidoco'],
    'Total E&N': ['ايست ونورث', 'شرق وشمال', 'e n', 'east and north'],
    'Total B/SW': ['ساوث ويست', 'جنوب غرب', 'b sw', 'south west'],
    'Total A/M': ['ابو ماضي', 'a m', 'abu madi'],
    'Total Q/R': ['كيو ار', 'q r', 'q r wells'],
    'Total Wells': ['كل الابار', 'مجموع الابار', 'all wells', 'tutti i pozzi']
  };

  function nodeAliases(n) {
    var out = [n.label];
    var lbl = norm(n.label);
    if (/nidoco/.test(lbl)) out.push('نيدوكو', 'nidoco');
    if (/abu madi/.test(lbl)) out.push('ابو ماضي', 'abu madi');
    if (/baltim/.test(lbl)) out.push('بلطيم', 'baltim');
    if (/elqar/.test(lbl)) out.push('القرة', 'القره', 'elqara', 'elqar a');
    if (/elgamil/.test(lbl)) out.push('الجمل', 'elgamil');
    if (/lpg/.test(lbl)) out.push('الجاز المسال', 'lpg');
    if (/lts/.test(lbl)) {
      out.push('ال اس', 'lts');
      if (/h\s*\/\s*p|h p/.test(lbl)) out.push('lts hp', 'hp', 'high pressure', 'ضغط عالي');
      if (/l\s*\/\s*p|l p/.test(lbl)) out.push('lts lp', 'lp', 'low pressure', 'ضغط منخفض');
    }
    if (/turbine/.test(lbl)) out.push('توربين', 'turbine', 'turbina');
    if (/generator/.test(lbl)) out.push('مولد', 'generator', 'generatore');
    if (/p l|pipeline/.test(lbl)) out.push('خط', 'pipeline', 'gasco', 'ugdc');
    if (/manifold|whs/.test(lbl)) out.push('مانيفولد', 'manifold');
    if (/plant/.test(lbl)) out.push('مصنع', 'plant', 'impianto');
    return out;
  }

  /* ---------------- الفهرس ---------------- */
  var IDX = null;

  function buildIndex(snap) {
    var d = snap && snap.data ? snap.data : snap;
    var items = [];
    var day = (snap && snap.day) || d.productionDay;

    Object.keys(d.blocks || {}).forEach(function (block) {
      (d.blocks[block].rows || []).forEach(function (r) {
        var series = 'p:' + block + ':' + r.key + (r.plant ? ':' + r.plant : '');
        items.push({
          kind: 'row', block: block, name: rowName(block, r), unit: unitOfRow(block, r),
          group: d.blocks[block].title || block, today: r.today, yesterday: r.yesterday,
          isTotal: !!r.isTotal, isBlockTotal: r.key === 'total', series: series, aliases: rowAliases(block, r)
        });
      });
    });

    var w = d.wells || {};
    (w.wells || []).forEach(function (x) {
      items.push({
        kind: 'well', name: x.name, unit: 'SCM', group: 'Wells', today: x.today, yesterday: x.yesterday,
        series: 'w:' + x.name, aliases: wellAliases(x.name)
      });
    });
    (w.groups || []).forEach(function (g) {
      var tot = g.sheetTotal || g.adjustedTotal || g.printedTotal || g.computedTotal || {};
      items.push({
        kind: 'group', name: g.nameEn, unit: 'SCM', group: 'Well groups',
        today: tot.today, yesterday: tot.yesterday, series: 'g:' + g.id,
        aliases: (GROUP_ALIAS[g.id] || []).concat([g.nameEn, g.name])
      });
    });
    var printed = w.printed || {};
    Object.keys(printed).forEach(function (k) {
      var label = k === 'Total Wells' ? 'All Wells' : k;
      items.push({
        kind: 'subtotal', name: label, unit: 'SCM', group: 'Sheet totals',
        today: printed[k].today, yesterday: printed[k].yesterday,
        series: k === 'Total Wells' ? 'gt:totalWells' : null,
        aliases: (SUBTOTAL_AR[k] || []).concat([label])
      });
    });

    /* مجموع كل الآبار: بييجي من الفيد في subtotals، ومش دايمًا في printed */
    if (!items.some(function (i) { return i.series === 'gt:totalWells'; })) {
      var tw = (w.subtotals && w.subtotals.totalWells) || {};
      items.push({
        kind: 'total', name: 'All Wells', unit: 'SCM', group: 'Sheet totals',
        today: tw.today, yesterday: tw.yesterday, series: 'gt:totalWells',
        aliases: ['مجموع الآبار', 'كل الآبار', 'إجمالي الآبار', 'اجمالي الابار', 'مجموع الابار',
          'آبار النورس', 'ابار النورس', 'النورس', 'total wells', 'all wells', 'tutti i pozzi']
      });
    }

    var bd = d.blockDiagram || {};
    (bd.nodes || []).forEach(function (n) {
      var base = nodeAliases(n);
      if (n.pressure !== null && n.pressure !== undefined) {
        items.push({
          kind: 'node', name: n.label + ' · pressure', unit: 'barg', group: 'Block diagram',
          today: n.pressure, yesterday: null, series: 'node:' + n.id + ':p',
          aliases: base.concat(['ضغط', 'pressure', 'pressione', 'barg'])
        });
      }
      if (n.flow !== null && n.flow !== undefined) {
        items.push({
          kind: 'node', name: n.label + ' · flow', unit: 'MMSCM', group: 'Block diagram',
          today: n.flow, yesterday: null, series: 'node:' + n.id + ':f',
          aliases: base.concat(['تدفق', 'flow', 'portata', 'mmscm'])
        });
      }
    });
    var tp = bd.totalProduction || {};
    Object.keys(tp).forEach(function (k) {
      items.push({
        kind: 'box', name: 'Total production · ' + tp[k].label, unit: tp[k].label.split(',').pop().trim(),
        group: 'Total production', today: tp[k].value, yesterday: null, series: 'tp:' + k,
        aliases: ['توتال برودكشن', 'total production', 'produzione totale', norm(tp[k].label)]
      });
    });

    items.forEach(function (it) {
      it.nid = norm([it.name].concat(it.aliases || []).join(' | '));
      it.squash = squash([it.name].concat(it.aliases || []).join(' | '));
      it.snds = [it.name].concat(it.aliases || []).map(snd).filter(function (x) { return x && x.length >= 4; });
    });

    items = orderGroupsIn(items);
    IDX = { day: day, items: items, snap: snap };
    return IDX;
  }

  var GROUP_ORDER = ['BSW', 'NIDOCO', 'BEN', 'AM', 'QR'];
  function orderGroupsIn(items) {
    var gs = items.filter(function (i) { return i.kind === 'group'; });
    if (gs.length < 2) return items;
    var rank = function (i) {
      var id = String(i.series || '').replace(/^g:/, '').toUpperCase();
      var k = GROUP_ORDER.indexOf(id);
      return k < 0 ? 99 : k;
    };
    gs.sort(function (a, b) { return rank(a) - rank(b); });
    var n = 0;
    return items.map(function (i) { return i.kind === 'group' ? gs[n++] : i; });
  }
  var STATIC = null;
  function staticIndex() {
    if (STATIC) return STATIC;
    var src = global.AM_INDEX;
    if (!src || !src.items || !src.items.length) return null;
    var items = src.items.map(function (i) {
      return { kind: i.k, name: i.n, group: i.g || '', unit: i.u || '', aliases: (i.a || []).slice(), series: i.s || '', today: null, yesterday: null };
    });
    items.forEach(function (it) {
      it.nid = norm([it.name].concat(it.aliases || []).join(' | '));
      it.squash = squash([it.name].concat(it.aliases || []).join(' | '));
      it.snds = [it.name].concat(it.aliases || []).map(snd).filter(function (x) { return x && x.length >= 4; });
    });
    items = orderGroupsIn(items);
    STATIC = { day: src.day || null, items: items, snap: null, catalog: true };
    return STATIC;
  }
  function ensureIndex() {
    if (IDX) return IDX;
    var d = loadData();
    if (d) return buildIndex(d);
    return staticIndex();
  }
  function hasValues(it) {
    if (!it) return false;
    if (it.today != null || it.yesterday != null) return true;
    return seriesOf(it.series, null, null).length > 0;
  }

  function coverage() {
    var idx = ensureIndex();
    if (!idx) return null;
    var by = {};
    idx.items.forEach(function (it) { by[it.kind] = (by[it.kind] || 0) + 1; });
    by.total = idx.items.length;
    return by;
  }

  /* ---------------- الهيستوري ---------------- */
  function loadHist() {
    try { return JSON.parse(global.localStorage.getItem(HIST) || '{}') || {}; } catch (e) { return {}; }
  }
  function seriesOf(key, day, today) {
    if (!key) return [];
    var h = loadHist(), pts = [];
    Object.keys(h).sort().forEach(function (dd) {
      var b = h[dd]; if (!b) return;
      var v = null;
      if (key.indexOf('w:') === 0) { var n = key.slice(2); if (b.wells && b.wells[n] != null) v = b.wells[n]; }
      else if (key.indexOf('p:') === 0 || key.indexOf('gt:') === 0 || key.indexOf('node:') === 0 || key.indexOf('tp:') === 0) { if (b.s && b.s[key] != null) v = b.s[key]; }
      else if (key.indexOf('g:') === 0) { if (b.totals && b.totals[key.slice(2)] != null) v = b.totals[key.slice(2)]; }
      if (v != null && isFinite(v)) pts.push({ day: dd, v: v });
    });
    if (day && today != null && !pts.some(function (p) { return p.day === day; })) pts.push({ day: day, v: today });
    pts.sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; });
    return pts;
  }
  function stats(pts) {
    if (!pts.length) return null;
    var vs = pts.map(function (p) { return p.v; });
    var sum = vs.reduce(function (a, b) { return a + b; }, 0);
    var min = pts[0], max = pts[0];
    pts.forEach(function (p) { if (p.v < min.v) min = p; if (p.v > max.v) max = p; });
    return { n: pts.length, last: pts[pts.length - 1], avg: sum / vs.length, min: min, max: max, first: pts[0] };
  }

  function histValue(key, day) {
    if (!key || !day) return null;
    var h = loadHist(), b = h[day];
    if (!b) return null;
    var v = null;
    if (key.indexOf('w:') === 0) { var n = key.slice(2); if (b.wells && b.wells[n] != null) v = b.wells[n]; }
    else if (b.s && b.s[key] != null) v = b.s[key];
    else if (key.indexOf('g:') === 0 && b.totals && b.totals[key.slice(2)] != null) v = b.totals[key.slice(2)];
    return (v != null && isFinite(v)) ? v : null;
  }

  var MONTHS = {
    'يناير': 1, 'فبراير': 2, 'مارس': 3, 'ابريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7,
    'اغسطس': 8, 'سبتمبر': 9, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12,
    'january': 1, 'february': 2, 'march': 3, 'april': 4, 'may': 5, 'june': 6, 'july': 7,
    'august': 8, 'september': 9, 'october': 10, 'november': 11, 'december': 12,
    'gennaio': 1, 'febbraio': 2, 'marzo': 3, 'aprile': 4, 'maggio': 5, 'giugno': 6,
    'luglio': 7, 'agosto': 8, 'settembre': 9, 'ottobre': 10, 'dicembre': 12
  };
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function datesIn(qn) {
    var out = [], seen = {}, idx = IDX || (loadData() ? buildIndex(loadData()) : null);
    var base = (idx && idx.day) ? String(idx.day) : '';
    var y0 = base ? base.slice(0, 4) : String(new Date().getUTCFullYear());
    var m0 = base ? base.slice(5, 7) : pad2(new Date().getUTCMonth() + 1);
    var m;
    var re1 = /(\d{4})-(\d{2})-(\d{2})/g;
    while ((m = re1.exec(qn))) { var k1 = m[1] + '-' + m[2] + '-' + m[3]; if (!seen[k1]) { seen[k1] = 1; out.push(k1); } }
    var words = Object.keys(MONTHS).join('|');
    var re2 = new RegExp('(?:يوم\\s*)?(\\d{1,2})\\s*(?:من\\s*)?(' + words + ')(?:\\s*(\\d{4}))?', 'g');
    while ((m = re2.exec(qn))) {
      var mo = MONTHS[m[2]], k2 = (m[3] || y0) + '-' + pad2(mo) + '-' + pad2(parseInt(m[1], 10));
      if (!seen[k2]) { seen[k2] = 1; out.push(k2); }
    }
    var re3 = /(?:يوم|day|giorno)\s*(\d{1,2})(?!\d)/g;
    while ((m = re3.exec(qn))) {
      var k3 = y0 + '-' + m0 + '-' + pad2(parseInt(m[1], 10));
      if (!seen[k3]) { seen[k3] = 1; out.push(k3); }
    }
    return out.sort();
  }

  function answerForDates(it, days, qn, lang) {
    if (W_DEPL.test(qn)) return depletionFor(it, qn, lang);
    var unit = it.unit || '', u = unit ? ' ' + unit : '';
    var got = days.map(function (d) { return { day: d, v: histValue(it.series, d) }; });
    var have = got.filter(function (x) { return x.v != null; });
    var rows = got.map(function (x) { return [dmy(x.day, lang), x.v == null ? '\u2014' : fmtV(x.v, unit, lang) + u]; });
    var wantAvg = days.length > 1 || W_AVG.test(qn);
    var avg = null;
    if (wantAvg && have.length) {
      var sum = have.reduce(function (a, x) { return a + x.v; }, 0);
      avg = sum / have.length;
      rows.push([t(lang, 'avg') + ' \u00b7 ' + have.length + ' ' + t(lang, 'days'), fmtV(avg, unit, lang) + u]);
    }
    var note = have.length ? t(lang, 'dayNote') : t(lang, 'noDay');
    var nameLine = '<div dir="ltr" style="font-weight:700;margin-bottom:3px">' + esc(it.name) + '</div>';
    var bits = [];
    got.forEach(function (x) { if (x.v != null) bits.push(dmy(x.day, lang) + ' ' + fmtV(x.v, unit, lang) + u); });
    if (avg != null) bits.push(t(lang, 'avg') + ' ' + fmtV(avg, unit, lang) + u);
    var plain = it.name + ': ' + (bits.length ? bits.join(' \u00b7 ') : note);
    var say = lang === 'ar' ? nameLine + '<div>' + esc(note) + '</div>' : esc(plain);
    return { say: say, card: card(rows), plain: plain, item: it.name, intent: avg != null ? 'avg' : 'value' };
  }

  /* ---------------- فهم السؤال ---------------- */
  var STOP = ('كام كام ايه ايه؟ الفرق فرق متوسط معدل اخر اخرين يوم ايام يومين الشهر ده في عن من على و او ال قيمة قيمه ' +
    'what is the of for day days last average avg mean diff difference change value quantity total and or ' +
    'quanto e il lo la di del della dei giorni giorno ultimi media differenza variazione valore ' +
    'wells well pozzo pozzi بئر بير ابار الابار').split(/\s+/);

  var W_AVG = /average|\bavg\b|\bmean\b|media|mediamente|متوسط|افريج|معدل/;
  var W_MIN = /\bmin\b|lowest|minimum|minimo|piu basso|piu bassa|اقل|أقل|ادني|أدنى/;
  var W_MAX = /\bmax\b|highest|maximum|massimo|piu alto|piu alta|اعلي|أعلى|اكبر|أكبر|اقصي|أقصى/;
  var W_DIFF = /difference|diff|change|differenza|variazione|cambiamento|الفرق|فرق|كام زاد|كام نقص|التغيير|زاد كام|نقص كام/;
  var W_AVGREF = /average|avg|media|متوسط|معدل/;
  var W_YEST = /yesterday|ieri|امبارح|الامس|الأمس/;
  var W_TREND = /trend|history|storico|andamento|ترند|تطور|هيستوري|تاريخ القيم/;
  var W_LIST = /list|available|items|بنود|قائمة|ايه المتاح|المتاح|elenco|elementi/;

  function intentOf(q) {
    if (W_AVGREF.test(q) && W_DIFF.test(q)) return 'cmpAvg';
    if (W_AVG.test(q)) return 'avg';
    if (W_MAX.test(q)) return 'max';
    if (W_MIN.test(q)) return 'min';
    if (W_DIFF.test(q)) return 'diff';
    if (W_TREND.test(q)) return 'trend';
    if (W_YEST.test(q)) return 'yesterday';
    return 'value';
  }
  function rangeOf(q) {
    var m = q.match(/(?:اخر|آخر|last|ultim[ie])\s*(\d{1,3})\s*(?:يوم|ايام|days|giorni|day|giorno)?/);
    if (m) return Math.max(1, Math.min(400, parseInt(m[1], 10)));
    m = q.match(/(\d{1,3})\s*(?:يوم|ايام|days|giorni)/);
    if (m) return Math.max(1, Math.min(400, parseInt(m[1], 10)));
    return 0;
  }

  function prepQuery(qn) {
    if (/\blts\b/.test(qn)) qn = qn.replace(/\bh\s*p\b/g, 'hp').replace(/\bl\s*p\b/g, 'lp');
    return qn;
  }

  function tokens(q) {
    return q.split(' ').filter(function (w) { return w.length >= 2 && STOP.indexOf(w) < 0; });
  }

  function domainBonus(q, it) {
    var b = 0;
    var gas = /(غاز|جاس|gas|gassoso|produzione|انتاج|إنتاج|production)/.test(q);
    var well = /(بئر|ابار|آبار|wells?|pozzi|pozzo)/.test(q);
    var pres = /(ضغط|pressure|pressione|barg)/.test(q);
    var flow = /(تدفق|flow|portata|mmscm)/.test(q);
    var meter = /(عداد|fqi|meter|contatore)/.test(q);
    if (pres && it.kind === 'node' && /pressure/.test(it.name)) b += 6;
    if (flow && it.kind === 'node' && /flow/.test(it.name)) b += 6;
    if (pres && it.kind === 'node' && /flow/.test(it.name)) b -= 4;
    if (flow && it.kind === 'node' && /pressure/.test(it.name)) b -= 4;
    if (well && (it.kind === 'well' || it.kind === 'group' || it.kind === 'subtotal')) b += 5;
    if (gas && it.kind === 'row') b += 4;
    if (meter && it.kind === 'row' && it.block === 'rawGas') b += 4;
    if (gas && it.kind === 'well') b -= 2;
    var plantWord = /(ابو ماضي|abu madi|الجمل|elgamil|القرة|القره|elqara|الجاز المسال)/.test(q);
    if (!plantWord && (it.isTotal || /\u00b7 Total$/.test(it.name) || it.name === 'Total')) b += 8;
    if (!plantWord && it.isBlockTotal) b += 4;
    if (!plantWord && /Reported/.test(it.name)) b += 3;
    if (it.kind === 'group' && /(نيدوكو|nidoco|بلطيم|baltim)/.test(q)) b += 2;
    var lpgQ = /(lpg|الجاز المسال|غاز مسال|بي جي)/.test(q);
    var fuelQ = /(فيول|وقود|fuel|combustibile)/.test(q);
    if (lpgQ && !fuelQ && !pres && !flow && it.block === 'production') b += 14;
    if (fuelQ && it.block === 'fuelGas') b += 6;
    return b;
  }

  // كلمات عامة لوحدها مش كفاية لتحديد بند
  var GENERIC = ('total توتال التوتال الاجمالي الاجمالى gas غاز جاس gas wells ابار الابار بئر well pozzi pozzo ' +
    'pressure ضغط pressione flow تدفق portata quantity كمية كميه quanto value قيمة قيمه day يوم').split(/\s+/);
  function isGeneric(a) {
    if (!a) return true;
    if (GENERIC.indexOf(a) >= 0) return true;
    var ws = a.split(' ').filter(Boolean);
    return ws.length > 0 && ws.every(function (w) { return GENERIC.indexOf(w) >= 0; });
  }

  function score(q, qs, toks, it) {
    var direct = 0, strong = 0;
    (it.aliases || []).concat([it.name]).forEach(function (a) {
      var an = norm(a);
      if (!an || an.length < 2) return;
      if (an.length >= 3 && q.indexOf(an) >= 0) { direct += 6 + Math.min(10, an.length); if (!isGeneric(an)) strong += 1; }
      else if (an.length >= 5 && qs.indexOf(squash(a)) >= 0) { direct += 8; if (!isGeneric(an)) strong += 1; }
    });
    var itToks = it.nid.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean);
    var hit = 0;
    toks.forEach(function (w) { if (itToks.indexOf(w) >= 0 || it.squash.indexOf(w) >= 0) hit++; });
    direct += hit * 3;
    if (hit && toks.length) direct += Math.round((hit / toks.length) * 4);
    var qsnd = snd(q);
    if (qsnd) (it.snds || []).forEach(function (a) { if (qsnd.indexOf(a) >= 0) { direct += 5; strong += 1; } });
    var numM = it.kind === 'well' ? String(it.name).match(/(\d{1,3})/) : null;
    if (numM && new RegExp('(^|[^0-9])' + numM[1] + '([^0-9]|$)').test(q)) direct += 5;
    return { s: direct + domainBonus(q, it), direct: direct, strong: strong };
  }

  // أكواد وأسماء مختصرة بيتكلم بها الناس: BSW / B/SW / SW / AM / A/M / NID / NW / N/NW / LPG / FQI
  var CODES = {
    'bsw': 'BSW', 'b sw': 'BSW', 'b/s w': 'BSW', 'b s w': 'BSW', 'b/sw': 'BSW', 'sw': 'BSW', 'south west': 'BSW', 'جنوب غرب': 'BSW',
    'am': 'AM', 'a m': 'AM', 'a/m': 'AM',
    'qr': 'QR', 'q r': 'QR', 'q/r': 'QR',
    'nid': 'NIDOCO', 'nd': 'NIDOCO', 'nidoco': 'NIDOCO',
    'ben': 'BEN', 'b e n': 'BEN', 'be': 'BEN', 'bn': 'BEN', 'b/e': 'BEN', 'b/n': 'BEN',
    'nw': 'N/NW', 'n/nw': 'N/NW', 'n nw': 'N/NW', 'nnw': 'N/NW',
    'lpg': 'LPG', 'fqi': 'FQI'
  };
  function codePick(qn, lang) {
    var idx = ensureIndex();
    if (!idx) return null;
    var one = String(qn || '').replace(/\s+/g, ' ').trim();
    var code = CODES[one];
    if (!code) {
      var toks = tokens(one);
      if (toks.length === 1) code = CODES[toks[0]] || null;
    }
    if (!code) return null;
    var out;
    if (code === 'LPG') out = idx.items.filter(function (i) { return /lpg/i.test(i.name); });
    else if (code === 'FQI') out = idx.items.filter(function (i) { return /fqi/i.test(i.name); });
    else if (code === 'N/NW') out = idx.items.filter(function (i) { return i.kind === 'well' && /^N\/NW/i.test(i.name); });
    else out = idx.items.filter(function (i) { return i.kind === 'group' && i.series === 'g:' + code; });
    return out.length ? out : null;
  }

  function candidates(q, lang, limit) {
    var idx = ensureIndex();
    if (!idx) return [];
    var qn = prepQuery(norm(q)), qs = squash(q), toks = tokens(qn);
    var out = [];
    idx.items.forEach(function (it) {
      var sc = score(qn, qs, toks, it);
      if (sc.direct > 0 && sc.strong > 0) out.push({ item: it, score: sc.s, direct: sc.direct });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    if (limit) out = out.slice(0, limit);
    return out;
  }

  /* ---------------- الإجابة ---------------- */
  function card(rows) {
    if (!rows || !rows.length) return '';
    return '<div class="cb-card">' + rows.map(function (r) {
      return '<div class="cb-row"><span>' + esc(r[0]) + '</span><b dir="ltr" class="' + (r[2] || '') + '">' + esc(r[1]) + '</b></div>';
    }).join('') + '</div>';
  }

  /* ---------- Depletion rate: معدل النزول اليومي على مدة ---------- */
  /* مرادفات Depletion rate: عربي فصيح + اللي بيتكتب بالحروف العربية للكلمة الإنجليزية */
  var W_DEPL = /(depletion|decline|deletion|daily rate|rate of decline|ديليشن|ديبلشن|دبلشن|ديبليشن|دِپليشن|معدل\s*(?:النزول|التناقص|الهبوط|نزول|تناقص)|النزول اليومي|التناقص اليومي|بينزل كام|نازل كام|معدل يومي|كام في اليوم)/;
  var W_DEPL_EN = /(depletion|decline|deletion)/;

  function dayToNum(d) { return Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000; }
  function diffDays(a, b) { return Math.round(dayToNum(b) - dayToNum(a)); }
  function addDays(day, n) {
    var t = new Date((dayToNum(day) + n) * 86400000);
    return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
  }

  /* المدة المطلوبة: «آخر ١٠ أيام» / «خلال شهر» / «أسبوع» / «من ١٢ لـ٣٠» / تاريخين */
  function periodOf(qn, pts) {
    var lastDay = pts[pts.length - 1].day;
    var m, days = 0, from = null, to = null;
    if ((m = qn.match(/(?:اخر|آخر|last|خلال|past|over|في)\s*(\d{1,3})\s*(?:يوم|ايام|أيام|days?|giorni)/))) days = parseInt(m[1], 10);
    else if ((m = qn.match(/(\d{1,3})\s*(?:يوم|ايام|أيام|days?|giorni)/))) days = parseInt(m[1], 10);
    if (!days) {
      if (/(شهر|month|mese)/.test(qn)) days = 30;
      else if (/(اسبوع|أسبوع|week|settimana)/.test(qn)) days = 7;
    }
    // من ١٢ لـ٣٠ (أيام الشهر بتاع آخر يوم)
    if (!days && (m = qn.match(/(?:من|from)\s*(\d{1,2})\s*(?:ل|لـ|إلى|الى|to|حتى|till|-|–)\s*(\d{1,2})(?!\d)/))) {
      var y = lastDay.slice(0, 4), mo = lastDay.slice(5, 7);
      from = y + '-' + mo + '-' + pad2(parseInt(m[1], 10));
      to = y + '-' + mo + '-' + pad2(parseInt(m[2], 10));
      if (diffDays(from, to) <= 0) to = lastDay;
    }
    // تاريخين صريحين
    if (!days && !from) {
      var ds = datesIn(qn);
      if (ds.length >= 2) { from = ds[0]; to = ds[ds.length - 1]; }
      else if (ds.length === 1) { to = lastDay; from = ds[0]; }
    }
    if (days) { to = lastDay; from = addDays(lastDay, -days); }
    if (!from) { from = pts[0].day; to = lastDay; }
    if (diffDays(from, to) <= 0) { from = pts[0].day; to = lastDay; }
    return { from: from, to: to };
  }

  /* بنشيل كلمات المعدل والمدة من السؤال عشان مطابقة البند تشوف اسم البند لوحده */
  function stripDepl(q) {
    return String(q || '')
      .replace(/rate\s*of\s*(decline|depletion)/gi, ' ')
      .replace(/(depletion|decline|deletion|daily)\s*rate/gi, ' ')
      .replace(/(ديليشن|ديبلشن|دبلشن|ديبليشن|دِپليشن)\s*(ريت)?/g, ' ')
      .replace(/\s+ريت/g, ' ')
      .replace(/معدل\s*(النزول|التناقص|الهبوط|نزول|تناقص)(\s*اليومي)?/g, ' ')
      .replace(/بينزل\s*كام(\s*في\s*اليوم)?|نازل\s*كام(\s*في\s*اليوم)?|كام\s*في\s*اليوم/g, ' ')
      .replace(/النزول اليومي|التناقص اليومي|معدل يومي/g, ' ')
      .replace(/(اخر|آخر|last|خلال|past|over|في)\s*\d{1,3}\s*(يوم|ايام|أيام|days?|giorni)/gi, ' ')
      .replace(/\d{1,3}\s*(يوم|ايام|أيام|days?|giorni)/gi, ' ')
      .replace(/(خلال\s*)?(شهر|month|mese|اسبوع|أسبوع|week|settimana)/gi, ' ')
      .replace(/(^|\s)لل/g, '$1ال')
      .replace(/\s+/g, ' ').trim();
  }

  /* أسماء قصيرة (حرفين/تلاتة) محرك المطابقة بيسيبها، فبنربطها بالبند الصح مباشرة */
  /* الأسماء القصيرة مربوطة بسلسلة البند اللي فعلاً في فهرس الشات (p:…)،
     وأي واحدة مش موجودة بنجرّب gt: كمان. */
  var SHORT_ITEM = {
    'الرو': 'p:rawGas:total', 'رو': 'p:rawGas:total', 'الرو جاس': 'p:rawGas:total', 'رو جاس': 'p:rawGas:total', 'رو جاز': 'p:rawGas:total',
    'السيلز': 'p:salesGas:total', 'سيلز': 'p:salesGas:total', 'السيلز جاز': 'p:salesGas:total', 'السيلز جاز': 'p:salesGas:total',
    'الفليرد': 'p:flaredGas:total', 'فليرد': 'p:flaredGas:total',
    'الفيول': 'p:fuelGas:total', 'فيول': 'p:fuelGas:total',
    'الانتاج': 'p:production:gas:Total', 'انتاج': 'p:production:gas:Total', 'الجاز': 'p:production:gas:Total',
    'الآبار': 'gt:totalWells', 'الابار': 'gt:totalWells'
  };
  function shortItem(qItem) {
    var k = norm(qItem);
    var series = SHORT_ITEM[k];
    if (!series) {
      /* مش مطابقة كاملة: بندور على أقصر اسم معروف جوه السؤال (الأطول الأول) */
      var keys = Object.keys(SHORT_ITEM).sort(function (a, b) { return b.length - a.length; });
      for (var j = 0; j < keys.length; j++) {
        if (k.indexOf(norm(keys[j])) >= 0) { series = SHORT_ITEM[keys[j]]; break; }
      }
    }
    if (!series) return null;
    var idx = ensureIndex();
    if (!idx) return null;
    for (var i = 0; i < idx.items.length; i++) if (idx.items[i].series === series) return idx.items[i];
    var alt = series.indexOf('p:') === 0 ? 'gt:' + series.split(':')[1] : null;
    if (alt) for (var j = 0; j < idx.items.length; j++) if (idx.items[j].series === alt) return idx.items[j];
    return null;
  }

  /* هل السؤال فيه فترة محددة؟ */
  function hasPeriod(qn) {
    if (/(اخر|آخر|last|خلال|past|over|في)\s*\d{1,3}\s*(يوم|ايام|أيام|days?|giorni)/.test(qn)) return true;
    if (/\d{1,3}\s*(يوم|ايام|أيام|days?|giorni)/.test(qn)) return true;
    if (/(شهر|month|mese|اسبوع|أسبوع|week|settimana)/.test(qn)) return true;
    if (/(?:من|from)\s*\d{1,2}\s*(?:ل|لـ|إلى|الى|to|حتى|till|-|–)\s*\d{1,2}(?!\d)/.test(qn)) return true;
    if (datesIn(qn).length >= 1) return true;
    return false;
  }

  function nearestAtOrBefore(pts, day) {
    var out = null;
    for (var i = 0; i < pts.length; i++) { if (pts[i].day <= day) out = pts[i]; else break; }
    return out || pts[0];
  }

  function depletionFor(it, qn, lang) {
    var unit = it.unit || '', u = unit ? ' ' + unit : '';
    var pts = seriesOf(it.series, IDX.day, it.today);
    if (!pts || pts.length < 2) {
      var msg = lang === 'ar' ? 'مفيش تاريخ كفاية للبند ده عشان أحسب المعدل.' : 'Not enough history for this item.';
      return { say: esc(msg), card: '', plain: msg, item: it.name, intent: 'depletion' };
    }
    var spec = periodOf(qn, pts);
    var start = nearestAtOrBefore(pts, spec.from);
    var end = pts[pts.length - 1];
    var divisor = Math.max(1, diffDays(start.day, end.day));
    var askedDays = Math.max(0, diffDays(spec.from, spec.to));
    var clamped = askedDays > divisor;
    /* الإشارة: آخر يوم − أول يوم. موجب = زيادة، سالب = نزول. */
    var total = end.v - start.v;
    var rate = total / divisor;
    var dirWord = total > 0 ? (lang === 'ar' ? 'زيادة' : lang === 'it' ? 'aumento' : 'increase')
      : total < 0 ? (lang === 'ar' ? 'نزول' : lang === 'it' ? 'calo' : 'decline')
      : (lang === 'ar' ? 'ثابت' : lang === 'it' ? 'stabile' : 'flat');
    var dec = decOf(unit);
    var per = lang === 'ar' ? 'في اليوم' : lang === 'it' ? 'al giorno' : 'per day';
    var rows = [];
    rows.push([lang === 'ar' ? 'من' : lang === 'it' ? 'da' : 'from', start.day + ' · ' + fmtV(start.v, unit, lang) + u]);
    rows.push([lang === 'ar' ? 'لـ' : lang === 'it' ? 'a' : 'to', end.day + ' · ' + fmtV(end.v, unit, lang) + u]);
    rows.push([lang === 'ar' ? 'عدد الأيام' : 'Days', String(divisor)]);
    rows.push([lang === 'ar' ? 'الفرق الكلي' : 'Total change', sgnf(total, dec, lang) + u, total > 0 ? 'up' : total < 0 ? 'down' : '']);
    rows.push(['Depletion rate', sgnf(rate, Math.max(dec, 2), lang) + u + ' ' + per + ' (' + dirWord + ')', rate > 0 ? 'up' : rate < 0 ? 'down' : '']);
    var plain = it.name + ': Depletion rate ' + sgnf(rate, Math.max(dec, 2), lang) + u + ' ' + per + ' (' + dirWord + ')' +
      ' (' + dmy(start.day, lang) + ' \u2192 ' + dmy(end.day, lang) + ' · ' + divisor + ' ' + (lang === 'ar' ? 'يوم' : 'days') + ' · ' + (lang === 'ar' ? 'الفرق' : 'total') + ' ' + sgnf(total, dec, lang) + u + ')';
    var say;
    if (lang === 'ar') {
      var note = 'Depletion rate على المدة اللي في الجدول تحت: من أول يوم لآخر يوم، والفرق الكلي، والمعدل اليومي.';
      if (clamped) note = 'المدة المطلوبة أطول من التاريخ المتاح، فحسبت على أقصر مدة متاحة: ' + divisor + ' يوم (اللي في الجدول تحت).';
      say = '<div dir="ltr" style="font-weight:700;margin-bottom:3px">' + esc(it.name) + '</div><div>' + esc(note) + '</div>';
    } else say = esc(plain);
    return { say: say, card: card(rows), plain: plain, item: it.name, intent: 'depletion', period: { from: start.day, to: end.day, days: divisor, total: total, rate: rate, clamped: clamped } };
  }

  function answerFor(it, q, lang) {
    var idx = IDX;
    if (W_DEPL.test(q)) return depletionFor(it, q, lang);
    var intent = intentOf(q);
    var rng = rangeOf(q);
    var pts = seriesOf(it.series, idx.day, it.today);
    if (rng && pts.length > rng) pts = pts.slice(-rng);
    var st = stats(pts);
    var unit = it.unit || '';
    var u = unit ? ' ' + unit : '';
    var rows = [];
    var say = '';
    var today = it.today;
    var yest = it.yesterday;
    if (yest == null && st && st.n > 1) yest = st.last.v === today ? pts[pts.length - 2].v : null;
    var diff = (today != null && yest != null) ? today - yest : null;

    rows.push([t(lang, 'cur') + ' · ' + dmy(idx.day, lang), fmtV(today, unit, lang) + u]);
    if (yest != null) rows.push([t(lang, 'yest'), fmtV(yest, unit, lang) + u]);
    if (diff != null) rows.push([t(lang, 'diff'), sgnf(diff, decOf(unit), lang) + u, diff > 0 ? 'up' : diff < 0 ? 'down' : '']);
    if (st && st.n > 1) {
      rows.push([t(lang, 'avg') + (rng ? ' (' + rng + ')' : '') + ' · ' + st.n + ' ' + t(lang, 'days'), fmtV(st.avg, unit, lang) + u]);
      if (today != null) rows.push([t(lang, 'diffAvg'), sgnf(today - st.avg, decOf(unit), lang) + u, today > st.avg ? 'up' : today < st.avg ? 'down' : '']);
      rows.push([t(lang, 'min') + ' \u00b7 ' + dmy(st.min.day, lang), fmtV(st.min.v, unit, lang) + u]);
      rows.push([t(lang, 'max') + ' \u00b7 ' + dmy(st.max.day, lang), fmtV(st.max.v, unit, lang) + u]);
      rows.push([t(lang, 'last') + ' \u00b7 ' + dmy(st.last.day, lang), fmtV(st.last.v, unit, lang) + u]);
    }

    var head = it.name;
    // العربي: اسم البند في سطر LTR لوحده، وبعده جملة عربي من غير أرقام ولا لاتيني،
    // والأرقام كلها في الجدول (عشان الاتجاه ما يلغبطش)
    var AR_NOTE = {
      value: 'القراءة النهاردة والفرق عن امبارح في الجدول تحت.',
      yesterday: 'قراءة امبارح في الجدول تحت.',
      diff: 'الفرق عن امبارح في الجدول تحت.',
      avg: 'المتوسط وأقل وأكبر قيمة في الجدول تحت.',
      cmpAvg: 'المتوسط والفرق عنه في الجدول تحت.',
      min: 'أقل قيمة في الجدول تحت.',
      max: 'أكبر قيمة في الجدول تحت.',
      trend: 'آخر القيم في الجدول تحت.'
    };
    function arWrap(sentence, intent) {
      var note = AR_NOTE[intent] || AR_NOTE.value;
      if (!st || st.n < 2) note = 'القراءة في الجدول تحت.';
      return '<div dir="ltr" style="font-weight:700;margin-bottom:3px">' + esc(head) + '</div><div>' + esc(note) + '</div>';
    }
    if (intent === 'yesterday' && yest != null) {
      say = head + ': ' + fmtV(yest, unit, lang) + u + ' (' + t(lang, 'yest') + ')';
    } else if (intent === 'diff' && diff != null) {
      say = head + ': ' + t(lang, 'diff') + ' ' + sgnf(diff, decOf(unit), lang) + u;
    } else if (intent === 'avg' || intent === 'cmpAvg') {
      if (!st || st.n < 2) { say = head + ': ' + t(lang, st && st.n === 1 ? 'one' : 'none'); }
      else {
        say = head + ': ' + t(lang, 'avg') + ' ' + fmtV(st.avg, unit, lang) + u + ' · ' + st.n + ' ' + t(lang, 'days');
        if (intent === 'cmpAvg' && today != null) say += ' · ' + t(lang, 'diffAvg') + ' ' + sgnf(today - st.avg, decOf(unit), lang) + u;
      }
    } else if (intent === 'min' || intent === 'max') {
      if (!st) say = head + ': ' + t(lang, 'none');
      else {
        var p = intent === 'min' ? st.min : st.max;
        say = head + ': ' + t(lang, intent) + ' ' + fmtV(p.v, unit, lang) + u + ' · ' + dmy(p.day, lang);
      }
    } else if (intent === 'trend') {
      if (!st || st.n < 2) say = head + ': ' + t(lang, st && st.n === 1 ? 'one' : 'none');
      else say = head + ' · ' + t(lang, 'trend') + ' (' + st.n + ' ' + t(lang, 'days') + ')';
    } else {
      say = head + ': ' + fmtV(today, unit, lang) + u + ' · ' + t(lang, 'day') + ' ' + dmy(idx.day, lang);
      if (diff != null) say += ' · ' + t(lang, 'diff') + ' ' + sgnf(diff, decOf(unit), lang) + u;
    }
    if (st && st.n < 2 && (intent === 'avg' || intent === 'cmpAvg')) { /* already said */ }
    var outSay = esc(say);
    if (lang === 'ar') {
      var nameLine = '<div dir="ltr" style="font-weight:700;margin-bottom:3px">' + esc(it.name) + '</div>';
      if (st && st.n >= 2) outSay = arWrap(say, intent);
      else {
        var rest = String(say).split(': ').slice(1).join(': ');
        var safe = (intent === 'avg' || intent === 'cmpAvg') ? rest : '\u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0629 \u0641\u064a \u0627\u0644\u062c\u062f\u0648\u0644 \u062a\u062d\u062a.';
        outSay = nameLine + '<div>' + esc(safe) + '</div>';
      }
    }
    return { say: outSay, card: card(rows), plain: say, item: it.name, intent: intent };
  }

/* ---------- نية الفقد بسبب قفل بئر ---------- */
  // «لو تم غلقه 10 ساعات» / «فقد» / «loss» / «تنزول … ساعات»
  var W_LOSS = /(فقد|خسار|loss|lost|perdita|shut|chius|قفل|قفله|غلقه|غلق|اغلاق|اقفال|تنزول|نزول)/;
  // \b مش بيشتغل مع الحروف العربية في جافاسكريبت، فبنقفل الكلمة بحرف مش عربي/لاتيني
  var W_LOSS_HOURS = /(\d{1,3}(?:[.,]\d+)?)\s*(?:ساعه|ساعة|ساعات|ساع|hours?|hrs?|ore|h)(?![\u0600-\u06FFa-z])/;
  function hoursWord(n, lang) {
    if (lang === 'en') return n === 1 ? '1 hour' : n + ' hours';
    if (lang === 'it') return n === 1 ? '1 ora' : n + ' ore';
    if (n === 1) return 'ساعة واحدة';
    if (n === 2) return 'ساعتين';
    return n + (n >= 3 && n <= 10 ? ' ساعات' : ' ساعة');
  }
  var LOSS_TXT = {
    ar: { lead: 'فقد الإنتاج لو البئر اتقفل', hours: 'ساعات القفل', rate: 'إنتاج البئر اليومي', day: 'القراءة المستخدمة', eq: 'المعادلة', noHours: 'اكتب عدد ساعات القفل عشان أحسب الفقد.', noWell: 'مش لاقي اسم بئر في السؤال. اكتب اسم البئر زي ما هو في الشيت (مثال N/N-1).' },
    en: { lead: 'Production loss if the well is shut in', hours: 'Shut-in hours', rate: 'Daily well rate', day: 'Reading used', eq: 'Equation', noHours: 'Give the shut-in hours and I will work out the loss.', noWell: 'I could not find a well name in the question. Write it as the sheet does (for example N/N-1).' },
    it: { lead: 'Perdita di produzione con il pozzo chiuso', hours: 'Ore di chiusura', rate: 'Portata giornaliera', day: 'Lettura usata', eq: 'Equazione', noHours: 'Indica le ore di chiusura e calcolo la perdita.', noWell: 'Non trovo il nome del pozzo. Scrivilo come nel foglio (per esempio N/N-1).' }
  };
  function lossTxt(lang) { return LOSS_TXT[lang] || LOSS_TXT.ar; }

  // اسم البئر ممكن يتكتب N/N-1 أو N N 1 أو N-N-1 أو ان ان 1 — بنقارن بلا فواصل.
  function findWellByText(qn) {
    var d = DATA && DATA.data ? DATA.data : DATA;
    var list = (d && d.wells && d.wells.wells) || [];
    var qs = squash(qn);
    var best = null;
    list.forEach(function (w) {
      var k = squash(w.name);
      if (!k) return;
      if (qs.indexOf(k) >= 0 && (!best || k.length > best.k.length)) best = { w: w, k: k };
    });
    return best ? best.w : null;
  }

  // آخر قراءة إنتاج يومي مسجّلة للبئر (مش بالضرورة يوم التقرير)
  function lastWellReading(name) {
    var h = loadHist(), days = Object.keys(h).sort();
    for (var i = days.length - 1; i >= 0; i--) {
      var b = h[days[i]];
      if (b && b.wells && b.wells[name] != null && isFinite(b.wells[name])) return { v: b.wells[name], day: days[i] };
    }
    return null;
  }

  function lossAnswer(qn, lang) {
    if (!W_LOSS.test(qn)) return null;
    var lt = lossTxt(lang);
    var w = findWellByText(qn);
    var m = qn.match(W_LOSS_HOURS);
    // ساعتين / ساعة واحدة من غير رقم
    var hours = null;
    if (m) hours = parseFloat(String(m[1]).replace(',', '.'));
    else if (/ساعتين|ساعتان|due ore/.test(qn)) hours = 2;
    else if (/ساعه واحده|ساعة واحدة|un ora|one hour/.test(qn)) hours = 1;
    if (!w) {
      if (hours == null) return null;
      return { ok: true, say: esc(lt.noWell), card: '', plain: lt.noWell, intent: 'lossAsk' };
    }
    if (hours == null) {
      return { ok: true, say: esc(lt.noHours), card: '', plain: lt.noHours, intent: 'lossAsk' };
    }
    if (!isFinite(hours) || hours < 0) return null;
    var snapDay = (DATA && (DATA.day || (DATA.data && DATA.data.productionDay))) || '';
    var r = lastWellReading(w.name);
    if (!r && w.today != null) r = { v: w.today, day: snapDay };
    if (!r) return null;
    var loss = (r.v / 24) * hours;
    var val = Math.round(loss * 10) / 10;
    var eq = fmtV(r.v, 'SCM', lang) + ' ÷ 24 × ' + hours + ' = ' + fmtV(val, 'SCM', lang);
    var say = lt.lead + ' ' + w.name + ' ' + hoursWord(hours, lang) + ': ' + fmtV(val, 'SCM', lang) + ' SCM';
    say += ' · ' + lt.eq + ': ' + eq;
    say += ' · ' + lt.day + ': ' + dmy(r.day, lang);
    var rows = [
      [lt.rate + ' · ' + w.name, fmtV(r.v, 'SCM', lang) + ' SCM'],
      [lt.hours, String(hours)],
      [lt.lead, fmtV(val, 'SCM', lang) + ' SCM']
    ];
    return { ok: true, say: esc(say), card: card(rows), plain: say, intent: 'loss' };
  }

  function ask(q, lang) {
    lang = lang || 'ar';
    var snap = loadData();
    if (!snap && !global.AM_INDEX) return { ok: false, reason: 'nodata' };
    if (snap) { if (!IDX) buildIndex(snap); } else { ensureIndex(); }
    var qn = prepQuery(norm(q));
    if (!qn) return { ok: false, reason: 'empty' };
    /* «معدل النزول اليومي» من غير فترة: سؤال واحد بس عن الفترة (مش سؤال متوسط) */
    if (W_DEPL.test(qn) && !hasPeriod(qn)) {
      var askMsg = t(lang, 'depAskPeriod');
      return { ok: true, say: esc(askMsg), card: '', plain: askMsg, intent: 'askPeriod' };
    }
    if (W_LIST.test(qn)) {
      return { ok: true, say: esc(t(lang, 'noItem')), card: '', plain: t(lang, 'noItem'), intent: 'help' };
    }
    // سؤال فقد بسبب قفل بئر بيتحسب بالحاسبة نفسها قبل أي مسار تاني
    var loss = lossAnswer(qn, lang);
    if (loss) return loss;
    var qItem = W_DEPL.test(qn) ? (stripDepl(qn) || qn) : qn;
    if (W_DEPL.test(qn)) {
      var forced = shortItem(qItem);
      if (forced) { var rf = answerFor(forced, qn, lang); rf.ok = true; return rf; }
    }
    var dayList = datesIn(qn);
    if (/(مين|انهي بئر|أي بئر|اي بئر|اكبر بئر|أكبر بئر|اقل بئر|أقل بئر|اكبر زياده|أكبر زيادة|اكتر بئر|which well|biggest well|largest well|quale pozzo|pozzo piu)/.test(qn)) return { ok: false, reason: 'superlative' };
    var picked = codePick(qItem, lang);
    if (picked) {
      if (picked.length === 1) {
        if (!hasValues(picked[0])) return { ok: true, say: esc(t(lang, 'noValue')), card: '', plain: t(lang, 'noValue'), intent: 'novalue' };
        var ra = answerFor(picked[0], qn, lang); ra.ok = true; return ra;
      }
      // اسم بئر كامل بالرقم (N/NW-n أو NNW-2 أو «ان ان دبليو 2») بياخد الأولوية على
      // قائمة المجموعة، وإلا كان أي سؤال فيه رقم بئر بيرجع «أنهي واحد؟».
      var pre = candidates(qItem, lang, 5);
      var preExact = pre.length && /\d/.test(qn) && pre[0].score >= 18 && (!pre[1] || pre[0].score >= pre[1].score * 1.4);
      if (preExact) {
        if (!hasValues(pre[0].item)) return { ok: true, say: esc(t(lang, 'noValue')), card: '', plain: t(lang, 'noValue'), intent: 'novalue' };
        var re = answerFor(pre[0].item, qn, lang);
        re.ok = true;
        return re;
      }
      var rows = picked.slice(0, 6).map(function (x) { return [x.name, fmtV(x.today, x.unit, lang) + (x.unit ? ' ' + x.unit : '')]; });
      return { ok: true, say: esc(t(lang, 'ambig')), card: card(rows2), plain: t(lang, 'ambig'), intent: 'clarify' };
    }
    var cands = candidates(qItem, lang, 5);
    if (!cands.length) {
      return { ok: false, reason: dayList.length ? 'other-day' : 'nomatch' };
    }
    var best = cands[0];
    var second = cands[1];
    if (best.score < 6) return { ok: false, reason: 'weak' };
    if (dayList.length) { var rd = answerForDates(best.item, dayList, qn, lang); rd.ok = true; return rd; }
    if (!hasValues(best.item)) return { ok: true, say: esc(t(lang, 'noValue')), card: '', plain: t(lang, 'noValue'), intent: 'novalue' };
    var sameVal = second && second.item.today === best.item.today && second.item.unit === best.item.unit;
    if (second && second.score >= best.score * 0.95 && second.item.name !== best.item.name && !sameVal) {
      var rows2 = cands.slice(0, 3).map(function (c) {
        return [c.item.name, fmtV(c.item.today, c.item.unit, lang) + (c.item.unit ? ' ' + c.item.unit : '')];
      });
      return { ok: true, say: esc(t(lang, 'ambig')), card: card(rows), plain: t(lang, 'ambig'), intent: 'clarify', options: cands.slice(0, 3).map(function (c) { return c.item.name; }) };
    }
    // ضغط/تدفق بيتسأل عنهم من تقرير نوروس (الشيت مفيهوش ضغوط آبار) أو من الدياجرام
    var wantsPres = /(ضغط|pressure|pressione|barg)/.test(qn);
    var wantsFlow = /(تدفق|flow|portata|mmscm)/.test(qn);
    if (wantsPres && best.item.name.indexOf('pressure') < 0) return { ok: false, reason: 'pressure-elsewhere' };
    if (wantsFlow && best.item.name.indexOf('flow') < 0) return { ok: false, reason: 'flow-elsewhere' };

    var a = answerFor(best.item, qn, lang);
    a.ok = true;
    return a;
  }

  /* اقتراحات لما مفيش بند واضح */
  function suggestions(q, lang) {
    var cands = candidates(q, lang, 5);
    if (!cands.length) return '';
    var rows = cands.map(function (c) {
      return [c.item.name, fmtV(c.item.today, c.item.unit, lang) + (c.item.unit ? ' ' + c.item.unit : '')];
    });
    return '<div class="cb-src">' + esc(t(lang, 'suggest')) + '</div>' + card(rows);
  }

  function notFound(q, lang) {
    lang = lang || 'ar';
    var qn = prepQuery(norm(q));
    // أي سؤال عن بئر أو كمية مش لاقي بند لازم يرد «مش لاقي بند بالاسم ده»، ومينفعش
    // يرجع لكارت عام. فبنعتبر السؤال عن بند لو فيه: كلمة من مجال الشيت، أو رقم،
    // أو حروف متهجّاة بالعربي (ان ان دبليو / بي اس دبليو ...)، أو اسم بئر لاتيني.
    var itemish = /(بير|ابار|فيلد|field|جاز|غاز|gas|well|pozzi|pozzo|بلطيم|baltim|نيدوكو|nidoco|ابو ماضي|abu madi|قرة|قره|سيلز|sales|فليرد|flared|فيول|fuel|رو جاس|raw gas|production|prod|عداد|meter|contatore|ضغط|pressure|pressione|تدفق|flow|portata|lpg|condensat|متكثفات|مسال|gpl|انتاج|كميه|كميات|متوسط|اجمالي|مجموع|قراءه|ارقام|دبليو|كيو|اتش|بي اس)/.test(qn) ||
      /[a-z]+\s*[\/\-]\s*\d/.test(qn) ||
      /\d/.test(qn);
    var sug = '';
    try { sug = suggestions(qn, lang); } catch (e) { sug = ''; }
    if (!sug) {
      try { sug = suggestions(qn.replace(/[0-9]+/g, ' ').replace(/\s+/g, ' ').trim(), lang); } catch (e2) { sug = ''; }
    }
    var say = t(lang, 'notFound');
    if (!sug) say = say + ' ' + t(lang, 'noItem');
    return { itemish: itemish, say: esc(say), card: sug, plain: say };
  }

  global.AMAsk = {
    load: function (cb) { var d = loadData(); if (d) { if (!IDX) buildIndex(d); cb(d); return; } fetchData(function (s) { if (s) buildIndex(s); cb(s); }); },
    setData: function (snap) { DATA = snap; IDX = buildIndex(snap); },
    index: function () { return ensureIndex(); },
    coverage: coverage,
    ask: ask,
    suggestions: suggestions,
    notFound: notFound,
    candidates: function (q, lang) { return candidates(q, lang, 8).map(function (c) { return { name: c.item.name, kind: c.item.kind, score: c.score, unit: c.item.unit }; }); },
    norm: norm
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
