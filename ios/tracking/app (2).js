/* A/M Tracking — daily production tracking app.
 * Data: one JSON per production day (see README in the parser project).
 * Labels that come from the sheet stay in English; Arabic is used for explanation. */

// scale: 1 = الرسمة على قد الشاشة، وكل الزيادة نسبة عليها. بنحفظ النسبة مش البكسل،
// عشان الزوم يفضل زي ما هو لما التليفون يلف.
const state = { data: null, geom: null, scale: 1, baseW: 0, autoFit: true };

const $ = (sel, root = document) => root.querySelector(sel);

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Decimals follow the value itself: 326.39 stays 326.39, 1,725,717 stays whole.
const fmt = (n, dec = null) => {
  if (n == null || Number.isNaN(n)) return '—';
  const d = dec ?? (Number.isInteger(n) ? 0 : 2);
  return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
};
const signed = (n, dec = null) => (n == null ? '—' : (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n), dec));
const pct = (n) => (n == null ? '' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)}%`);
const cls = (n) => (n == null ? '' : n > 0 ? 'up' : n < 0 ? 'down' : '');
const dmy = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');
// أكبر قيمة بين أرقام موجودة فعلًا. مصفوفة فاضية = 0، مش -Infinity.
const maxOf = (vals) => {
  const xs = (vals || []).filter((v) => v != null && Number.isFinite(v));
  return xs.length ? Math.max(...xs) : 0;
};

function diffChip(diff) {
  return `<span class="${cls(diff)}">${signed(diff)}</span>`;
}

function bar(today, yesterday, max, color = 'var(--accent)') {
  const t = max && today != null ? Math.min(100, Math.max(3, (today / max) * 100)) : 0;
  const y = max && yesterday != null ? Math.min(100, Math.max(3, (yesterday / max) * 100)) : 0;
  return `<span class="bar" title="Today ${fmt(today)} / yesterday ${fmt(yesterday)}">
    <i style="width:${t}%;background:${color}"></i>
    <i style="width:${y}%;background:#c9d6e2;left:${t}%;opacity:.8"></i>
  </span>`;
}

const page = (title, sub, body) => `<h2 class="page">${esc(title)}</h2><p class="sub">${sub}</p>${body}`;

// Arabic sentences that quote Latin words, codes or numbers get shuffled on
// screen unless each Latin run keeps its own direction inside the RTL sentence.
// bidi() wraps every such run in <bdi dir="ltr">; <bdi> blocks already in the
// markup are left alone.
const LATIN = `A-Za-z0-9\\u00C0-\\u024F\\/.,:;%'\"\\u2019&+*\\-\\u2013\\u2014 `;
const BIDI_RE = new RegExp(`\\(([${LATIN}]+)\\)|[A-Za-z0-9\\u00C0-\\u024F][${LATIN}]*`, 'g');
function bidi(html) {
  return String(html)
    .split(/(<[^>]+>|<bdi[\s\S]*?<\/bdi>)/)
    .map((part) => {
      if (!part || part.startsWith('<')) return part;
      return part.replace(BIDI_RE, (m, paren) => {
        // "(33,333)" travels as one unit, otherwise the neutral parens mirror
        // around the isolated run and print as "((33,333".
        if (paren !== undefined) return `<bdi dir="ltr">${m}</bdi>`;
        const core = m.replace(/\s+$/, '');
        if (!core) return m;
        return `<bdi dir="ltr">${core}</bdi>${m.slice(core.length)}`;
      });
    })
    .join('');
}
const ar = (html) => `<span class="ar">${bidi(html)}</span>`;
const ari = (html) => `<span class="ar-i">${bidi(html)}</span>`;

/* ---------- لغة الواجهة: بتتبع لغة التطبيق من الإعدادات ---------- */
const APP_LANG = (() => {
  try {
    const v = localStorage.getItem('nidoco.lang');
    return v && v !== 'ar' ? 'en' : 'ar'; // English copy for any non-Arabic UI language
  } catch (e) { return 'ar'; }
})();
const EN = APP_LANG === 'en';
const T = (a, e) => (EN ? e : a);
const N = (a, e) => (EN ? `<p class="note en">${e}</p>` : `<p class="note ar">${bidi(a)}</p>`);
const SUB = (a, e) => (EN ? `<span class="en">${e}</span>` : ar(a));

// A row of a meter table: name + FQI stacked, then today / yesterday / diff.
function meterRow(r, max, opts = {}) {
  return `<tr class="${r.isTotal ? 'total' : ''}">
    <td class="it"><b>${esc(r.label)}</b>${r.meter ? `<span class="fqi">${esc(r.meter)}</span>` : ''}${
      opts.bars ? bar(r.today, r.yesterday, max) : ''
    }</td>
    <td class="num">${fmt(r.today)}</td>
    <td class="num">${fmt(r.yesterday)}</td>
    <td class="num ${cls(r.diff)}">${signed(r.diff)}</td>
    <td class="tr">${opts.trend || ''}</td>
  </tr>`;
}

const yHead = (d) => `${T('امبارح', 'Yesterday')}${d && d.prevDay ? `<span class="hd">${dmy(d.prevDay).slice(0, 5)}</span>` : ''}`;
const meterHead = (d, first = 'Item / FQI') =>
  `<thead><tr><th>${first}</th><th class="num">${T('اليوم', 'Today')}</th><th class="num">${yHead(d)}</th><th class="num">${T('الفرق', 'Diff')}</th><th class="tr"></th></tr></thead>`;

/* ---------- أيقونة ترند لكل بند: بتفتح صفحة الترند الكاملة لنفس السلسلة ---------- */
const TREND_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 19V5m0 14h16M7 15l3-4 3 2 5-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const trendHref = (kind, canon) => `#/trend/${kind}/${encodeURIComponent(canon)}`;
function trendIc(kind, canon, label) {
  if (!canon) return '';
  return `<a class="tr-ic" href="${trendHref(kind, canon)}" title="${esc(T('ترند', 'Trend'))}: ${esc(label || canon)}" aria-label="${esc(T('ترند', 'Trend'))}">${TREND_ICON}</a>`;
}
const rowCanon = (blockId, r) => rowSeriesKey(blockId, r).slice(2);
const normCanon = (c) => String(c || '').replace(/:+$/, '');
function findRowByCanon(d, canon) {
  const blocks = (d && d.blocks) || {};
  const want = normCanon(canon);
  for (const id of Object.keys(blocks)) {
    for (const r of (blocks[id].rows || [])) {
      if (normCanon(rowCanon(id, r)) === want) return { label: r.plant ? `${r.label} · ${r.plant}` : r.label, block: id };
    }
  }
  return null;
}
function backForCanon(canon) {
  const b = String(canon).split(':')[0];
  if (b === 'production' || b === 'salesGas') return '#/production';
  if (b === 'rawGas') return '#/raw';
  if (b === 'flaredGas' || b === 'fuelGas') return '#/flared';
  return '#/wells';
}
// اسم القسم اللي صفحة الترند راجعة له — بيتكتب في سهم الرجوع فوق الترند.
function backLabelForCanon(canon) {
  const b = String(canon).split(':')[0];
  if (b === 'production' || b === 'salesGas') return T('← الإنتاج', '← Production');
  if (b === 'rawGas') return T('← الرو', '← Raw');
  if (b === 'flaredGas') return T('← فليرد', '← Flared');
  if (b === 'fuelGas') return T('← وقود', '← Fuel');
  if (b === 'totalWells') return T('← مجموع الآبار', '← All Wells');
  return T('← الآبار', '← Wells');
}


/* صفوف بلوك من الشيت. لو البلوك مش موجود في الفيد بنرجع قائمة فاضية بدل ما
   الصفحة كلها تقع بـ TypeError — الصفحة بتعرض «البيان غير موجود» زي باقي النواقص. */
function blockRows(d, id) {
  return (((d && d.blocks) || {})[id] || {}).rows || [];
}

/* ---------- Production ---------- */

function productionPage(d) {
  const rows = blockRows(d, 'production');
  const sales = blockRows(d, 'salesGas');
  const gas = rows.find((r) => r.key === 'gas' && r.plant === 'Total');
  const salesTotal = sales.find((r) => r.key === 'total');
  const maxSales = maxOf(sales.flatMap((r) => [r.today, r.yesterday]));

  const groups = [
    ['Gas, MMSCF', 'gas'],
    ['Cond., bbls Actual', 'condActual'],
    ['Cond., bbls Reported', 'condReported'],
    ['LPG, tons Actual', 'lpgActual'],
    ['LPG, tons Reported', 'lpgReported'],
  ];

  let table = '';
  for (const [label, key] of groups) {
    table += `<tr class="grp"><td colspan="4">${esc(label)}</td></tr>`;
    for (const r of rows.filter((x) => x.key === key)) {
      table += `<tr class="${r.isTotal ? 'total' : ''}">
        <td class="it">${esc(r.plant ?? '—')}</td>
        <td class="num">${fmt(r.today)}</td>
        <td class="num">${fmt(r.yesterday)}</td>
        <td class="num ${cls(r.diff)}">${signed(r.diff)}</td>
        <td class="tr">${trendIc('p', rowCanon('production', r), r.plant || r.label)}</td>
      </tr>`;
    }
  }

  return page(
    'Production',
    SUB('كميات الإنتاج لليوم.', 'Production quantities for the day.'),
    `
    <div class="hero">
      <div class="kpi">
        <div class="lbl"><span>Gas, MMSCF</span>${gas ? trendIc('p', rowCanon('production', gas), 'Gas') : ''}</div>
        <div class="val">${fmt(gas && gas.today)}</div>
        <div class="cmp">${diffChip(gas.diff)} ${T('·', 'vs')} ${fmt(gas.yesterday)}</div>
      </div>
      <div class="kpi">
        <div class="lbl"><span>Sales Gas, SCM</span>${salesTotal ? trendIc('p', rowCanon('salesGas', salesTotal), 'Sales Gas') : ''}</div>
        <div class="val">${fmt(salesTotal.today)}</div>
        <div class="cmp">${diffChip(salesTotal.diff)} ${T('·', 'vs')} ${fmt(salesTotal.yesterday)}</div>
      </div>
    </div>
    <div class="card" style="margin-top:12px">
      <h3>${T('تتبع الإنتاج', 'Production tracking')}</h3>
      <table class="tbl">
        <thead><tr><th>${T('المحطة', 'Plant')}</th><th class="num">${T('اليوم', 'Today')}</th><th class="num">${yHead(d)}</th><th class="num">${T('الفرق', 'Diff')}</th><th class="tr"></th></tr></thead>
        <tbody>${table}</tbody>
      </table>
    </div>
    <div class="card">
      <h3>Measured Sales Gas, SCM <span class="hint">Total ${fmt(salesTotal.today)}</span></h3>
      <table class="tbl">${meterHead(d)}<tbody>${sales.map((r) => meterRow(r, maxSales, { bars: true, trend: trendIc('p', rowCanon('salesGas', r), r.label) })).join('')}</tbody></table>
    </div>
    ${N('فيه سطرين للكندنسيت وسطرين للغاز المسال: واحد فعلي وواحد مبلغ.', 'Two condensate lines and two LPG lines: one actual, one reported.')}
    <p class="vals">Cond. &middot; LPG &nbsp;|&nbsp; Actual / Reported</p>
    ${N('الرقم المبلغ هو اللي بيدخل في حساب الإنتاج الكلي في البلوك دياجرام.', 'The reported figure is the one used for total production in the block diagram.')}
    ${reviewNotes(d, 'production.')}${reviewNotes(d, 'salesGas.')}`,
  );
}

/* ---------- Raw gas ---------- */

function rawPage(d) {
  const rows = blockRows(d, 'rawGas');
  const total = rows.find((r) => r.key === 'total');
  const totalAM = rows.find((r) => r.key === 'totalAbuMadi');
  const amWells = rows.find((r) => r.key === 'amWells');
  const max = maxOf(rows.flatMap((r) => [r.today, r.yesterday]));
  return page(
    'Raw Gas',
    T('قياس الرو جاس. كل عدّاد لوحده، والتوتال تحت.', 'Raw gas measurement. Each meter on its own, total below.'),
    `
    <div class="hero">
      <div class="kpi">
        <div class="lbl"><span>Total raw gas, SCM</span>${total ? trendIc('p', rowCanon('rawGas', total), 'Total raw gas') : ''}</div>
        <div class="val">${fmt(total.today)}</div>
        <div class="cmp">${diffChip(total.diff)} ${T('·', 'vs')} ${fmt(total.yesterday)}</div>
      </div>
      <div class="kpi">
        <div class="lbl"><span>Abu Madi, SCM</span>${totalAM ? trendIc('p', rowCanon('rawGas', totalAM), 'Abu Madi') : ''}</div>
        <div class="val">${fmt(totalAM.today)}</div>
        <div class="cmp">${diffChip(totalAM.diff)} ${T('·', 'vs')} ${fmt(totalAM.yesterday)}</div>
      </div>
    </div>
    <div class="card" style="margin-top:12px">
      <h3>Measured Raw Gas, SCM</h3>
      <table class="tbl">${meterHead(d)}<tbody>${rows.map((r) => meterRow(r, max, { bars: true, trend: trendIc('p', rowCanon('rawGas', r), r.label) })).join('')}</tbody></table>
    </div>
    ${N('أبو ماضي ليه سايد محسوب وسايد بعداد، ومجموعهم هو التوتال.', 'Abu Madi has one calculated side and one metered side; their sum is the total.')}
    <p class="vals">32" A/M side (calculated) + 32" Elgamil side (FQI) = Total</p>
    ${N('سطر آبار أبو ماضي هنا هو نفسه توتال أبو ماضي في جدول الآبار بعد إضافة البئر الثابت.', 'The Abu Madi wells line here is the same Abu Madi total in the wells table after the fixed well is added.')}
    <p class="vals">${EN ? 'A/M wells' : 'آبار أبو ماضي'} ${fmt(amWells.today)} = ${EN ? 'Total A/M' : 'توتال أبو ماضي'} ${fmt(((d.wells.printed || {})['Total A/M'] || {}).today)} + ${EN ? 'fixed well' : 'البئر الثابت'} ${fmt(5000)}</p>
    ${reviewNotes(d, 'rawGas.')}`,
  );
}

