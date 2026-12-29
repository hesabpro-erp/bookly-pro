import { doc, esc, globeIcon , brandLockup, langSwitch } from './layout.js';
import { num } from '../format.js';

const DEMO = [
  { role: 'مديرة المنصة', name: 'سارة عبد الحميد', email: 'admin@booklypro.app', password: 'admin1234', note: 'لوحة تحكم المنصة كاملة' },
  { role: 'مقدم خدمة', name: 'أحمد فتحي', email: 'staff@booklypro.app', password: 'staff1234', note: 'تطبيق مقدم الخدمة — حجوزات اليوم' },
  { role: 'عميل', name: 'منى خالد', email: 'customer@booklypro.app', password: 'customer1234', note: 'تطبيق العميل — مواعيدي وحجزي' },
];

export function loginPage({ error = '', kpis, next = '' }) {
  const body = `<div class="auth-wrap">
  <section class="auth-side has-photo">
    <div class="auth-brand">${brandLockup({ size: 30 })}</div>
    <h2>احجز موعدك من غير<br />مكالمات</h2>
    <p>نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.</p>
    <div class="stats">
      <div><b>${esc(num(kpis.todayBookings))}</b><span>حجز اليوم</span></div>
      <div><b>${esc(num(kpis.customers))}</b><span>عميل</span></div>
      <div><b>${kpis.rating}</b><span>متوسط التقييم</span></div>
    </div>
    <p style="font-size:13px;opacity:.85">${esc(num(kpis.completedToday))} حجز مكتمل النهاردة · ${esc(num(kpis.pending))} طلب في الانتظار</p>
  </section>
  <section class="auth-main">
    <div class="auth-card">
      <div class="auth-lang">${langSwitch('/login')}</div>
      <h1>تسجيل الدخول</h1>
      <p class="sub">ادخل بحسابك للوصول للوحة التحكم أو تطبيق الموبايل.</p>
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <form method="post" action="/login">
        ${next ? `<input type="hidden" name="next" value="${esc(next)}" />` : ''}
        <div class="field">
          <label for="email">البريد الإلكتروني</label>
          <input id="email" name="email" type="email" required autocomplete="username" placeholder="admin@booklypro.app" dir="ltr" />
        </div>
        <div class="field">
          <label for="password">كلمة المرور</label>
          <input id="password" name="password" type="password" required autocomplete="current-password" placeholder="••••••••" dir="ltr" />
        </div>
        <button class="btn btn-block" type="submit">دخول</button>
      </form>
      <div class="demo-accounts">
        <h4>حسابات التجربة — اضغط لتعبئة البيانات</h4>
        ${DEMO.map(
          (d) => `<button class="demo-btn" type="button" data-email="${esc(d.email)}" data-pass="${esc(d.password)}">
          <span class="demo-line"><b>${esc(d.role)}</b> · ${esc(d.name)}</span>
          <span class="demo-line demo-cred" dir="ltr">${esc(d.email)} · ${esc(d.password)}</span>
          <span class="demo-note">${esc(d.note)}</span>
        </button>`
        ).join('\n        ')}
      </div>
      <p style="margin-top:14px;font-size:13px;color:#64748b;text-align:center"><a href="/" style="color:#be123c">← رجوع للصفحة الرئيسية</a></p>
    </div>
  </section>
</div>
<script>
  document.querySelectorAll('.demo-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.getElementById('email').value = btn.dataset.email;
      document.getElementById('password').value = btn.dataset.pass;
      document.getElementById('password').focus();
    });
  });
</script>`;

  return doc({
    title: 'تسجيل الدخول · Bookly Pro',
    description: 'دخول Bookly Pro بحساب مديرة المنصة أو مقدم الخدمة أو العميل.',
    body,
  });
}
