import { adminShell, esc, pager } from './layout.js';
import {
  BOOKING_STATUS, BOOKING_SOURCE, PAY_KIND, PAY_METHOD, PAY_STATUS,
  REMINDER_CHANNEL, REMINDER_STATUS, REVIEW_STATUS, WAITLIST_STATUS, WAITLIST_WINDOW,
  MESSAGE_CHANNEL, MESSAGE_STATUS, label,
} from '../enums.js';
import { money, num, arDateTime, arDayMonth, arWeekday, arClock, todayIso, arCount } from '../format.js';

const GREEN = ['completed', 'paid', 'published', 'sent', 'converted', 'confirmed'];
const AMBER = ['waiting', 'pending', 'scheduled', 'deposit'];
const NAVY = ['read', 'contacted', 'payment'];
const RED = ['cancelled', 'no_show', 'failed', 'refunded'];

// A chip takes a stored code and shows its label; the colour follows the code.
function chip(code, map) {
  const cls = GREEN.includes(code) ? '' : AMBER.includes(code) ? 'amber' : NAVY.includes(code) ? 'navy' : RED.includes(code) ? 'red' : 'grey';
  return `<span class="chip ${cls}">${esc(map ? label(map, code) : code)}</span>`;
}

function kpi(label, value, hint = '', tone = '') {
  return `<div class="kpi"><div class="l">${esc(label)}</div><div class="v">${esc(value)}</div>${
    hint ? `<div class="hint ${tone}">${esc(hint)}</div>` : ''
  }</div>`;
}

// Three dated marks only, from the same helper the tooltip uses; no value on a bar
// unless that bar carries one of the marks.
function chart(series, { height = 300, captions = true } = {}) {
  const max = Math.max(...series.map((s) => s.total), 1);
  const mid = Math.floor((series.length - 1) / 2);
  const label = (s) => arDayMonth(s.day);
  return `<div class="chart" style="height:${height}px">
    ${series
      .map((s) => {
        const h = Math.max(6, Math.round((s.total / max) * 100));
        return `<div class="col">
          <div class="bar bar-teal" style="height:${h}%" title="${esc(label(s))} · ${esc(num(s.total))} حجز"></div>
        </div>`;
      })
      .join('\n    ')}
  </div>
  ${captions && series.length ? `<div class="mini-axis"><span>${esc(label(series[0]))}</span><span>${esc(label(series[mid]))}</span><span>${esc(label(series[series.length - 1]))}</span></div>
  <div class="chart-legend"><span class="dot"></span>${esc('حجوزات')}</div>` : ''}`;
}

