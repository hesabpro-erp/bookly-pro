import { doc, esc, icon , brandLockup, langSwitch } from './layout.js';
import { t, isEn } from '../i18n.js';
import { money, num, arDateTime, arWeekday, arClock, arDayMonth } from '../format.js';

function shell({ title, subtitle, body, tabs, user }) {
  return doc({
    title: `${title} · Bookly Pro`,
    description: subtitle,
    body: `<div class="mobile-stage">
  <div class="device">
    <div class="device-screen">
      <header class="m-head">
        <div class="m-head-row">
          <div class="t">${brandLockup({ size: 22 })}</div>
          ${langSwitch('/m/' + (user && user.role === 'customer' ? 'customer' : 'provider'))}
        </div>
        <div class="s">${esc(subtitle)}</div>
      </header>
      <div class="m-body">
        ${body}
      </div>
      <nav class="m-tabs">
        ${tabs
          .map((t) => `<a href="${t.href}" class="${t.on ? 'on' : ''}" title="${esc(t.label)}">${t.icon}</a>`)
          .join('')}
      </nav>
    </div>
  </div>
</div>
<p class="m-note" style="margin-top:14px">${esc(user.name)} · ${esc(user.job_title)} · <a href="/logout" style="color:#be123c">خروج</a></p>`,
  });
}

const TABS = (active, home) => [
  { href: home, icon: icon('home', 23), label: 'الرئيسية', on: active === 'home' },
  { href: home, icon: icon('clipboard', 23), label: 'المواعيد', on: active === 'list' },
  { href: home, icon: icon('bell', 23), label: 'التنبيهات', on: false },
  { href: home, icon: icon('user', 23), label: 'حسابي', on: false },
];

export function providerAppPage({ user, portal, act = '', flash = '', error = '' }) {
  const note = flash
    ? `<div class="alert alert-ok" style="margin:0">${esc(flash)}</div>`
    : error
      ? `<div class="alert alert-error" style="margin:0">${esc(error)}</div>`
      : '';

  let body = '';
  if (act === 'schedule') {
    body = `${note}
      ${portal.today
        .map(
          (b) => `<div class="m-slot"><span class="t">${esc(b.time)}</span><span>${esc(b.customer)} — ${esc(b.service)}</span></div>`
        )
        .join('')}
      <a class="m-note" href="/m/provider">${esc('رجوع')}</a>`;
  } else if (act === 'clients') {
    body = `${note}
      <div class="m-row"><span>عملاء مقدم الخدمة</span><span>${esc(num(portal.clients))}</span></div>
      ${portal.today
        .slice(0, 4)
        .map((b) => `<div class="m-row"><span>${esc(b.customer)}</span><span style="color:#be123c;font-weight:700">${esc(b.time)}</span></div>`)
        .join('')}
      <a class="m-note" href="/m/provider">${esc('رجوع')}</a>`;
  } else {
    body = `${note}
      <div class="m-row"><span>حجوزات اليوم</span><span>${esc(num(portal.today.length))}</span></div>
      <a class="m-row" href="/m/provider?act=schedule"><span>جدولي</span></a>
      <a class="m-row" href="/m/provider?act=clients"><span>العملاء</span></a>
      <div class="m-row"><span>أرباحي</span><span>${esc(money(portal.earnings))}</span></div>
      ${
        portal.oldestPending
          ? `<div class="m-card-note">${esc('حجز في الانتظار')} · ${esc(isEn() && portal.oldestPending.customer_en ? portal.oldestPending.customer_en : t(portal.oldestPending.customer))} · ${esc(arDayMonth(portal.oldestPending.day))} · ${esc(arClock(portal.oldestPending.time))}</div>
      <form method="post" action="/m/provider/accept">
        <button class="m-btn" type="submit">قبول الحجز</button>
      </form>
      <a class="m-btn m-btn-ghost" href="/m/provider/decline">${esc('رفض الحجز')}</a>`
          : `<form method="post" action="/m/provider/accept">
        <button class="m-btn" type="submit">قبول الحجز</button>
      </form>`
      }`;
  }

  return shell({
    title: 'تطبيق مقدم الخدمة',
    subtitle: `${user.name} · ${user.job_title}`,
    body,
    tabs: TABS('home', '/m/provider'),
    user,
  });
}