/* ---------- Wells ---------- */

// The sheet prints a group subtotal; a well the user added that the sheet does
// not carry (A/M-5) is folded into adjustedTotal. Display that, never re-add.
// The sheet's printed total always wins. adjustedTotal (sum of the well rows,
// including the fixed A/M-5) is only a fallback for a day with no printed line.
// الرقم المعروض هو سطر المجموعة المطبوع من الفيد، ومفيش بديل من مجموع
// سطور الآبار: مجموع السطور مش رقم رسمي، فلو السطر مش موجود بنعرض «—».
const NO_FIG = { today: null, yesterday: null, diff: null };
const groupTotal = (x) => x.sheetTotal || NO_FIG;
const GROUP_PRINTED_KEY = { AM: 'Total A/M', QR: 'Total Q/R', NIDOCO: 'Total N/D', BEN: 'Total E&N', BSW: 'Total B/SW' };
// Display order the user asked for: Baltim South West, Nidoco, Baltim East & North,
// Abu Madi, then Q/R last. Applied once to the loaded data so every page, list,
// tile row and legend follows the same order.
const GROUP_ORDER = ['BSW', 'NIDOCO', 'BEN', 'AM', 'QR'];
function orderGroups(d) {
  const gs = (d && d.wells && d.wells.groups) || [];
  const rank = (g) => {
    const i = GROUP_ORDER.indexOf(String((g && g.id) || '').toUpperCase());
    return i < 0 ? 99 : i;
  };
  gs.sort((a, b) => rank(a) - rank(b));
  return d;
}
function applySheetGroupTotals(d) {
  const printed = (d.wells && d.wells.printed) || {};
  ((d.wells && d.wells.groups) || []).forEach((g) => {
    const key = GROUP_PRINTED_KEY[g.id];
    const line = key ? printed[key] : null;
    if (!line || line.today == null) return;
    const man = g.wells.filter((w) => w.source === 'manual');
    const manT = man.reduce((a, w) => a + (w.today || 0), 0);
    const manY = man.reduce((a, w) => a + (w.yesterday || 0), 0);
    const y = line.yesterday == null ? null : line.yesterday + manY;
    g.sheetTotal = { today: line.today + manT, yesterday: y, diff: y == null ? null : line.today + manT - y };
  });
}
// Row sums are a review check, never a substitute for the printed number.
function auditTotals(d) {
  const r2 = (v) => Math.round(v * 100) / 100;
  const sumRows = (arr, k) => arr.reduce((a, x) => a + (x[k] || 0), 0);
  const review = [];
  const add = (line, label, printed, sum, tol, cause) => {
    if (printed == null || !Number.isFinite(sum)) return;
    if (Math.abs(sum - printed) <= tol) return;
    const diff = r2(sum - printed);
    review.push({ line, label, printed, sum: r2(sum), diff, cause: cause || null, causeAr: cause || null, big: Math.abs(diff) > 2 });
  };
  Object.entries(d.blocks || {}).forEach(([blockKey, block]) => {
    const rows = block.rows || [];
    if (!rows.length) return;
    if (blockKey === 'production') {
      [...new Set(rows.map((x) => x.key))].forEach((k) => {
        const tot = rows.find((x) => x.key === k && x.isTotal);
        const comps = rows.filter((x) => x.key === k && !x.isTotal);
        if (!tot || !comps.length) return;
        const cause = k === 'condReported' ? T('الشيت فيه سطر واحد للبند ده، والتوتال شامل سطر تاني مش مطبوع.', 'The sheet prints one line for this item; the total includes a second line that is not printed.') : null;
        add('production.' + k, tot.label || k, tot.today, sumRows(comps, 'today'), 0.006, cause);
      });
    } else {
      const tot = rows.find((x) => x.key === 'total' && x.isTotal);
      const firstSub = rows.findIndex((x) => x.isTotal);
      const comps = firstSub > 0 ? rows.slice(0, firstSub) : [];
      if (!tot || !comps.length) return;
      add(blockKey + '.total', block.title || blockKey, tot.today, sumRows(comps, 'today'), 0.51, null);
    }
  });
  ((d.wells && d.wells.groups) || []).forEach((g) => {
    const st = groupTotal(g);
    if (!st || st.today == null) return;
    const sum = g.wells.reduce((a, w) => a + (w.today == null ? 0 : w.today), 0);
    const gap = Math.abs(sum - st.today);
    const cause = gap <= 2.01
      ? T('الفرق واحد تدوير بين مجموع الآبار والسطر المطبوع.', 'One rounding unit between the well rows and the printed line.')
      : T('الفرق كبير: فيه بئر ناقص أو قراءة مش مطابقة بين السطور والسطر المطبوع.', 'Big gap: a well is missing, or a reading does not match the printed line.');
    add('group.' + g.id, g.nameEn || g.id, st.today, sum, 2.01, cause);
  });
  d.rowReview = review;
  return review;
}
function reviewNotes(d, prefix) {
  const seen = new Set();
  const rs = (d.rowReview || [])
    .filter((r) => !prefix || r.line.startsWith(prefix))
    .filter((r) => {
      const k = r.label + '|' + r.printed + '|' + r.sum;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  if (!rs.length) return '';
  return rs
    .map(
      (r) =>
        `${N('مراجعة حساب: مجموع صفوف البند ده مش مطابق للرقم المطبوع.', 'Check: the row sum of this item does not match the printed figure.')}
         <p class="vals">${esc(r.label)} &middot; rows ${fmt(r.sum)} &middot; sheet ${fmt(r.printed)} &middot; diff ${signed(r.diff)}</p>
         ${r.causeAr ? `<p class="note ar">${r.causeAr}</p>` : ''}`,
    )
    .join('');
}

function wellCard(w, max) {
  const t = max && w.today != null ? Math.min(100, Math.max(4, (w.today / max) * 100)) : 0;
  const y = max && w.yesterday != null ? Math.min(100, Math.max(4, (w.yesterday / max) * 100)) : 0;
  const color = w.diff > 0 ? 'var(--up)' : w.diff < 0 ? 'var(--down)' : '#8aa0b3';
  const p = w.diff == null || !w.yesterday ? null : (w.diff / w.yesterday) * 100;
  const missing = w.today == null;
  return `<div class="well${missing ? ' miss' : ''}">
    <div class="nm">${esc(w.name)}${w.source === 'manual' ? ` <span class="chip">${T('ثابت', 'fixed')}</span>` : ''}${missing ? ` <span class="chip warn">${T('ناقص', 'missing')}</span>` : ''}</div>
    <div class="qty">${fmt(w.today)}</div>
    <a class="tr-ic wc-ic" href="#/trend/w/${encodeURIComponent(w.name)}" title="${esc(T('ترند', 'Trend'))}: ${esc(w.name)}" aria-label="${esc(T('ترند', 'Trend'))}">${TREND_ICON}</a>
    <div class="meta">
      <span>${T('أمس', 'yesterday')} ${fmt(w.yesterday)}</span>
      <span class="d ${cls(w.diff)}">${signed(w.diff)}</span>
      ${p != null ? `<span class="${cls(w.diff)}">${pct(p)}</span>` : ''}
    </div>
  </div>`;
}

/* ---------- مصدر البيانات اليومي (Google Sheets CSV) ---------- */
// المسار المحمي: ملف JSON فيه تبويبي AM Tracking و Data، اللينك ثابت وبيتبدل
// من غير إعادة بناء. لو AM_FEED مش موجود بيرجع لرابط الشيت القديم.
const AM_SECURE = (typeof window !== 'undefined' && window.AM_FEED) || null;
const FEED_DEFAULT = (AM_SECURE && AM_SECURE.url) || 'https://docs.google.com/spreadsheets/d/1B1A_Y-ANAbj3SwjGsWBwLFaDUYsnxMW2BnRV5pOCkzg/export?format=csv&gid=656627792';
const FEED_CACHE = 'am_track_feed_cache_v1';
const ENV_CACHE = 'am_track_envelope_v1'; /* الفيد المشفّر زي ما نزل، عشان يفتح أوفلاين */

/* مفتاح الفيد في نسخة البوابة: من كاش البوابة الصالح (نفس التخزين المحلي اللي
   التطبيق الأم بيكتبه)، وبعده المفتاح المدمج لو موجود. من غير كده تاب التراكينج
   كان بيفضل مقفول في نسخة «البوابة فقط» لأن مفيش مفتاح مدمج. */
function urlKey() {
  try {
    const q = new URLSearchParams(location.search);
    const k = q.get('k');
    if (k) return String(k);
    const m = /[#&?]k=([^&]+)/.exec(location.hash || '');
    return m ? decodeURIComponent(m[1]) : '';
  } catch (e) { return ''; }
}
function feedKey() {
  /* ١) مفتاح جاي من التطبيق الأم (رابط أو postMessage) — ده المسار المضمون جوه الـWebView */
  if (window.__NDF_KEY__) return String(window.__NDF_KEY__);
  const uk = urlKey();
  if (uk) { try { localStorage.setItem('ndf_track_key_v1', uk); } catch (e) {} return uk; }
  try {
    const saved = localStorage.getItem('ndf_track_key_v1');
    if (saved) return String(saved);
  } catch (e) {}
  /* ٢) كاش البوابة في نفس التخزين المحلي (لو الصفحة شايفاه) */
  try {
    const rec = JSON.parse(localStorage.getItem('ndf_gate_v3') || 'null');
    if (rec && rec.ok && rec.key) {
      const hard = (rec.at || 0) + 72 * 3600 * 1000;
      const exp = rec.exp ? Math.min(rec.exp, hard) : hard;
      if (Date.now() < exp) return String(rec.key);
    }
  } catch (e) {}
  /* ٣) مفتاح مدمج (مش موجود في نسخة البوابة) */
  return (AM_SECURE && AM_SECURE.pass) || '';
}

/* فك نص الفيد اللي جاي من برّه (التطبيق الأم) بدل ما الصفحة تسحب بنفسها */
function fromRaw(raw) {
  const txt = String(raw || '');
  if (!txt) throw { code: 'EMPTY' };
  try { localStorage.setItem(ENV_CACHE, txt); } catch (e) {}
  const dec = window.NDFDecrypt ? window.NDFDecrypt(txt, feedKey()) : Promise.resolve(txt);
  return Promise.resolve(dec).then(unwrapFeed);
}

/* استقبال المفتاح/الفيد من التطبيق الأم */
window.addEventListener('message', (ev) => {
  const d = ev && ev.data;
  if (!d || typeof d !== 'object') return;
  if (d.type === 'ndf:key' && d.key) {
    window.__NDF_KEY__ = String(d.key);
    try { localStorage.setItem('ndf_track_key_v1', String(d.key)); } catch (e) {}
    if (!state.data) boot();
  }
  if (d.type === 'ndf:feed' && d.raw) {
    if (d.key) { window.__NDF_KEY__ = String(d.key); try { localStorage.setItem('ndf_track_key_v1', String(d.key)); } catch (e) {} }
    if (!state.data) boot(d.raw);
  }
});

function feedUrl() {
  if (AM_SECURE && AM_SECURE.url) return FEED_DEFAULT;
  try { return localStorage.getItem('am_track_feed_url') || FEED_DEFAULT; } catch (e) { return FEED_DEFAULT; }
}

// أي رد مش تغذية التطبيق (صفحة تسجيل دخول جوجل بعد ما اللينك يتوقف، أو صفحة
// خطأ) بيترفض هنا، فالشاشة بتقول إن التحديث فشل بدل ما تعرض أرقام غلط.
let FEED_META = {};
let FEED_BASE = null;
let FEED_HIST = null; // تاريخ كل الأيام المتاحة، جاي مع الفيد
function unwrapFeed(text) {
  const t = String(text == null ? '' : text).trim();
  if (!t) throw { code: 'EMPTY' };
  if (t.charAt(0) !== '{') throw { code: 'NOT_FEED' };
  let o;
  try { o = JSON.parse(t); } catch (e) { throw { code: 'NOT_FEED' }; }
  if (!o || !o.tabs || typeof o.tabs.am !== 'string') throw { code: 'NOT_FEED' };
  // اللقطة الأساسية (أسماء الآبار والجروبات والفحوص) جوه الفيد المشفّر نفسه
  FEED_BASE = o.base || null;
  // تاريخ الأيام اللي الفيد بيجيبه معاه، عشان الترند يبدأ من أول يوم متاح
  FEED_HIST = o.hist && typeof o.hist === 'object' ? o.hist : null;
  if (AM_SECURE && Number(o.rev) < Number(AM_SECURE.minRev || 1)) throw { code: 'REVOKED' };
  // تاريخ الإصدار لو الفيد بيقوله. مش بنخترع تاريخ من عندنا.
  FEED_META = { issued: o.issued || null, built: o.built || null, rev: o.rev || null };
  return o.tabs.am;
}

// Inside the app the page runs from file:///android_asset, where a cross-origin
// fetch to Google fails. The host app exposes AndroidBridge.fetchUrl(id, url)
// and answers through window.__feedDone(id, status, body); use it first and
// fall back to fetch only when there is no bridge (desktop/browser tests).
const pendingFeed = {};
window.__feedDone = function (id, status, body) {
  const p = pendingFeed[id];
  if (!p) return;
  clearTimeout(p.timer);
  delete pendingFeed[id];
  if (String(status) === 'OK') p.resolve(String(body));
  else p.reject({ code: String(status || 'NET') });
};
function bridgeText(url) {
  return new Promise((resolve, reject) => {
    const br = window.AndroidBridge;
    if (!br || typeof br.fetchUrl !== 'function') { reject({ code: 'NO_BRIDGE' }); return; }
    const id = 'am' + Date.now() + Math.random().toString(36).slice(2, 7);
    pendingFeed[id] = {
      resolve,
      reject,
      timer: setTimeout(() => { delete pendingFeed[id]; reject({ code: 'TIMEOUT' }); }, 20000),
    };
    try { br.fetchUrl(id, url); } catch (e) { clearTimeout(pendingFeed[id].timer); delete pendingFeed[id]; reject({ code: 'BRIDGE_ERR' }); }
  });
}
function feedCandidates(url) {
  const list = [];
  if (AM_SECURE && AM_SECURE.url) list.push(AM_SECURE.url);
  if (url && list.indexOf(url) < 0) list.push(url);
  if (AM_SECURE && AM_SECURE.spares) {
    AM_SECURE.spares.forEach((id) => {
      if (!id) return;
      const u = 'https://drive.google.com/uc?export=download&id=' + id;
      if (list.indexOf(u) < 0) list.push(u);
    });
  }
  return list;
}

function fetchOne(url) {
  return bridgeText(url)
    .catch((e) => {
      if (e && e.code === 'NO_BRIDGE') {
        return fetch(url, { cache: 'no-store' }).then((r) => {
          if (!r.ok) throw new Error('http ' + r.status);
          return r.text();
        });
      }
      throw e;
    })
    .then((t) => { try { localStorage.setItem(ENV_CACHE, t); } catch (e) {} return t; })
    .then((t) => (window.NDFDecrypt ? window.NDFDecrypt(t, feedKey()) : t))
    .then(unwrapFeed);
}

/* إعادة تحقق فورية مع البوابة لما مفتاح الفيد يكون قديم (البوابة غيّرته).
   التوكن موجود، فمفيش PIN، وبيانات التطبيق ما بتتمسحش. */
function gateRefresh() {
  try {
    if (!window.NDFGateNet || !window.NDFGateNet.url || !window.NDFGateNet.url()) return Promise.resolve(false);
    if (!window.NDFGateNet.token || !window.NDFGateNet.token()) return Promise.resolve(false);
    const dev = localStorage.getItem('ndf_device_id') || '';
    return window.NDFGateNet.refresh(dev).then((r) => !!(r && r.ok && r.key), () => false);
  } catch (e) { return Promise.resolve(false); }
}

async function httpText(url) {
  const list = feedCandidates(url);
  let lastErr = { code: 'NO_URL' };
  let retried = false;
  for (const u of list) {
    try { return await fetchOne(u); } catch (e) {
      lastErr = e;
      const keyIssue = e && (e.code === 'DECRYPT' || e.code === 'NOT_ENCRYPTED' || e.code === 'NO_KEY');
      if (keyIssue && !retried) {
        retried = true;
        const ok = await gateRefresh();
        if (ok) { try { return await fetchOne(u); } catch (e2) { lastErr = e2; } }
      }
    }
  }
  throw lastErr;
}

function parseCsv(text) {
  return String(text)
    .replace(/^\uFEFF/, '')
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => l.trim())
    .map((line) => {
      const out = [];
      let cur = '';
      let q = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (q) {
          if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
          else if (ch === '"') q = false;
          else cur += ch;
        } else if (ch === '"') q = true;
        else if (ch === ',') { out.push(cur); cur = ''; }
        else cur += ch;
      }
      out.push(cur);
      return out;
    });
}

// خلية فاضية أو شرطة = مفيش قراءة (null)، مش صفر. أي رقم مش مفهوم بيترفض.
function numCell(v) {
  const s = String(v == null ? '' : v).replace(/[\s\u00a0]/g, '').replace(/,/g, '');
  if (!s || s === '-' || s === '\u2014' || s === '\u2013' || /^(na|n\/a|null)$/i.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function applySeries(base, rows, meta = {}) {
  // شكل مش متوقع = خطأ ظاهر. مش رجوع صامت لنسخة قديمة بشارة «تمام».
  if (!rows || rows.length < 2) throw { code: 'SHAPE', message: 'feed rows are missing' };
  const head = rows[0].map((h) => String(h).trim().toLowerCase());
  const ix = (n) => head.indexOf(n);
  const dI = ix('day'); const kI = ix('kind'); const gI = ix('group');
  const nI = ix('name'); const vI = ix('value');
  if (dI < 0 || kI < 0 || nI < 0 || vI < 0) throw { code: 'SHAPE', message: 'day/kind/name/value columns are missing' };
  const recs = rows
    .slice(1)
    .map((r) => ({
      day: String(r[dI] || '').trim(),
      kind: String(r[kI] || '').trim(),
      group: gI >= 0 ? String(r[gI] || '').trim() : '',
      name: String(r[nI] || '').trim(),
      value: numCell(r[vI]),
    }))
    .filter((r) => r.day && r.name);
  if (!recs.length) throw { code: 'SHAPE', message: 'the feed has no rows' };
  const days = [...new Set(recs.map((r) => r.day))].sort();
  const day = days[days.length - 1];
  const prev = days.length > 1 ? days[days.length - 2] : null;
  const val = (kind, name, when) => {
    const r = recs.find((x) => x.kind === kind && x.name === name && x.day === when);
    return r && r.value != null ? r.value : null;
  };
  const d = JSON.parse(JSON.stringify(base));
  d.productionDay = day;
  d.prevDay = prev; // اليوم اللي المقارنة اتعملت معاه فعلًا
  d.issuedOn = meta.issued || null;
  d.checks = (d.checks || []).filter((c) => c.name !== 'feedSource' && c.name !== 'feedShape');
  d.checks.push({ name: 'feedSource', ok: true, severity: 'info', message: `values from the data feed for ${day}` });

  // كل يوم بيتبني من الأول: بنمسح قيم اللقطة القديمة قبل الحقن، فالخلية الفاضية
  // تفضل ناقصة ومبتورّثش رقم اليوم اللي قبله.
  ((d.wells && d.wells.groups) || []).forEach((g) => {
    g.wells.forEach((w) => {
      // بئر التطبيق ضافه بنفسه (مش في الشيت) قيمته ثابتة، مش قراءة يوم.
      if (w.source === 'manual') { w.missingToday = false; return; }
      w.today = null; w.yesterday = null; w.diff = null; w.missingToday = false;
    });
  });
  ((d.wells && d.wells.groups) || []).forEach((g) => {
    g.wells.forEach((w) => {
      const t = val('well', w.name, day);
      const y = prev ? val('well', w.name, prev) : null;
      if (t != null) w.today = t;
      if (y != null) w.yesterday = y;
      if (w.today != null && w.yesterday != null) w.diff = w.today - w.yesterday;
      if (w.today == null) w.missingToday = true;
    });
    recs
      .filter((r) => r.kind === 'well' && r.day === day && r.group === g.id)
      .forEach((r) => {
        if (g.wells.some((w) => w.name === r.name)) return;
        const y = prev ? val('well', r.name, prev) : null;
        g.wells.push({
          name: r.name, today: r.value, yesterday: y,
          diff: r.value != null && y != null ? r.value - y : null,
          missingToday: r.value == null, flagged: false, source: 'feed',
        });
      });
    const sumOf = (arr, k) => arr.reduce((a, w) => a + (w[k] == null ? 0 : w[k]), 0);
    const nonManual = g.wells.filter((w) => w.source !== 'manual');
    g.printedTotal = { today: sumOf(nonManual, 'today'), yesterday: sumOf(nonManual, 'yesterday') };
    g.adjustedTotal = { today: sumOf(g.wells, 'today'), yesterday: sumOf(g.wells, 'yesterday') };
    g.missingWells = g.wells.filter((w) => w.missingToday).map((w) => w.name);
  });

  // بئر من غير قراءة النهاردة = بيانات ناقصة، ولازم تبان في شارة الهيدر.
  const noReading = ((d.wells && d.wells.groups) || []).reduce(
    (a, g) => a.concat((g.missingWells || []).map((n) => `${g.id}/${n}`)),
    [],
  );
  d.checks.push({
    name: 'missingWells', ok: !noReading.length, severity: 'error',
    message: noReading.length ? `no reading today: ${noReading.join(', ')}` : 'every well has a reading today',
  });

  // سطور البلوكات: نفس القاعدة، والمفقود يفضل null.
  Object.entries(d.blocks || {}).forEach(([blockKey, block]) => {
    (block.rows || []).forEach((r) => {
      const id = `${blockKey}:${r.key}:${r.plant || ''}`;
      const t = val('row', id, day);
      const y = prev ? val('row', id, prev) : null;
      r.today = t;
      r.yesterday = y;
      r.diff = t != null && y != null ? t - y : null;
    });
  });

  // سطر group في الفيد = إجمالي المجموعة كامل، شامل أي بند التطبيق ضافه بنفسه.
  // فمينفعش نضيف البند اليدوي تاني. السطر المطبوع في الشيت = إجمالي الفيد ناقص
  // البنود اليدوية، وده اللي بتستخدمه صفحة الرو وصفحة كل الآبار.
  const manualSum = (g, k) => g.wells.filter((w) => w.source === 'manual').reduce((a, w) => a + (w[k] == null ? 0 : w[k]), 0);
  d.wells.printed = {};
  ((d.wells && d.wells.groups) || []).forEach((g) => {
    const t = val('group', g.id, day);
    const y = prev ? val('group', g.id, prev) : null;
    // إجمالي المجموعة من الفيد بس. مفيش رجوع للقطة قديمة.
    g.sheetTotal = t == null && y == null ? null : { today: t, yesterday: y, diff: t != null && y != null ? t - y : null };
    const label = GROUP_PRINTED_KEY[g.id];
    if (label && (t != null || y != null)) {
      // الطرح ده بيفترض إن سطر المجموعة شامل البئر الثابت. بنتحقق: لو
      // (السطر − البئر الثابت) = مجموع سطور الفيد، يبقى شاملاه ونطرح.
      // لو لأ، السطر غالبًا مش شاملاه، فبنعرضه زي ما هو وبنعلّم تحذير.
      const nonMan = (k) => g.wells.filter((w) => w.source !== 'manual').reduce((a, w) => a + (w[k] == null ? 0 : w[k]), 0);
      const manT = manualSum(g, 'today');
      const manY = manualSum(g, 'yesterday');
      const okT = t == null || manT === 0 || Math.abs(t - manT - nonMan('today')) <= 2.01;
      const okY = y == null || manY === 0 || Math.abs(y - manY - nonMan('yesterday')) <= 2.01;
      d.wells.printed[label] = {
        today: t == null ? null : okT ? t - manT : t,
        yesterday: y == null ? null : okY ? y - manY : y,
        subtracted: okT && manT > 0,
        unverified: !(okT && okY),
      };
    }
  });

  Object.keys(d.wells.printed || {}).forEach((label) => {
    const p = d.wells.printed[label];
    if (!p.unverified) return;
    d.checks.push({
      name: 'printed.' + label, ok: false, severity: 'warn',
      message: `sheet line “${label}” does not reconcile with its rows; showing the printed total as-is`,
    });
  });

  Object.keys(d.summary || {}).forEach((k) => {
    const t = val('block', k, day);
    const y = prev ? val('block', k, prev) : null;
    d.summary[k] = {
      today: t, yesterday: y,
      diff: t != null && y != null ? t - y : null,
      pct: t != null && y ? ((t - y) / y) * 100 : null,
    };
  });
  if (d.wells.subtotals) {
    const t = val('block', 'totalWells', day);
    const y = prev ? val('block', 'totalWells', prev) : null;
    d.wells.subtotals.totalWells = { today: t, yesterday: y, diff: t != null && y != null ? t - y : null };
    // Total N/D هو نفسه سطر مجموعة نيدوكو في الفيد.
    const nd = val('group', 'NIDOCO', day);
    const ndy = prev ? val('group', 'NIDOCO', prev) : null;
    d.wells.subtotals.nd = nd == null && ndy == null ? null : { today: nd, yesterday: ndy, diff: nd != null && ndy != null ? nd - ndy : null };
    // بنود الفيلد الفرعية (spill / MP N/D) مش في الفيد خالص، فبتتعرض «—»
    // بدل ما تفضل أرقام يوم قديم.
    ['spill', 'mpND'].forEach((k) => { if (d.wells.subtotals[k]) d.wells.subtotals[k] = { today: null, yesterday: null, diff: null }; });
  }
  // ---------- 6) الفيد نفسه لازم يكون متسق: توتال الآبار = مجموع المجموعات ----------
  const twDay = d.wells.subtotals && d.wells.subtotals.totalWells ? d.wells.subtotals.totalWells.today : null;
  if (twDay != null) {
    const gsum = ((d.wells && d.wells.groups) || []).reduce((a, g) => {
      const v = groupTotal(g);
      return a + (v && v.today != null ? v.today : 0);
    }, 0);
    const gap = Math.abs(gsum - twDay);
    const r2 = (v) => Math.round(v * 100) / 100;
    d.checks.push({
      name: 'totalWellsVsGroups', ok: gap <= 1.01, severity: gap <= 1.01 ? 'info' : 'error',
      message: gap <= 1.01
        ? `All Wells ${twDay} = sum of the groups`
        : `feed is inconsistent: All Wells ${twDay} but the groups add up to ${r2(gsum)} (gap ${r2(gsum - twDay)})`,
    });
  }

  auditTotals(d);
  if (d.blockDiagram) {
    (d.blockDiagram.nodes || []).forEach((n) => {
      n.pressure = val('node_pressure', n.label, day);
      n.flow = val('node_flow', n.label, day);
    });
  }
  return d;
}

async function withFeed(base, rawOverride) {
  const url = feedUrl();
  let text = rawOverride ? String(rawOverride) : null;
  let err = null;
  if (text) {
    try {
      localStorage.setItem(FEED_CACHE, text);
      localStorage.setItem('am_track_feed_cache_at_v1', JSON.stringify({ at: Date.now(), ok: true }));
    } catch (e) {}
  } else try {
    text = await httpText(url);
    if (!text || text.length < 20) throw new Error('empty feed');
    try {
      localStorage.setItem(FEED_CACHE, text);
      localStorage.setItem('am_track_feed_cache_at_v1', JSON.stringify({ at: Date.now(), ok: true }));
    } catch (e) {}
  } catch (e) {
    err = (e && e.code || e.message) || 'feed failed';
    try { text = localStorage.getItem(FEED_CACHE); } catch (e2) { text = null; }
  }
  if (!text) {
    state.feed = { ok: false, err, cached: false, day: base.productionDay };
    return base;
  }
  try {
    const d = applySeries(base, parseCsv(text), FEED_META);
    state.feed = { ok: !err, err, cached: !!err, day: d.productionDay, prevDay: d.prevDay };
    return d;
  } catch (e) {
    const code = (e && e.code) || 'parse';
    const d = JSON.parse(JSON.stringify(base && typeof base === 'object' ? base : {}));
    d.checks = Array.isArray(d.checks) ? d.checks.filter((c) => c.name !== 'feedShape') : [];
    d.checks.push({
      name: 'feedShape', ok: false, severity: 'error',
      message: code === 'SHAPE' ? 'feed shape changed' : 'feed parse failed',
    });
    state.feed = { ok: false, err: code === 'SHAPE' ? 'shape' : 'parse', cached: false, day: d.productionDay };
    return d;
  }
}

/* ---------- تاريخ الأيام وترند الكمية ---------- */
const HIST_KEY = 'am_track_hist_v1';

function shiftDay(day, delta) {
  const t = Date.parse(day + 'T00:00:00Z');
  if (Number.isNaN(t)) return day;
  return new Date(t + delta * 86400000).toISOString().slice(0, 10);
}

function loadHist() {
  try { return JSON.parse(localStorage.getItem(HIST_KEY) || '{}') || {}; } catch (e) { return {}; }
}

/* الفيد بيجي معاه تاريخ كل الأيام المتاحة. بنحطه في المخزن المحلي مرة واحدة،
   وبنسيب أي قيمة محفوظة عندنا زي ما هي (اليوم المسجّل محليًا أدق). */
function seedHistory() {
  if (!FEED_HIST) return;
  const h = loadHist();
  let changed = false;
  Object.keys(FEED_HIST).forEach((day) => {
    const src = FEED_HIST[day] || {};
    if (!h[day]) { h[day] = { wells: {}, totals: {}, s: {} }; changed = true; }
    const dst = h[day];
    ['wells', 'totals', 's'].forEach((part) => {
      if (!dst[part]) { dst[part] = {}; }
      const from = src[part] || {};
      Object.keys(from).forEach((k) => {
        const v = from[k];
        if (v == null || !Number.isFinite(v)) return;
        if (dst[part][k] == null) { dst[part][k] = v; changed = true; }
      });
    });
  });
  if (!changed) return;
  try { localStorage.setItem(HIST_KEY, JSON.stringify(h)); } catch (e) {}
}

const rowSeriesKey = (blockId, r) => `p:${blockId}:${r.key}${r.plant ? ':' + r.plant : ''}`;

function recordHistory(d) {
  const day = d.productionDay;
  if (!day) return;
  const h = loadHist();
  // اليوم السابق الحقيقي اللي المقارنة اتعملت معاه — مش day-1، عشان الفجوة
  // متعملش يوم وهمي بقيم امبارح.
  const prev = d.prevDay || null;
  const put = (key, field, pick) => {
    if (!h[key]) h[key] = { wells: {}, totals: {} };
    const b = h[key];
    d.wells.groups.forEach((g) => {
      g.wells.forEach((w) => {
        const v = pick(w);
        if (v == null) return;
        b.wells[w.name] = v;
      });
      // التاريخ بيسجل نفس الرقم اللي الكارت بيعرضه: سطر المجموعة من الفيد،
      // وبعده السطر المطبوع. مجموع السطور مش رقم مطبوع، فمش بيتسجل خالص —
      // كده مفيش يوم بياخد 5,721,270 والتاني 5,721,271.
      const st = g.sheetTotal;
      const key = GROUP_PRINTED_KEY[g.id];
      const pr = key ? (d.wells.printed || {})[key] : null;
      let v = null;
      if (st && st[field] != null) v = st[field];
      else if (pr && pr[field] != null) v = pr[field];
      if (v != null) b.totals[g.id] = v;
    });
  };
  put(day, 'today', (w) => w.today);
  if (prev) put(prev, 'yesterday', (w) => w.yesterday);
  const putRows = (dayKey, field) => {
    if (!h[dayKey]) h[dayKey] = { wells: {}, totals: {}, s: {} };
    const b = h[dayKey];
    if (!b.s) b.s = {};
    Object.keys(d.blocks || {}).forEach((id) => {
      (((d.blocks || {})[id] || {}).rows || []).forEach((r) => {
        const v = r[field];
        if (v == null || !Number.isFinite(v)) return;
        b.s[rowSeriesKey(id, r)] = v;
      });
    });
    const tw = d.wells && d.wells.subtotals && d.wells.subtotals.totalWells;
    if (tw && tw[field] != null) b.s['gt:totalWells'] = tw[field];
  };
  putRows(day, 'today');
  if (prev) putRows(prev, 'yesterday');
  // الدياجرام والتوتال برودكشن snapshot ليوم واحد، فبيتسجلوا لليوم الحالي بس
  const bd = d.blockDiagram || {};
  if (!h[day].s) h[day].s = {};
  (bd.nodes || []).forEach((n) => {
    if (n.pressure != null && Number.isFinite(n.pressure)) h[day].s['node:' + n.id + ':p'] = n.pressure;
    if (n.flow != null && Number.isFinite(n.flow)) h[day].s['node:' + n.id + ':f'] = n.flow;
  });
  Object.keys(bd.totalProduction || {}).forEach((k) => {
    const v = bd.totalProduction[k].value;
    if (v != null && Number.isFinite(v)) h[day].s['tp:' + k] = v;
  });
  const days = Object.keys(h).sort();
  while (days.length > 400) delete h[days.shift()];
  try { localStorage.setItem(HIST_KEY, JSON.stringify(h)); } catch (e) {}
}

/* نسخة مختصرة من نفس الداتا لتاب «اسأل» في التطبيق، عشان كل رقم يطلع من نفس المصدر */
function saveSnapshot(d) {
  try {
    const bd = d.blockDiagram || {};
    const slim = {
      productionDay: d.productionDay,
      issuedOn: d.issuedOn,
      blocks: d.blocks,
      wells: d.wells,
      blockDiagram: { productionDay: bd.productionDay, nodes: bd.nodes, totalProduction: bd.totalProduction },
    };
    localStorage.setItem('am_snapshot_v1', JSON.stringify({ day: d.productionDay, issued: d.issuedOn, savedAt: new Date().toISOString(), data: slim }));
    // بلّغ التطبيق الأم إن بيانات اليوم اتحفظت، عشان كارت المجموعة في الرئيسية يتحدث
    if (isEmbedded()) { try { window.parent.postMessage('ndf:snap', '*'); } catch (e) {} }
  } catch (e) {}
}

function seriesFor(h, key) {
  const pts = [];
  Object.keys(h).sort().forEach((day) => {
    const b = h[day];
    if (!b) return;
    if (key.startsWith('w:')) {
      const name = key.slice(2);
      if (b.wells && b.wells[name] != null) pts.push({ day, v: b.wells[name] });
    } else if (key.startsWith('p:') || key.startsWith('gt:')) {
      const alt = /:$/.test(key) ? key.replace(/:+$/, '') : key + ':';
      let v = b.s ? (b.s[key] != null ? b.s[key] : b.s[alt]) : null;
      // الفيد بيكتب مفاتيح المجموعات بحروف صغيرة (gt:nidoco) والروابط بتيجي كبيرة
      if (v == null && b.s) {
        const low = key.toLowerCase();
        if (b.s[low] != null) v = b.s[low];
      }
      // وأحيانًا المجموع موجود في totals بمعرّف المجموعة (NIDOCO, BSW, …)
      if (v == null && key.startsWith('gt:') && b.totals) {
        const id = key.slice(3);
        const hit = Object.keys(b.totals).find((k) => String(k).toUpperCase() === id.toUpperCase());
        if (hit && b.totals[hit] != null) v = b.totals[hit];
      }
      if (v != null) pts.push({ day, v });
    } else if (b.totals && b.totals[key.slice(2)] != null) {
      pts.push({ day, v: b.totals[key.slice(2)] });
    }
  });
  return pts;
}

/* ---------- ترند صغير جنب كل بند ---------- */
let sparkRng = 0; // 0 = كل الأيام

const r2 = (v) => (Number.isInteger(v) ? v : Math.round(v * 100) / 100);

const SPARK = {}; // نقاط كل ترند صغير، عشان اللمس على نقطة يقراها

function sparkSvg(pts, w = 104, h = 34, pick = null) {
  const W = w;
  const H = h;
  const P = 3;
  const vs = pts.map((p) => p.v);
  let lo = Math.min(...vs);
  let hi = Math.max(...vs);
  if (lo === hi) { lo -= 1; hi += 1; }
  lo = Math.max(0, lo - (hi - lo) / 3);
  const x = (i) => P + (i * (W - 2 * P)) / (pts.length - 1);
  const y = (v) => P + (H - 2 * P) * (1 - (v - lo) / (hi - lo));
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const up = pts[pts.length - 1].v >= pts[0].v;
  const col = up ? '#1f9d55' : '#d64545';
  const fill = up ? 'rgba(31,157,85,.14)' : 'rgba(214,69,69,.12)';
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${H - P} L${x(0).toFixed(1)},${H - P} Z`;
  const dots = pts
    .map((p, i) => {
      const last = i === pts.length - 1;
      return `<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${last ? 2.7 : 1.7}" fill="${col}"${last ? '' : ' opacity=".5"'}/>`;
    })
    .join('');
  const picked =
    pick === null || pick === undefined || !pts[pick]
      ? ''
      : `<line x1="${x(pick).toFixed(1)}" y1="${P}" x2="${x(pick).toFixed(1)}" y2="${H - P}" stroke="#94A3B8" stroke-width="1" stroke-dasharray="2 2"/>` +
        `<circle cx="${x(pick).toFixed(1)}" cy="${y(pts[pick].v).toFixed(1)}" r="2.6" fill="#0F2C4A" stroke="#fff" stroke-width="1.2"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="mtsvg" aria-hidden="true"><path d="${area}" fill="${fill}"/><path d="${line}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linejoin="round"/>${dots}${picked}</svg>`;
}

function miniTrend(key, variant = '', label = '') {
  const all = seriesFor(loadHist(), key);
  const pts = sparkRng && all.length > sparkRng ? all.slice(-sparkRng) : all;
  const st = pts.length ? rangeStats(pts, 0) : null;
  const h = variant === 'h' ? ' h' : '';
  if (!st || pts.length < 2) {
    return `<div class="mt empty${h}"><span>${T('الترند بيتجمع من كل يوم تفتح فيه الشيت.', 'The trend builds up each day you open the sheet.')}</span></div>`;
  }
  // A series of whole numbers keeps whole-number averages.
  const whole = pts.every((p) => Number.isInteger(p.v));
  const avg = whole ? Math.round(st.avg) : r2(st.avg);
  const dAvg = whole ? Math.round(st.diff) : r2(st.diff);
  SPARK[key] = pts;
  return `<div class="mt${h}" data-cexp-title="${esc(label || key)}">
    <div class="mtchart" data-spark="${esc(key)}">${sparkSvg(pts)}</div>
    <div class="mtst">
      <span>${T('متوسط', 'avg')} <b class="nv">${fmt(avg)}</b></span>
      <span>${T('آخر', 'last')} <b class="nv">${fmt(st.last)}</b></span>
      <span>${T('فرق', 'diff')} <b class="nv ${cls(st.diff)}">${signed(dAvg)}</b></span>
      <span>${T('أقل', 'min')} <b class="nv">${fmt(st.min)}</b> &middot; ${T('أكبر', 'max')} <b class="nv">${fmt(st.max)}</b></span>
    </div>
    <div class="mtpick" data-pick="${esc(key)}" hidden></div>
  </div>`;
}

// One range switch per page drives every mini trend on it.
function rngRow(keys) {
  const maxLen = keys.reduce((m, k) => Math.max(m, seriesFor(loadHist(), k).length), 0);
  const opts = [0, 3, 7, 14, 30].filter((n) => n === 0 || n < maxLen);
  if (opts.length < 2) return '';
  return `<div class="chips">${opts
    .map((n) => `<button class="rng${n === sparkRng ? ' on' : ''}" data-rng="${n}">${n ? T(`${arNum(n)} يوم`, `${n} days`) : T('كل الأيام', 'All days')}</button>`)
    .join('')}</div>`;
}

function trendList(items) {
  const rows = (items || []).filter((x) => x && x.key);
  if (!rows.length) return '';
  const h = loadHist();
  const days = rows.reduce((m, r) => Math.max(m, seriesFor(h, r.key).length), 0);
  return `<div class="card trendbox">
      <h3>${T('ترند البنود', 'Item trends')} <span class="hint">${EN ? days + (days === 1 ? ' day' : ' days') + ' of history' : (days === 1 ? 'يوم واحد' : days === 2 ? 'يومين' : arNum(days) + ' يوم') + ' في الهيستوري'}</span></h3>
      ${rows.map((r) => `<div class="tlrow"><span class="tln">${esc(r.label)}</span>${miniTrend(r.key, 'h', r.label)}</div>`).join('')}
    </div>`;
}

// لمس أو سحب على أي ترند صغير: أقرب يوم بياخد علامة، وتاريخه ورقمه بيظهروا تحته.
function bindSparkPick() {
  let active = false;
  const idxAt = (host, clientX) => {
    const svg = host.querySelector('svg');
    const pts = SPARK[host.dataset.spark];
    if (!svg || !pts || pts.length < 2) return null;
    const r = svg.getBoundingClientRect();
    if (!r.width) return null;
    const W = 104; const P = 3;
    const vx = ((clientX - r.left) / r.width) * W;
    const i = Math.round(((vx - P) / (W - 2 * P)) * (pts.length - 1));
    return Math.max(0, Math.min(pts.length - 1, i));
  };
  const show = (host, i) => {
    const key = host.dataset.spark;
    const pts = SPARK[key];
    if (i === null || !pts || !pts[i]) return;
    if (host.dataset.i === String(i)) return;
    host.dataset.i = String(i);
    const wide = host.closest('.mt') && host.closest('.mt').classList.contains('h');
    host.innerHTML = sparkSvg(pts, wide ? 88 : 104, wide ? 30 : 34, i);
    const cap = document.querySelector(`.mtpick[data-pick="${key}"]`);
    if (cap) {
      cap.hidden = false;
      // التاريخ في سطر والرقم في سطر: عربي لوحده ولاتيني لوحده، مفيش خلط.
      const prev = i > 0 ? pts[i - 1] : null;
      const dv = prev && prev.v != null && pts[i].v != null ? pts[i].v - prev.v : null;
      cap.innerHTML =
        `<span class="mp-day">${esc(dLong(pts[i].day))}</span>` +
        `<b class="mp-val" dir="ltr">${fmt(pts[i].v)}</b>` +
        (dv === null ? '' : `<span class="mp-diff ${dv > 0 ? 'up' : dv < 0 ? 'down' : 'flat'}">${T('عن اليوم اللي قبله', 'vs prev')} ${dv > 0 ? '+' : ''}${fmt(dv)}</span>`);
    }
  };
  document.addEventListener('pointerdown', (e) => {
    const host = e.target.closest && e.target.closest('.mtchart');
    if (!host) return;
    active = true;
    try { host.setPointerCapture(e.pointerId); } catch (err) {}
    show(host, idxAt(host, e.clientX));
    e.preventDefault();
    e.stopPropagation();
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!active) return;
    const host = e.target.closest && e.target.closest('.mtchart');
    if (!host) return;
    show(host, idxAt(host, e.clientX));
    e.preventDefault();
  }, true);
  document.addEventListener('pointerup', () => { active = false; }, true);
  document.addEventListener('pointercancel', () => { active = false; }, true);
}