export function dashboardPage({ user, kpis, series, featured, upcoming = [], flash }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('حجز اليوم', num(kpis.todayBookings))}
    ${kpi('عميل', num(kpis.customers))}
    ${kpi('متوسط التقييم', kpis.rating)}
  </div>

  <div class="card">
    <div class="card-head"><h3>الأداء خلال 14 يوم</h3></div>
    ${chart(series)}
  </div>

  <div class="card">
    <div class="card-head"><h3>الحجوزات القادمة</h3><a class="muted" href="/app/booking">كل الحجوزات</a></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>العميل</th><th>الخدمة</th><th>مقدم الخدمة</th><th>التاريخ</th><th>الوقت</th><th>المبلغ</th></tr></thead>
        <tbody>
          ${upcoming
            .map(
              (b) => `<tr>
            <td>${esc(b.customer)}</td>
            <td>${esc(b.service)}</td>
            <td>${esc(b.provider)}</td>
            <td>${esc(arDayMonth(b.day))}</td>
            <td>${esc(arClock(b.time))}</td>
            <td class="money">${esc(money(b.amount))}</td>
          </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h3>آخر النشاط</h3><a class="muted" href="/app/catalog">كل الخدمات</a></div>
    ${featured
      .map(
        (f) => `<div class="activity-row">
        <div class="name"><span class="cell-icon"><img class="thumb-av" src="${esc(f.img)}" alt="" loading="lazy" /></span>${esc(f.title)}</div>
        <div class="qty">${esc(money(f.price))}</div>
        <div><a class="chip" href="${f.href}">عرض</a></div>
      </div>`
      )
      .join('\n    ')}
  </div>`;

  return adminShell({ user, title: 'لوحة التحكم', active: '/app/catalog', content, flash });
}

export function catalogPage({ user, services, stats, flash, error, pagination = null }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('خدمات الكتالوج', num(stats.total), 'نشطة على الموقع')}
    ${kpi('أقل سعر', money(stats.min_price), 'للخدمة الواحدة')}
    ${kpi('أعلى سعر', money(stats.max_price), 'للخدمة الواحدة')}
    ${kpi('متوسط السعر', money(Math.round(stats.avg_price)), 'على كل الخدمات')}
  </div>

  <div class="card" style="margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 18px">
    <div class="cell-muted">${esc('الخدمات اللي بتظهر في الكتالوج وبتتحجز منها.')}${pagination ? ` · ${esc('عرض')} ${esc(num(services.length))} ${esc('من')} ${esc(num(pagination.total))}` : ''}</div>
    <a class="btn" href="/app/catalog/new">${esc('خدمة جديدة')}</a>
  </div>

  <div class="grid-3">
    ${services
      .map(
        (s) => `<div class="card doc-card-lg">
        <div class="doc-photo">${s.photo ? `<img src="${esc(s.photo)}" alt="${esc(s.name)}" loading="lazy" />` : ''}</div>
        <div class="doc-head">
          <div>
            <div style="font-weight:700;font-size:16px">${esc(s.name)}</div>
            <div class="cell-muted">${esc(s.category)} · ${esc(num(s.duration))} دقيقة</div>
          </div>
          <span class="badge-soft">${esc(money(s.price))}</span>
        </div>
        <div class="stat-line" style="margin-top:14px"><span>العربون</span><b>${esc(money(s.deposit))}</b></div>
        <div class="stat-line"><span>عدد الحجوزات</span><b>${esc(num(s.bookings))}</b></div>
        <div class="stat-line"><span>الإيراد</span><b>${esc(money(s.revenue))}</b></div>
        <div class="cell-muted" style="padding-top:10px">${esc(s.description)}</div>
        <div class="card-actions"><a class="btn btn-sm btn-outline" href="/app/confirm?kind=service&id=${s.id}">حذف</a></div>
      </div>`
      )
      .join('\n    ')}
  </div>
  ${pager(pagination)}`;

  return adminShell({ user, title: 'كتالوج الخدمات', active: '/app/catalog', content, flash, error });
}

export function serviceFormPage({ user, values = {}, error }) {
  const v = (k) => esc(values[k] === undefined ? '' : values[k]);
  const content = `
  <div class="card" style="max-width:620px">
    <div class="card-head"><h3>${esc('خدمة جديدة')}</h3></div>
    <div class="card-body">
      <form method="post" action="/app/catalog/new" class="m-stack">
        <div class="field"><label for="sn">${esc('اسم الخدمة')}</label><input id="sn" name="name" value="${v('name')}" required /></div>
        <div class="field"><label for="sc">${esc('فئة الخدمة')}</label><input id="sc" name="category" value="${v('category')}" required /></div>
        <div class="field"><label for="sp">${esc('السعر (ج)')}</label><input id="sp" name="price" type="number" min="1" step="1" value="${v('price')}" required /></div>
        <div class="field"><label for="sd">${esc('المدة (دقيقة)')}</label><input id="sd" name="duration" type="number" min="5" step="5" value="${v('duration') || 30}" required /></div>
        <div class="field"><label for="sdep">${esc('العربون (ج)')}</label><input id="sdep" name="deposit" type="number" min="0" step="1" value="${v('deposit') || 0}" required /></div>
        <div class="field"><label for="sdesc">${esc('الوصف')}</label><input id="sdesc" name="description" value="${v('description')}" /></div>
        <div class="field"><label for="sphoto">${esc('رابط الصورة')}</label><input id="sphoto" name="photo" value="${v('photo')}" /></div>
        <div style="display:flex;gap:10px;margin-top:6px">
          <button class="btn" type="submit">${esc('إضافة الخدمة')}</button>
          <a class="btn btn-outline" href="/app/catalog">${esc('رجوع')}</a>
        </div>
      </form>
    </div>
  </div>`;
  return adminShell({ user, title: 'خدمة جديدة', active: '/app/catalog', content, error });
}

export function profilePage({ user, providers, stats, flash }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('مقدمو الخدمة', num(stats.active), 'نشطين على المنصة')}
    ${kpi('متوسط التقييم', String(stats.rating), 'من تقييمات العملاء')}
    ${kpi('مقدمو خدمة لديهم حجوزات', num(stats.booked), 'خلال 14 يوم')}
  </div>

  <div class="grid-3">
    ${providers
      .map(
        (p) => `<div class="card doc-card-lg">
        <div class="doc-photo"><img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" /></div>
        <div class="doc-head">
          <div>
            <div style="font-weight:700;font-size:16px">${esc(p.name)}</div>
            <div class="cell-muted">${esc(p.title)} · ${esc(p.branch)}</div>
          </div>
          <span class="badge-soft">${esc(p.rating)} ★</span>
        </div>
        <div class="stat-line" style="margin-top:14px"><span>حجوزات اليوم</span><b>${esc(num(p.today_count))}</b></div>
        <div class="stat-line"><span>إجمالي الحجوزات</span><b>${esc(num(p.total_bookings))}</b></div>
        <div class="stat-line"><span>عدد التقييمات</span><b>${esc(num(p.reviews_count))}</b></div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">
          <span class="badge-soft">${esc(num(p.years))} سنة خبرة</span>
          <span class="badge-soft">${esc(p.phone)}</span>
        </div>
        <div class="cell-muted" style="padding-top:10px">${esc(p.bio)}</div>
      </div>`
      )
      .join('\n    ')}
  </div>`;

  return adminShell({ user, title: 'ملفات مقدمي الخدمة', active: '/app/profile', content, flash });
}

