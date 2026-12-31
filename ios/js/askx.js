/* توسيع الشات: اختصارات وأسماء بديلة + الشيرينكج + التذكيرات + أسئلة التابات.
   بيشتغل قبل محرك الشيت (AMAsk)، ولو مش سؤاله بيرجع null عشان المحرك يكمل. */
(function (global) {
  'use strict';
  function esc(s) { return global.NDFUtil ? global.NDFUtil.esc(s) : String(s == null ? '' : s); }
  function T(k, v) { return global.I18N ? global.I18N.t(k, v) : k; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function n0(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[؟?،,;؛:!«»"']/g, ' ')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  /* ---------- قاموس الاختصارات (قابل للتوسّع) ---------- */
  var ABBR = [
    [/\b(a\s*\/?\s*m)\b/g, 'abu madi'],
    [/\b(ابو\s*ماضي|أبو\s*ماضي)\b/g, 'abu madi'],
    [/\b(n\s*\/?\s*d|nile delta field|نيل دلتا)\b/g, 'nile delta'],
    [/\b(fqi|fq)\b/g, 'fqi'],
    [/\b(s\s*\/\s*c)\b/g, 's/c'],
    [/\bsc\b/g, 's/c'],
    [/\b(slug\s*catcher|slug)\b/g, 's/c'],
    [/(سلاك\s*كاتشر|سلاق\s*كاتشر|سلاج\s*كاتشر|سلَاق\s*كاتشر)/g, 's/c'],
    [/\b(m\s*\/\s*p)\b/g, 'm/p'],
    [/\b(l\s*\/\s*p)\b/g, 'l/p'],
    [/\b(d\s*\/\s*b)\b/g, 'd/b'],
    [/\b(f\s*\/\s*t)\b/g, 'f/t'],
    [/\b(e\s*\/\s*d|east\s*delta|شرق\s*الدلتا)\b/g, 'e/d'],
    [/\b(b\s*\/\s*sw)\b/g, 'bsw'],
    [/\b(e\s*&\s*n)\b/g, 'e&n'],
    [/\b(q\s*\/\s*r)\b/g, 'qr'],
    [/\b(b\s*\/\s*e)\b/g, 'b/e'],
    [/\b(b\s*\/\s*n)\b/g, 'b/n'],
    [/\b(whs|w\.h\.s)\b/g, 'whs'],
    [/\b(cond|condensate|متكثفات|كوندنسات)\b/g, 'cond'],
    [/\b(boepd)\b/g, 'boepd'],
    [/\b(boe)\b/g, 'boe'],
    [/\b(مليون قدم|mmscf)\b/g, 'mmscf'],
    [/\b(شيرينكج|شرينكج|shrinkage|shrink)\b/g, 'shrinkage'],
    [/(well\s*head\s*separator|wellhead\s*separator|دبليو\s*اتش\s*اس)/g, 'whs'],
    [/(إس\s*سي|اس\s*سي|إس\s*سى|اس\s*سى)/g, 's/c'],
    [/(إي\s*دي|اي\s*دي|ايست\s*ديلتا|شرق\s*دلتا)/g, 'e/d'],
    [/(إم\s*بي|ام\s*بي)/g, 'm/p'],
    [/(إل\s*بي|ال\s*بي)/g, 'l/p'],
    [/(الفيول|فيول|fuel\s*gas)/g, 'fuel'],
    [/(سيلز\s*جاز|سيلز\s*جاس|sales\s*gas)/g, 'sales gas'],
    [/(رو\s*جاز|رو\s*جاس|raw\s*gas)/g, 'raw gas'],
    [/(فليرد|فليرنج|flared|flaring)/g, 'flared'],
    [/(نيدوكو)/g, 'nidoco'],
    [/(بلطيم)/g, 'baltim'],
    [/(القارعة|القاره|القرة|القره)/g, 'elqara'],
    [/(الجمل|الچمل)/g, 'elgamil'],
    [/(شوفلي|شوف\s*لي|هاتلي|هات\s*لي|قولي|اعرض|وريني|show\s*me|give\s*me|tell\s*me|fammi\s*vedere)/g, ' '],
    [/(قراية|قراءه|قرائه|reading)/g, ' '],
    [/(finger\s*type)/g, 'f/t'],
    [/(double\s*barrel)/g, 'd/b'],
    [/(medium\s*pressure)/g, 'm/p'],
    [/(low\s*pressure)/g, 'l/p'],
    [/(east\s*delta)/g, 'e/d'],
    [/(condensate)/g, 'cond'],
    [/\b(تراكينج|tracking)\b/g, 'tracking'],
    [/\b(دياجرام|diagram|بلوك دياجرام)\b/g, 'diagram']
  ];
  function expand(s) {
    var out = ' ' + String(s).replace(/الـ/g, ' ').replace(/\u0640/g, ' ') + ' ';
    out = out.replace(/(^|\s)ال(?=\s|$)/g, ' ');
    out = out.replace(/(^|\s)(what|is|the|of|in|me|show|give|tell|please|reading|بتاع|بخصوص)(?=\s|$)/g, ' ');
    ABBR.forEach(function (a) { out = out.replace(a[0], ' ' + a[1] + ' '); });
    return out.replace(/\s+/g, ' ').trim();
  }

  /* ---------- الشيرينكج ---------- */
  var SCM_MM = 28316.8466;
  function snapData() {
    try { var s = JSON.parse(localStorage.getItem('am_snapshot_v1') || 'null'); return s && s.data ? s.data : null; } catch (e) { return null; }
  }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function blockVal(blocks, block, key, plant) {
    var b = blocks && blocks[block];
    if (!b) return null;
    var rows = b.rows || [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.key !== key) continue;
      if (plant && r.plant !== plant) continue;
      return { today: num(r.today), yesterday: num(r.yesterday) };
    }
    return null;
  }
  function shrinkOf(d) {
    var b = d && d.blocks;
    if (!b) return null;
    var raw = blockVal(b, 'rawGas', 'totalAbuMadi');
    var sAM = blockVal(b, 'salesGas', 'abuMadi');
    var sEL = blockVal(b, 'salesGas', 'elqara');
    var fLPG = blockVal(b, 'fuelGas', 'lpg');
    var fEL = blockVal(b, 'fuelGas', 'elqara');
    if (!raw || !sAM || !sEL || !fLPG || !fEL) return null;
    function one(i) {
      var r = raw[i], a = sAM[i], e = sEL[i], l = fLPG[i], f = fEL[i];
      if (r === null || a === null || e === null || l === null || f === null) return { diff: null, pct: null, raw: r };
      var diff = r - (a + e + l + f);
      return { diff: diff, pct: r > 0 ? (diff / r) * 100 : null, raw: r };
    }
    return { day: d.productionDay || null, today: one('today'), yesterday: one('yesterday') };
  }
  function fmtInt(n) {
    if (n === null || n === undefined) return '—';
    var s = String(Math.round(n)), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) { out = s.charAt(i) + out; if (++c % 3 === 0 && i > 0 && s.charAt(i - 1) !== '-') out = ',' + out; }
    return out;
  }
  function fmt1(n) { return n === null || n === undefined ? '—' : (Math.round(n * 10) / 10).toFixed(1); }
  function fmt2(n) { return n === null || n === undefined ? '—' : (Math.round(n * 100) / 100).toFixed(2); }

  function shrinkAnswer(lang) {
    var d = snapData();
    var sh = shrinkOf(d);
    if (!sh) return { say: esc(T('ask_no_data')), card: '', plain: T('ask_no_data') };
    var t0 = sh.today, y0 = sh.yesterday;
    var rows = [];
    var L = lang || 'ar';
    function lab(ar, en, it) { return L === 'en' ? en : (L === 'it' ? it : ar); }
    rows.push([lab('الفرق', 'Difference', 'Differenza'), fmt2(t0.diff / SCM_MM) + ' MMSCF · ' + fmtInt(t0.diff) + ' SCM']);
    rows.push([lab('النسبة', 'Percent', 'Percentuale'), fmt1(t0.pct) + '%']);
    if (y0 && y0.pct !== null && t0.pct !== null) {
      var dd = t0.pct - y0.pct;
      rows.push([lab('عن اليوم السابق', 'vs previous day', 'vs giorno prima'), (dd > 0 ? '▲ ' : dd < 0 ? '▼ ' : '• ') + fmt2(Math.abs(dd)) + ' ' + lab('نقطة مئوية', 'pp', 'pp')]);
    }
    rows.push([lab('الخام', 'Raw gas', 'Gas grezzo'), fmtInt(t0.raw) + ' SCM']);
    var say = lab('شيرينكج أبو ماضي · ' + (sh.day || '') + ': الفرق ' + fmt2(t0.diff / SCM_MM) + ' MMSCF والنسبة ' + fmt1(t0.pct) + '%.',
      'Abu Madi shrinkage · ' + (sh.day || '') + ': ' + fmt2(t0.diff / SCM_MM) + ' MMSCF, ' + fmt1(t0.pct) + '%.',
      'Shrinkage Abu Madi · ' + (sh.day || '') + ': ' + fmt2(t0.diff / SCM_MM) + ' MMSCF, ' + fmt1(t0.pct) + '%.');
    return { say: esc(say), card: card(rows), plain: say, intent: 'shrink' };
  }

  /* ---------- التذكيرات ---------- */
  function remindersAnswer(lang) {
    var list = [];
    try { list = global.RemindersUI ? global.RemindersUI.list() : []; } catch (e) { list = []; }
    if (!list.length) {
      var none = lang === 'en' ? 'No reminders yet.' : (lang === 'it' ? 'Nessun promemoria.' : 'مفيش تذكيرات لسه.');
      return { say: esc(none), card: '', plain: none, intent: 'reminders' };
    }
    var rows = list.slice().sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); }).map(function (r) {
      return [r.time + ' · ' + r.text, (r.sound ? '🔊' : '🔇') + ' ' + (r.repeat === 'once' ? (lang === 'en' ? 'once' : (lang === 'it' ? 'una volta' : 'مرة واحدة')) : (lang === 'en' ? 'daily' : (lang === 'it' ? 'ogni giorno' : 'كل يوم')))];
    });
    var say = lang === 'en' ? 'Your reminders (' + list.length + '):' : (lang === 'it' ? 'I tuoi promemoria (' + list.length + '):' : 'تذكيراتك (' + list.length + '):');
    return { say: esc(say), card: card(rows), plain: say, intent: 'reminders' };
  }

  /* ---------- أكبر/أصغر بئر ---------- */
  function superlativeAnswer(qn, lang, wantMin) {
    var idx = null;
    try { idx = global.AMAsk && global.AMAsk.index ? global.AMAsk.index() : null; } catch (e) { idx = null; }
    if (!idx || !idx.items) return null;
    var wells = idx.items.filter(function (i) { return i.kind === 'well' && typeof i.today === 'number'; });
    if (!wells.length) return null;
    wells.sort(function (a, b) { return wantMin ? a.today - b.today : b.today - a.today; });
    var w = wells[0], w2 = wells[1];
    var rows = [[w.name, fmtInt(w.today) + ' SCM']];
    if (w2) rows.push([w2.name, fmtInt(w2.today) + ' SCM']);
    var say = (lang === 'en' ? (wantMin ? 'Lowest well: ' : 'Highest well: ') : (lang === 'it' ? (wantMin ? 'Pozzo minimo: ' : 'Pozzo massimo: ') : (wantMin ? 'أقل بئر: ' : 'أكبر بئر: '))) + w.name + ' · ' + fmtInt(w.today) + ' SCM';
    return { say: esc(say), card: card(rows), plain: say, intent: 'superlative' };
  }

  /* أكواد عدادات التدفق زي ما محمود سمّاها */
  var FQI = {
    '2104': { block: 'salesGas', key: 'abuMadi', name: 'Abu Madi sales (FQI-2104)' },
    '4002': { block: 'salesGas', key: 'elqara', name: "Elqar'a sales (FQI-4002)" },
    '8163': { block: 'fuelGas', key: 'elqara', name: "Elqar'a fuel (FQI-8163)" },
    '3304': { block: 'fuelGas', key: 'lpg', name: 'LPG fuel (FQI-3304/06)' },
    '011': { block: 'rawGas', key: 'lpBaltimFT', name: 'L/P Baltim S/C F/T (FQI-011/021/031)' },
    '021': { block: 'rawGas', key: 'lpBaltimFT', name: 'L/P Baltim S/C F/T (FQI-011/021/031)' },
    '031': { block: 'rawGas', key: 'lpBaltimFT', name: 'L/P Baltim S/C F/T (FQI-011/021/031)' },
    '002': { block: 'rawGas', key: 'mpBaltimDB', name: 'M/P Baltim S/C D/B (FQI-002)' },
    '001': { block: 'rawGas', key: 'mpED18', name: 'M/P E/D S/C 18" Line (FQI-001/B)' },
    '007': { block: 'rawGas', key: 'mpED12', name: 'M/P E/D S/C 12" Line (FQI-007)' }
  };
  function fqiAnswer(qn, lang) {
    var m = qn.match(/fqi\s*[-–]?\s*(\d{3,4})(?:\s*\/\s*(\d{2,4}))?/);
    if (!m) return null;
    var code = m[1], ent = FQI[code];
    if (!ent) return null;
    var d = snapData();
    var v = blockVal(d && d.blocks, ent.block, ent.key);
    if (!v || v.today === null) return { say: esc(T('ask_no_data')), card: '', plain: T('ask_no_data') };
    var rows = [[T('ask_today'), fmtInt(v.today) + ' SCM']];
    if (v.yesterday !== null) rows.push([T('yesterday'), fmtInt(v.yesterday) + ' SCM']);
    if (v.yesterday !== null) rows.push([T('diff'), (v.today - v.yesterday > 0 ? '+' : '') + fmtInt(v.today - v.yesterday) + ' SCM']);
    var say = ent.name + ': ' + fmtInt(v.today) + ' SCM';
    return { say: esc(say), card: card(rows), plain: say, intent: 'fqi' };
  }

  /* الخط ٣٢ بوصة بيربط أبو ماضي بالجميل: A/M side و Elgamil side */
  function line32Answer(qn, lang) {
    if (!/(32|٣٢)/.test(qn)) return null;
    if (!/(abu madi|ابو ماضي|elgamil|الجمل|جميل|line|خط|side|جانب)/.test(qn)) return null;
    var d = snapData();
    var am = blockVal(d && d.blocks, 'rawGas', 'amSide32');
    var el = blockVal(d && d.blocks, 'rawGas', 'elgamilSide32');
    if (!am && !el) return null;
    var rows = [];
    if (am && am.today !== null) rows.push(['32" A/M side', fmtInt(am.today) + ' SCM']);
    if (el && el.today !== null) rows.push(['32" Elgamil side', fmtInt(el.today) + ' SCM']);
    var say = (lang === 'en' ? 'The 32" line links Abu Madi with Elgamil — A/M side ' + fmtInt(am && am.today) + ' SCM, Elgamil side ' + fmtInt(el && el.today) + ' SCM.'
      : (lang === 'it' ? 'La linea 32" collega Abu Madi ed Elgamil — lato A/M ' + fmtInt(am && am.today) + ' SCM, lato Elgamil ' + fmtInt(el && el.today) + ' SCM.'
        : 'خط ٣٢ بوصة بيربط أبو ماضي بالجميل — جانب أبو ماضي ' + fmtInt(am && am.today) + ' SCM، وجانب الجميل ' + fmtInt(el && el.today) + ' SCM.'));
    return { say: esc(say), card: card(rows), plain: say, intent: 'line32' };
  }

  function card(rows) {
    if (!rows || !rows.length) return '';
    return '<div class="cb-card">' + rows.map(function (r) {
      return '<div class="cb-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
    }).join('') + '</div>';
  }

  /* ---------- التابات: إيه اللي الشات بيرد عليه ---------- */
  function tabsAnswer(lang) {
    var ar = 'الشات بيرد من بيانات التطبيق نفسها، أوفلاين:\n' +
      '• الرئيسية: الإنتاج والسيلز والمتكثفات وLPG، الرو جاز، الفليرد والفيول، الآبار أونشور وأوفشور.\n' +
      '• الآبار: أي بئر بالاسم الكامل أو المختصر أو الكود.\n' +
      '• الدياجرام: الضغط والتدفق عند أي نقطة في شبكة الغاز.\n' +
      '• الشيرينكج: الفرق والنسبة واتجاههم.\n' +
      '• الأيام: أي يوم أو فرق بين يومين، والمتوسط والأعلى والأقل.\n' +
      '• التذكيرات: عدّها ومواعيدها، وكمان تعمل تذكير جديد من الشات.';
    var en = 'The chat answers from the app data itself, offline:\n• Home: production, sales, condensate, LPG, raw gas, flared and fuel, onshore/offshore wells.\n• Wells: any well by full name, short form or code.\n• Diagram: pressure and flow at any node.\n• Shrinkage: difference, percent and direction.\n• Days: any day, day-to-day difference, average, max and min.\n• Reminders: list them, or create one from the chat.';
    var it = 'La chat risponde dai dati dell app, offline:\n• Home: produzione, vendite, condensato, LPG, gas grezzo, flared e fuel, pozzi onshore/offshore.\n• Pozzi: qualsiasi pozzo per nome, forma breve o codice.\n• Diagramma: pressione e portata ai nodi.\n• Shrinkage: differenza, percentuale e direzione.\n• Giorni: qualsiasi giorno, differenze, media, max e min.\n• Promemoria: elenco, o creane uno dalla chat.';
    var txt = lang === 'en' ? en : (lang === 'it' ? it : ar);
    return { say: esc(txt), card: '', plain: txt, intent: 'help' };
  }

  /* ---------- معاني الاختصارات ---------- */
  var DEFS = [
    { re: /^(am|abu madi)$/,
      ar: 'AM = أبو ماضي (Abu Madi) — حقل ومصنع أبو ماضي، وفيه آبار L/P وM/P والـWHS، وخط ٣٢ بوصة بيربطه بالجميل.',
      en: 'AM = Abu Madi — the Abu Madi field and plant, with L/P and M/P wells and the WHS; the 32" line links it to Elgamil.',
      it: 'AM = Abu Madi — campo e impianto di Abu Madi, con pozzi L/P e M/P e il WHS; la linea 32" lo collega a Elgamil.' },
    { re: /^(nd|nile delta|n d|field)$/,
      ar: 'ND = Nile Delta Field — الحقل كله: أبو ماضي + نيدوكو + بلطيم إيست ونورث + بلطيم ساوث ويست + Q/R.',
      en: 'ND = Nile Delta Field — the whole field: Abu Madi, Nidoco, Baltim East & North, Baltim South West and Q/R.',
      it: 'ND = Nile Delta Field — tutto il campo: Abu Madi, Nidoco, Baltim East & North, Baltim South West e Q/R.' },
    { re: /^(s\/c|sc)$/,
      ar: 'SC = Slug Catcher — فصل السوائل من الغاز. عندنا بلطيم S/C (double-barrel و finger-type) وEast Delta S/C وTemsah S/C وبلطيم M/P وE/D.',
      en: 'SC = Slug Catcher — liquid separation from gas: Baltim S/C (double-barrel and finger-type), East Delta S/C, Temsah S/C, plus Baltim M/P and E/D.',
      it: 'SC = Slug Catcher — separazione dei liquidi dal gas: Baltim S/C (double-barrel e finger-type), East Delta S/C, Temsah S/C, piu Baltim M/P e E/D.' },
    { re: /^(fqi|fq)$/,
      ar: 'FQI = أكواد عدادات التدفق: 2104 سيلز أبو ماضي · 4002 سيلز القارعة · 8163 فيول القارعة · 3304/06 فيول LPG · 011/021/031 L/P Baltim S/C F/T · 002 M/P Baltim S/C D/B · 001/B M/P E/D S/C 18" · 007 12" · 055 WHS.',
      en: 'FQI = flow-meter codes: 2104 Abu Madi sales · 4002 Elqar\'a sales · 8163 Elqar\'a fuel · 3304/06 LPG fuel · 011/021/031 L/P Baltim S/C F/T · 002 M/P Baltim S/C D/B · 001/B M/P E/D 18" · 007 12" · 055 WHS.',
      it: 'FQI = codici dei contatori di portata: 2104 vendite Abu Madi · 4002 vendite Elqar\'a · 8163 fuel Elqar\'a · 3304/06 fuel LPG · 011/021/031 L/P Baltim S/C F/T · 002 M/P Baltim S/C D/B · 001/B M/P E/D 18" · 007 12" · 055 WHS.' },
    { re: /^(l\/p|lp)$/, ar: 'L/P = Low Pressure (ضغط منخفض).', en: 'L/P = Low Pressure.', it: 'L/P = bassa pressione.' },
    { re: /^(m\/p|mp)$/, ar: 'M/P = Medium Pressure (ضغط متوسط).', en: 'M/P = Medium Pressure.', it: 'M/P = media pressione.' },
    { re: /^(d\/b|db)$/, ar: 'D/B = Double Barrel — السلاق كاتشر المزدوج.', en: 'D/B = Double Barrel — a slug catcher type.', it: 'D/B = Double Barrel — un tipo di slug catcher.' },
    { re: /^(f\/t|ft)$/, ar: 'F/T = Finger Type — نوع من السلاق كاتشر (finger-type).', en: 'F/T = Finger Type — a slug catcher type.', it: 'F/T = Finger Type — un tipo di slug catcher.' },
    { re: /^(e\/d|ed)$/, ar: 'E/D = East Delta (شرق الدلتا).', en: 'E/D = East Delta.', it: 'E/D = East Delta.' },
    { re: /^(cond|condensate)$/, ar: 'Cond. = Condensate (المتكثفات) — بالبرميل.', en: 'Cond. = Condensate, in barrels.', it: 'Cond. = Condensato, in barili.' },
    { re: /^(whs)$/, ar: 'WHS = Well Head Separator — عداد FQI-055 على مانيفولد أبو ماضي.', en: 'WHS = Well Head Separator — FQI-055 on the Abu Madi manifold.', it: 'WHS = Well Head Separator — FQI-055 sul manifold di Abu Madi.' },
    { re: /^(boe|boepd)$/, ar: 'BOE = Barrel of Oil Equivalent، وBOEPD = برميل مكافئ يومي (بتحويل الغاز والمتكثفات والـLPG لوحدة واحدة).', en: 'BOE = Barrel of Oil Equivalent; BOEPD = barrels of oil equivalent per day.', it: 'BOE = barile equivalente di petrolio; BOEPD = barili equivalenti al giorno.' },
    { re: /^(bsw|b\/sw)$/, ar: 'B/SW = Baltim South West (بلطيم ساوث ويست).', en: 'B/SW = Baltim South West.', it: 'B/SW = Baltim South West.' },
    { re: /^(e&n|ben|b\/e\/n)$/, ar: 'E&N = Baltim East & North (بلطيم إيست ونورث).', en: 'E&N = Baltim East & North.', it: 'E&N = Baltim East & North.' },
    { re: /^(q\/r|qr)$/, ar: 'Q/R = آبار القرة (Elqar\'a).', en: 'Q/R = Elqar\'a wells.', it: 'Q/R = pozzi Elqar\'a.' }
  ];
  function defAnswer(qn, lang) {
    var isDef = /(يعني ايه|يعني إيه|معني|معنى|بتعني ايه|بتعني إيه|ايه معناه|what is|what does|meaning|stands for|cosa significa|cosa vuol dire)/.test(qn);
    var t = ' ' + qn + ' ';
    ['ايه', 'إيه', 'يعني', 'معني', 'معنى', 'بتعني', 'هو', 'what', 'is', 'does', 'do', 'mean', 'meaning', 'means',
     'stands', 'for', 'cosa', 'significa', 'vuol', 'dire', 'che'].forEach(function (w) {
      t = t.replace(new RegExp('(^|\\s)' + w + '(?=\\s|$)', 'g'), ' ');
    });
    t = t.replace(/\s+/g, ' ').trim();
    var hit = null;
    DEFS.forEach(function (d) { if (!hit && d.re.test(t)) hit = d; });
    if (!hit) return null;
    if (!isDef && t !== qn.trim()) return null;
    var txt = lang === 'en' ? hit.en : (lang === 'it' ? (hit.it || hit.en) : hit.ar);
    return { say: esc(txt), card: '', plain: txt, intent: 'def' };
  }

  /* ---------- S/C في E/D ---------- */
  function eastDeltaScAnswer(qn, lang) {
    if (!/(s\/c|slug catcher)/.test(qn)) return null;
    if (!/(e\/d|east delta)/.test(qn)) return null;
    var d = snapData();
    var nodes = (d && d.blockDiagram && d.blockDiagram.nodes) || [];
    var n = null;
    nodes.forEach(function (x) { if (!n && /East Delta S\/C/i.test(x.label || '')) n = x; });
    if (!n) return null;
    var wantP = /pressure|ضغط|pressione/.test(qn);
    var v = wantP ? n.pressure : n.flow;
    var u = wantP ? (n.pressureUnit || 'barg') : (n.flowUnit || 'MMSCM');
    var say = (lang === 'en' ? 'East Delta S/C ' + (wantP ? 'pressure' : 'flow') + ': '
      : (lang === 'it' ? 'East Delta S/C ' + (wantP ? 'pressione' : 'portata') + ': '
        : 'East Delta S/C ' + (wantP ? 'الضغط' : 'التدفق') + ': ')) + fmt2(v) + ' ' + u;
    return { say: esc(say), card: '', plain: say, intent: 'edsc' };
  }

  /* ---------- العبارة المركبة: M/P E/D S/C 18" Line / 12" ---------- */
  function mpEdAnswer(qn, lang) {
    if (!/(m\/p|m p)/.test(qn)) return null;
    if (!/(e\/d|east delta)/.test(qn)) return null;
    if (!/(s\/c|slug catcher)/.test(qn)) return null;
    var key = /12/.test(qn) ? 'mpED12' : 'mpED18';
    var d = snapData();
    var v = blockVal(d && d.blocks, 'rawGas', key);
    if (!v || v.today === null) return null;
    var label = key === 'mpED12' ? 'M/P E/D S/C, 12" Line (FQI-007)' : 'M/P E/D S/C, 18" Line (FQI-001/B)';
    var rows = [[T('ask_today'), fmtInt(v.today) + ' SCM']];
    if (v.yesterday !== null) {
      rows.push([T('yesterday'), fmtInt(v.yesterday) + ' SCM']);
      rows.push([T('diff'), (v.today - v.yesterday > 0 ? '+' : '') + fmtInt(v.today - v.yesterday) + ' SCM']);
    }
    var say = label + ': ' + fmtInt(v.today) + ' SCM';
    return { say: esc(say), card: card(rows), plain: say, intent: 'mped' };
  }

  /* ---------- السلاق كاتشر: عرض النقاط لما السؤال عام ---------- */
  function scAnswer(qn, lang) {
    if (!/s\/c|slug catcher/.test(qn)) return null;
    if (/baltim|بلطيم|east delta|east|temsah|تمساح|الجمل|elgamil|القره|القرة|elqar|m\/p|e\/d|d\/b|f\/t/.test(qn)) return null;
    var d = snapData();
    var nodes = (d && d.blockDiagram && d.blockDiagram.nodes) || [];
    var sc = nodes.filter(function (n) { return /S\/C/i.test(n.label || ''); });
    if (!sc.length) return null;
    var wantP = /pressure|ضغط|pressione/.test(qn);
    var rows = sc.map(function (n) {
      var v = wantP ? n.pressure : n.flow;
      var u = wantP ? (n.pressureUnit || 'barg') : (n.flowUnit || 'MMSCM');
      return [n.label, (v == null ? '—' : fmt2(v)) + ' ' + u];
    });
    var say = (lang === 'en' ? 'Slug catchers today (the 4 nodes on the diagram). Which one do you want in detail?'
      : (lang === 'it' ? 'Slug catcher oggi (i 4 nodi del diagramma). Quale vuoi nel dettaglio?'
        : 'السلاق كاتشر النهاردة (النقاط اللي في الدياجرام). تحب تفاصيل أنهي واحد؟'));
    return { say: esc(say), card: card(rows), plain: say, intent: 'sc' };
  }

  /* ---------- عدد الآبار ---------- */
  function wellsCountAnswer(qn, lang) {
    if (!/(كام بئر|كم بئر|كام بير|عدد الابيار|عدد الابار|كام عدد|how many wells|number of wells|total wells|quanti pozzi)/.test(qn)) return null;
    var d = snapData();
    var w = d && d.wells;
    if (!w) return null;
    var groups = (w.groups || []).map(function (g) { return { n: String(g.name || g.group || g.n || ''), c: (g.wells || []).length || g.count || 0 }; });
    var want = null;
    if (/nidoco|نيدوكو|n\/d|n d/.test(qn)) want = /نيدوكو|nidoco/;
    else if (/south west|ساوث|b\/sw|bsw/.test(qn)) want = /ساوث|south/;
    else if (/east|north|ايست|إيست|e&n/.test(qn)) want = /ايست|إيست|east/;
    else if (/abu madi|ابو ماضي/.test(qn)) want = /ابو ماضي|abu madi/;
    else if (/q\/r|qr|القره|القرة/.test(qn)) want = /q\/r|القرة|القره/;
    var rows = [];
    var total = 0;
    if (want) {
      groups.forEach(function (g) { if (want.test(g.n)) { total += g.c; rows.push([g.n, String(g.c)]); } });
      if (!rows.length) return null;
    } else {
      total = w.count || groups.reduce(function (a, g) { return a + g.c; }, 0);
      groups.forEach(function (g) { if (g.c) rows.push([g.n, String(g.c)]); });
      rows.push([T('ask_total_wells'), String(total)]);
    }
    var say = (lang === 'en' ? 'Wells: ' : (lang === 'it' ? 'Pozzi: ' : 'عدد الآبار: ')) + fmtInt(total);
    if (want && rows.length === 1) say = rows[0][0] + ': ' + fmtInt(total) + (lang === 'en' ? ' wells' : ' بئر');
    var single = want && rows.length === 1;
    return { say: esc(say), card: single ? '' : (rows.length ? card(rows) : ''), plain: say, intent: 'wells' };
  }

  function handle(q, lang) {
    var raw = String(q || '');
    var qn = n0(raw);
    if (!qn) return null;
    /* الرد بلغة الجملة نفسها: عربي لو فيها حروف عربية، وإلا الإنجليزي/الإيطالي حسب لغة التطبيق */
    if (/[\u0600-\u06FF]/.test(raw)) lang = 'ar';
    else if (lang !== 'it') lang = 'en';

    /* معنى اختصار + عدد الآبار */
    var df = defAnswer(qn, lang);
    if (df) return df;
    var wc = wellsCountAnswer(qn, lang);
    if (wc) return wc;

    /* إيه اللي بتعرفه */
    if (/(ايه اللي بتعرفه|بتعرف تجاوب علي ايه|المتاح|ايه المتاح|what can you (answer|do)|cosa sai fare|che cosa puoi)/.test(qn)) return tabsAnswer(lang);

    /* التذكيرات */
    if (/(تذكيرات|التذكيرات|مواعيدي|reminders|promemoria)/.test(qn) && !/(اعمل|ضيف|add|crea|ricordami)/.test(qn)) return remindersAnswer(lang);

    /* أكواد عدادات FQI والخط 32 بوصة */
    var fq = fqiAnswer(n0(expand(qn)), lang);
    if (fq) return fq;
    var mp = mpEdAnswer(n0(expand(qn)), lang);
    if (mp) return mp;
    var edsc = eastDeltaScAnswer(n0(expand(qn)), lang);
    if (edsc) return edsc;
    var l32 = line32Answer(n0(expand(qn)), lang);
    if (l32) return l32;
    var sca = scAnswer(n0(expand(qn)), lang);
    if (sca) return sca;

    /* الشيرينكج */
    if (/shrinkage|شيرينكج|شرينكج/.test(n0(expand(qn)))) return shrinkAnswer(lang);

    /* أكبر/أصغر بئر */
    if (/(اكبر بئر|أكبر بئر|اكتر بئر|اعلي بئر|highest well|biggest well|largest well|pozzo massimo|pozzo piu alto)/.test(qn)) return superlativeAnswer(qn, lang, false);
    if (/(اقل بئر|أقل بئر|ادني بئر|lowest well|smallest well|pozzo minimo|pozzo piu basso)/.test(qn)) return superlativeAnswer(qn, lang, true);

    /* Nile Delta Field = إجمالي الحقل */
    if (/^(nile delta|nd|نيل دلتا|فيلد|field)$/.test(n0(expand(qn)).replace(/\s+/g, ' '))) {
      var idx = null;
      try { idx = global.AMAsk && global.AMAsk.index ? global.AMAsk.index() : null; } catch (e) { idx = null; }
      if (idx && idx.items) {
        var tw = null;
        idx.items.forEach(function (i) { if (i.series === 'gt:totalWells') tw = i; });
        if (tw) {
          var rows = [[T('ask_total_wells'), fmtInt(tw.today) + ' SCM']];
          if (tw.yesterday != null) rows.push([T('yesterday'), fmtInt(tw.yesterday) + ' SCM']);
          var say = (lang === 'en' ? 'Nile Delta Field · all wells: ' : (lang === 'it' ? 'Nile Delta Field · tutti i pozzi: ' : 'حقل نيل دلتا · مجموع الآبار: ')) + fmtInt(tw.today) + ' SCM';
          return { say: esc(say), card: card(rows), plain: say, intent: 'field' };
        }
      }
    }
    return null;
  }

  global.AskX = { handle: handle, expand: expand, shrinkOf: shrinkOf, shrinkAnswer: shrinkAnswer, remindersAnswer: remindersAnswer };
})(window);