function bindRng() {
  document.querySelectorAll('[data-rng]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const y = window.scrollY;
      sparkRng = Number(btn.dataset.rng) || 0;
      route();
      window.scrollTo(0, y);
    }),
  );
}

function trendSvg(pts, pick) {
  const W = 380; const H = 200; const L = 14; const R = 14; const T = 26; const B = 30;
  const vs = pts.map((p) => p.v);
  let lo = Math.min(...vs); let hi = Math.max(...vs);
  if (lo === hi) { lo -= 1; hi += 1; }
  lo = Math.max(0, lo - (hi - lo) / 3);
  const x = (i) => L + (pts.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (pts.length - 1));
  const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${H - B} L${x(0).toFixed(1)},${H - B} Z`;
  let grid = '';
  for (let k = 0; k <= 3; k++) {
    const gy = T + (k / 3) * (H - T - B);
    const gv = Math.round(hi - (k / 3) * (hi - lo));
    grid += `<line x1="${L}" y1="${gy.toFixed(1)}" x2="${W - R}" y2="${gy.toFixed(1)}" stroke="#E4E9F0" stroke-width="1"/>`;
    grid += `<text x="${(L + 2).toFixed(1)}" y="${(gy - 4).toFixed(1)}" font-size="9" fill="#8aa0b3" text-anchor="start" direction="ltr">${fmt(gv)}</text>`;
  }
  const dots = pts
    .map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3.2" fill="#1f8fd6"/>`)
    .join('');
  const labels = pts
    .map((p, i) =>
      pts.length <= 8 || i === 0 || i === pts.length - 1
        ? `<text x="${x(i).toFixed(1)}" y="${H - 9}" font-size="9" fill="#8aa0b3" text-anchor="middle">${p.day.slice(8)}/${p.day.slice(5, 7)}</text>`
        : '',
    )
    .join('');
  let pickLayer = '';
  if (pick !== null && pick !== undefined && pts[pick]) {
    const px = x(pick);
    const py = y(pts[pick].v);
    pickLayer =
      `<g id="tPickHost">` +
      `<line x1="${px.toFixed(1)}" y1="${T}" x2="${px.toFixed(1)}" y2="${H - B}" stroke="#94A3B8" stroke-width="1" stroke-dasharray="3 3"/>` +
      `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.8" fill="#1f8fd6" stroke="#fff" stroke-width="1.8"/>` +
      `<g id="tTip" data-px="${px.toFixed(1)}" data-py="${py.toFixed(1)}">` +
      `<text x="0" y="0" font-size="10.5" font-weight="700" fill="#FFFFFF" opacity=".88" text-anchor="middle">${esc(dShort(pts[pick].day))}</text>` +
      `<text x="0" y="15" font-size="10.5" font-weight="700" fill="#9BD4F5" text-anchor="middle" direction="ltr">${fmt(pts[pick].v)}</text>` +
      `</g></g>`;
  }
  const lastTag =
    pick === null || pick === undefined
      ? `<text x="${W - R}" y="${T - 6}" font-size="10" fill="#8aa0b3" text-anchor="end" direction="ltr">${fmt(pts[pts.length - 1].v)}</text>`
      : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="tchart" id="trendSvg" preserveAspectRatio="xMidYMid meet">
    ${grid}
    <path d="${area}" fill="rgba(31,143,214,.14)"/>
    <path d="${line}" fill="none" stroke="#1f8fd6" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}${labels}
    <line x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}" stroke="#C9D3E0" stroke-width="1"/>
    ${lastTag}${pickLayer}
  </svg>`;
}

// Measure the picked point's tooltip and put its dark plate behind the text.
function layoutTip() {
  const tip = document.getElementById('tTip');
  const host = document.getElementById('tPickHost');
  if (!tip || !host) return;
  const W = 380; const H = 200; const B = 30;
  const px = Number(tip.dataset.px);
  const py = Number(tip.dataset.py);
  const texts = Array.from(tip.querySelectorAll('text'));
  let maxW = 0;
  texts.forEach((t) => { try { maxW = Math.max(maxW, t.getBBox().width); } catch (e) {} });
  const padX = 9; const padY = 7;
  const w = Math.max(maxW + padX * 2, 76);
  const h = 15 * texts.length + padY * 2;
  let left = Math.max(3, Math.min(W - 3 - w, px - w / 2));
  let top = py - h - 14;
  if (top < 2) top = Math.min(H - B - h + 4, py + 14);
  if (top < 2) top = 2;
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  rect.setAttribute('x', left.toFixed(1));
  rect.setAttribute('y', top.toFixed(1));
  rect.setAttribute('width', w.toFixed(1));
  rect.setAttribute('height', h.toFixed(1));
  rect.setAttribute('rx', '9');
  rect.setAttribute('ry', '9');
  rect.setAttribute('fill', '#0F2C4A');
  rect.setAttribute('fill-opacity', '.95');
  host.insertBefore(rect, tip);
  tip.setAttribute('transform', `translate(${(left + padX + maxW / 2).toFixed(1)},${(top + padY + 10).toFixed(1)})`);
}

// Touch or drag anywhere on the chart: the nearest day gets a marker and its
// date and quantity show up, the same way the Nidoco wells trend does it.
function bindTrendPick() {
  const wrap = document.getElementById('tchartWrap');
  const pts = window.__TPTS;
  if (!wrap || !pts || pts.length < 2) return;
  let active = false;
  const idxAt = (clientX) => {
    const svg = wrap.querySelector('svg');
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    if (!r.width) return null;
    const W = 380; const L = 14; const R = 14;
    const vx = ((clientX - r.left) / r.width) * W;
    const i = Math.round(((vx - L) / (W - L - R)) * (pts.length - 1));
    return Math.max(0, Math.min(pts.length - 1, i));
  };
  const show = (i) => {
    if (i === null || i === undefined) return;
    if (i === window.__TPICK) return;
    window.__TPICK = i;
    wrap.innerHTML = trendSvg(pts, i);
    layoutTip();
    const info = document.getElementById('tPickInfo');
    if (info && pts[i]) {
      const prev = i > 0 ? pts[i - 1] : null;
      const dv = prev && prev.v != null && pts[i].v != null ? pts[i].v - prev.v : null;
      const cls = dv === null || !dv ? 'flat' : dv > 0 ? 'up' : 'down';
      info.innerHTML =
        `<span class="ti-day">${esc(dLong(pts[i].day))}</span>` +
        `<span class="ti-item"><i></i>${T('الكمية', 'Quantity')} ${fmt(pts[i].v)}</span>` +
        (dv === null ? '' : `<span class="ti-item ${cls}">${T('عن اليوم اللي قبله', 'vs previous day')} ${dv > 0 ? '+' : ''}${fmt(dv)}</span>`);
    }
  };
  wrap.addEventListener('pointerdown', (e) => {
    active = true;
    try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
    show(idxAt(e.clientX));
    e.preventDefault();
  });
  wrap.addEventListener('pointermove', (e) => {
    if (!active) return;
    show(idxAt(e.clientX));
    e.preventDefault();
  });
  wrap.addEventListener('pointerup', () => { active = false; });
  wrap.addEventListener('pointercancel', () => { active = false; });
}

function rangeStats(pts, n) {
  const sel = n ? pts.slice(-n) : pts;
  if (!sel.length) return null;
  const vals = sel.map((p) => p.v);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const last = vals[vals.length - 1];
  return {
    n: vals.length,
    avg,
    last,
    diff: last - avg,
    min: Math.min(...vals),
    max: Math.max(...vals),
    from: sel[0].day,
    to: sel[sel.length - 1].day,
  };
}

function trendPage(d, arg) {
  const h = loadHist();
  window.__TPICK = null;
  const parts = String(arg || '').split('/');
  let kind = parts[0];
  /* أسماء الآبار فيها شرطة (N/W-4, B/SW-1)، فالاسم = كل اللي بعد النوع
     ماعدا رقم المدى اللي في الآخر (3/7/14/30). */
  const rest = parts.slice(1);
  /* #/trend لوحده (من غير بند) = ترند مجموع كل الآبار، مش صفحة فاضية */
  if (!kind || !rest.length || !rest.join('/')) { kind = 'gt'; rest.length = 0; rest.push('totalWells'); }
  let rng = 0;
  if (rest.length > 1 && /^\d+$/.test(rest[rest.length - 1])) rng = Number(rest.pop());
  const name = decodeURIComponent(rest.join('/'));
  const isWell = kind === 'w';
  // بند من الجدول (p:) أو مجموع بلوك (gt:) — نفس صفحة الترند، بس بعنوان ورجوع مختلفين
  const isItem = kind === 'p' || kind === 'gt';
  // روابط الترند بتيجي بأحرف صغيرة من التطبيق الأم (nidoco) وبكبيرة من صفحات
  // المجموعات (NIDOCO)، فالمطابقة بتتجاهل حالة الأحرف والهيستوري بيتقرا بالمعرّف الصح.
  const grp = isWell || isItem ? null : d.wells.groups.find((g) => String(g.id).toLowerCase() === String(name).toLowerCase());
  const canon = grp ? grp.id : name;
  let title = isWell ? name : grp ? grp.nameEn : name;
  let back = isWell ? '#/wells' : `#/wells/${name.toLowerCase()}`;
  if (isItem) {
    const row = kind === 'p' ? findRowByCanon(d, canon) : null;
    title = row ? row.label : (canon === 'totalWells' ? T('مجموع الآبار', 'All Wells') : canon);
    back = backForCanon(canon);
  }
  const all = seriesFor(h, `${kind}:${canon}`);
  const pts = rng ? all.slice(-rng) : all;
  const st = rangeStats(all, rng);
  window.__TPTS = pts.length > 1 ? pts : null;
  const base = `#/trend/${kind}/${encodeURIComponent(name)}`;
  const chips = [0, 3, 7, 14, 30]
    .filter((n) => n === 0 || all.length > n)
    .map((n) => `<a class="rng${n === rng ? ' on' : ''}" href="${base}${n ? `/${n}` : ''}">${n ? n : T('كل الأيام', 'All days')}</a>`)
    .join('');
  const wholeTrend = pts.every((p) => Number.isInteger(p.v));
  const statVal = (v) => (wholeTrend ? Math.round(v) : r2(v));
  const stats =
    st && st.n > 1
      ? `<div class="card stats">
      <div class="stat"><span class="lb">${T('المتوسط', 'Average')}</span><b class="vl">${fmt(statVal(st.avg))}</b></div>
      <div class="stat"><span class="lb">${T('آخر يوم', 'Last day')}</span><b class="vl">${fmt(st.last)}</b></div>
      <div class="stat"><span class="lb">${T('الفرق عن المتوسط', 'Diff vs average')}</span><b class="vl ${cls(st.diff)}">${signed(statVal(st.diff))}</b></div>
      <div class="stat"><span class="lb">${T('أقل', 'Min')}</span><b class="vl">${fmt(st.min)}</b></div>
      <div class="stat"><span class="lb">${T('أعلى', 'Max')}</span><b class="vl">${fmt(st.max)}</b></div>
      <p class="vals">${esc(rangeLine(st.from, st.to, st.n))}</p>
    </div>`
      : '';
  const body =
    pts.length < 2
      ? `<div class="card">${N('لسه مش فيه أيام كفاية للترند. التطبيق بيحفظ قراءة كل يوم لوحده، وأول ما تفتح شيت يوم جديد بيضاف لوحده.', 'Not enough days for a trend yet. The app saves one reading per day, and a new sheet day adds itself.')}</div>`
      : `<div class="card" data-cexp-title="${esc(title)}"><div class="tchart-wrap" id="tchartWrap">${trendSvg(pts, null)}</div>
        <p class="tinfo" id="tPickInfo"><span class="ti-day">${esc(dLong(pts[pts.length - 1].day))}</span><span class="ti-item"><i></i>${T('الكمية', 'Quantity')} ${fmt(pts[pts.length - 1].v)}</span></p>
        <p class="vals">${esc(rangeLine(st.from, st.to, st.n))}</p></div>`;
  const backLabel = isWell ? T('← الآبار', '← Wells') : isItem ? backLabelForCanon(canon) : T('← الآبار', '← Wells');
  return `<a class="back" href="${back}">${backLabel}</a>
  ${page('Trend', `${esc(title)} · SCM`, `<div class="chips">${chips}</div>${body}${stats}`)}`;
}

