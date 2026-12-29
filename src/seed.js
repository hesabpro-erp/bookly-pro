import { db, one, run, isSeeded } from './db.js';
import { hashPassword } from './auth.js';

const FIRST = [
  'منى', 'سلمى', 'يوسف', 'محمود', 'نور', 'هند', 'كريم', 'أحمد', 'ملك', 'عمر',
  'دعاء', 'زياد', 'فاطمة', 'طارق', 'ريم', 'حسام', 'سارة', 'بلال', 'إيمان', 'محمد',
  'أسماء', 'خالد', 'ياسمين', 'عمرو', 'نجلاء', 'سيف', 'مروة', 'إسلام', 'شيماء', 'ياسر',
  'هبة', 'مصطفى', 'دينا', 'عماد', 'رانيا', 'أيمن', 'بسنت', 'حازم', 'سهام', 'وليد',
  'مي', 'طه', 'أمنية', 'رمضان', 'نادية', 'شريف', 'ليلى', 'عادل', 'هدى', 'منال',
];

const FIRST_EN = ['Mona', 'Salma', 'Youssef', 'Mahmoud', 'Nour', 'Hend', 'Karim', 'Ahmed', 'Malak', 'Omar', 'Doaa', 'Ziad', 'Fatma', 'Tarek', 'Reem', 'Hossam', 'Sara', 'Bilal', 'Eman', 'Mohamed', 'Asmaa', 'Khaled', 'Yasmin', 'Amr', 'Naglaa', 'Seif', 'Marwa', 'Islam', 'Shaimaa', 'Yasser', 'Heba', 'Mostafa', 'Dina', 'Emad', 'Rania', 'Ayman', 'Basant', 'Hazem', 'Siham', 'Waleed', 'Mai', 'Taha', 'Omnia', 'Ramadan', 'Nadia', 'Sherif', 'Laila', 'Adel', 'Hoda', 'Manal'];
const FAMILY_EN = ['Khaled', 'Ali', 'Abdelrahman', 'Fathy', 'Samir', 'Mostafa', 'Ibrahim', 'Hassan', 'Sherif', 'Maher', 'Nasser', 'Elsayed', 'Mansour', 'Abdallah', 'Yasser', 'Saber', 'Refaat', 'Saeed', 'Hamdy', 'Ramadan', 'Anwar', 'Ashraf', 'Abdelhamid', 'Kamel', 'Raafat', 'Moneer', 'Abdelal', 'Zaki', 'Shaaban', 'Talaat', 'Atef', 'Gamal', 'Lotfy', 'Nabil', 'Wagdy', 'Hany', 'Samy', 'Shaker', 'Adel', 'Ezzeldin', 'Fouad', 'Saad', 'Mubarak', 'Kassem', 'Badawy', 'Elshazly'];

const FAMILY = [
  'خالد', 'علي', 'عبد الرحمن', 'فتحي', 'سمير', 'مصطفى', 'إبراهيم', 'حسن', 'شريف', 'ماهر',
  'ناصر', 'السيد', 'منصور', 'عبد الله', 'ياسر', 'صابر', 'رفعت', 'سعيد', 'حمدي', 'رمضان',
  'أنور', 'أشرف', 'عبد الحميد', 'كامل', 'رأفت', 'منير', 'عبد العال', 'زكي', 'شعبان', 'طلعت',
  'عاطف', 'جمال', 'لطفي', 'نبيل', 'وجدي', 'هاني', 'سامي', 'شاكر', 'عادل', 'عز الدين',
  'فؤاد', 'سعد', 'مبارك', 'قاسم', 'بدوي', 'الشاذلي',
];

const CITIES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'المعادي', 'مدينة نصر', 'الزمالك', 'طنطا', 'المنصورة'];

const BRANCHES = [
  ['فرع المعادي', 'القاهرة', '١٢ شارع ٩، المعادي', '0100 221 4477', 'يوميًا 10 ص - 11 م'],
  ['فرع الزمالك', 'القاهرة', '٤٤ شارع البرازيل، الزمالك', '0100 553 8812', 'يوميًا 11 ص - 12 م'],
  ['فرع مدينة نصر', 'القاهرة', '٧ عباس العقاد، مدينة نصر', '0111 908 3320', 'يوميًا 10 ص - 10 م'],
];

