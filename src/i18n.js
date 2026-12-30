// One dictionary + one helper for both languages.
// Views stay single-source: every rendered page passes through localize().

import BASE_DICT from './i18n.dict.js';
import DATA from './i18n.data.js';

export const AR = 'ar';
export const EN = 'en';

let current = AR;

export function setLang(lang) {
  current = lang === EN ? EN : AR;
  return current;
}
export function getLang() { return current; }
export function isEn() { return current === EN; }

// Arabic source string -> English. Keys are the exact strings used in the views.
export const DICT = { ...BASE_DICT, ...DATA };

// Numeric / templated strings first, then exact phrases. No substring rewriting:
// a string either matches a pattern, matches the dictionary exactly, or stays as is.
const tr = (x) => DICT[String(x).trim()] || String(x).trim();
const MONTH_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const CHANNEL = { 'اتصال': 'Call', 'واتساب': 'WhatsApp', 'الموقع': 'Website' };
const ARW = '[\u0600-\u06FF][\u0600-\u06FF ]*';

const NUM_UNITS = {
  'فاتورة': 'invoices',
  'فواتير': 'invoices',
  'موعد': 'appointments',
  'مواعيد': 'appointments',
  'زيارة': 'visits',
  'زيارات': 'visits',
  'طلب': 'requests',
  'طلبات': 'requests',
  'رسالة': 'messages',
  'رسائل': 'messages',
  'حساب': 'accounts',
  'حسابات': 'accounts',
  'حجز': 'bookings',
  'حجوزات': 'bookings',
  'تقييم': 'reviews',
  'تقييمات': 'reviews',
  'عميل مسجل': 'registered customers',
  'عملاء مسجلين': 'registered customers',
  'تحليل معملي': 'lab tests',
  'تحاليل معملية': 'lab tests',
};

export const PATTERNS = [
  // a count at the end of a heading, and a count with a leading separator
  [/^(.+) — عرض (\d+) من (\d+)$/, (m, head, shown, total) => `${tr(head)} — Showing ${shown} of ${total}`],
  [/^· (\d+) (حجوزات|حجز|تقييمات|تقييم|زيارات|زيارة|مواعيد|موعد|طلبات|طلب)$/, (m, n, unit) => `· ${n} ${NUM_UNITS[unit]}`],
  // a number next to a noun: Arabic picks the noun form from the number, English does not
  [/^(\d+) (تحاليل معملية|عملاء مسجلين|تحليل معملي|عميل مسجل|تقييمات|فاتورة|فواتير|مواعيد|زيارات|حسابات|حجوزات|زيارة|طلبات|رسالة|رسائل|تقييم|موعد|حساب|طلب|حجز)$/, (m, n, unit) => `${n} ${NUM_UNITS[unit]}`],
  // count lines and pager text: "عرض 30 من 773", "عرض 20 من 240 تقييم", and the same
  // phrase at the end of a longer line
  [/^عرض (\d+) من (\d+)$/, (m, shown, total) => `Showing ${shown} of ${total}`],
  [/^عرض (\d+) من (\d+) (تقييم|طلب|تذكير|خدمة|حجز|مريض)$/, (m, shown, total, unit) =>
    `Showing ${shown} of ${total} ${{ 'تقييم': 'reviews', 'طلب': 'requests', 'تذكير': 'reminders', 'خدمة': 'services', 'حجز': 'bookings', 'مريض': 'patients' }[unit]}`],
  [/^(.+) · عرض (\d+) من (\d+)$/, (m, head, shown, total) => `${tr(head)} · Showing ${shown} of ${total}`],
  [/^حجوزات (.+) — عرض (\d+) من (\d+)$/, (m, day, shown, total) => `Bookings for ${tr(day)} — Showing ${shown} of ${total}`],
  // the pager's position line
  [/^صفحة (\d+) من (\d+)$/, (m, page, pages) => `Page ${page} of ${pages}`],
  [/^مش ممكن نحذف (.+): عليها (\d+) حجز\. الخدمة اللي عليها حجوزات بتفضل في الكتالوج\.$/, (m, name, n) =>
    `Cannot delete ${tr(name)}: it has ${n} bookings. A service with bookings stays in the catalogue.`],
  // The refusal lists everything holding the service, joined with و; each count is
  // translated on its own so the sentence keeps its meaning in English.
  [/^مش ممكن نحذف (.+): عليها (.+)\. الخدمة اللي عليها ارتباطات بتفضل في الكتالوج\.$/, (m, name, held) =>
    `Cannot delete ${tr(name)}: it has ${held.split(/ و(?=\d|حجز|طلبات|طلب)/).map(heldPhrase).join(' and ')}. A service with linked records stays in the catalogue.`],
  [/^تم حذف (.+)$/, (m, name) => `Deleted ${tr(name)}.`],
  // A seeded person's name is two Arabic words: translate each part when both are known.
  [/^([\u0600-\u06FF][\u0600-\u06FF ]*?) ([\u0600-\u06FF][\u0600-\u06FF ]*)$/, (m, a, b) => (DICT[a] && DICT[b] ? `${DICT[a]} ${DICT[b]}` : m)],
  // Whole-string patterns only: anchored at both ends, so a key can never match
  // inside a word. Values (numbers, times, prices, phones) are carried through
  // untouched and formatted by format.js with an explicit locale.
  [/^(\d+) (يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)$/, (m, d, mon) =>
    `${d} ${MONTH_EN[AR_MONTHS.indexOf(mon)]}`],
  [/^(\d+) (يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر) (\d{4})$/, (m, d, mon, y) =>
    `${d} ${MONTH_EN[AR_MONTHS.indexOf(mon)]} ${y}`],
  [/^(السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة)$/, (m, d) => tr(d)],
  [/^([\u0600-\u06FF ]+) · ([\u0600-\u06FF ]+)$/, (m, a, b) => `${tr(a)} · ${tr(b)}`],
  [/^([\u0600-\u06FF ]+) — ([\u0600-\u06FF ]+)$/, (m, a, b) => `${tr(a)} — ${tr(b)}`],
  [/^([\u0600-\u06FF ]+) (\d{1,2}:\d{2})$/, (m, a, time) => `${tr(a)} ${time}`],
  [/^(\d{1,2}:\d{2}) · ([\u0600-\u06FF ]+)$/, (m, time, a) => `${time} · ${tr(a)}`],
  [/^([\u0600-\u06FF ]+) — (\d[\d ]{6,})$/, (m, name, phone) => `${tr(name)} — ${phone}`],
];