const AR_D = '٠١٢٣٤٥٦٧٨٩';
const arNum = (n) => String(n).replace(/[0-9]/g, (x) => AR_D[+x]);
// Dates and day counts in the language the user picked. The tracking copy itself
// is Arabic or English, but an Italian UI still gets Italian dates here.
const RAW_LANG = (() => {
  try {
    const v = localStorage.getItem('nidoco.lang');
    return v === 'en' || v === 'it' ? v : 'ar';
  } catch (e) { return 'ar'; }
})();
const M_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const M_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const M_IT = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
function dShort(iso) {
  const p = String(iso || '').split('-').map(Number);
  if (!p[2]) return '—';
  const m = RAW_LANG === 'it' ? M_IT : RAW_LANG === 'en' ? M_EN : M_AR;
  return `${p[2]} ${m[p[1] - 1]}`;
}
function dLong(iso) {
  const p = String(iso || '').split('-').map(Number);
  if (!p[2]) return '—';
  const m = RAW_LANG === 'it' ? M_IT : RAW_LANG === 'en' ? M_EN : M_AR;
  return `${p[2]} ${m[p[1] - 1]} ${p[0]}`;
}
function daysWord(n) {
  if (RAW_LANG === 'it') return n === 1 ? '1 giorno' : `${n} giorni`;
  if (RAW_LANG === 'en') return n === 1 ? '1 day' : `${n} days`;
  if (n === 1) return 'يوم واحد';
  if (n === 2) return 'يومين';
  return `${n} ${n >= 3 && n <= 10 ? 'أيام' : 'يوم'}`;
}
function rangeLine(from, to, n) {
  if (RAW_LANG === 'en') return `${dShort(from)} → ${dShort(to)} · ${daysWord(n)}`;
  if (RAW_LANG === 'it') return `dal ${dShort(from)} al ${dShort(to)} · ${daysWord(n)}`;
  return `من ${dShort(from)} إلى ${dShort(to)} · ${daysWord(n)}`;
}
const arWells = (n) =>
  EN
    ? `${n} ${n === 1 ? 'well' : 'wells'}`
    : n === 1
      ? 'بئر واحد'
      : n === 2
        ? 'بئرين'
        : `${arNum(n)} ${n >= 3 && n <= 10 ? 'آبار' : 'بئر'}`;