// name, title, specialty, branch, phone, photo, bio, rating, years
const PROVIDERS = [
  ['أحمد فتحي', 'حلاق رجالي', 'حلاقة', 1, '0100 344 5511', '/img/prov-1.jpg', 'متخصص في القص الكلاسيكي واللحية، 9 سنين خبرة.', 4.9, 9],
  ['مروة سامي', 'خبيرة تجميل', 'تجميل', 2, '0101 774 2233', '/img/prov-2.jpg', 'مانيكير وبديكير وعناية بالبشرة بأدوات معقمة.', 4.8, 6],
  ['كريم عبد العال', 'فني تكييف', 'صيانة', 3, '0122 668 9900', '/img/prov-3.jpg', 'صيانة وتركيب تكييفات سبليت ومركزي.', 4.7, 11],
  ['هشام رأفت', 'مستشار أعمال', 'استشارات', 1, '0128 331 7788', '/img/prov-4.jpg', 'استشارات تسويق ومبيعات للمشاريع الصغيرة.', 4.9, 14],
  ['داليا منير', 'خبيرة تجميل', 'تجميل', 2, '0106 552 4499', '/img/prov-5.jpg', 'تنظيف بشرة وعلاجات مكافحة حب الشباب.', 4.8, 5],
  ['مصطفى كامل', 'حلاق رجالي', 'حلاقة', 3, '0115 220 6633', '/img/prov-6.jpg', 'قص أطفال وحلاقة لحية وتصفيف.', 4.6, 7],
];

// name, category, price, minutes, deposit, description
const SERVICES = [
  ['قص شعر', 'حلاقة', 150, 45, 50, 'قص وتصفيف مع غسيل واستخدام السيشوار.'],
  ['مانيكير', 'تجميل', 200, 60, 60, 'تنظيف وتشكيل الأظافر مع طلاء عادي أو جيل.'],
  ['صيانة تكييف', 'صيانة', 350, 90, 100, 'فحص وتنظيف وشحن فريون للتكييف السبليت.'],
  ['استشارة', 'استشارات', 500, 60, 150, 'جلسة استشارة ساعة كاملة مع خطة مكتوبة.'],
  ['حلاقة لحية', 'حلاقة', 80, 25, 30, 'تشذيب اللحية وتحديد الخطوط بالماكينة والموس.'],
  ['تنظيف بشرة', 'تجميل', 450, 75, 120, 'تنظيف عميق للبشرة مع ماسك مرطب.'],
  ['صبغة شعر', 'حلاقة', 600, 120, 150, 'صبغة كاملة بألوان عالمية مع علاج للشعر.'],
  ['تركيب سيراميك', 'صيانة', 900, 150, 250, 'تركيب سيراميك أرضيات بالمتر مع المواد.'],
  // A service with a waitlist request and no bookings: the case the catalogue delete
  // guard has to answer for on its own, so it exists in the seeded data.
  ['تدليك استرخائي', 'تجميل', 300, 60, 50, 'جلسة تدليك استرخائي 60 دقيقة بزيوت عطرية.'],
];

const REVIEW_BODIES = [
  'خدمة ممتازة والمواعيد مظبوطة، جيت في وقتي بالظبط.',
  'المكان نضيف جدًا والتعامل محترم. هكرر تاني أكيد.',
  'النتيجة أحلى من اللي كنت متوقعها، شكرًا.',
  'الأسعار معقولة مقارنة بالجودة.',
  'الموظفين متعاونين، بس الاستقبال كان زحمة شوية.',
  'أحسن تجربة جربتها في القاهرة، تسلم إيدك.',
  'حجزت من الموقع ووصلتني رسالة تأكيد على الواتساب.',
  'الشغل احترافي والوقت محسوب بدقة.',
  'العربون اتدفع أونلاين والباقي في الفرع، سهلة جدًا.',
  'تجربة حلوة، بس كنت محتاج وقت أطول شوية.',
];

const MESSAGES = [
  [1, 'whatsapp', 'تأكيد موعد بكرة', 'ممكن تأكدولي موعد بكرة الساعة ٥؟', 'new'],
  [3, 'call', 'استفسار عن السعر', 'بتسأل عن سعر صيانة التكييف وهل فيه ضمان؟', 'new'],
  [7, 'website', 'تغيير ميعاد', 'محتاج أغير ميعاد الصبغة لبعد بكرة.', 'new'],
  [12, 'whatsapp', 'عربون الحجز', 'دفعت العربون بالفيزا ووصلتني رسالة تأكيد.', 'replied'],
  [18, 'website', 'شكوى تأخير', 'الخدمة بدأت متأخرة ٢٠ دقيقة عن الميعاد.', 'replied'],
  [24, 'whatsapp', 'عرض جديد', 'سمعت عن عرض الصبغة، لسه متاح؟', 'read'],
  [31, 'website', 'حجز لأول مرة', 'ممكن أحجز لأول مرة عند مروة؟', 'new'],
  [44, 'call', 'سؤال عن الفرع', 'فرع مدينة نصر بيفتح الجمعة؟', 'read'],
  [52, 'whatsapp', 'تذكير', 'شكرًا على التذكير، هحضر في الميعاد.', 'replied'],
  [63, 'website', 'إلغاء حجز', 'محتاج ألغي حجز النهاردة للأسف.', 'new'],
  [77, 'whatsapp', 'متابعة', 'الخدمة كانت ممتازة، عايز أحجز تاني الأسبوع الجاي.', 'read'],
  [90, 'call', 'فاتورة', 'ممكن تبعتولي فاتورة الخدمة على الواتساب؟', 'new'],
];