function matchPattern(text) {
  for (const [re, rep] of PATTERNS) {
    const m = text.match(re);
    if (m) return text.replace(re, typeof rep === 'function' ? rep(...m) : rep);
  }
  return null;
}

const HELD_EN = [
  [/^(\d+) حجوزات$/, (n) => `${n} bookings`],
  // Arabic uses the singular noun after 11 and above, English does not
  [/^(\d+) حجز$/, (n) => `${n} bookings`],
  [/^حجز واحد$/, () => '1 booking'],
  [/^حجزين$/, () => '2 bookings'],
  [/^(\d+) طلبات انتظار$/, (n) => `${n} waitlist requests`],
  [/^(\d+) طلب انتظار$/, (n) => `${n} waitlist requests`],
  [/^طلب انتظار واحد$/, () => '1 waitlist request'],
  [/^طلبين انتظار$/, () => '2 waitlist requests'],
];
function heldPhrase(text) {
  for (const [re, rep] of HELD_EN) {
    const m = text.trim().match(re);
    if (m) return rep(...m.slice(1));
  }
  return text;
}

const AR_RE = /[\u0600-\u06FF]/;

function translateText(text) {
  if (!text || !AR_RE.test(text)) return text;
  const lead = (text.match(/^\s*/) || [''])[0];
  const trail = (text.match(/\s*$/) || [''])[0];
  const core = text.trim().replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
  if (!core) return text;
  if (DICT[core]) return lead + DICT[core] + trail;
  const pat = matchPattern(core);
  if (pat) return lead + pat + trail;
  return text;
}

const ATTRS = ['title', 'placeholder', 'alt', 'aria-label', 'data-label', 'value', 'content'];

function translateAttrs(tag) {
  return tag.replace(/\s(title|placeholder|alt|aria-label|data-label|value|content)="([^"]*)"/g, (m, name, val) => {
    if (!AR_RE.test(val)) return m;
    return ` ${name}="${translateText(val)}"`;
  });
}