function wellsIndexPage(d) {
  const g = d.wells.groups;
  const tw = (d.wells.subtotals && d.wells.subtotals.totalWells) || { today: null, yesterday: null, diff: null };
  const tile = (href, title, sub, value, diff, key) => `<div class="tile tw">
      <a class="tmain" href="${href}">
        <div class="t">${esc(title)}</div>
        <div class="s">${esc(sub)}</div>
        <div class="v">${fmt(value)}${diff ? ` <span class="${cls(diff)}">${signed(diff)}</span>` : ''}</div>
      </a>
      ${key ? trendIc('g', key.slice(2), title) : ''}
    </div>`;
  return page(
    'Wells',
    SUB('خمس مجموعات آبار ومجموع الآبار. الأرقام بالمتر المكعب.', 'Five well groups and all wells. Figures in SCM.'),
    `
    <div class="grid3" style="margin:0 0 10px">
      <a class="chip" href="#/loss" style="display:block;text-align:center;text-decoration:none">${T('حاسبة فقد الإنتاج', 'Loss calculator')}</a>
    </div>
    <div class="card">
      <h3>${T('مجموع الآبار', 'All Wells')} <span class="hint">SCM</span></h3>
      <div class="kpirow">
        <div class="kpi" style="box-shadow:none;padding:0">
          <div class="val">${fmt(tw.today)}</div>
          <div class="cmp">${diffChip(tw.diff)} ${T('·', 'vs')} ${fmt(tw.yesterday)}</div>
        </div>
        ${miniTrend('gt:totalWells', '', T('مجموع الآبار', 'All Wells'))}
      </div>
    </div>
    <div class="wells">
      ${g.map((x) => tile(`#/wells/${x.id.toLowerCase()}`, x.nameEn, groupTotal(x).today == null ? T('البيان غير موجود', 'No figure available') : arWells(x.wells.length), groupTotal(x).today, groupTotal(x).diff, `g:${x.id}`)).join('')}
    </div>
    ${reviewNotes(d, 'group.')}`,
  );
}

function manualValues(grp) {
  const mw = grp.wells.filter((w) => w.source === 'manual');
  if (!mw.length) return '';
  return `<p class="vals">${esc(mw.map((w) => w.name).join(' + '))} = ${fmt(
    mw.reduce((a, w) => a + w.today, 0),
  )} SCM &middot; Total A/M = ${fmt(groupTotal(grp).today)}</p>`;
}

function wellsGroupPage(d, id) {
  if (id === 'total') return totalWellsPage(d);
  const grp = d.wells.groups.find((g) => g.id.toLowerCase() === id);
  if (!grp) return `<div class="empty">${T('المجموعة مش موجودة', 'Group not found')}</div>`;
  const max = maxOf(grp.wells.flatMap((w) => [w.today, w.yesterday]));
  const sorted = [...grp.wells].sort((a, b) => Math.abs(b.diff ?? 0) - Math.abs(a.diff ?? 0));
  const st = d.wells.subtotals;
  const sub =
    grp.id === 'NIDOCO'
      ? `<div class="card">
          <h3>${T('المجاميع الفرعية', 'Subtotals')} <span class="hint">${T('زي ما هي في الشيت', 'as printed in the sheet')}</span></h3>
          ${(st.spill || {}).today == null
            ? `<p class="note ar">${T('بنود الفيلد الفرعية مش موجودة في الفيد لليوم ده، فبتتعرض «—» بدل رقم قديم.', 'The field subtotal lines are not in the feed for this day, so they show “—” instead of an old number.')}</p>`
            : ''}
          <table class="tbl">
            <thead><tr><th>${T('البند', 'Line')}</th><th class="num">${T('اليوم', 'Today')}</th><th class="num">${yHead(d)}</th><th class="num">${T('الفرق', 'Diff')}</th></tr></thead>
            <tbody>
              <tr><td>Total spill</td><td class="num">${fmt((st.spill || {}).today)}</td><td class="num">${fmt((st.spill || {}).yesterday)}</td><td class="num ${cls((st.spill || {}).diff)}">${signed((st.spill || {}).diff)}</td></tr>
              <tr><td>Total MP N/D</td><td class="num">${fmt((st.mpND || {}).today)}</td><td class="num">${fmt((st.mpND || {}).yesterday)}</td><td class="num ${cls((st.mpND || {}).diff)}">${signed((st.mpND || {}).diff)}</td></tr>
              <tr class="total"><td>Total N/D</td><td class="num">${fmt((st.nd || {}).today)}</td><td class="num">${fmt((st.nd || {}).yesterday)}</td><td class="num ${cls((st.nd || {}).diff)}">${signed((st.nd || {}).diff)}</td></tr>
            </tbody>
          </table>
        </div>`
      : '';

  return `<a class="back" href="#/wells">← Wells</a>
  ${page(
    grp.nameEn,
    `${ari(esc(grp.name))} · ${arWells(grp.wells.length)} · SCM`,
    `<div class="card">
      <h3>${esc(grp.nameEn)} ${T('الإجمالي', 'total')} <span class="hint">${fmt(groupTotal(grp).today)}</span></h3>
      <div class="kpi" style="box-shadow:none;padding:0">
        <div class="val">${fmt(groupTotal(grp).today)}</div>
        <div class="cmp">${diffChip(groupTotal(grp).diff)} ${T('·', 'vs')} ${fmt(groupTotal(grp).yesterday)}</div>
      </div>
      ${groupTotal(grp).today == null ? `<p class="note ar">${T('البيان غير موجود', 'No figure available')}</p>` : ''}
    </div>
    <a class="trendlink" href="#/trend/g/${grp.id}"><span class="${EN ? '' : 'ar-i'}">${T('ترند الكمية للمجموعة', 'Quantity trend for this group')}</span><span>›</span></a>
    <div class="wells">${sorted.map((w) => wellCard(w, max)).join('')}</div>
    ${sub}
    ${
      grp.manualWells?.length
        ? `${N('مجموع المجموعة ناقص بئر ثابت. ضفته، وبقى المجموع:', 'The group total leaves out one fixed well. Added, the total is:')}
           ${manualValues(grp)}
           ${N('ونفس الرقم في سطر آبار أبو ماضي.', 'The same figure appears on the Abu Madi wells line.')}`
        : ''
    }
    ${
      grp.missingWells && grp.missingWells.length
        ? `<p class="note ar">${T(
            `ناقص في شيت النهاردة (مستبعد من المجموع): ${esc(grp.missingWells.join(' · '))}`,
            `Missing from today's sheet (left out of the total): ${esc(grp.missingWells.join(' · '))}`,
          )}</p>`
        : ''
    }
    ${N('الترتيب بأكبر فرق أول. الشريط = إنتاج اليوم بلون الفرق، والرمادي امبارح.', 'Ordered by biggest change first. Bar = today in the change colour, grey = yesterday.')}
    ${reviewNotes(d, 'group.' + grp.id)}`,
  )}`;
}

function totalWellsPage(d) {
  const g = d.wells.groups;
  const tw = (d.wells.subtotals && d.wells.subtotals.totalWells) || { today: null, yesterday: null, diff: null };
  const rawRows = (d.blocks && d.blocks.rawGas && d.blocks.rawGas.rows) || [];
  const amWells = rawRows.find((r) => r.key === 'amWells') || { today: null };
  const amGroup = (d.wells.printed || {})['Total A/M'] || { today: null, yesterday: null };
  const am = g.find((x) => x.id === 'AM');
  const max = maxOf(g.map((x) => groupTotal(x).today));
  return `<a class="back" href="#/wells">← Wells</a>
  ${page(
    'All Wells',
    SUB('مجموع المجموعات الخمسة، ونصيب كل مجموعة.', 'Sum of the five groups, and each group share.'),
    `<div class="card">
      <h3>${T('مجموع الآبار', 'All Wells')} <span class="hint">SCM</span></h3>
      <div class="kpi" style="box-shadow:none;padding:0">
        <div class="val">${fmt(tw.today)}</div>
        <div class="cmp">${diffChip(tw.diff)} ${T('·', 'vs')} ${fmt(tw.yesterday)}</div>
      </div>
    </div>
    <div class="card">
      <h3>${T('المجموعات', 'Groups')} <span class="hint">${T('اليوم / النسبة', 'today / share')}</span></h3>
      <table class="tbl">
        <thead><tr><th>${T('المجموعة', 'Group')}</th><th class="num">${T('اليوم', 'Today')}</th><th class="num">${T('الفرق', 'Diff')}</th><th class="num">${T('النسبة', 'Share')}</th></tr></thead>
        <tbody>${g
          .map(
            (x) => `<tr>
          <td class="it">${esc(x.nameEn)}${bar(groupTotal(x).today, groupTotal(x).yesterday, max)}</td>
          <td class="num">${fmt(groupTotal(x).today)}</td>
          <td class="num ${cls(groupTotal(x).diff)}">${signed(groupTotal(x).diff)}</td>
          <td class="num">${tw.today ? ((groupTotal(x).today / tw.today) * 100).toFixed(1) + '%' : '—'}</td></tr>`,
          )
          .join('')}
        <tr class="total"><td>${T('مجموع الآبار', 'All Wells')}</td><td class="num">${fmt(tw.today)}</td><td class="num ${cls(tw.diff)}">${signed(tw.diff)}</td><td class="num">100%</td></tr>
        </tbody>
      </table>
    </div>
    ${N('التوتال هو نفسه سطر آبار أبو ماضي، ومجموع المجموعات الخمسة بيوصله بعد إضافة البئر الثابت على مجموعة أبو ماضي.', 'The total equals the Abu Madi wells line, and the five groups reach it once the fixed well is added to the Abu Madi group.')}
    <p class="vals">A/M Wells ${fmt(amWells.today)} &middot; Total A/M ${fmt(amGroup.today)} + A/M-5 ${fmt(5000)} = ${fmt(am ? groupTotal(am).today : null)}</p>
    ${am && groupTotal(am).today == null ? `<p class="note ar">${T('البيان غير موجود', 'No figure available')}</p>` : ''}`,
  )}`;
}

/* ---------- Flared + Fuel ---------- */

function flaredFuelPage(d) {
  const fl = blockRows(d, 'flaredGas')[0] || { today: null, yesterday: null, diff: null };
  const fuel = blockRows(d, 'fuelGas');
  const fuelTotal = fuel.find((r) => r.key === 'total');
  const max = maxOf(fuel.flatMap((r) => [r.today, r.yesterday]));
  return page(
    'Flared & Fuel',
    SUB('الفليرد والفيول في صفحة واحدة، وكل واحد ليه عداده.', 'Flared and fuel on one page, each with its own meter.'),
    `
    <div class="hero">
      <div class="kpi">
        <div class="lbl"><span>Flared Gas, SCM</span>${fl && fl.key ? trendIc('p', rowCanon('flaredGas', fl), 'Flared Gas') : ''}</div>
        <div class="val">${fmt(fl.today)}</div>
        <div class="cmp">${diffChip(fl.diff)} ${T('·', 'vs')} ${fmt(fl.yesterday)}</div>
      </div>
      <div class="kpi">
        <div class="lbl"><span>Fuel Gas, SCM</span>${fuelTotal ? trendIc('p', rowCanon('fuelGas', fuelTotal), 'Fuel Gas') : ''}</div>
        <div class="val">${fmt(fuelTotal.today)}</div>
        <div class="cmp">${diffChip(fuelTotal.diff)} ${T('·', 'vs')} ${fmt(fuelTotal.yesterday)}</div>
      </div>
    </div>
    <div class="card" style="margin-top:12px">
      <h3>Measured Fuel Gas, SCM <span class="hint">Total ${fmt(fuelTotal.today)}</span></h3>
      <table class="tbl">${meterHead(d)}<tbody>${fuel.map((r) => meterRow(r, max, { bars: true, trend: trendIc('p', rowCanon('fuelGas', r), r.label) })).join('')}</tbody></table>
    </div>
    ${trendList([{ key: 'gt:flaredGas', label: 'Flared Gas' }, { key: 'gt:fuelGas', label: 'Fuel Gas' }])}
    ${N('الفليرد سطر واحد، والفيول مقسم على ثلاث محطات.', 'Flared is one line; fuel is split over three plants.')}
    <p class="vals">Flared: FQI's &nbsp;|&nbsp; Fuel: LPG, Elqar'a, Elgamil</p>
    ${reviewNotes(d, 'flaredGas.')}${reviewNotes(d, 'fuelGas.')}`,
  );
}

/* ---------- Block diagram ---------- */

const PIPE = { mp: '#d02f2f', lp: '#1f6fb2', bypass: '#1a8f4f', mixed: '#5d6f80' };

function diagramSvg(d) {
  const geom = state.geom;
  // fit: the drawing width minus the card's side padding, so nothing is clipped
  if (!state.baseW) state.baseW = Math.max(300, Math.min(1900, window.innerWidth - 40));
  const dW = Math.round(state.baseW * state.scale);
  const b = d.blockDiagram;
  const W = geom.width;
  // The page's lower third is the printed legend, which the app shows as cards,
  // so the drawing is cropped to the part that actually has content.
  const contentBottom = Math.max(
    60,
    ...geom.pipes.map((p) => Math.max(p.y1, p.y2)),
    ...(b.nodes ?? []).filter((n) => n && n.bbox).map((n) => n.bbox.y1),
    ...(b.annotations ?? []).map((a) => a.y),
  );
  const H = Math.min(geom.height, Math.ceil(contentBottom + 10));

  const pipes = geom.pipes
    .map(
      (p) =>
        `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${PIPE[p.c]}" stroke-width="${Math.max(
          1.6,
          p.w * 0.95,
        )}" stroke-linecap="round" ${p.c === 'mixed' ? 'stroke-dasharray="5 3" opacity=".85"' : ''}/>`,
    )
    .join('');

  const nodes = b.nodes
    .filter((n) => n.bbox)
    .map((n) => {
      const { x0, y0, x1, y1 } = n.bbox;
      const w = Math.max(58, x1 - x0);
      const words = n.label.split(' ');
      const lines = [];
      let cur = '';
      for (const word of words) {
        if ((cur + ' ' + word).trim().length > 15 && cur) {
          lines.push(cur);
          cur = word;
        } else cur = (cur + ' ' + word).trim();
      }
      if (cur) lines.push(cur);
      const label = lines
        .slice(0, 2)
        .map((l, i) => `<text x="${x0 + w / 2}" y="${y0 + 9 + i * 7.2}" class="nd-l">${esc(l)}</text>`)
        .join('');
      const val =
        n.flow == null
          ? ''
          : `<text x="${x0 + w / 2}" y="${y1 - 10}" class="nd-p">${n.pressure} barg</text>
             <text x="${x0 + w / 2}" y="${y1 - 3}" class="nd-f">${n.flow} MMSCM</text>`;
      return `<g><rect x="${x0}" y="${y0}" width="${w}" height="${y1 - y0}" rx="3" class="nd-box"/>${label}${val}</g>`;
    })
    .join('');

  const annots = (b.annotations ?? [])
    .map((a) => `<text x="${a.x}" y="${a.y}" class="an">${esc(a.t)}</text>`)
    .join('');

  const box = b.totalProduction || {};
  const boxRows = ['gasSCM', 'gasMMSCF', 'gasBOE', 'condBbls', 'lpgTons', 'lpgBbls', 'boepd']
    .filter((k) => box[k] && box[k].label != null)
    .map(
      (k, i) =>
        `<text x="690" y="${82 + i * 9}" class="tp-l">${esc(box[k].label)}</text>
         <text x="824" y="${82 + i * 9}" class="tp-v">${fmt(box[k].value, k === 'gasMMSCF' || k === 'lpgTons' ? 2 : 0)}</text>`,
    )
    .join('');

  return `<svg id="dsvg" viewBox="0 0 ${W} ${H}" width="${dW}" height="${Math.round((H / W) * dW)}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
    <style>
      .nd-box{fill:#f4f8fb;stroke:#9aabbc;stroke-width:.9}
      .nd-l{fill:#10283e;font:600 7px system-ui;text-anchor:middle}
      .nd-p{fill:#1a5f96;font:7px system-ui;text-anchor:middle}
      .nd-f{fill:#8a5a00;font:600 7px system-ui;text-anchor:middle}
      .an{fill:#2f4358;font:6.5px system-ui}
      .tp-l{fill:#2f4358;font:7px system-ui}
      .tp-v{fill:#10283e;font:600 7.5px system-ui;text-anchor:end}
      .ttl{fill:#10283e;font:600 9px system-ui}
    </style>
    <rect width="${W}" height="${H}" fill="#ffffff"/>
    <text x="10" y="24" class="ttl">Gas Distribution Block Diagram of Nile Delta Fields — ${dmy(
      b.productionDay,
    )}</text>
    <rect x="684" y="62" width="148" height="70" rx="3" fill="#f4f8fb" stroke="#9aabbc"/>
    <text x="690" y="74" class="ttl">Total Production</text>
    ${boxRows}
    ${pipes}
    ${nodes}
    ${annots}
  </svg>`;
}

