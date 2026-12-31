/* لغات واجهة التطبيق: عربي / إنجليزي / إيطالي + الثيمات */
(function (global) {
  'use strict';

  var MONTHS = {
    ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
  };
  var MONTHS_SHORT = {
    ar: null,
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    it: ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
  };
  var WDAYS = {
    ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    it: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
  };

  var D = {
    /* عام */
    app_title: ['NDF production app.', 'NDF production app.', 'NDF production app.'],
    app_by: ['By Eng. : Mahmoud Ali', 'By Eng. : Mahmoud Ali', 'By Eng. : Mahmoud Ali'],
    no_data: ['مفيش بيانات للعرض دلوقتي.', 'Nothing to show yet.', 'Niente da mostrare per ora.'],
    tab_home: ['الرئيسية', 'Home', 'Home'],
    tab_chat: ['اسأل', 'Ask', 'Chiedi'],
    tab_days: ['الأيام', 'Days', 'Giorni'],
    tab_more: ['المزيد', 'More', 'Altro'],
    tab_reminders: ['تذكيرات', 'Reminders', 'Promemoria'],
    rem_add: ['تذكير جديد', 'New reminder', 'Nuovo promemoria'],
    rem_note: ['النوت', 'Note', 'Nota'],
    rem_note_ph: ['اكتب النوت اللي عايز تسمعه في الميعاد', 'Write the note you want to hear at that time', 'Scrivi la nota da ascoltare a quell ora'],
    rem_time: ['الوقت', 'Time', 'Ora'],
    rem_with_sound: ['بصوت (يقرا النوت)', 'With sound (reads the note)', 'Con audio (legge la nota)'],
    rem_save: ['إضافة التذكير', 'Add reminder', 'Aggiungi promemoria'],
    rem_list: ['التذكيرات', 'Reminders', 'Promemoria'],
    rem_empty: ['مفيش تذكيرات لسه. اكتب نوت واختار وقت واضغط إضافة.', 'No reminders yet. Write a note, pick a time, and tap add.', 'Nessun promemoria. Scrivi una nota, scegli un ora e premi aggiungi.'],
    rem_sound_on: ['بصوت', 'Sound on', 'Audio attivo'],
    rem_sound_off: ['من غير صوت', 'Silent', 'Senza audio'],
    rem_daily: ['كل يوم', 'Every day', 'Ogni giorno'],
    rem_once: ['مرة واحدة', 'Once', 'Una volta'],
    ask_total_wells: ['مجموع الآبار', 'All wells', 'Tutti i pozzi'],
    ask_today: ['اليوم', 'Today', 'Oggi'],
    ask_no_data: ['مفيش بيانات شيت محمّلة لسه — افتح تاب التراكنج مرة أو حدّث البيانات.', 'No sheet data loaded yet. Open the tracking tab once or refresh.', 'Nessun dato caricato. Apri la scheda tracking o aggiorna.'],
    rem_sound_toggle: ['صوت / بدون صوت', 'Sound on / off', 'Audio on / off'],
    rem_test: ['جرّبه دلوقتي', 'Test now', 'Prova ora'],
    rem_delete: ['حذف', 'Delete', 'Elimina'],
    rem_ok: ['تم', 'Done', 'Fatto'],
    rem_native_ok: ['الألارم شغال من أندرويد: بيضرب حتى والتطبيق مقفول، والنوت بيتقرا بصوت لو الصوت مفتوح.', 'Alarms run from Android: they fire even when the app is closed, and the note is read aloud when sound is on.', 'Le sveglie girano su Android: suonano anche ad app chiusa e la nota viene letta se l audio e attivo.'],
    rem_web_only: ['في المتصفح التذكير بيضرب والتطبيق مفتوح بس — على الموبايل حمّل نسخة الأندرويد عشان يشتغل والتطبيق مقفول.', 'In the browser a reminder only fires while the page is open. On the phone install the Android build so it works when the app is closed.', 'Nel browser il promemoria suona solo con la pagina aperta. Sul telefono installa la versione Android.'],
    rem_need_notif: ['صلاحية الإشعارات مش مفتوحة — من غيرها الألارم مش هيظهر.', 'Notification permission is off. Without it the alarm will not show.', 'Il permesso notifiche e spento.'],
    rem_need_exact: ['لازم تسمح بالألارم الدقيق عشان يضرب في الميعاد بالظبط.', 'Allow exact alarms so it fires on time.', 'Consenti le sveglie esatte.'],
    rem_allow: ['اسمح بالإشعارات والألارم', 'Allow notifications and alarms', 'Consenti notifiche e sveglie'],
    rem_need_note: ['اكتب النوت الأول.', 'Write the note first.', 'Scrivi prima la nota.'],
    rem_need_time: ['اختار الوقت.', 'Pick a time.', 'Scegli un ora.'],
    shrink_title: ['شيرينكج أبو ماضي', 'Abu Madi shrinkage', 'Shrinkage Abu Madi'],
    shrink_pct: ['النسبة', 'Percent', 'Percentuale'],
    shrink_pct_short: ['من الغاز الخام', 'of raw gas', 'del gas grezzo'],
    shrink_diff: ['الفرق', 'Difference', 'Differenza'],
    shrink_raw: ['الغاز الخام (أبو ماضي)', 'Raw gas (Abu Madi)', 'Gas grezzo (Abu Madi)'],
    shrink_sales: ['سيلز أبو ماضي', 'Abu Madi sales', 'Vendite Abu Madi'],
    shrink_sales_am: ['سيلز أبو ماضي', 'Abu Madi sales', 'Vendite Abu Madi'],
    shrink_sales_el: ['سيلز القارعة', 'Elqar\'a sales', 'Vendite Elqar a'],
    shrink_fuel_lpg: ['فيول LPG', 'LPG fuel', 'Fuel LPG'],
    shrink_fuel_el: ['فيول القارعة', 'Elqar\'a fuel', 'Fuel Elqar a'],
    shrink_fuel: ['الفيول', 'Fuel', 'Fuel'],
    shrink_pp: ['نقطة مئوية', 'pp', 'pp'],
    trend_vs_prev: ['عن اليوم اللي قبله', 'vs previous day', 'vs giorno prima'],
    shrink_vs_prev: ['عن اليوم السابق', 'vs previous day', 'rispetto al giorno prima'],
    shrink_formula: ['الفرق = الخام − (سيلز أبو ماضي + سيلز القارعة + فيول LPG + فيول القارعة)', 'Diff = raw − (A/M sales + Elqar a sales + LPG fuel + Elqar a fuel)', 'Diff = grezzo − (vendite A/M + vendite Elqar a + fuel LPG + fuel Elqar a)'],
    shrink_unit_note: ['القيم بالـSCM، والعرض بالمليون قدم مكعب (١ MMSCF = ٢٨,٣١٦٫٨ SCM).', 'Values in SCM, shown in million cubic feet (1 MMSCF = 28,316.8 SCM).', 'Valori in SCM, mostrati in milioni di piedi cubi (1 MMSCF = 28.316,8 SCM).'],
    shrink_trend_pct: ['ترند النسبة %', 'Percent trend', 'Trend percentuale'],
    shrink_trend_diff: ['ترند الفرق MMSCF', 'Difference trend MMSCF', 'Trend differenza MMSCF'],
    shrink_tap_hint: ['دوس أو اسحب على الرسم تشوف تاريخ النقطة وقيمتها والفرق عن اليوم اللي قبله.', 'Tap or drag on the chart to read a point: date, value and the change on the previous day.', 'Tocca o trascina sul grafico: data, valore e variazione sul giorno prima.'],
    shrink_trend_hint: ['اضغط على أي نقطة تقرأ تاريخها وقيمتها. الزوم بالزرار تحت الرسم.', 'Tap any point to read its date and value. Zoom with the buttons under the chart.', 'Tocca un punto per data e valore. Zoom con i pulsanti sotto il grafico.'],
    shrink_all: ['كل الأيام', 'All days', 'Tutti i giorni'],
    tracking_title: ['A/M Tracking', 'A/M Tracking', 'A/M Tracking'],
    tracking_desc: ['صفحات الإنتاج والسيلز وآبار أبو ماضي وبلطيم ومجموع الآبار والفليرد والفيول والبلوك دياجرام، من شيت تراكينج أبو ماضي اليومي.', 'Production, sales, Abu Madi and Baltim wells, all wells, flared and fuel, and the block diagram, from the daily Abu Madi tracking sheet.', 'Produzione, vendite, pozzi Abu Madi e Baltim, tutti i pozzi, flared e fuel, e block diagram, dal foglio di tracking giornaliero Abu Madi.'],
    tracking_open: ['افتح A/M Tracking', 'Open A/M Tracking', 'Apri A/M Tracking'],
    tracking_feed: ['رابط تحديث بيانات التراكينج', 'Tracking data feed URL', 'URL dati di tracking'],
    tracking_feed_hint: ['التطبيق بيقرا الأرقام الجديدة من الرابط ده أول ما يفتح، ولو مفيش نت بيفضل شغال بآخر نسخة محفوظة.', 'The app reads new numbers from this URL on open and keeps working offline with the last saved copy.', 'L app legge i nuovi numeri da questo URL all apertura e funziona offline con l ultima copia salvata.'],
    blk_nidoco: ['Nidoco Wells', 'Nidoco Wells', 'Nidoco Wells'],
    blk_nidoco_sub: ['قراءات الآبار اليومية', 'Daily well readings', 'Letture giornaliere pozzi'],
    blk_bsw: ['Baltim South West', 'Baltim South West', 'Baltim South West'],
    grp_wells_n: ['{n} بئر', '{n} wells', '{n} pozzi'],
    grp_wells_title: ['آبار المجموعة', 'Wells in this group', 'Pozzi del gruppo'],
    grp_prev: ['اليوم السابق', 'Previous day', 'Giorno precedente'],
    grp_from_noros: ['أرقام اليوم من آخر تحديث', 'Today numbers from the latest update', 'I numeri di oggi dall ultimo aggiornamento'],
    grp_sub: ['', '', ''],
    grp_trend: ['ترند المجموعة', 'Group trend', 'Trend del gruppo'],
    grp_open: ['افتح المجموعة', 'Open group', 'Apri gruppo'],
    movers_note: ['كل بئر مقارن باليوم اللي قبله', 'Each well vs its own previous day', 'Ogni pozzo rispetto al suo giorno precedente'],
    grp_from_track: ['', '', ''],
    grp_total: ['إجمالي المجموعة', 'Group total', 'Totale gruppo'],
    blk_bsw_sub: ['آبار بلطيم ساوث ويست', 'Baltim South West wells', 'Pozzi Baltim South West'],
    blk_prod: ['الإنتاج والسيلز', 'Production & Sales', 'Produzione e vendite'],
    blk_prod_sub: ['غاز ومتكثفات والغاز المسال', 'Gas, condensate, LPG', 'Gas, condensato, LPG'],
    blk_raw: ['الرو جاس', 'Raw Gas (Single Phase)', 'Raw gas'],
    blk_raw_sub: ['خطوط وعدادات FQI', 'FQI lines and meters', 'Linee e contatori FQI'],
    blk_wells: ['آبار أبو ماضي وبلطيم', 'Onshore & Offshore Wells', 'Pozzi Abu Madi e Baltim'],
    blk_wells_sub: ['كميات الآبار والإجمالي', 'Well volumes and the total', 'Volumi dei pozzi e totale'],
    blk_flared: ['فليرد وفيول', 'Flared & Fuel', 'Flared e fuel'],
    blk_flared_sub: ['غاز محروق ووقود', 'Flared and fuel gas', 'Gas bruciato e combustibile'],
    blk_diag: ['بلوك دياجرام', 'Block Diagram', 'Block diagram'],
    blk_diag_sub: ['الضغوط والتدفقات', 'Pressures and flows', 'Pressioni e portate'],
    blk_trend: ['الترند', 'Trends', 'Trend'],
    blk_trend_sub: ['متوسط وفرق أي مدى', 'Average and change over a range', 'Media e variazione su un intervallo'],
    back: ['رجوع', 'Back', 'Indietro'],
    import_report: ['استيراد تقرير', 'Import report', 'Importa report'],
    last_report: ['آخر تقرير', 'Latest report', 'Ultimo report'],
    unit_well: ['بئر', 'well', 'pozzo'],
    unit_wells: ['بئر', 'wells', 'pozzi'],
    unit_reading: ['قراءة', 'reading', 'lettura'],
    unit_readings: ['قراءة', 'readings', 'letture'],
    unit_day: ['يوم', 'day', 'giorno'],
    unit_days: ['يوم', 'days', 'giorni'],
    no_change: ['بدون تغيير', 'no change', 'nessuna variazione'],

    /* الرئيسية */
    sub_report: ['الإنتاج', 'Production', 'Produzione'],
    hero_label: ['إجمالي كمية آبار نيدوكو', 'Total Nidoco production', 'Produzione totale Nidoco'],
    total_well: ['الإجمالي', 'Total', 'Totale'],
    hero_trend: ['تريند الإجمالي', 'Total trend', 'Andamento totale'],
    yesterday: ['امبارح', 'yesterday', 'ieri'],
    yesterday_same: ['امبارح · نفس الآبار', 'yesterday · same wells', 'ieri · stessi pozzi'],
    wells_counted: ['الآبار المحسوبة', 'Wells counted', 'Pozzi conteggiati'],
    no_change_yest: ['مفيش تغيير عن امبارح', 'No change vs yesterday', 'Nessuna variazione rispetto a ieri'],
    no_common: ['مفيش آبار مشتركة بين اليومين', 'No wells shared by both days', 'Nessun pozzo in comune tra i due giorni'],
    save_failed: ['مش قادر أحفظ على الجهاز — المساحة مليانة. التحديث اتعرض بس مش محفوظ.', 'Could not save on this device (storage full). The update is on screen but not saved.', 'Impossibile salvare sul dispositivo (spazio pieno).'],
    up_pct: ['زيادة {p}% عن امبارح', 'up {p}% vs yesterday', 'su del {p}% rispetto a ieri'],
    down_pct: ['نقص {p}% عن امبارح', 'down {p}% vs yesterday', 'giù del {p}% rispetto a ieri'],
    biggest_move: ['أكبر تحرّك في الكمية', 'Biggest production moves', 'Variazioni principali'],
    up: ['زيادة', 'Up', 'In aumento'],
    down: ['نقص', 'Down', 'In calo'],
    wells_header: ['الآبار ({n}) — اضغط على أي بئر للتفاصيل', 'Wells ({n}) — tap a well for details', 'Pozzi ({n}) — tocca un pozzo per i dettagli'],
    stale: ['آخر يوم في التطبيق {d} — استورد تقرير النهارده عشان الأرقام تبقى محدّثة.',
      'Last day in the app is {d} — import today\u2019s report to keep the numbers current.',
      'L\u2019ultimo giorno nell\u2019app è {d} — importa il report di oggi per avere numeri aggiornati.'],
    not_latest: ['بتشوف يوم {d} (مش آخر يوم).', 'You are viewing {d} (not the latest day).', 'Stai vedendo {d} (non l\u2019ultimo giorno).'],
    gap_note: ['مفيش تقرير لـ {n} يوم بين {a} و {b} — المقارنة مع آخر يوم متاح.',
      'No report for {n} day(s) between {a} and {b} — comparing with the last available day.',
      'Nessun report per {n} giorno/i tra {a} e {b} — confronto con l\u2019ultimo giorno disponibile.'],
    missing_list: ['آبار ناقصة قراءة النهارده (مش داخلة في المجموع): ', 'Wells missing today\u2019s reading (excluded from the total): ', 'Pozzi senza lettura di oggi (esclusi dal totale): '],
    cmp_note: ['المقارنة اتحسبت على {n} بئر موجودين في اليومين: {a} مقابل {b} ({d}).',
      'Comparison uses the {n} wells present on both days: {a} vs {b} ({d}).',
      'Confronto sui {n} pozzi presenti in entrambi i giorni: {a} contro {b} ({d}).'],
    foot_qty: ['الكمية = آخر قراءة Q (SCMD) في اليوم', 'Quantity = last Q reading (SCMD) of the day', 'Quantità = ultima lettura Q (SCMD) del giorno'],
    foot_total: ['الإجمالي = مجموع الآبار', 'Total = sum of wells', 'Totale = somma dei pozzi'],
    import_first: ['استورد ملف الأيام الأول', 'Import the days file first', 'Importa prima il file dei giorni'],

    /* صفوف الآبار */
    no_source_qty: ['مفيش قراءة كمية', 'No quantity reading', 'Nessuna lettura di quantità'],
    missing_today: ['قراءة الكمية ناقصة النهارده', 'Quantity reading missing today', 'Lettura di quantità mancante oggi'],
    missing_prev: ['مفيش قراءة امبارح', 'No reading yesterday', 'Nessuna lettura ieri'],
    qty_yesterday: ['الكمية امبارح {v}', 'Quantity yesterday {v}', 'Quantità ieri {v}'],
    pressure: ['الضغط {v} بار', 'Pressure {v} bar', 'Pressione {v} bar'],
    pressure_prev: ['الضغط {v} بار (امبارح {p})', 'Pressure {v} bar (yesterday {p})', 'Pressione {v} bar (ieri {p})'],
    pressure_none: ['الضغط —', 'Pressure —', 'Pressione —'],
    badge_missing: ['ناقص', 'missing', 'mancante'],
    badge_noqty: ['بدون كمية', 'no qty', 'senza quantità'],
    trend_month: ['تريند الشهر', 'Monthly trend', 'Andamento del mese'],

    /* الأيام */
    no_days: ['مفيش أيام', 'No days', 'Nessun giorno'],
    days_vs: ['عن {d}', 'vs {d}', 'rispetto a {d}'],

    /* المزيد / الإعدادات */
    settings: ['الإعدادات والاستيراد', 'Settings & import', 'Impostazioni e import'],
    appearance: ['الشكل واللغة', 'Appearance & language', 'Aspetto e lingua'],
    language: ['اللغة', 'Language', 'Lingua'],
    theme: ['الثيم', 'Theme', 'Tema'],
    theme_navy: ['أزرق', 'Blue', 'Blu'],
    theme_emerald: ['أخضر', 'Green', 'Verde'],
    theme_maroon: ['نبيتي', 'Maroon', 'Bordeaux'],
    theme_indigo: ['بنفسجي', 'Indigo', 'Indaco'],
    theme_graphite: ['رمادي', 'Graphite', 'Grafite'],
    theme_dark: ['ليلي', 'Dark', 'Notte'],
    auto_update: ['التحديث الأوتوماتيك', 'Automatic update', 'Aggiornamento automatico'],
    auto_update_desc: ['التطبيق بيجيب الأرقام من رابط ثابت أول ما يفتح. لو مفيش نت أو الرابط فشل، بيفضل شغال على البيانات المحفوظة.',
      'The app pulls the numbers from a fixed link on open. Without a connection, or if the link fails, it keeps working on the saved data.',
      'L\u2019app scarica i numeri da un link fisso all\u2019apertura. Senza rete, o se il link non funziona, continua a usare i dati salvati.'],
    feed_url_label: ['رابط ملف البيانات (CSV أو JSON)', 'Data file link (CSV or JSON)', 'Link del file dati (CSV o JSON)'],
    refresh_now: ['حدّث دلوقتي', 'Refresh now', 'Aggiorna ora'],
    save_url: ['حفظ الرابط', 'Save link', 'Salva link'],
    manual_update: ['تحديث البيانات يدوي', 'Manual data update', 'Aggiornamento manuale'],
    manual_desc: ['التقرير بيوصل على جيميل كل يوم بعد ٦ الصبح. نزّل المرفق (1. Nidoco Wells 2026.xlsx) وبعدين استورده من هنا.',
      'The report arrives by email every day after 6 AM. Download the attachment (1. Nidoco Wells 2026.xlsx) then import it here.',
      'Il report arriva via email ogni giorno dopo le 6. Scarica l\u2019allegato (1. Nidoco Wells 2026.xlsx) e importalo qui.'],
    import_btn: ['استيراد ملف الأيام', 'Import days file', 'Importa file giorni'],
    import_hint: ['الاستيراد بيقرا كل الأيام اللي في الملف، وبيحدّث أي يوم موجود بنفس التاريخ.',
      'Import reads every day in the file and updates any existing day with the same date.',
      'L\u2019import legge tutti i giorni del file e aggiorna i giorni già presenti con la stessa data.'],
    data_status: ['حالة البيانات', 'Data status', 'Stato dei dati'],
    last_day: ['آخر يوم في البيانات', 'Last day in data', 'Ultimo giorno nei dati'],
    days_count: ['عدد الأيام', 'Days', 'Giorni'],
    wells_count: ['عدد الآبار', 'Wells', 'Pozzi'],
    last_import: ['آخر استيراد', 'Last import', 'Ultimo import'],
    base_data: ['البيانات الأساسية', 'Built-in data', 'Dati integrati'],
    how_calc: ['إزاي بنحسب', 'How we calculate', 'Come calcoliamo'],
    how_1: ['الكمية اليوم: آخر قراءة Q (SCMD) مسجّلة للبئر في اليوم.', 'Daily quantity: the last Q (SCMD) reading recorded for the well that day.', 'Quantità giornaliera: l\u2019ultima lettura Q (SCMD) registrata per il pozzo quel giorno.'],
    how_2: ['الضغط: آخر قراءة FTHP (بار) في اليوم.', 'Pressure: the last FTHP (bar) reading of the day.', 'Pressione: l\u2019ultima lettura FTHP (bar) del giorno.'],
    how_3: ['الفرق = النهارده − امبارح، بإشارته (موجب زيادة، سالب نقص).', 'Difference = today − yesterday, signed (plus = up, minus = down).', 'Differenza = oggi − ieri, con segno (più = aumento, meno = calo).'],
    how_4: ['الإجمالي = مجموع كميات كل الآبار اللي ليها قراءة، مش متوسط.', 'Total = sum of every well with a reading, not an average.', 'Totale = somma di tutti i pozzi con una lettura, non una media.'],
    how_5: ['البئر اللي مالوش قراءة بيظهر «ناقص» وبيتستبعد من المجموع، مش بيتحسب صفر.', 'A well with no reading shows as "missing" and is excluded from the total, not counted as zero.', 'Un pozzo senza lettura appare "mancante" ed è escluso dal totale, non contato come zero.'],
    reset_title: ['إعادة الضبط', 'Reset', 'Ripristino'],
    reset_btn: ['رجّع البيانات الأساسية', 'Restore built-in data', 'Ripristina i dati integrati'],
    clear_btn: ['امسح كل حاجة', 'Erase everything', 'Cancella tutto'],
    /* النسخة الاحتياطية وتصدير الرسم */
    backup_title: ['نسخة احتياطية من البيانات', 'Data backup', 'Backup dei dati'],
    backup_desc: ['صدّر كل بياناتك في ملف واحد، وترجّعها بعد كده على نفس الموبايل أو موبايل جديد.',
      'Save all your data in one file, and restore it later on this phone or a new one.',
      'Salva tutti i tuoi dati in un file e ripristinali su questo telefono o su uno nuovo.'],
    backup_export: ['تصدير البيانات', 'Export data', 'Esporta dati'],
    backup_import: ['استيراد نسخة', 'Restore backup', 'Ripristina backup'],
    backup_hint: ['الاستيراد بيسألك الأول، وبعدها بيستبدل البيانات الحالية بالنسخة اللي تختارها.',
      'Restoring asks first, then replaces the current data with the backup you pick.',
      'Il ripristino chiede conferma, poi sostituisce i dati attuali con il backup scelto.'],
    backup_saved: ['اتحفظت النسخة ({n} يوم): {f}', 'Backup saved ({n} days): {f}', 'Backup salvato ({n} giorni): {f}'],
    backup_failed: ['التصدير ما نجحش: {e}', 'Export failed: {e}', 'Esportazione non riuscita: {e}'],
    backup_confirm: ['الاستيراد هيستبدل بياناتك الحالية بالنسخة دي ({d} يوم). نكمل؟',
      'This replaces your current data with this backup ({d} days). Continue?',
      'Questo sostituisce i dati attuali con questo backup ({d} giorni). Continuare?'],
    backup_restored: ['تم الاسترجاع: {n} يوم · {w} بئر', 'Restored: {n} days · {w} wells', 'Ripristinato: {n} giorni · {w} pozzi'],
    backup_bad: ['الملف ده مش نسخة احتياطية صالحة', 'That file is not a valid backup', 'File di backup non valido'],
    chart_export: ['تصدير الرسم', 'Export chart', 'Esporta grafico'],
    chart_saved: ['الرسم اتحفظ: {f}', 'Chart saved: {f}', 'Grafico salvato: {f}'],
    chart_failed: ['التصدير ما نجحش: {e}', 'Export failed: {e}', 'Esportazione non riuscita: {e}'],
    /* سجل الأحداث الأمنية */
    sec_title: ['سجل الأحداث الأمنية', 'Security events', 'Eventi di sicurezza'],
    sec_desc: ['آخر الأحداث المهمة على الجهاز: رفض البوابة، فشل التفعيل، فشل تحديث البيانات، وملف مرفوض. مفيش أي بيانات آبار هنا.',
      'Recent important events on this device: gateway refusals, failed activation, failed data updates and rejected files. No well data is stored here.',
      'Eventi importanti recenti su questo dispositivo: rifiuti del gateway, attivazione fallita, aggiornamenti falliti e file rifiutati. Nessun dato dei pozzi.'],
    sec_empty: ['مفيش أحداث مسجّلة', 'No events recorded', 'Nessun evento registrato'],
    sec_clear: ['امسح السجل', 'Clear log', 'Cancella registro'],
    sec_cleared: ['اتمسح السجل', 'Log cleared', 'Registro cancellato'],
    sec_k_act: ['تفعيل', 'Activation', 'Attivazione'],
    sec_k_gate: ['بوابة', 'Gateway', 'Gateway'],
    sec_k_feed: ['تحديث بيانات', 'Data update', 'Aggiornamento dati'],
    sec_k_import: ['ملف مرفوض', 'File rejected', 'File rifiutato'],
    about_title: ['عن التطبيق', 'About', 'Informazioni'],
    about_name: ['اسم التطبيق', 'App name', 'Nome app'],
    about_ver: ['الإصدار', 'Version', 'Versione'],
    about_pkg: ['رقم الحزمة', 'Package', 'Pacchetto'],
    about_items: ['بنود محرك الأسئلة', 'Ask engine items', 'Voci motore domande'],
    about_sheet: ['حالة البيانات', 'Data status', 'Stato dati'],
    ask_sheet_ok: ['محمّل · {d}', 'Loaded · {d}', 'Caricato · {d}'],
    ask_sheet_loading: ['بيحمّل البيانات… القيم هتظهر بعد لحظات', 'Loading data… values appear in a moment', 'Caricamento dati…'],
    ask_sheet_no: ['البيانات ما وصلتش للجهاز. البنود معروفة بس القيم مش موجودة — افتح تاب المزيد ← التراكينج أو اتأكد من النت', 'Data has not reached the app. Items are known but values are missing — open More → Tracking or check the connection', 'I dati non sono arrivati. Gli elementi sono noti ma mancano i valori'],
    footer_note: ['NDF tracking app - Mahmoud Ali · نسخة {v} · البيانات على الجهاز فقط', 'NDF tracking app - Mahmoud Ali · v{v} · data stays on this device', 'NDF tracking app - Mahmoud Ali · v{v} · dati solo su questo dispositivo'],

    /* التحديث */
    sync_busy: ['بيجيب تحديث من الرابط…', 'Fetching update…', 'Scaricamento aggiornamento…'],
    sync_ok: ['آخر تحديث أوتوماتيك: {t}', 'Last automatic update: {t}', 'Ultimo aggiornamento automatico: {t}'],
    sync_fail: ['{r} — بيعرض آخر بيانات محفوظة', '{r} — showing the last saved data', '{r} — mostro gli ultimi dati salvati'],
    sync_idle: ['مفيش تحديث أوتوماتيك لسه — البيانات المحلية', 'No automatic update yet — local data', 'Nessun aggiornamento automatico — dati locali'],
    sync_doing: ['بيجيب تحديث دلوقتي…', 'Updating now…', 'Aggiornamento in corso…'],
    sync_done: ['نجح · {t} · {a} يوم جديد، {u} يوم اتحدّث', 'OK · {t} · {a} new day(s), {u} updated', 'OK · {t} · {a} nuovo/i giorno/i, {u} aggiornati'],
    sync_failed: ['فشل · {r}', 'Failed · {r}', 'Non riuscito · {r}'],
    r_decrypt: ['البيانات مش فاتحة', 'The data cannot be opened', 'Impossibile aprire i dati'],
    sync_lastok: [' · آخر نجاح {t}', ' · last success {t}', ' · ultimo successo {t}'],
    sync_never: ['لسه محصلش تحديث من الرابط', 'No update from the link yet', 'Nessun aggiornamento dal link'],
    sync_lastok_only: ['آخر تحديث ناجح: {t}', 'Last successful update: {t}', 'Ultimo aggiornamento riuscito: {t}'],
    r_no_net: ['مفيش اتصال بالنت', 'No internet connection', 'Nessuna connessione'],
    r_timeout: ['الرابط مبطّئ أو مش بيرد', 'The link is slow or not responding', 'Il link è lento o non risponde'],
    r_http: ['الرابط مش راجع بيانات ({d})', 'The link returned no data ({d})', 'Il link non ha restituito dati ({d})'],
    r_empty: ['الرابط رجع فاضي', 'The link returned nothing', 'Il link ha restituito un file vuoto'],
    r_parse: ['صيغة الملف مش مفهومة', 'Unrecognised file format', 'Formato del file non riconosciuto'],
    r_nourl: ['مفيش رابط متظبط', 'No link configured', 'Nessun link impostato'],
    r_bad: ['الرابط مش شغال', 'The link is not working', 'Il link non funziona'],
    r_notfeed: ['الرابط مش راجع بيانات التطبيق', 'The link did not return app data', 'Il link non ha restituito i dati dell\'app'],
    r_revoked: ['بيانات التطبيق موقوفة، محتاج رابط جديد', 'App data is suspended, a new link is needed', 'Dati dell\'app sospesi, serve un nuovo link'],
    ro_blocked: ['النسخة دي للعرض بس', 'This copy is view only', 'Questa copia è solo lettura'],
    grp_missing: ['بيانات المجموعة مش متحمّلة', 'Group data not loaded', 'Dati del gruppo non caricati'],

    /* الشيت */
    qty_today: ['الكمية اليوم (SCMD)', 'Quantity today (SCMD)', 'Quantità oggi (SCMD)'],
    qty_yest: ['الكمية امبارح', 'Quantity yesterday', 'Quantità ieri'],
    diff: ['الفرق', 'Difference', 'Differenza'],
    p_today: ['الضغط FTHP اليوم (بار)', 'Pressure FTHP today (bar)', 'Pressione FTHP oggi (bar)'],
    p_yest: ['الضغط FTHP امبارح', 'Pressure FTHP yesterday', 'Pressione FTHP ieri'],
    p_diff: ['فرق الضغط', 'Pressure difference', 'Differenza di pressione'],
    fl_today: ['ضغط خط التدفق اليوم', 'Flowline pressure today', 'Pressione del flowline oggi'],
    readings_today: ['عدد قراءات اليوم', 'Readings today', 'Letture di oggi'],
    last_days: ['آخر أيام مسجّلة للبئر', 'Recent days for this well', 'Ultimi giorni del pozzo'],
    vs: ['مقابل {d}', 'vs {d}', 'contro {d}'],

    /* استيراد */
    import_title: ['استيراد تقرير', 'Import report', 'Importa report'],
    sheets_read: ['الورقات المقروءة', 'Sheets read', 'Fogli letti'],
    days_with_readings: ['أيام فيها قراءات', 'Days with readings', 'Giorni con letture'],
    import_do: ['استيراد البيانات', 'Import data', 'Importa i dati'],
    cancel: ['إلغاء', 'Cancel', 'Annulla'],

    /* توست */
    reading_file: ['بيقرا الملف…', 'Reading the file…', 'Lettura del file…'],
    read_fail: ['مقدرتش أقرا الملف: {e}', 'Could not read the file: {e}', 'Impossibile leggere il file: {e}'],
    imported: ['اتحدّثت البيانات · آخر يوم {d} · {n} يوم جديد', 'Data updated · last day {d} · {n} new day(s)', 'Dati aggiornati · ultimo giorno {d} · {n} nuovo/i giorno/i'],
    updated_feed: ['اتحدّث من الرابط · {n} يوم جديد', 'Updated from the link · {n} new day(s)', 'Aggiornato dal link · {n} nuovo/i giorno/i'],
    bad_url: ['الرابط لازم يبدأ بـ http أو https', 'The link must start with http or https', 'Il link deve iniziare con http o https'],
    url_saved: ['اتحفظ الرابط', 'Link saved', 'Link salvato'],
    confirm_reset: ['ترجّع البيانات الأساسية (اللي جوه التطبيق) وتلغي أي استيراد؟', 'Restore the built-in data and discard any import?', 'Ripristinare i dati integrati e annullare gli import?'],
    reset_done: ['رجعت البيانات الأساسية', 'Built-in data restored', 'Dati integrati ripristinati'],
    confirm_clear: ['تمسح كل البيانات من التطبيق؟', 'Erase all data from the app?', 'Cancellare tutti i dati dall\u2019app?'],
    cleared: ['اتمسحت كل البيانات', 'All data erased', 'Tutti i dati cancellati'],

    /* التريند */
    trend_well: ['تريند {w}', 'Trend · {w}', 'Andamento · {w}'],
    trend_grp: ['تريند المجموعة · {w}', 'Group trend · {w}', 'Andamento gruppo · {w}'],
    trend_sub: ['الكمية والضغط على مدار الفترة', 'Quantity and pressure over the period', 'Quantità e pressione nel periodo'],
    last_n_days: ['آخر {n} يوم', 'last {n} days', 'ultimi {n} giorni'],
    all_period: ['كل الفترة ({n} يوم)', 'full period ({n} days)', 'periodo intero ({n} giorni)'],
    range_30: ['٣٠ يوم', '30 days', '30 giorni'],
    range_all: ['كل الفترة', 'All', 'Tutto'],
    legend_q: ['الكمية (SCMD)', 'Quantity (SCMD)', 'Quantità (SCMD)'],
    legend_p: ['الضغط (بار)', 'Pressure (bar)', 'Pressione (bar)'],
    legend_p_avg: ['متوسط الضغط (بار)', 'Average pressure (bar)', 'Pressione media (bar)'],
    no_reading: [' — مفيش قراءة', ' — no reading', ' — nessuna lettura'],
    trend_reset: ['إعادة الضبط', 'Reset zoom', 'Reimposta'],
    stat_max_q: ['أعلى كمية', 'Max quantity', 'Quantità massima'],
    stat_min: ['أقل', 'Min', 'Minimo'],
    stat_max_p: ['أعلى ضغط', 'Max pressure', 'Pressione massima'],
    trend_hint: ['المس أي نقطة تشوف تاريخها وقيمتها · زوّم بإصبعين والمسافة بينهم تقرّب أو تبعد · وانت ماسك بإصبعين حرّكهم يمين وشمال تتنقل',
      'Touch any point to see its date and value · pinch with two fingers to zoom · drag with two fingers to move',
      'Tocca un punto per data e valore · pizzica con due dita per lo zoom · trascina con due dita per spostarti'],
    trend_src: ['قراءات يومية', 'Daily readings', 'Letture giornaliere'],
    trend_total_note: ['الكمية = مجموع الآبار · الضغط = متوسط ضغوط الآبار', 'Quantity = sum of wells · Pressure = average of wells', 'Quantità = somma dei pozzi · Pressione = media dei pozzi'],
    trend_empty: ['مفيش بيانات كفاية للتريند', 'Not enough data for a trend', 'Dati insufficienti per l\u2019andamento'],
    avg_pressure: ['متوسط الضغط', 'Average pressure', 'Pressione media'],

    /* الشات */
    chat_greeting: ['أنا بحسب من بيانات التطبيق: كمية وضغط أي بئر أو الإجمالي في أي يوم، والفرق بين يومين، والمتوسط والأعلى والأقل في فترة، وأكبر زيادة أو نقص. اسألني أو دوس على سؤال جاهز تحت.',
      'I work from the numbers stored inside this app: quantity and pressure for any well or the total on any day, the difference between two days, averages, highs and lows over a period, and the biggest rise or drop. Ask me, or tap a ready question below.',
      'Lavoro con i numeri salvati nell\u2019app: quantità e pressione di ogni pozzo o del totale in un giorno, la differenza tra due giorni, medie, massimi e minimi in un periodo, e la variazione più grande. Chiedimi, o tocca una domanda pronta qui sotto.'],
    chat_placeholder: ['اسألني عن كمية أو ضغط...', 'Ask about quantity or pressure…', 'Chiedi di quantità o pressione…'],
    chat_send: ['إرسال', 'Send', 'Invia'],
    chat_listen: ['اتكلم', 'Speak', 'Parla'],
    chat_listening: ['بسمعك…', 'Listening…', 'Ti ascolto…'],
    chat_mic_off: ['التعرّف على الصوت مش متاح على الجهاز ده', 'Speech recognition is not available on this device', 'Riconoscimento vocale non disponibile su questo dispositivo'],
    chat_mic_lang: ['مفيش حزمة صوت للغة دي — جرّب لغة تانية أو اكتب', 'No speech pack for this language — try another language or type', 'Nessun pacchetto vocale per questa lingua — prova un\u2019altra lingua o scrivi'],
    chat_mic_perm: ['التطبيق محتاج إذن المايك', 'The app needs microphone permission', 'L\u2019app richiede il permesso del microfono'],
    chat_mic_err: ['مقدرتش أسمع — اكتب سؤالك', 'Could not hear you — type your question', 'Non ho sentito — scrivi la domanda'],
    chat_tts_off: ['الصوت مش متاح للغة دي', 'Speech is not available for this language', 'Voce non disponibile per questa lingua'],
    chat_speak: ['اسمع الرد', 'Read aloud', 'Ascolta'],
    chat_stop: ['وقف', 'Stop', 'Ferma']
  };

  var LANG = 'ar', THEME = 'navy';
  var LANGS = ['ar', 'en', 'it'];
  var THEMES = ['navy', 'emerald', 'maroon', 'indigo', 'graphite', 'dark'];

  function readPref(k, dflt) {
    try { var v = localStorage.getItem(k); return v || dflt; } catch (e) { return dflt; }
  }
  function writePref(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function idx() { return LANGS.indexOf(LANG) < 0 ? 0 : LANGS.indexOf(LANG); }

  function t(key, vars) {
    var row = D[key];
    var s = row ? (row[idx()] || row[0]) : key;
    if (vars) {
      for (var k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
    }
    return s;
  }
  function num(v, dec) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    var d = dec === undefined ? 1 : dec;
    var s = Math.abs(v).toFixed(d), p = s.split('.');
    if (LANG === 'it') { p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); s = p.join(','); }
    else { p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); }
    return (v < 0 ? '−' : '') + s;
  }
  function trimNum(v, dec) { return num(v, dec === undefined ? 2 : dec).replace(/[.,]0+$/, ''); }
  function sgn(v, dec) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    var d = dec === undefined ? 1 : dec;
    var r = Number(Number(v).toFixed(d));
    if (r === 0) return num(0, 0);
    return (r > 0 ? '+' : '−') + num(Math.abs(r), d);
  }
  function dateLabel(iso, withDay) {
    if (!iso) return '—';
    var p = iso.split('-').map(Number);
    var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    var m = MONTHS[LANG][p[1] - 1];
    var wd = WDAYS[LANG][dt.getUTCDay()];
    if (LANG === 'en') return (withDay ? wd + ' ' : '') + p[2] + ' ' + m + ' ' + p[0];
    if (LANG === 'it') return (withDay ? wd + ' ' : '') + p[2] + ' ' + m + ' ' + p[0];
    return (withDay ? wd + ' ' : '') + p[2] + ' ' + m + ' ' + p[0];
  }
  function shortDate(iso) {
    if (!iso) return '—';
    var p = iso.split('-').map(Number);
    var short = MONTHS_SHORT[LANG];
    return p[2] + ' ' + (short ? short[p[1] - 1] : MONTHS[LANG][p[1] - 1]);
  }
  function timeLabel(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    var h = d.getHours(), m = d.getMinutes();
    var mm = ('0' + m).slice(-2);
    if (LANG === 'ar') {
      var ap = h < 12 ? 'ص' : 'م';
      var h12 = h % 12; if (h12 === 0) h12 = 12;
      return dateLabel(iso.slice(0, 10), false) + ' ' + h12 + ':' + mm + ' ' + ap;
    }
    return dateLabel(iso.slice(0, 10), false) + ' ' + ('0' + h).slice(-2) + ':' + mm;
  }
  function apply(lang, theme) {
    LANG = LANGS.indexOf(lang) >= 0 ? lang : 'ar';
    THEME = THEMES.indexOf(theme) >= 0 ? theme : 'navy';
    var html = document.documentElement;
    html.setAttribute('lang', LANG);
    html.setAttribute('dir', LANG === 'ar' ? 'rtl' : 'ltr');
    html.setAttribute('data-theme', THEME);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      var c = getComputedStyle(html).getPropertyValue('--p').trim();
      if (c) meta.setAttribute('content', c);
    }
    document.title = t('app_title');
    writePref('nidoco.lang', LANG);
    writePref('nidoco.theme', THEME);
  }
  function setLang(lang) { apply(lang, THEME); }
  function setTheme(theme) { apply(LANG, theme); }

  // A fixed-English lookup for labels that must not follow the UI language.
  function tEn(key, vars) {
    var prev = LANG;
    LANG = 'en';
    try { return t(key, vars); } finally { LANG = prev; }
  }

  global.I18N = {
    t: t, tEn: tEn, num: num, trimNum: trimNum, sgn: sgn, dateLabel: dateLabel, shortDate: shortDate, timeLabel: timeLabel,
    apply: apply, setLang: setLang, setTheme: setTheme,
    get lang() { return LANG; }, get theme() { return THEME; },
    LANGS: LANGS, THEMES: THEMES,
    init: function () { apply(readPref('nidoco.lang', 'ar'), readPref('nidoco.theme', 'navy')); }
  };
  global.T = t;
})(typeof globalThis !== 'undefined' ? globalThis : this);