export function calendarPage({ user, days, bookings, day, stats, flash, pagination = null }) {
  const label = day === todayIso() ? 'اليوم' : `${arWeekday(day)} ${arDayMonth(day)}`;
  const content = `
  <div class="kpi-grid">
    ${kpi('حجوزات اليوم', num(stats.today), 'كل الفروع')}
    ${kpi('حجوزات الأسبوع', num(stats.week), 'من اليوم لـ 7 أيام')}
    ${kpi('طلبات في الانتظار', num(stats.pending), 'محتاجة تأكيد', 'down')}
  </div>

  <div class="card">
    <div class="card-head"><h3>تقويم الأسبوع</h3><span class="muted">اضغط على اليوم لعرض حجوزاته</span></div>
    <div class="cal-strip">
      ${days
        .map(
          (d) => `<a class="cal-day${d.day === day ? ' on' : ''}" href="/app/calendar?day=${d.day}">
          <span class="d">${esc(arWeekday(d.day))}</span>
          <span class="n">${esc(num(d.total))}</span>
          <span class="m">${esc(arDayMonth(d.day))}</span>
        </a>`
        )
        .join('\n      ')}
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h3>حجوزات ${esc(label)}${pagination ? ` — ${esc('عرض')} ${esc(num(bookings.length))} ${esc('من')} ${esc(num(pagination.total))}` : ` — ${esc(num(bookings.length))}`}</h3></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الوقت</th><th>العميل</th><th>الخدمة</th><th>مقدم الخدمة</th><th>الفرع</th><th>المبلغ</th><th>الحالة</th></tr></thead>
        <tbody>
          ${bookings
            .map(
              (b) => `<tr>
              <td class="cell-strong">${esc(b.time)}</td>
              <td><div class="cell-strong">${esc(b.customer)}</div><div class="cell-muted">${esc(b.reference)}</div></td>
              <td>${esc(b.service)}</td>
              <td class="cell-muted">${esc(b.provider)}</td>
              <td class="cell-muted">${esc(b.branch)}</td>
              <td class="money">${esc(money(b.amount))}</td>
              <td>${chip(b.status, BOOKING_STATUS)}</td>
            </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
    ${pager(pagination)}
  </div>`;

  return adminShell({ user, title: 'التقويم', active: '/app/calendar', content, flash });
}

export function bookingPage({ user, upcoming, stats, services, providers, flash, error }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('حجوزات اليوم', num(stats.today), 'مؤكدة وفي الانتظار')}
    ${kpi('حجوزات قادمة', num(upcoming.length), 'أقرب 8 مواعيد')}
    ${kpi('إجمالي الحجوزات', num(stats.total), 'خلال 14 يوم')}
  </div>

  <div class="two-col">
    <div class="card">
      <div class="card-head"><h3>الحجوزات القادمة</h3><a class="muted" href="/app/calendar">التقويم</a></div>
      ${upcoming
        .map(
          (b) => `<div class="queue-row">
          <div class="queue-no">${esc(b.time.slice(0, 2))}</div>
          <div>
            <div class="who">${esc(b.customer)}</div>
            <div class="meta">${esc(b.service)} · ${esc(b.provider)}</div>
          </div>
          <div class="cell-muted">${esc(arWeekday(b.day))} ${esc(arDayMonth(b.day))} · ${esc(money(b.amount))}</div>
          <div class="inline-actions">${chip(b.status, BOOKING_STATUS)}</div>
        </div>`
        )
        .join('\n      ')}
    </div>

    <div class="card">
      <div class="card-head"><h3>حجز سريع</h3></div>
      <form method="post" action="/app/booking/new" class="m-stack">
        <div class="field"><label for="bs">الخدمة</label>
          <select id="bs" name="service_id" required>${services.map((s) => `<option value="${s.id}">${esc(s.name)} — ${esc(money(s.price))}</option>`).join('')}</select>
        </div>
        <div class="field"><label for="bp">مقدم الخدمة</label>
          <select id="bp" name="provider_id" required>${providers.map((p) => `<option value="${p.id}">${esc(p.name)} — ${esc(p.title)}</option>`).join('')}</select>
        </div>
        <div class="form-grid">
          <div class="field"><label for="bd">اليوم</label><input id="bd" name="day" type="date" value="${todayIso()}" required /></div>
          <div class="field"><label for="bt">الوقت</label><input id="bt" name="time" type="time" value="17:00" required /></div>
        </div>
        <div class="field"><label for="bc">اسم العميل</label><input id="bc" name="customer_name" placeholder="اسم العميل" required /></div>
        <button class="btn btn-block" type="submit">تأكيد الحجز</button>
        <p class="cell-muted">الحجز بيتسجل بحالة مؤكد، والعربون بيتحدد من سعر الخدمة.</p>
      </form>
    </div>
  </div>`;

  return adminShell({ user, title: 'الحجز', active: '/app/booking', content, flash, error });
}