function diagramPage(d) {
  const b = d.blockDiagram || {};
  if (!Array.isArray(b.nodes) || !b.nodes.length) {
    return `<div class="card"><div class="card-head"><h2>${T('الدياجرام', 'Diagram')}</h2></div>
      <div class="hint">${T('شكل الدياجرام مش جاي مع الفيد ده — باقي الصفحات شغالة عادي.', 'This feed has no diagram drawing — the other pages still work.')}</div></div>`;
  }
  const legend = b.legend || {};
  const status = legend.statusLines ?? [];
  // Only the lines the drawing actually marks get a check; the rest are plain
  // notes in the legend, so the app never invents a status for them.
  const statusHtml = status
    .map((s) => {
      const color = s.textColor === 'green' ? 'var(--up)' : s.textColor === 'red' ? 'var(--down)' : 'var(--ink)';
      const mark = s.markPresent
        ? `<span style="color:${s.markColor === 'red' ? 'var(--down)' : 'var(--ink)'};font-weight:700">✔</span>`
        : '<span style="color:#c2ccd6">–</span>';
      return `<li style="color:${color};${s.markPresent ? '' : 'opacity:.8'}">${mark} ${esc(s.text)}</li>`;
    })
    .join('');
  const notes = (legend.notes ?? []).map((n) => `<li>${esc(n)}</li>`).join('');
  const eq = (legend.equations ?? []).map((n) => `<li>${esc(n)}</li>`).join('');
  const meters = (legend.meters ?? []).map((m) => `<li>${m.n} — ${esc(m.text)}</li>`).join('');

  return page(
    'Diagram',
    `<p class="${EN ? '' : 'ar'}">${T('شبكة توزيع الغاز. إنتاج يوم', 'Gas distribution network. Production day')}</p>
     <p class="vals">${dmy(b.productionDay)}</p>
     <div class="grid3" style="margin:10px 0 8px">
      <button class="chip" data-zoom="fit">${T('ملء', 'Fit')}</button>
      <button class="chip" data-zoom="normal">${T('عادي', 'Normal')}</button>
      <button class="chip" data-zoom="zoom">${T('تكبير', 'Zoom')}</button>
    </div>`,
    `<div class="diagram-wrap">
      <div class="diagram-scroll" id="dscroll" title="pinch or double tap to zoom">${diagramSvg(d)}</div>
    </div>
    <p class="note ${EN ? 'en' : 'ar'}" style="margin:8px 2px 0">${T('الضغط بالبار والتدفق بالمليون متر مكعب عند كل نقطة. كبّر بصباعين (pinch) أو بضغطة مزدوجة، واسحب بإصبع واحد بعد التكبير.', 'Pressure in bar and flow in million cubic metres at every point. Pinch with two fingers or double tap to zoom, then drag with one finger.')}</p>
    <div class="diagram-legend">
      <h3 style="margin:0 0 6px;font-size:14px">${T('حالة التشغيل', 'Operating status')}</h3>
      <ul style="list-style:none;padding:0;margin:0;font-size:13px">${statusHtml}</ul>
      ${EN ? '<p class="note en" style="margin:8px 0 0">Two marks on the drawing: black means normal operation, red means Nidoco diverted to LPG, and the green line is the LTS path. The four lines with a dash carry no mark, so they are shown as plain text with no status.</p>' : '<p class="note ar" style="margin:8px 0 0">في الرسمة علامتين: السوداء معناها الوضع الطبيعي، والحمراء معناها تحويل نيدوكو للجمل، والخط الأخضر هو مسار الوحدات. الأربع سطور اللي جنبها شرطة مفيش فيها علامة، فبنعرضها كنص من غير حالة.</p>'}
      <p class="vals">&#10004; black = normal &nbsp;|&nbsp; &#10004; red = Nidoco diverted to LPG/LTS &nbsp;|&nbsp; green = LTS path</p>
    </div>
    <div class="card">
      <details><summary>${T('ملاحظات وعدادات ومعادلات التدفق', 'Notes, meters and flow equations')}</summary>
        <ul class="checks">${notes}</ul>
        <ul class="checks">${meters}</ul>
        <ul class="checks">${eq}</ul>
      </details>
    </div>`,
  );
}