// Add data-label to every td so tables can become stacked cards on phones.
function labelTables(html) {
  return html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/g, (table) => {
    const heads = [...table.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) =>
      m[1].replace(/<[^>]+>/g, '').trim());
    if (!heads.length) return table;
    let rowIndex = 0;
    return table.replace(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/g, (body, inner) => {
      const rows = inner.replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g, (tr, cells) => {
        let i = 0;
        const newCells = cells.replace(/<td\b([^>]*)>/g, (m, attrs) => {
          const label = heads[i++] || '';
          if (!label || /data-label=/.test(attrs)) return m;
          return `<td${attrs} data-label="${label}">`;
        });
        rowIndex++;
        return `<tr${tr.match(/^<tr\b([^>]*)>/)[1]}>${newCells}</tr>`;
      });
      return `<tbody${body.match(/^<tbody\b([^>]*)>/)[1]}>${rows}</tbody>`;
    });
  });
}

// Translate every text node and the user-facing attributes; leaves markup intact.
export function localize(html, lang = current) {
  if (lang !== EN) return labelTables(html);
  const out = html
    .replace(/<script\b[\s\S]*?<\/script>/g, (m) => m)
    .replace(/>([^<]+)</g, (m, text) => `>${translateText(text)}<`)
    .replace(/<[^>]+>/g, (tag) => translateAttrs(tag));
  return labelTables(out);
}

export function t(key) {
  if (current === EN) return DICT[key] ?? key;
  return key;
}

// Reverse map for the audit script: every Arabic string still visible in EN mode.
export function untranslated(html) {
  const found = new Set();
  html.replace(/>([^<]+)</g, (m, text) => {
    if (AR_RE.test(text)) found.add(text.trim().slice(0, 80));
    return m;
  });
  html.replace(/\s(title|placeholder|alt|aria-label|data-label)="([^"]*)"/g, (m, name, val) => {
    if (AR_RE.test(val)) found.add(`[${name}] ${val.slice(0, 60)}`);
    return m;
  });
  return [...found];
}