export function paymentsPage({ user, payments, summary, flash, pagination = null }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('عربون محصّل', money(summary.deposits), `${arCount(summary.depositCount, 'حجز واحد دفع عربون', 'حجزين دفعوا عربون', 'حجوزات دفعوا عربون', 'حجز دفع عربون')}`, 'up')}
    ${kpi('مدفوع اليوم', money(summary.todayPaid), 'عربون ودفعات')}
    ${kpi('إجمالي المدفوعات', money(summary.total), 'من بداية التشغيل')}
  </div>

  <div class="card">
    <div class="card-head"><h3>سجل المدفوعات</h3><span class="muted">${pagination ? `${esc('عرض')} ${esc(num(payments.length))} ${esc('من')} ${esc(num(pagination.total))}` : `آخر ${esc(num(payments.length))} حركة`}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الحجز</th><th>العميل</th><th>الخدمة</th><th>النوع</th><th>الطريقة</th><th>المبلغ</th><th>الحالة</th><th>التاريخ</th></tr></thead>
        <tbody>
          ${payments
            .map(
              (p) => `<tr>
              <td class="cell-strong">${esc(p.reference)}</td>
              <td>${esc(p.customer)}</td>
              <td class="cell-muted">${esc(p.service)}</td>
              <td>${chip(p.kind, PAY_KIND)}</td>
              <td class="cell-muted">${esc(label(PAY_METHOD, p.method))}</td>
              <td class="cell-strong">${esc(money(p.amount))}</td>
              <td>${chip(p.status, PAY_STATUS)}</td>
              <td class="cell-muted">${esc(arDateTime(p.created_at))}</td>
            </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
    ${pager(pagination)}
  </div>`;

  return adminShell({ user, title: 'المدفوعات والعربون', active: '/app/payments', content, flash });
}

export function confirmPage({ user, kind, row, label, detail }) {
  // one word for one action: the whole page says delete, or the whole page says cancel
  const actionTitle = kind === 'service' ? 'تأكيد الحذف' : 'تأكيد الإلغاء';
  const backTo = kind === 'service' ? '/app/catalog' : '/app/reschedule';
  const content = `
  <div class="card" style="max-width:560px;margin:0 auto">
    <div class="card-head"><h3>${actionTitle}</h3></div>
    <div class="card-body">
      <p style="font-size:15px;margin-bottom:6px">${kind === 'booking' ? 'إلغاء الحجز نهائيًا؟' : 'حذف الخدمة نهائيًا؟'}</p>
      <p style="font-size:15px;margin-bottom:6px"><b>${esc(label)}</b></p>
      <p class="cell-muted" style="margin-bottom:18px">${esc(detail)}</p>
      <div style="display:flex;gap:10px">
        <form method="post" action="${kind === 'service' ? '/app/catalog/delete' : '/app/reschedule/cancel'}">
          <input type="hidden" name="id" value="${row.id}" />
          <button class="btn" type="submit" style="background:#be123c;border-color:#be123c">${kind === 'service' ? 'احذف الخدمة' : 'ألغِ الحجز'}</button>
        </form>
        <a class="btn btn-outline" href="${backTo}">رجوع</a>
      </div>
    </div>
  </div>`;
  return adminShell({ user, title: actionTitle, active: backTo, content });
}

export function reschedulePage({ user, upcoming, stats, flash, error }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('حجوزات قابلة للتعديل', num(upcoming.length), 'خلال الأيام القادمة')}
    ${kpi('ملغية أو لم يحضر', num(stats.cancelled), 'خلال 14 يوم', 'down')}
    ${kpi('طلبات في الانتظار', num(stats.pending), 'لسه محتاجة تأكيد')}
  </div>

  <div class="card">
    <div class="card-head"><h3>إعادة الجدولة والإلغاء</h3><span class="muted">تغيير الموعد بيحدّث التقويم فورًا</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الحجز</th><th>العميل</th><th>الخدمة</th><th>الموعد الحالي</th><th>تأجيل إلى</th><th></th></tr></thead>
        <tbody>
          ${upcoming
            .map(
              (b) => `<tr>
              <td class="cell-strong">${esc(b.reference)}</td>
              <td>${esc(b.customer)}</td>
              <td class="cell-muted">${esc(b.service)}</td>
              <td>${esc(arWeekday(b.day))} ${esc(arDayMonth(b.day))} · ${esc(b.time)}</td>
              <td>
                <form class="inline-form" method="post" action="/app/reschedule">
                  <input type="hidden" name="id" value="${b.id}" />
                  <input type="date" name="day" value="${esc(b.day)}" />
                  <input type="time" name="time" value="${esc(b.time)}" />
                  <button class="btn btn-sm btn-outline" type="submit">تأجيل</button>
                </form>
              </td>
              <td>
                <a class="btn btn-sm btn-outline" href="/app/confirm?kind=booking&id=${b.id}">إلغاء</a>
              </td>
            </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
  </div>`;

  return adminShell({ user, title: 'إعادة الجدولة والإلغاء', active: '/app/reschedule', content, flash, error });
}

export function waitlistPage({ user, rows, stats, flash, pagination = null }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('في قائمة الانتظار', num(stats.waiting), 'مستنيين ميعاد')}
    ${kpi('تم التواصل', num(stats.contacted), 'عرضناهم ميعاد')}
    ${kpi('تحولوا لحجز', num(stats.converted), 'من القائمة', 'up')}
  </div>

  <div class="card">
    <div class="card-head"><h3>قائمة الانتظار</h3><span class="muted">${pagination ? `${esc('عرض')} ${esc(num(rows.length))} ${esc('من')} ${esc(num(pagination.total))}` : `${esc(num(stats.total))} طلب`}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>العميل</th><th>الخدمة</th><th>مقدم الخدمة</th><th>اليوم المطلوب</th><th>الفترة</th><th>الحالة</th><th></th></tr></thead>
        <tbody>
          ${rows
            .map(
              (w) => `<tr>
              <td><div class="cell-strong">${esc(w.customer)}</div><div class="cell-muted">${esc(w.phone)}</div></td>
              <td>${esc(w.service)}</td>
              <td class="cell-muted">${esc(w.provider)}</td>
              <td class="cell-muted">${esc(arWeekday(w.day))} ${esc(arDayMonth(w.day))}</td>
              <td class="cell-muted">${esc(label(WAITLIST_WINDOW, w.window))}</td>
              <td>${chip(w.status, WAITLIST_STATUS)}</td>
              <td class="inline-actions">
                ${
                  w.status === 'waiting'
                    ? `<form method="post" action="/app/waitlist/status"><input type="hidden" name="id" value="${w.id}" /><input type="hidden" name="status" value="تم التواصل" /><button class="btn btn-sm btn-outline" type="submit">تم التواصل</button></form>`
                    : ''
                }
              </td>
            </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
    ${pager(pagination)}
  </div>`;

  return adminShell({ user, title: 'قائمة الانتظار', active: '/app/waitlist', content, flash });
}

export function remindersPage({ user, rows, stats, flash, pagination = null }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('تذكيرات مرسلة', num(stats.sent), 'واتساب و SMS', 'up')}
    ${kpi('مجدولة', num(stats.scheduled), 'هتتبعت قبل الموعد')}
    ${kpi('إجمالي التذكيرات', num(stats.total), 'لكل الحجوزات القادمة')}
  </div>

  <div class="card">
    <div class="card-head"><h3>التذكيرات</h3><span class="muted">${pagination ? `${esc('عرض')} ${esc(num(rows.length))} ${esc('من')} ${esc(num(pagination.total))}` : 'بتتبعت قبل الموعد بيوم'}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>العميل</th><th>الخدمة</th><th>الموعد</th><th>القناة</th><th>وقت الإرسال</th><th>الحالة</th><th></th></tr></thead>
        <tbody>
          ${rows
            .map(
              (r) => `<tr>
              <td class="cell-strong">${esc(r.customer)}</td>
              <td class="cell-muted">${esc(r.service)}</td>
              <td>${esc(arWeekday(r.day))} ${esc(arDayMonth(r.day))} · ${esc(r.time)}</td>
              <td class="cell-muted">${esc(label(REMINDER_CHANNEL, r.channel))}</td>
              <td class="cell-muted">${esc(arDateTime(r.send_at))}</td>
              <td>${chip(r.status, REMINDER_STATUS)}</td>
              <td class="inline-actions">
                ${
                  r.status === 'scheduled'
                    ? `<form method="post" action="/app/reminders/send"><input type="hidden" name="id" value="${r.id}" /><button class="btn btn-sm btn-outline" type="submit">إرسال الآن</button></form>`
                    : ''
                }
              </td>
            </tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </div>
    ${pager(pagination)}
  </div>`;

  return adminShell({ user, title: 'التذكيرات', active: '/app/reminders', content, flash });
}

export function reviewsPage({ user, rows, stats, flash, pagination = null }) {
  const stars = (n) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
  const content = `
  <div class="kpi-grid">
    ${kpi('متوسط التقييم', String(stats.avg_rating), 'من كل التقييمات')}
    ${kpi('تقييمات 5 نجوم', num(stats.five), 'من كل التقييمات')}
    ${kpi('تقييمات معلقة', num(stats.pending), 'محتاجة موافقة', 'down')}
  </div>

  <div class="card">
    <div class="card-head"><h3>تقييمات العملاء</h3><span class="muted">${pagination ? `${esc('عرض')} ${esc(num(rows.length))} ${esc('من')} ${esc(num(pagination.total))}` : `آخر ${esc(num(rows.length))} تقييم`}</span></div>
    ${rows
      .map(
        (r) => `<div class="msg-row">
        <div>
          <div style="font-weight:700">${esc(r.customer)} <span class="cell-muted">— ${esc(r.provider)}</span></div>
          <div class="body">${esc(r.body)}</div>
        </div>
        <div class="cell-muted"><span style="color:#e11d48;letter-spacing:2px">${stars(r.rating)}</span><br />${esc(arDateTime(r.created_at))}</div>
        <div class="inline-actions">
          ${chip(r.status, REVIEW_STATUS)}
          ${
            r.status === 'pending'
              ? `<form method="post" action="/app/reviews/publish"><input type="hidden" name="id" value="${r.id}" /><button class="btn btn-sm btn-outline" type="submit">نشر</button></form>`
              : ''
          }
        </div>
      </div>`
      )
      .join('\n    ')}
  </div>
  ${pager(pagination)}`;

  return adminShell({ user, title: 'التقييمات', active: '/app/reviews', content, flash });
}

export function reportsPage({ user, series, byService, byProvider, sources, statuses, kpis }) {
  const maxService = Math.max(...byService.map((s) => s.revenue), 1);
  const total = statuses.reduce((a, r) => a + r.n, 0);
  const content = `
  <div class="kpi-grid">
    ${kpi('حجوزات 14 يوم', num(series.reduce((a, s) => a + s.total, 0)), 'كل الفروع')}
    ${kpi('إيراد اليوم', money(kpis.revenueToday), 'من الحجوزات المكتملة')}
    ${kpi('التقييم العام', kpis.rating, `${arCount(kpis.customers, 'عميل واحد مسجل', 'عميلين مسجلين', 'عملاء مسجلين', 'عميل مسجل')}`)}
  </div>

  <div class="card">
    <div class="card-head"><h3>الحجوزات خلال 14 يوم</h3><span class="muted">إجمالي ${esc(num(series.reduce((a, s) => a + s.total, 0)))}</span></div>
    ${chart(series, { height: 240, captions: true })}
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>الإيراد حسب الخدمة</h3></div>
      ${byService
        .map(
          (s) => `<div style="padding:10px 0;border-bottom:1px solid #f1f5f9">
          <div style="display:flex;justify-content:space-between;font-size:14px">
            <span>${esc(s.name)} <span class="cell-muted">· ${esc(arCount(s.bookings, 'حجز واحد', 'حجزين', 'حجوزات', 'حجز'))}</span></span>
            <b>${esc(money(s.revenue))}</b>
          </div>
          <div class="progress" style="margin-top:7px"><i style="width:${Math.round((s.revenue / maxService) * 100)}%"></i></div>
        </div>`
        )
        .join('\n      ')}
    </div>

    <div class="card">
      <div class="card-head"><h3>الإيراد حسب مقدم الخدمة</h3></div>
      ${byProvider
        .map(
          (p) => `<div class="stat-line"><span>${esc(p.name)} <span class="cell-muted">· ${esc(arCount(p.bookings, 'حجز واحد', 'حجزين', 'حجوزات', 'حجز'))}</span></span><b>${esc(money(p.revenue))}</b></div>`
        )
        .join('\n      ')}
      <div class="card-head" style="margin-top:18px"><h3>مصادر الحجز</h3></div>
      ${sources
        .map((s) => `<div class="stat-line"><span>${esc(label(BOOKING_SOURCE, s.source))}</span><b>${esc(num(s.n))} · ${esc(Math.round((s.n / total) * 100))}%</b></div>`)
        .join('\n      ')}
      <div class="card-head" style="margin-top:18px"><h3>حالات الحجز</h3></div>
      ${statuses
        .map((s) => `<div class="stat-line"><span>${chip(s.status, BOOKING_STATUS)}</span><b>${esc(num(s.n))} · ${esc(Math.round((s.n / total) * 100))}%</b></div>`)
        .join('\n      ')}
    </div>
  </div>`;

  return adminShell({ user, title: 'التقارير', active: '/app/reports', content });
}

export function adminPage({ user, settings, users, branches, flash }) {
  const content = `
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>إعدادات المنصة</h3></div>
      <form method="post" action="/app/admin" class="m-stack">
        <div class="field"><label for="bn">اسم المنصة</label><input id="bn" name="brand_name" value="${esc(settings.brand_name || '')}" /></div>
        <div class="form-grid">
          <div class="field"><label for="bp">تليفون الدعم</label><input id="bp" name="support_phone" value="${esc(settings.support_phone || '')}" dir="ltr" /></div>
          <div class="field"><label for="bd">نسبة العربون %</label><input id="bd" name="deposit_percent" type="number" value="${esc(settings.deposit_percent || '30')}" /></div>
        </div>
        <div class="field"><label for="be">بريد الدعم</label><input id="be" name="support_email" value="${esc(settings.support_email || '')}" dir="ltr" /></div>
        <div class="field"><label for="ba">العنوان</label><input id="ba" name="address" value="${esc(settings.address || '')}" /></div>
        <button class="btn btn-block" type="submit">حفظ الإعدادات</button>
      </form>
    </div>

    <div class="card">
      <div class="card-head"><h3>المستخدمون والصلاحيات</h3><span class="muted">${esc(arCount(users.length, 'حساب واحد', 'حسابان', 'حسابات', 'حساب'))}</span></div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>المستخدم</th><th>البريد</th><th>الدور</th><th>يفتح</th></tr></thead>
          <tbody>
            ${users
              .map(
                (u) => `<tr>
                <td class="cell-strong">${esc(u.name)}</td>
                <td class="cell-muted" dir="ltr">${esc(u.email)}</td>
                <td><span class="chip ${u.role === 'admin' ? '' : u.role === 'staff' ? 'navy' : 'grey'}">${esc(u.role === 'admin' ? 'مديرة' : u.role === 'staff' ? 'مقدم خدمة' : 'عميل')}</span><div class="cell-muted" style="margin-top:3px">${esc(u.job_title)}</div></td>
                <td class="cell-muted">${esc(u.role === 'admin' ? 'لوحة التحكم /app' : u.role === 'staff' ? 'تطبيق مقدم الخدمة /m/provider' : 'تطبيق العميل /m/customer')}</td>
              </tr>`
              )
              .join('\n            ')}
          </tbody>
        </table>
      </div>
      <div class="card-head" style="margin-top:18px"><h3>الفروع</h3></div>
      ${branches
        .map(
          (b) => `<div class="stat-line"><span>${esc(b.name)} <span class="cell-muted">· ${esc(b.city)}</span></span><b>${esc(num(b.bookings))} حجز · ${esc(arCount(b.providers, 'مقدم خدمة واحد', 'مقدمان للخدمة', 'مقدمو خدمة', 'مقدمو خدمة'))}</b></div>`
        )
        .join('\n      ')}
    </div>
  </div>`;

  return adminShell({ user, title: 'الإدارة', active: '/app/admin', content, flash });
}
