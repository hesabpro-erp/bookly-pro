import { getSetting } from '../db.js';
import { getLang, isEn, localize } from '../i18n.js';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function doc({ title, description = '', body, bodyClass = '', head = '' }) {
  const en = isEn();
  const html = `<!doctype html>
<html lang="${en ? 'en' : 'ar'}" dir="${en ? 'ltr' : 'rtl'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="preload" href="/fonts/Tajawal-700.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
${head}
</head>
<body class="${esc(bodyClass)}${en ? ' lang-en' : ''}">
${body}
</body>
</html>`;
  // Localize the finished document, not the pieces: interpolated strings are
  // translated as they end up on the page.
  return localize(html, getLang());
}


const ICONS = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  stethoscope:
    '<path d="M5 3v5a4 4 0 0 0 8 0V3"/><path d="M9 12v3a5 5 0 0 0 10 0v-2"/><circle cx="19" cy="10" r="2"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6l-5 8.2A3 3 0 0 0 7.6 21h8.8a3 3 0 0 0 2.6-3.8L14 9V3"/><path d="M7 15h10"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6"/>',
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
};

export function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export function globeIcon() {
  return `<svg class="globe" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>`;
}

export function brandLockup({ size = 26, href = '/', wordmark = true } = {}) {
  const mark = `<svg class="brand-mark" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">
    <rect x="1" y="1" width="30" height="30" rx="9" fill="#be123c"/>
    <rect x="8" y="9.5" width="16" height="13.5" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/>
    <path d="M8 13.5h16" stroke="#fff" stroke-width="1.8"/>
    <path d="M12 7.5v4M20 7.5v4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12.4 17.6l2.2 2.2 4.4-4.4" stroke="#fff" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  return `<a class="brand-lockup" href="${href}">${mark}${wordmark ? '<span class="wordmark">Bookly Pro</span>' : ''}</a>`;
}

export function langSwitch(path = '/') {
  const en = isEn();
  return `<a class="lang-switch" href="/lang/${en ? 'ar' : 'en'}?next=${encodeURIComponent(path)}" aria-label="${en ? 'Switch to Arabic' : 'Switch to English'}">${globeIcon()}<span>${en ? '&#1593;&#1585;&#1576;&#1610;' : 'EN'}</span></a>`;
}

export function publicNav({ active = '' } = {}) {
  const links = [
    ['/', 'الرئيسية'],
    ['/#services', 'الخدمات'],
    ['/#appointments', 'المواعيد'],
    ['/#branches', 'الفروع'],
  ];
  return `<header class="nav">
  <div class="nav-inner">
    ${brandLockup({ size: 30 })}
    <nav class="nav-links">
      ${links
        .map(([href, label]) => `<a href="${href}"${active === label ? ' style="color:#be123c;font-weight:700"' : ''}>${label}</a>`)
        .join('\n      ')}
    </nav>
    <div class="nav-actions">
      ${langSwitch("/")}
      <a class="btn" href="/login">تسجيل الدخول</a>
    </div>
  </div>
</header>`;
}

export function publicFooter() {
  const brand = getSetting('brand_name', 'Bookly Pro');
  return `<footer class="footer">
  <div class="footer-inner">
    <div>
      <div style="margin:0 0 8px">${brandLockup({ size: 26 })}</div>
      <p style="color:#6d5b62;font-size:13.5px;max-width:290px">منصة حجز مواعيد للخدمات والصالونات والصيانة: كتالوج خدمات، تقويم، عربون أونلاين، وتذكيرات للمواعيد.</p>
    </div>
    <div>
      <h4>المنصة</h4>
      <ul><li><a href="/#services">الخدمات</a></li><li><a href="/login">تسجيل الدخول</a></li></ul>
    </div>
    <div>
      <h4>الفروع</h4>
      <ul><li>${esc(brand)}</li><li>${esc(getSetting('address', 'الزمالك، القاهرة'))}</li><li>${esc(getSetting('support_phone', '0100 778 2244'))}</li></ul>
    </div>
    <div>
      <h4>الدعم</h4>
      <ul><li>دليل الاستخدام</li><li>الأسئلة الشائعة</li><li>سياسة الإلغاء</li></ul>
    </div>
  </div>
  <div class="note">© 2026 Bookly Pro</div>
</footer>`;
}

const NAV = [
  ['/app/catalog', 'القائمة'],
  ['/app/profile', 'الملف الشخصي لمقدم الخدمة'],
  ['/app/calendar', 'الكالندر'],
  ['/app/booking', 'الحجوزات'],
  ['/app/payments', 'الدفع والعربون'],
  ['/app/reschedule', 'الإلغاء'],
  ['/app/waitlist', 'قائمة الانتظار'],
  ['/app/reminders', 'التذكيرات'],
  ['/app/reviews', 'التقييمات'],
  ['/app/reports', 'التقارير'],
  ['/app/admin', 'الإدارة'],
];

// A pager for any list that can outgrow its page. The caller supplies the link builder, so
// every current filter and the language travel with the page number.
export function pager({ page, pages, hrefFor }) {
  if (pages <= 1) return '';
  const link = (n, label, disabled) =>
    disabled
      ? `<span class="page-step is-off">${esc(label)}</span>`
      : `<a class="page-step" href="${esc(hrefFor(n))}">${esc(label)}</a>`;
  return `<nav class="pager" aria-label="pagination">
    ${link(page - 1, 'السابق', page <= 1)}
    <span class="page-now">صفحة ${page} من ${pages}</span>
    ${link(page + 1, 'التالي', page >= pages)}
  </nav>`;
}

export function adminShell({ user, title, active, content, flash = '', error = '' }) {
  const shell = `<div class="shell">
  <aside class="sidebar">
    <div class="side-brand">${brandLockup({ size: 26, href: "/app" })}</div>
    <nav class="side-nav">
      ${NAV.map(
        ([href, label]) => `<a href="${href}"${href === active ? ' class="active"' : ''}>${label}</a>`
      ).join('\n      ')}
    </nav>
    <div class="side-foot">
      <div class="who">${esc(user.name)}</div>
      <div>${esc(user.job_title)}</div>
      <form method="post" action="/logout" style="margin-top:8px">
        <button class="btn btn-sm btn-outline" type="submit" style="width:100%">تسجيل الخروج</button>
      </form>
    </div>
  </aside>
  <div class="backdrop" hidden></div>
  <div class="main">
    <header class="topbar">
      <button class="nav-toggle" type="button" aria-label="القائمة" aria-expanded="false">${icon('home', 18)}</button>
      <h1>${esc(title)}</h1>
      <button class="icon-btn" type="button" title="التنبيهات">${icon('bell', 18)}<span class="dot">3</span></button>
      ${langSwitch(active)}
      <span class="user-chip"><span class="avatar">${icon('user', 15)}</span>${esc(user.name)}</span>
    </header>
    <script>
      (function () {
        var t = document.querySelector('.nav-toggle');
        var b = document.querySelector('.backdrop');
        if (!t) return;
        function close() { document.body.classList.remove('nav-open'); t.setAttribute('aria-expanded', 'false'); b.hidden = true; }
        t.addEventListener('click', function () {
          var open = document.body.classList.toggle('nav-open');
          t.setAttribute('aria-expanded', open ? 'true' : 'false');
          b.hidden = !open;
        });
        b.addEventListener('click', close);
      })();
    </script>
    <div class="content">
      ${flash ? `<div class="alert alert-ok">${esc(flash)}</div>` : ''}
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      ${content}
    </div>
  </div>
</div>`;
  return doc({ title: `${title} · Bookly Pro`, description: title, body: shell });
}