/* ---------- Router ---------- */

function currentPage() {
  return location.hash.replace(/^#\/?/, '').split('/')[0] || 'production';
}

// نِسب الزوم: ملء = 1، عادي = 1100px على عرض الشاشة، تكبير = 1900px.
function zoomTarget(kind) {
  const b = state.baseW || Math.max(300, Math.min(1900, window.innerWidth - 40));
  if (kind === 'fit') return 1;
  if (kind === 'zoom') return Math.max(1, 1900 / b);
  return Math.max(1, 1100 / b);
}

// الزوم بيتم بتغيير مقاس الرسمة (SVG متجه، فالنص بيفضل مقروء عند أي تكبير،
// مفيش بكسلة). السحب بإصبع واحد بيعمله المتصفح نفسه عن طريق scroll المربع.
function bindZoom() {
  const sc = $('#dscroll');
  document.querySelectorAll('[data-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const svg = $('#dsvg');
      const kind = btn.dataset.zoom;
      const ns = zoomTarget(kind);
      if (svg && sc) {
        // نحافظ على نفس النقطة في نص الشاشة
        const cx = sc.clientWidth / 2;
        const cy = sc.clientHeight / 2;
        setScale(ns, cx, cy);
      } else {
        state.scale = ns;
        state.autoFit = false;
        if (state.data) { $('#main').innerHTML = feedNotice() + diagramPage(state.data); bindZoom(); }
      }
    });
  });
  if (!sc) return;

  const svg = $('#dsvg');
  if (!svg) return;

  function applySize() {
    const b = state.baseW || Math.max(300, Math.min(1900, window.innerWidth - 40));
    const vb = (svg.getAttribute('viewBox') || '0 0 900 620').split(/\s+/).map(Number);
    const ratio = vb[3] && vb[2] ? vb[3] / vb[2] : 0.68;
    const w = Math.round(b * state.scale);
    const h = Math.round(w * ratio);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.style.width = w + 'px';
    svg.style.height = h + 'px';
  }

  function setScale(ns, cx, cy) {
    const lo = 1, hi = 6;
    ns = Math.max(lo, Math.min(hi, ns));
    const old = state.scale;
    if (Math.abs(ns - old) < 0.004) return;
    const b = state.baseW || sc.clientWidth || 360;
    const fx = (sc.scrollLeft + cx) / (b * old);
    const fy = (sc.scrollTop + cy) / (b * old);
    state.scale = ns;
    state.autoFit = false;
    applySize();
    sc.scrollLeft = fx * (b * ns) - cx;
    sc.scrollTop = fy * (b * ns) - cy;
  }
  window.__diagSetScale = setScale;

  // pinch: بإصبعين. الـ CSS بيمنع pinch-zoom بتاع الصفحة، فالإيماءة بتوصل هنا.
  let pinch = null;
  let pinchUsed = false;
  let tapT = 0;
  let tapX = 0;
  let tapY = 0;
  let dragged = false;
  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

  let lastTouch = 0;
  sc.addEventListener('touchstart', (e) => {
    lastTouch = Date.now();
    const r = sc.getBoundingClientRect();
    if (e.touches.length === 2) {
      pinch = { d: dist(e.touches[0], e.touches[1]), s: state.scale };
      pinchUsed = true;
      tapT = 0;
    } else if (e.touches.length === 1) {
      pinchUsed = false;
      dragged = false;
      tapX = e.touches[0].clientX - r.left;
      tapY = e.touches[0].clientY - r.top;
    }
  }, { passive: true });

  sc.addEventListener('touchmove', (e) => {
    const r = sc.getBoundingClientRect();
    if (e.touches.length === 2 && pinch) {
      const d = dist(e.touches[0], e.touches[1]);
      if (pinch.d > 0 && d > 0) {
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
        const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
        setScale(pinch.s * (d / pinch.d), cx, cy);
      }
      if (e.cancelable) e.preventDefault();
    } else if (e.touches.length === 1) {
      const dx = e.touches[0].clientX - r.left - tapX;
      const dy = e.touches[0].clientY - r.top - tapY;
      if (Math.hypot(dx, dy) > 9) dragged = true;
    }
  }, { passive: false });

  sc.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) pinch = null;
    if (e.touches.length > 0) return;
    if (pinchUsed || dragged) { pinchUsed = false; tapT = 0; return; }
    // ضغطة مزدوجة: تكبّر / ترجّع
    const now = Date.now();
    if (now - tapT < 330) {
      tapT = 0;
      const ns = state.scale > 1.15 ? 1 : zoomTarget('normal');
      setScale(ns, tapX, tapY);
    } else {
      tapT = now;
    }
  }, { passive: true });

  // ماوس (للتجربة على الكمبيوتر): سحب = تمرير، وعجلة + Ctrl = زوم، ودبل كليك = زوم
  let drag = null;
  sc.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop, moved: false };
  });
  window.addEventListener('mousemove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    sc.scrollLeft = drag.l - dx;
    sc.scrollTop = drag.t - dy;
  });
  window.addEventListener('mouseup', () => { drag = null; });
  sc.addEventListener('dblclick', (e) => {
    // على التاتش كروم بيبعت dblclick بعد الضغطة المزدوجة، وده كان بيرجّع الزوم تاني
    if (Date.now() - lastTouch < 900) return;
    const r = sc.getBoundingClientRect();
    const ns = state.scale > 1.15 ? 1 : zoomTarget('normal');
    setScale(ns, e.clientX - r.left, e.clientY - r.top);
    e.preventDefault();
  });
  sc.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    const r = sc.getBoundingClientRect();
    setScale(state.scale * (e.deltaY < 0 ? 1.12 : 0.89), e.clientX - r.left, e.clientY - r.top);
    e.preventDefault();
  }, { passive: false });
}

// لما التليفون يلف: نعيد قياس عرض الشاشة والرسمة تفضل بنفس نسبة الزوم.
let diagRz = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    clearTimeout(diagRz);
    diagRz = setTimeout(() => {
      if (currentPage() !== 'diagram' || !state.data) return;
      const sc = $('#dscroll');
      const w = sc ? sc.clientWidth : 0;
      if (w > 0 && Math.abs(w - state.baseW) > 1) {
        state.baseW = w;
        route();
      }
    }, 220);
  });
}

