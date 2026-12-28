import { doc, publicNav, publicFooter, esc, icon } from './layout.js';
import { num, arDayMonth } from '../format.js';

function bars(series, cls = 'mini-bars') {
  const max = Math.max(...series.map((s) => s.total), 1);
  return `<div class="${cls}">
      ${series
        .map((s) => {
          const h = Math.max(10, Math.round((s.total / max) * 100));
          return `<span style="height:${h}%" title="${esc(arDayMonth(s.day))} · ${esc(num(s.total))} حجز"></span>`;
        })
        .join('\n      ')}
    </div>`;
}

export function landingPage({ kpis, series, featured }) {
  const body = `${publicNav({ active: 'الرئيسية' })}
<main id="top">
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <h1>احجز موعدك من غير<br />مكالمات</h1>
        <p>نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.</p>
        <div class="hero-actions">
          <a class="btn" href="/login">جرب دلوقتي</a>
          <a class="btn btn-ghost" href="#appointments">شاهد العرض</a>
        </div>
      </div>
      <div class="hero-card">
        <div class="mini-grid">
          <div class="mini-kpi"><div class="v">${num(kpis.todayBookings)}</div><div class="l">حجز اليوم</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.customers)}</div><div class="l">عميل</div></div>
          <div class="mini-kpi"><div class="v">${kpis.rating}</div><div class="l">التقييم</div></div>
        </div>
        ${bars(series.slice(-12))}
      </div>
    </div>
    <div class="hero-phone">
      <div class="phone-mock">
        <div class="phone-screen">
          <div class="phone-head">Book now</div>
          <div class="phone-rows">
            ${featured
              .map(
                (f) => `<div class="phone-row"><span>${esc(f.title)}</span><img class="phone-av" src="${esc(f.img)}" alt="" loading="lazy" /></div>`
              )
              .join('\n            ')}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="products-strip" id="services">
    <div class="strip-inner">
      <div></div>
      <div class="strip-cards">
        ${featured
          .map(
            (f) => `<div class="product-card doc-card">
          <div class="product-thumb"><img src="${esc(f.img)}" alt="${esc(f.title)}" loading="lazy" /></div>
          <h4>${esc(f.title)}</h4>
          <div class="sub">${esc(f.sub)}</div>
        </div>`
          )
          .join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" id="features">
    <div class="section-head">
      <h2>كل حاجة محتاجها لإدارة الحجوزات</h2>
      <p>من كتالوج الخدمات لحد التذكير قبل الموعد وتحصيل العربون، كله في مكان واحد.</p>
    </div>
    <div class="feature-grid">
      <div class="feature"><div class="ico">${icon('calendar')}</div><h3>تقويم وحجز فوري</h3><p>العميل يشوف المواعيد المتاحة ويحجز في ثانية، والتقويم بيتحدث لوحده.</p></div>
      <div class="feature"><div class="ico">${icon('receipt')}</div><h3>عربون أونلاين</h3><p>عربون ثابت على كل خدمة، بيتحصل بالفيزا أو المحفظة قبل الموعد.</p></div>
      <div class="feature"><div class="ico">${icon('bell')}</div><h3>تذكيرات وتأكيد</h3><p>رسالة تأكيد وتذكير على الواتساب أو SMS قبل الموعد بيوم.</p></div>
      <div class="feature"><div class="ico">${icon('check')}</div><h3>تقييمات وتقارير</h3><p>تقييم بعد كل خدمة، وتقرير إيرادات لكل خدمة ومقدم خدمة وفرع.</p></div>
    </div>
  </section>

  <section class="photo-strip" id="branches">
    <div class="photo-strip-inner">
      <figure class="photo-tile">
        <img src="/img/branch-1.jpg" alt="فرع المعادي" loading="lazy" />
        <figcaption>فرع المعادي — 3 مقدمي خدمة</figcaption>
      </figure>
      <figure class="photo-tile">
        <img src="/img/branch-2.jpg" alt="فرع الزمالك" loading="lazy" />
        <figcaption>فرع الزمالك — صالون وتجميل</figcaption>
      </figure>
      <figure class="photo-tile">
        <img src="/img/branch-3.jpg" alt="فرع مدينة نصر" loading="lazy" />
        <figcaption>فرع مدينة نصر — صيانة وخدمات منزلية</figcaption>
      </figure>
    </div>
  </section>

  <section class="section" id="appointments" style="padding-top:0">
    <div class="section-head">
      <h2>من الحجز للتقييم في ثلاث خطوات</h2>
      <p>لوحة تحكم للمنصة، وتطبيقين للموبايل: تطبيق مقدم الخدمة وتطبيق العميل.</p>
    </div>
    <div class="steps">
      <div class="step"><div class="n">1</div><h3>اختار الخدمة والميعاد</h3><p>العميل يختار الخدمة ومقدم الخدمة والفرع، ويشوف الأوقات المتاحة.</p></div>
      <div class="step"><div class="n">2</div><h3>ادفع العربون</h3><p>عربون بيتحصل أونلاين، والحجز يتأكد فورًا وتوصله رسالة تأكيد.</p></div>
      <div class="step"><div class="n">3</div><h3>احضر وقيّم</h3><p>تذكير قبل الموعد، وبعد الخدمة العميل بيقيّم التجربة من التطبيق.</p></div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="card" style="padding:26px">
      <div class="card-head">
        <h3 style="font-size:20px">الأداء خلال 14 يوم</h3>
        <span class="muted">إجمالي ${esc(num(series.reduce((a, s) => a + s.total, 0)))} حجز</span>
      </div>
      <div class="chart" style="height:180px">
        ${series
          .map((s, i) => {
            const max = Math.max(...series.map((x) => x.total), 1);
            const h = Math.max(8, Math.round((s.total / max) * 100));
            return `<div class="col"><div class="val">${esc(num(s.total))}</div><div class="bar ${i % 2 === 0 ? 'bar-teal' : 'bar-blue'}" style="height:${h}%" title="${esc(arDayMonth(s.day))}"></div></div>`;
          })
          .join('\n        ')}
      </div>
    </div>
  </section>

  <section class="section" id="pricing" style="padding-top:0">
    <div class="section-head">
      <h2>أسعار واضحة لمقدم الخدمة والفرع</h2>
      <p>ابدأ مجانًا 14 يوم، وبعدها اختار الباقة اللي على قد شغلك.</p>
    </div>
    <div class="plans">
      <div class="plan">
        <h3>مقدم خدمة</h3>
        <div class="price">249 ج<small> / شهريًا</small></div>
        <ul><li>صفحة خدمات ومواعيد</li><li>حجز أونلاين وعربون</li><li>تذكيرات واتساب</li><li>تقييمات العملاء</li></ul>
        <a class="btn btn-outline" href="/login">ابدأ الآن</a>
      </div>
      <div class="plan highlight">
        <h3>فرع</h3>
        <div class="price">549 ج<small> / شهريًا</small></div>
        <ul><li>حتى 10 مقدمي خدمة</li><li>تقويم مشترك ومنع التعارض</li><li>عربون وإلغاء وإعادة جدولة</li><li>قائمة انتظار وتقارير</li></ul>
        <a class="btn" href="/login">ابدأ الآن</a>
      </div>
      <div class="plan">
        <h3>سلسلة فروع</h3>
        <div class="price">899 ج<small> / شهريًا</small></div>
        <ul><li>فروع غير محدودة</li><li>تقارير موحدة لكل الفروع</li><li>ربط الدفع والمحفظة</li><li>دعم أولوية</li></ul>
        <a class="btn btn-outline" href="/login">تواصل معنا</a>
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="cta-band">
      <div>
        <h2>جاهز تستقبل حجوزات أونلاين؟</h2>
        <p>ثلاث حسابات تجريبية جاهزة: مديرة المنصة، مقدم خدمة، وعميل.</p>
      </div>
      <a class="btn" href="/login">دخول التجربة</a>
    </div>
  </section>
</main>
${publicFooter()}`;

  return doc({
    title: 'Bookly Pro · احجز موعدك من غير مكالمات',
    description:
      'منصة حجز مواعيد عربية: كتالوج خدمات، تقويم، عربون أونلاين، تذكيرات، إعادة جدولة وقائمة انتظار — مع تطبيق لمقدم الخدمة وتطبيق للعميل.',
    body,
    bodyClass: 'public',
  });
}