export function customerAppPage({ user, portal, act = '', flash = '', error = '' }) {
  const note = flash
    ? `<div class="alert alert-ok" style="margin:0">${esc(flash)}</div>`
    : error
      ? `<div class="alert alert-error" style="margin:0">${esc(error)}</div>`
      : '';

  const next = portal.next;
  let body = '';
  if (act === 'bookings') {
    body = `${note}
      ${portal.history
        .map(
          (b) => `<div class="m-slot"><span class="t">${esc(arDayMonth(b.day))}</span><span>${esc(b.service)} — ${esc(b.provider)}</span></div>`
        )
        .join('')}
      <a class="m-note" href="/m/customer">رجوع</a>`;
  } else if (act === 'book') {
    body = `${note}
      <form class="m-form" method="post" action="/m/customer/book">
        <div><label>الخدمة</label>
          <select name="service_id" required>
            ${portal.services.map((s) => `<option value="${s.id}">${esc(s.name)} — ${esc(money(s.price))}</option>`).join('')}
          </select>
        </div>
        <div><label>مقدم الخدمة</label>
          <select name="provider_id" required>
            ${portal.providers.map((p) => `<option value="${p.id}">${esc(p.name)} — ${esc(p.title)}</option>`).join('')}
          </select>
        </div>
        <div><label>اليوم</label><input type="date" name="day" required value="${esc(next ? next.day : '')}" /></div>
        <div><label>الوقت</label><input type="time" name="time" required value="17:00" /></div>
        <button class="m-btn" type="submit">تأكيد الحجز</button>
        <a class="m-note" href="/m/customer">إلغاء</a>
      </form>`;
  } else if (act === 'reminder') {
    body = `${note}
      <div class="m-row plain" style="background:#fff;border:1px solid #ece2e5">
        <div style="font-weight:700">تذكير قبل الموعد</div>
        <div style="font-size:13px;color:#6d5b62;margin-top:4px">هيوصلك تذكير على الواتساب قبل الموعد بيوم، وتأكيد فور الحجز.</div>
      </div>
      <a class="m-note" href="/m/customer">رجوع</a>`;
  } else {
    body = `${note}
      ${
        next
          ? `<div class="m-row"><span>${esc(next.service)}</span><span>${esc(money(next.price))}</span></div>
      <div class="m-row"><span>${esc(arWeekday(next.day))} ${esc(arClock(next.time))}</span></div>`
          : `<a class="m-row" href="/m/customer?act=book"><span>مفيش موعد قادم — احجز دلوقتي</span></a>`
      }
      <a class="m-row" href="/m/customer?act=reminder"><span>تذكير بالموعد</span></a>
      <a class="m-row" href="/m/customer?act=bookings"><span>حجوزاتي</span></a>
      <form method="post" action="/m/customer/confirm">
        <button class="m-btn" type="submit">تأكيد الحجز</button>
      </form>`;
  }

  return shell({
    title: 'تطبيق العميل',
    subtitle: `${user.name} · ${user.job_title}`,
    body,
    tabs: TABS('home', '/m/customer'),
    user,
  });
}

// A provider who cannot take the booking needs a way to say so, and the slot has to
// come back. Confirmation first, then the POST, in the same shape as every other
// destructive action in the app.
export function providerDeclinePage({ user, booking, error = '' }) {
  const body = `<div class="m-card-note">${error ? esc(error) : ''}</div>
    <div class="m-row"><span>${esc('العميل')}</span><span>${esc(isEn() && booking.customer_en ? booking.customer_en : t(booking.customer))}</span></div>
    <div class="m-row"><span>${esc('الموعد')}</span><span>${esc(arDayMonth(booking.day))} · ${esc(arClock(booking.time))}</span></div>
    <div class="m-row"><span>${esc('المرجع')}</span><span dir="ltr">${esc(booking.reference)}</span></div>
    <p class="m-note">${esc('لو رفضت الحجز، الوقت يرجع متاح للعملاء تاني، والعميل بيوصله إشعار بالإلغاء. الخطوة دي مش ممكن التراجع عنها.')}</p>
    <form method="post" action="/m/provider/decline">
      <input type="hidden" name="id" value="${booking.id}" />
      <button class="m-btn m-btn-danger" type="submit">${esc('رفض الحجز نهائيًا')}</button>
    </form>
    <a class="m-note" href="/m/provider">${esc('رجوع')}</a>`;
  return shell({
    title: 'رفض الحجز',
    subtitle: `${user.name} · ${user.job_title}`,
    body,
    tabs: TABS('home', '/m/provider'),
    user,
  });
}