/* ---------- حاسبة فقد الإنتاج بسبب قفل بئر ---------- */
// الفقد = (إنتاج البئر اليومي ÷ 24) × عدد ساعات القفل.
// الإنتاج بيتاخد من آخر يوم مسجّل للبئر نفسه، مش بالضرورة يوم التقرير.
function lossWellRows(d) {
  const h = loadHist();
  const days = Object.keys(h).sort();
  const out = [];
  (d.wells.groups || []).forEach((g) => {
    (g.wells || []).forEach((w) => {
      let v = null, day = null;
      for (let i = days.length - 1; i >= 0; i--) {
        const hv = h[days[i]] && h[days[i]].wells ? h[days[i]].wells[w.name] : null;
        if (hv != null) { v = hv; day = days[i]; break; }
      }
      if (v == null && w.today != null) { v = w.today; day = d.productionDay; }
      if (v != null) out.push({ name: w.name, v, day, group: g.id });
    });
  });
  return out;
}

function lossPage(d) {
  const rows = lossWellRows(d);
  const opts = rows
    .map((r) => `<option value="${esc(r.name)}" data-v="${r.v}" data-day="${esc(r.day || '')}">${esc(r.name)} — ${fmt(r.v)} SCM (${esc(dShort(r.day))})</option>`)
    .join('');
  return page(
    T('حاسبة الفقد', 'Loss calculator'),
    `<p class="ar">فقد الإنتاج بسبب قفل بئر: الإنتاج اليومي ÷ ٢٤ × عدد ساعات القفل.</p>
     <div class="card" style="margin-top:10px">
      <label class="lbl" for="lossWell">${T('البئر', 'Well')}</label>
      <select id="lossWell" style="width:100%;padding:10px;border:1px solid #c9d6e2;border-radius:10px;font:inherit;background:#fff">${opts}</select>
      <label class="lbl" for="lossHours" style="margin-top:12px">${T('ساعات القفل', 'Shut-in hours')}</label>
      <input id="lossHours" style="width:100%;padding:10px;border:1px solid #c9d6e2;border-radius:10px;font:inherit" type="number" min="0" max="24" step="0.5" value="6" inputmode="decimal">
      <div id="lossOut" style="margin-top:14px"></div>
     </div>
     ${N('الرقم تقديري على آخر قراءة مسجّلة للبئر، وبيتعرض مع المعادلة عشان تراجعه.', 'The figure uses the last recorded reading for that well, and the equation is shown so you can check it.')}`,
  );
}

function bindLoss() {
  const sel = document.getElementById('lossWell');
  const hrs = document.getElementById('lossHours');
  const out = document.getElementById('lossOut');
  if (!sel || !hrs || !out) return;
  const calc = () => {
    const opt = sel.options[sel.selectedIndex];
    const v = opt ? Number(opt.getAttribute('data-v')) : NaN;
    const day = opt ? opt.getAttribute('data-day') : '';
    const hh = Number(String(hrs.value).replace(',', '.'));
    if (!isFinite(v) || !isFinite(hh) || hh < 0) {
      out.innerHTML = `<p class="note ar">اكتب عدد الساعات الأول.</p>`;
      return;
    }
    const loss = (v / 24) * hh;
    const val = Number.isInteger(loss) ? loss : Math.round(loss * 10) / 10;
    out.innerHTML = `<div class="lbl">${T('الفقد', 'Loss')}</div>
      <div class="val">${fmt(val)} SCM</div>
      <p class="vals">${fmt(v)} ÷ 24 × ${hh} = ${fmt(val)}</p>
      <p class="vals">${T('إنتاج البئر', 'Well rate')}: ${esc(sel.value)} · ${fmt(v)} SCM · ${esc(dLong(day))}</p>`;
  };
  sel.addEventListener('change', calc);
  hrs.addEventListener('input', calc);
  calc();
}

function route() {
  orderGroups(state.data);
  const hash = location.hash.replace(/^#\/?/, '') || 'production';
  const [pageName, arg] = hash.split('/');
  const d = state.data;
  let html = '';
  let nav = pageName;

  if (pageName === 'production') html = productionPage(d);
  else if (pageName === 'raw') html = rawPage(d);
  else if (pageName === 'wells') {
    html = arg ? wellsGroupPage(d, arg) : wellsIndexPage(d);
    nav = 'wells';
  } else if (pageName === 'loss') {
    html = lossPage(d);
    nav = 'wells';
  } else if (pageName === 'trend') html = trendPage(d, hash.split('/').slice(1).join('/'));
  else if (pageName === 'flared') html = flaredFuelPage(d);
  else if (pageName === 'diagram') {
    if (arg && Number(arg) > 0) { state.scale = Number(arg); state.autoFit = false; }
    html = diagramPage(d);
  }
  else html = productionPage(d);

  $('#main').innerHTML = staleNotice(d) + feedNotice() + html;
  // Fit the drawing to the real container width once it is in the DOM, so the
  // whole network is visible on the first look instead of a cropped slice.
  if (pageName === 'diagram') {
    const sc = $('#dscroll');
    const w = sc && sc.clientWidth > 0 ? sc.clientWidth : 0;
    if (w > 0 && Math.abs(w - state.baseW) > 1) {
      state.baseW = w;
      state.autoFit = false;
      $('#main').innerHTML = staleNotice(d) + feedNotice() + diagramPage(d);
    }
  }
  document.querySelectorAll('nav.bottom a').forEach((a) => a.classList.toggle('on', a.dataset.k === nav));
  bindZoom();
  bindLoss();
  bindRng();
  bindTrendPick();
  bindSparkPick();
  try { if (window.NDFChartExport) window.NDFChartExport.wire(); } catch (e) {}
  syncBottomBack(pageName, arg);
  window.scrollTo(0, 0);
}

function header() {
  const d = state.data;
  const failed = d.checks.filter((c) => !c.ok && c.severity === 'error');
  const f = state.feed || { ok: true };
  const problems = failed.length + (f.ok ? 0 : 1);
  const badge = problems
    ? `<span class="badge warn">${T('فحص', 'check')}: ${problems}</span>`
    : `<span class="badge">${T('البيانات تمام', 'data ok')}</span>`;
  const backBtn = `<button class="navback" id="navBack" type="button" aria-label="${T('رجوع', 'Back')}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  return `<div class="brand">NDF production app.</div>
    <div class="brand-by">By Eng. : Mahmoud Ali</div>
    <div class="row1">${backBtn}<h1>A/M Tracking</h1>${badge}</div>
    <div class="day">${d.issuedOn
      ? T(`إنتاج يوم ${dmy(d.productionDay)} · صادر ${dmy(d.issuedOn)}`, `Production day ${dmy(d.productionDay)} · issued ${dmy(d.issuedOn)}`)
      : T(`إنتاج يوم ${dmy(d.productionDay)}`, `Production day ${dmy(d.productionDay)}`)}</div>`;
}

function localToday() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

// البيانات قديمة = أحدث يوم في الفيد أقدم من امبارح. نفس منطق التطبيق الأم.
function staleNotice(d) {
  const day = d && d.productionDay;
  if (!day) return '';
  const expected = shiftDay(localToday(), -1);
  if (day >= expected) return '';
  return `<div class="feedwarn stale">
    <b class="${EN ? '' : 'ar'}">${T(`البيانات قديمة — آخر يوم عندنا ${dmy(day)}`, `Data is old — newest day is ${dmy(day)}`)}</b>
  </div>`;
}

function feedNotice() {
  const f = state.feed || { ok: true };
  if (f.ok) return '';
  const day = dmy((state.data && state.data.productionDay) || f.day);
  let stamp = null;
  try { stamp = JSON.parse(localStorage.getItem('am_track_feed_cache_at_v1') || 'null'); } catch (e) { stamp = null; }
  const fresh = !!(stamp && stamp.at && (Date.now() - Number(stamp.at)) < 20 * 3600 * 1000);
  const when = fresh ? new Date(Number(stamp.at)) : null;
  const hhmm = when ? String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0') : '';
  if (fresh) {
    return `<div class="feedwarn ok">
    <b class="${EN ? '' : 'ar'}">${T(`بيانات محفوظة — اتحدّثت النهاردة ${hhmm} · يوم ${day}`, `Saved data — updated today at ${hhmm} · day ${day}`)}</b>
  </div>`;
  }
  const msg = f.err === 'shape'
    ? T(`شكل بيانات الشيت اتغير — بيعرض آخر نسخة محفوظة من يوم ${day}`, `The sheet layout changed — showing the last saved copy from ${day}`)
    : (f.err === 'DECRYPT' || f.err === 'NO_CRYPTO')
      ? T(`البيانات مش فاتحة — بيعرض آخر نسخة محفوظة من يوم ${day}`, `The data cannot be opened — showing the last saved copy from ${day}`)
      : T(`مش قادر أجيب بيانات الشيت — بيعرض آخر نسخة محفوظة من يوم ${day}`, `Can't load the sheet data — showing the last saved copy from ${day}`);
  return `<div class="feedwarn">
    <b class="${EN ? '' : 'ar'}">${msg}</b>
    <a class="retry" href="#" onclick="location.reload();return false">${T('إعادة المحاولة', 'Retry')}</a>
  </div>`;
}

function applyChromeLang() {
  if (!EN) return;
  const html = document.documentElement;
  html.setAttribute('lang', 'en');
  html.setAttribute('dir', 'ltr');
  document.title = 'A/M Tracking';
  const labels = { production: 'Production', raw: 'Raw', wells: 'Wells', flared: 'Flared', diagram: 'Diagram' };
  document.querySelectorAll('nav.bottom a[data-k]').forEach((a) => {
    const svg = a.querySelector('svg');
    if (svg) a.innerHTML = svg.outerHTML + ' ' + (labels[a.dataset.k] || '');
  });
}

/* ---------- Back navigation ----------
   Every tracking page has one visible back arrow in the header and the phone's
   back button does the same thing: one step back inside the app, and from the
   first page back to the app itself. Only the app's own home lets the app close. */
let navDepth = 0;      // in-app steps since this page loaded
let backFlag = false;  // the next hashchange is our own history.back()

function isEmbedded() { return !!(window.parent && window.parent !== window); }

function appReturn() {
  if (isEmbedded()) { try { window.parent.postMessage('ndf:back', '*'); return; } catch (e) {} }
  if (window.history.length > 1) { try { window.history.back(); return; } catch (e) {} }
  try { location.replace('../index.html'); } catch (e) { location.href = '../index.html'; }
}

function stepBack() {
  if (navDepth > 0) { backFlag = true; window.history.back(); return; }
  appReturn();
}

window.__androidBack = function () {
  if (navDepth > 0) { backFlag = true; window.history.back(); return true; }
  if (isEmbedded()) return false; // let the app shell take it to its own home
  appReturn();
  return true;                    // a tracking page never closes the app
};

// Bottom back button: same step as the header arrow, pinned above the tab bar,
// and it never shows on the app's first screen.
function syncBottomBack(pageName, arg) {
  const bb = document.getElementById('backBottom');
  if (!bb) return;
  // الزرار في كل الصفحات بلا استثناء: الصفحة دي بتتفتح من الرئيسية،
  // فلازم يبقى فيه طريقة ترجّع منها.
  bb.style.display = 'flex';
}

function showEmpty() {
  const msg = 'الصفحة دي بتفتح من جوه التطبيق بعد التفعيل. افتح التطبيق واستنى ثانية، أو اضغط «حاول تاني».';
  const top = document.getElementById('top');
  if (top) top.innerHTML = '<div class="empty">' + msg + '</div>';
  const main = document.getElementById('main');
  if (main) main.innerHTML = '<div class="empty">' + msg + '</div>';
}

async function boot(rawOverride) {
  applyChromeLang();
  // مفيش أي بيانات مدمجة في التطبيق: اللقطة بتيجي من الفيد المشفّر بس
  let bundled = window.__DATA__ || null;
  if (!bundled) {
    try {
      const raw = rawOverride || window.__NDF_RAW__;
      if (raw) { await fromRaw(raw); bundled = FEED_BASE; }
      else {
        try { await httpText(feedUrl()); bundled = FEED_BASE; }
        catch (e) {
          // مفيش نت: بنفتح آخر فيد مشفّر محفوظ في نفس التخزين بالمفتاح اللي معانا
          const env = (() => { try { return localStorage.getItem(ENV_CACHE); } catch (e2) { return null; } })();
          if (env) { await fromRaw(env); bundled = FEED_BASE; }
          else throw e;
        }
      }
    } catch (e) { bundled = FEED_BASE; }
  }
  if (!bundled) {
    showEmpty();
    /* بنسأل التطبيق الأم يدينا المفتاح/الفيد (مهم جوه الـWebView).
       بنكرر السؤال كذا مرة لأن الأم ممكن تكون لسه بتفتح الفيد وقت ما الصفحة بتبدأ. */
    let ask = 0;
    const askParent = () => {
      if (state.data) return;
      try { if (window.parent && window.parent !== window) window.parent.postMessage('ndf:needfeed', '*'); } catch (e) {}
      if (++ask < 8) setTimeout(askParent, 1200);
    };
    askParent();
    return;
  }
  if (urlKey()) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} }
  applySheetGroupTotals(bundled);
  auditTotals(bundled);
  state.data = orderGroups(await withFeed(bundled, rawOverride || window.__NDF_RAW__));
  window.__STATE__ = state; // test hook
  state.geom = window.__GEOM__ ?? (await fetch('spec/block-geometry.json').then((r) => r.json()));
  recordHistory(state.data);
  seedHistory();
  saveSnapshot(state.data);
  $('#top').innerHTML = header();
  const nb = document.getElementById('navBack');
  if (nb) nb.addEventListener('click', stepBack);
  const bb = document.getElementById('backBottom');
  if (bb) {
    bb.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${T('رجوع', 'Back')}</span>`;
    bb.addEventListener('click', stepBack);
  }
  window.addEventListener('hashchange', () => {
    if (backFlag) { backFlag = false; navDepth = Math.max(0, navDepth - 1); }
    else navDepth += 1;
    route();
  });
  route();
}

boot();