export function isoDay(offset) {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function nextWeekdayIndex(target) {
  const today = new Date();
  return (target - today.getDay() + 7) % 7 || 7;
}

function lcg(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const SLOTS = [];
for (let h = 10; h <= 21; h++) {
  for (const m of [0, 30]) SLOTS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
}

export function seed() {
  const rand = lcg(20261712);
  const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];

  db.exec('BEGIN');
  for (const t of ['users', 'branches', 'providers', 'services', 'customers', 'bookings', 'payments', 'reviews', 'waitlist', 'reminders', 'messages', 'settings']) {
    db.exec(`DELETE FROM ${t}`);
  }

  const insBranch = db.prepare('INSERT INTO branches (name, city, address, phone, hours) VALUES (?, ?, ?, ?, ?)');
  for (const b of BRANCHES) insBranch.run(...b);

  const insProvider = db.prepare(
    'INSERT INTO providers (name, title, specialty, branch_id, phone, photo, bio, rating, years) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const p of PROVIDERS) insProvider.run(...p);

  const insService = db.prepare(
    'INSERT INTO services (name, category, price, duration, deposit, description, photo) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  SERVICES.forEach((s, i) => insService.run(s[0], s[1], s[2], s[3], s[4], s[5], i < 4 ? `/img/svc-${i + 1}.jpg` : ''));

  // ---- 2,300 customers: 50 first names x 46 family names ----
  const insCustomer = db.prepare(
    'INSERT INTO customers (name, name_en, phone, email, city, joined_at, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  let n = 0;
  FIRST.forEach((f, fi) => {
    FAMILY.forEach((l, li) => {
      n += 1;
      const phone = `01${(n % 2 === 0 ? '00' : '01')} ${String(100 + (n % 900))} ${String(10000 + ((n * 37) % 89999))}`;
      const joined = new Date();
      joined.setDate(joined.getDate() - (n % 640));
      insCustomer.run(`${f} ${l}`, `${FIRST_EN[fi]} ${FAMILY_EN[li]}`, phone, `customer${n}@bookly.app`, CITIES[n % CITIES.length], joined.toISOString(), '');
    });
  });

  const insBooking = db.prepare(
    'INSERT INTO bookings (reference, customer_id, service_id, provider_id, branch_id, day, time, status, amount, deposit, deposit_paid, source, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insPayment = db.prepare(
    'INSERT INTO payments (booking_id, amount, kind, method, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );

  let ref = 5000;
  let customerCursor = 3;
  const nextCustomer = () => {
    customerCursor = (customerCursor % 2300) + 1;
    return customerCursor;
  };
  const serviceRow = (id) => SERVICES[id - 1];
  const providerRow = (id) => PROVIDERS[id - 1];

  const usedSlots = new Set();
  function addBooking({ customerId, serviceId, providerId, day, time, status, source = 'website', depositPaid = false, createdAt }) {
    // one booking per provider, day and time: a double-booked slot is a demo bug, not data
    const slotKey = `${providerId}|${day}|${time}`;
    if (usedSlots.has(slotKey) && status !== 'cancelled') return null;
    if (status !== 'cancelled') usedSlots.add(slotKey);
    ref += 1;
    const svc = serviceRow(serviceId);
    const prov = providerRow(providerId);
    // created_at is when the booking was taken, never the appointment time: a booking for
    // next week was still made in the past, and its payment is dated the same day.
    const apptAt = new Date(`${day}T${time}:00`).getTime();
    const leadMs = (1 + (ref % 3)) * 86400000;
    const latestPast = Date.now() - (1 + (ref % 40)) * 3600000;
    const createdMs = Math.min(apptAt - leadMs, latestPast);
    const created = createdAt || new Date(createdMs).toISOString();
    const res = insBooking.run(
      `BK-${ref}`,
      customerId,
      serviceId,
      providerId,
      prov[3],
      day,
      time,
      status,
      svc[2],
      svc[4],
      depositPaid ? 1 : 0,
      source,
      '',
      created
    );
    const id = Number(res.lastInsertRowid);
    if (depositPaid) {
      insPayment.run(id, svc[4], 'deposit', rand() > 0.5 ? 'card' : 'wallet', 'paid', created);
    }
    if (status === 'completed') {
      insPayment.run(id, svc[2] - (depositPaid ? svc[4] : 0), 'payment', 'cash', 'paid', created);
    }
    return id;
  }

  // ---- today: exactly 58 bookings, per provider 8/10/9/11/10/10 ----
  const TODAY_SPLIT = [8, 10, 9, 11, 10, 10];
  const today = isoDay(0);
  let slotCursor = 0;
  TODAY_SPLIT.forEach((count, idx) => {
    const providerId = idx + 1;
    for (let i = 0; i < count; i++) {
      const serviceId = ((providerId + i) % 8) + 1;
      const time = SLOTS[(slotCursor * 3 + i) % SLOTS.length];
      slotCursor += 1;
      const status = providerId === 1 ? (i < 5 ? 'confirmed' : 'waiting') : i < 3 ? 'completed' : i < 6 ? 'confirmed' : 'waiting';
      addBooking({
        customerId: nextCustomer(),
        serviceId,
        providerId,
        day: today,
        time,
        status,
        source: i % 3 === 0 ? 'website' : i % 3 === 1 ? 'whatsapp' : 'app',
        depositPaid: i % 2 === 0,
      });
    }
  });

  // ---- provider 1: 5 completed bookings this month summing to exactly 2,100 EGP ----
  const P1_PLAN = [
    { serviceId: 7, day: -3, time: '12:00' },
    { serviceId: 7, day: -6, time: '16:30' },
    { serviceId: 7, day: -9, time: '11:00' },
    { serviceId: 1, day: -12, time: '17:00' },
    { serviceId: 1, day: -14, time: '13:30' },
  ];
  for (const p of P1_PLAN) {
    addBooking({
      customerId: nextCustomer(),
      serviceId: p.serviceId,
      providerId: 1,
      day: isoDay(p.day),
      time: p.time,
      status: 'completed',
      depositPaid: true,
    });
  }
  // a couple of cancellations / no-shows for provider 1 this month
  addBooking({ customerId: nextCustomer(), serviceId: 1, providerId: 1, day: isoDay(-5), time: '18:00', status: 'no_show' });
  addBooking({ customerId: nextCustomer(), serviceId: 5, providerId: 1, day: isoDay(-8), time: '19:00', status: 'cancelled' });

  // ---- past 13 days for providers 2..6 ----
  const PAST = [44, 51, 39, 47, 55, 42, 49, 38, 53, 46, 50, 41, 48];
  PAST.forEach((count, dayIdx) => {
    const day = isoDay(-(dayIdx + 1));
    for (let i = 0; i < count; i++) {
      const providerId = (i % 5) + 2;
      const serviceId = ((i * 3 + providerId) % 8) + 1;
      const time = SLOTS[(i * 5 + dayIdx) % SLOTS.length];
      const roll = rand();
      const status = roll > 0.9 ? 'cancelled' : roll > 0.84 ? 'no_show' : 'completed';
      addBooking({
        customerId: nextCustomer(),
        serviceId,
        providerId,
        day,
        time,
        status,
        source: i % 4 === 0 ? 'whatsapp' : i % 4 === 1 ? 'app' : 'website',
        depositPaid: i % 3 === 0,
      });
    }
  });

  // ---- upcoming days ----
  const UPCOMING = [26, 18, 12];
  UPCOMING.forEach((count, idx) => {
    const day = isoDay(idx + 1);
    for (let i = 0; i < count; i++) {
      const providerId = (i % 6) + 1;
      const serviceId = ((i * 2 + idx) % 8) + 1;
      const time = SLOTS[(i * 7 + idx) % SLOTS.length];
      addBooking({
        customerId: nextCustomer(),
        serviceId,
        providerId,
        day,
        time,
        status: i % 5 === 0 ? 'waiting' : 'confirmed',
        source: i % 2 === 0 ? 'website' : 'whatsapp',
        depositPaid: i % 3 === 0,
      });
    }
  });

  // ---- the demo customer's Thursday 5 PM haircut ----
  const thursday = isoDay(nextWeekdayIndex(4));
  addBooking({
    customerId: 1,
    serviceId: 1,
    providerId: 1,
    day: thursday,
    time: '17:00',
    status: 'waiting',
    depositPaid: true,
  });

  // ---- reviews: 240 rows, 216 x 5 stars + 24 x 4 stars = 4.9 average ----
  const insReview = db.prepare(
    'INSERT INTO reviews (customer_id, provider_id, booking_id, rating, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (let i = 0; i < 240; i++) {
    const providerId = (i % 6) + 1;
    const rating = i < 216 ? 5 : 4;
    const at = new Date();
    at.setDate(at.getDate() - (i % 120));
    at.setHours(10 + (i % 9), 30, 0, 0);
    insReview.run(
      ((i * 7) % 2300) + 1,
      providerId,
      null,
      rating,
      REVIEW_BODIES[i % REVIEW_BODIES.length],
      i % 17 === 0 ? 'pending' : 'published',
      at.toISOString()
    );
  }
  for (let p = 1; p <= 6; p++) {
    const agg = one('SELECT round(avg(rating),1) AS r, count(*) AS n FROM reviews WHERE provider_id = ? AND status = ?', p, 'published');
    run('UPDATE providers SET rating = ?, reviews_count = ? WHERE id = ?', agg.r, agg.n, p);
  }

  // ---- waitlist ----
  const insWait = db.prepare(
    'INSERT INTO waitlist (customer_id, service_id, provider_id, day, window, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const WAIT = [
    [12, 3, 3, 1, 'afternoon', 'waiting'],
    [44, 7, 1, 1, 'evening', 'waiting'],
    [77, 6, 5, 2, 'morning', 'contacted'],
    [105, 1, 1, 0, 'any', 'waiting'],
    [230, 2, 2, 1, 'evening', 'waiting'],
    [311, 4, 4, 3, 'afternoon', 'converted'],
    [420, 8, 3, 2, 'morning', 'waiting'],
    [512, 5, 6, 0, 'evening', 'waiting'],
    [88, 9, 2, 1, 'afternoon', 'waiting'],
  ];
  WAIT.forEach((w, i) => {
    insWait.run(w[0], w[1], w[2], isoDay(w[3]), w[4], w[5], new Date(Date.now() - i * 3600_000).toISOString());
  });

  // ---- reminders for tomorrow's bookings ----
  const insRem = db.prepare('INSERT INTO reminders (booking_id, channel, send_at, status) VALUES (?, ?, ?, ?)');
  const tomorrowBookings = allTomorrow();
  tomorrowBookings.forEach((b, i) => {
    insRem.run(b.id, i % 3 === 0 ? 'whatsapp' : 'sms', new Date(`${b.day}T09:00:00`).toISOString(), i % 7 === 0 ? 'scheduled' : 'sent');
  });

  // ---- messages ----
  const insMsg = db.prepare(
    'INSERT INTO messages (customer_id, channel, subject, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  MESSAGES.forEach((m, i) => {
    const at = new Date();
    at.setHours(at.getHours() - (i * 2 + 1));
    insMsg.run(m[0], m[1], m[2], m[3], m[4], at.toISOString());
  });

  // ---- users ----
  const insUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, job_title, provider_id, customer_id) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  insUser.run('سارة عبد الحميد', 'admin@booklypro.app', hashPassword('admin1234'), 'admin', 'مديرة المنصة', null, null);
  insUser.run('أحمد فتحي', 'staff@booklypro.app', hashPassword('staff1234'), 'staff', 'حلاق رجالي', 1, null);
  insUser.run('منى خالد', 'customer@booklypro.app', hashPassword('customer1234'), 'customer', 'عميل', null, 1);

  const insSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  const SETTINGS = [
    ['brand_name', 'Bookly Pro'],
    ['support_phone', '0100 778 2244'],
    ['support_email', 'help@booklypro.app'],
    ['deposit_percent', '30'],
    ['currency', 'ج'],
    ['hours', 'يوميًا من 10 ص إلى 11 م'],
    ['address', '٤٤ شارع البرازيل، الزمالك، القاهرة'],
  ];
  for (const [k, v] of SETTINGS) insSetting.run(k, v);

  db.exec('COMMIT');

  const stats = one('SELECT count(*) AS bookings FROM bookings');
  console.log('seeded:', stats);
  return stats;
}

function allTomorrow() {
  const rows = db.prepare('SELECT * FROM bookings WHERE day = ? ORDER BY time LIMIT 12').all(isoDay(1));
  return rows;
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  if (isSeeded()) {
    console.log('database already seeded');
  } else {
    seed();
  }
}