// Seeded-data combinations and counted strings. Anchored at both ends.
PATTERNS.unshift(
  [/^· (.+)$/, (m, x) => `· ${tr(x)}`],
  [/^([\u0600-\u06FF ]+) · ([\u0600-\u06FF ]+) ·$/, (m, a, b) => `${tr(a)} · ${tr(b)} ·`],
  [/^(\d+) حجز مكتمل النهاردة · (\d+) طلب في الانتظار$/, (m, a, b) => `${a} bookings completed today · ${b} requests waiting`],
  [/^إجمالي ([\d,]+) حجز$/, (m, n) => `Total ${n} bookings`],
  [/^(\d+) (يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر) · (\d+) حجز$/, (m, d, mon, n) =>
    `${d} ${MONTH_EN[AR_MONTHS.indexOf(mon)]} · ${n} bookings`],
  [/^(\d+) حجز$/, (m, n) => `${n} bookings`],
  [/^(السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة) (\d+) (ص|م)$/, (m, d, h, ap) => `${tr(d)} ${h} ${ap === 'ص' ? 'am' : 'pm'}`],
);
PATTERNS.unshift(
  [/^(.+) · (\d+) حجز$/, (m, a, n) => `${a} · ${n} bookings`],
  [/^(.+?) — ([\u0600-\u06FF ]+)$/, (m, a, b) => `${tr(a)} — ${tr(b)}`],
  [/^(.+) · ([\u0600-\u06FF ]+) ·$/, (m, a, b) => `${a} · ${tr(b)} ·`],
);
PATTERNS.unshift(
  [/^(.+?) · ([^·]+) ·$/, (m, a, b) => `${tr(a)} · ${tr(b)} ·`],
  [/^(.+) — (\d+) مقدمي خدمة$/, (m, a, n) => `${tr(a)} — ${n} providers`],
);
PATTERNS.unshift(
  // count lines: a heading with a count, and a count with a leading separator
  [/^(.+) — عرض (\d+) من (\d+)$/, (m, head, shown, total) => `${tr(head)} — Showing ${shown} of ${total}`],
  [/^· (\d+) (حجوزات|حجز|تقييمات|تقييم|زيارات|زيارة|مواعيد|موعد|طلبات|طلب)$/, (m, n, unit) => `· ${n} ${NUM_UNITS[unit]}`],
);
PATTERNS.unshift(
  [/^(\d+) سنة خبرة$/, (m, n) => `${n} years experience`],
  [/^(\d+) حجز · (\d+) مقدم خدمة$/, (m, a, b) => `${a} bookings · ${b} providers`],
  [/^· (\d+) حجز$/, (m, n) => `· ${n} bookings`],
  [/^(\d+) حجز دفع عربون$/, (m, n) => `${n} bookings with a deposit`],
  [/^([\d,]+) (حساب|طلب|عميل مسجل|تقييم)$/, (m, n, unit) => `${n} ${{ 'حساب': 'accounts', 'طلب': 'requests', 'عميل مسجل': 'registered customers', 'تقييم': 'reviews' }[unit]}`],
  [/^(\d+) عميل مسجل$/, (m, n) => `${n} registered customers`],
  [/^من (\d+) تقييم$/, (m, n) => `from ${n} reviews`],
  [/^حجوزات اليوم — (\d+)$/, (m, n) => `Today's bookings — ${n}`],
  [/^([\u0600-\u06FF ]+) · (\d+) دقيقة$/, (m, a, n) => `${tr(a)} · ${n} minutes`],
  [/^([\u0600-\u06FF ]+) — (\d+) EGP$/, (m, a, n) => `${tr(a)} — ${n} EGP`],
  [/^([\u0600-\u06FF ]+) — (.+)$/, (m, a, b) => `${tr(a)} — ${tr(b)}`],
  [/^([\u0600-\u06FF ]+) · (.+)$/, (m, a, b) => `${tr(a)} · ${tr(b)}`],
  [/^— (.+)$/, (m, x) => `— ${tr(x)}`],
  [/^(.+?) · ([\u0600-\u06FF ]+)$/, (m, a, b) => `${tr(a)} · ${tr(b)}`],
);
PATTERNS.unshift(
  [/^إجمالي ([\d,]+)$/, (m, n) => `Total ${n}`],
  [/^(\d+) طلبات في الانتظار$/, (m, n) => `${n} requests waiting`],
);
// Trailing-separator form runs first, so the generic "a · b" pattern cannot swallow the dash.
PATTERNS.unshift(
  [/^(.+?) · ([\u0600-\u06FF ]+) ·$/, (m, a, b) => `${tr(a)} · ${tr(b)} ·`],
);
// Server flash messages built from data: translate the frame, keep the values.
PATTERNS.unshift(
  [/^تم حجز (.+) لـ (.+) بإجمالي ([\d,]+) ج$/, (m, svc, name, amount) => `Booked ${tr(svc)} for ${name} for ${amount} EGP`],
  [/^تم حجز (.+) — العربون ([\d,]+) ج$/, (m, svc, amount) => `Booked ${tr(svc)} — deposit ${amount} EGP`],
);

// Last word on the count line: these run before every generic pattern above, so a heading
// with a count is never half translated.
PATTERNS.unshift(
  [/^(.+) — عرض (\d+) من (\d+)$/, (m, head, shown, total) => `${tr(head)} — Showing ${shown} of ${total}`],
  [/^· (\d+) (حجوزات|حجز|تقييمات|تقييم|زيارات|زيارة|مواعيد|موعد|طلبات|طلب)$/, (m, n, unit) => `· ${n} ${NUM_UNITS[unit]}`]
);

// Count + noun lines whose Arabic now agrees with the number in four ways: the
// dual and the 3-to-10 plural have their own forms, so English needs a pattern
// for each of them as well as for the singular.
PATTERNS.unshift(
  [/^([\d,]+) (حسابات|حساب|حسابان|حساب واحد)$/, (m, n) => `${n} accounts`],
  [/^(\d+) حجز · مقدمان للخدمة$/, (m, n) => `${n} bookings · 2 providers`],
  [/^(\d+) حجز · (\d+) مقدمو خدمة$/, (m, n, k) => `${n} bookings · ${k} providers`],
  [/^(\d+) حجز · مقدم خدمة واحد$/, (m, n) => `${n} bookings · 1 provider`],
);
