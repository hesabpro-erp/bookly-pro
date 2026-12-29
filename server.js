import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, isSeeded, migrateEnumCodes, clearDemoCopy } from './src/db.js';
import { seed } from './src/seed.js';
import { verifyPassword, signSession, readSession } from './src/auth.js';
import * as q from './src/queries.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import { doc } from './src/views/layout.js';
import * as admin from './src/views/admin.js';
import { providerAppPage, customerAppPage, providerDeclinePage } from './src/views/mobile.js';
import { todayIso } from './src/format.js';
import { setLang, getLang } from './src/i18n.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

if (!isSeeded()) {
  seed();
  console.log('seeded the database');
}

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};


// Failures render a page, never a database string. The exception is logged here and
// the operator gets a sentence in the language of the page.
function failurePage(res, { status = 500, heading = 'حدث خطأ', sentence = 'حصل خطأ غير متوقع، ومفيش حاجة اتغيرت. جرّب تاني أو ارجع للصفحة الرئيسية.' } = {}) {
  sendHtml(
    res,
    doc({
      title: `${heading} · Bookly Pro`,
      body: `<div style="min-height:100vh;display:grid;place-items:center;text-align:center;padding:30px">
        <div><h1 style="font-size:30px;margin-bottom:10px">${heading}</h1>
        <p style="color:#6d5b62;margin:0 0 18px;max-width:420px">${sentence}</p>
        <a class="btn" href="/">الرئيسية</a></div></div>`,
    }),
    status
  );
}

// Arabic counts a thing by its number: one, two, a few, many. A refusal names everything
// that is holding the record, so the numbers have to read as Arabic.
function arCount(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

function joinAr(parts) {
  if (parts.length <= 1) return parts[0] || '';
  return `${parts.slice(0, -1).join('، ')} و${parts[parts.length - 1]}`;
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function resolveLang(req, url) {
  const q = url && url.searchParams.get('lang');
  const cookie = parseCookies(req.headers.cookie || '').lang;
  setLang(q || cookie || 'ar');
  return getLang();
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie || '').bp_session;
  const session = readSession(token);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) req.destroy();
    });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

function redirect(res, location, headers = {}) {
  res.writeHead(302, { Location: location, ...headers });
  res.end();
}

function sendHtml(res, html, status = 200) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function serveStatic(req, res, pathname) {
  const rel = pathname.replace(/^\/+/, '');
  const file = path.join(PUBLIC_DIR, rel);
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const ext = path.extname(file);
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    'Content-Length': body.length,
  });
  res.end(body);
  return true;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'staff') return '/m/provider';
  if (user.role === 'customer') return '/m/customer';
  return '/app';
}

function setSession(user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
  return `bp_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
}

function nextRef() {
  const n = one('SELECT coalesce(max(id),0) AS m FROM bookings').m;
  return `BK-${5001 + n}`;
}

function createBooking({ customerId, serviceId, providerId, day, time, status = 'confirmed', source = 'dashboard', depositPaid = false }) {
  const svc = one('SELECT * FROM services WHERE id = ?', serviceId);
  const prov = one('SELECT * FROM providers WHERE id = ?', providerId);
  if (!svc || !prov) return { ok: false, error: 'اختر الخدمة ومقدم الخدمة' };
  // A slot is taken while a live booking holds it; cancelling frees it again.
  const clash = one(
    `SELECT id FROM bookings WHERE provider_id = ? AND day = ? AND time = ?
       AND status NOT IN ('cancelled') LIMIT 1`,
    providerId, day, time
  );
  if (clash) return { ok: false, error: 'الوقت ده محجوز لمقدم الخدمة، اختار وقت تاني' };
  const now = new Date().toISOString();
  const res = run(
    `INSERT INTO bookings (reference, customer_id, service_id, provider_id, branch_id, day, time, status, amount, deposit, deposit_paid, source, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)`,
    nextRef(),
    customerId,
    serviceId,
    providerId,
    prov.branch_id,
    day,
    time,
    status,
    svc.price,
    svc.deposit,
    depositPaid ? 1 : 0,
    source,
    now
  );
  const id = Number(res.lastInsertRowid);
  if (depositPaid) {
    run("INSERT INTO payments (booking_id, amount, kind, method, status, created_at) VALUES (?, ?, 'deposit', 'card', 'paid', ?)", id, svc.deposit, now);
  }
  return { ok: true, id, service: svc.name, price: svc.price };
}

// Every paged list reads its page from the URL, clamps it to the real range, and hands the
// view a pager that keeps the current filters and the language in its links.
function paging(url, perPage, total, path, keep = {}) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, Number(url.searchParams.get('page') || 1) || 1), pages);
  const hrefFor = (n) => {
    const q = new URLSearchParams();
    // Every filter the reader arrived with travels with the page number. A pager
    // built from the page and the language alone hands back a different list on
    // page 2, which reads as a correct page of the wrong data.
    for (const [k, v] of url.searchParams) {
      if (k === 'page' || k === 'lang' || k === 'msg' || k === 'err') continue;
      if (v) q.set(k, v);
    }
    for (const [k, v] of Object.entries(keep)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    if (n > 1) q.set('page', String(n));
    const lang = getLang();
    if (lang) q.set('lang', lang);
    const qs = q.toString();
    return qs ? `${path}?${qs}` : path;
  };
  return { page, pages, total, perPage, offset: (page - 1) * perPage, hrefFor };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  // A mangled link must land on the 404 page, not throw before the handler can answer.
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = url.pathname;
  }
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';
  resolveLang(req, url);

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, bookings: one('SELECT count(*) AS n FROM bookings').n }));
    return;
  }

  if (serveStatic(req, res, pathname)) return;

  if (pathname.startsWith('/lang/')) {
    const code = pathname.slice('/lang/'.length) === 'en' ? 'en' : 'ar';
    const next = url.searchParams.get('next') || '/';
    const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/';
    res.writeHead(302, { Location: safe, 'Set-Cookie': `lang=${code}; Path=/; Max-Age=31536000; SameSite=Lax` });
    res.end();
    return;
  }

  const user = currentUser(req);

  try {
    if (pathname === '/' && req.method === 'GET') {
      sendHtml(res, landingPage({ kpis: q.todayKpis(), series: q.dailySeries(14), featured: q.featuredServices() }));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ kpis: q.todayKpis(), next: url.searchParams.get('next') || '' }));
      return;
    }

    if (pathname === '/login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.get('email') || '').trim().toLowerCase();
      const password = String(body.get('password') || '');
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(password, found.password_hash)) {
        sendHtml(res, loginPage({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', kpis: q.todayKpis() }), 401);
        return;
      }
      redirect(res, body.get('next') || homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }

    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      if (process.env.DISABLE_QUICK_LOGIN === '1') return redirect(res, '/login');
      const role = pathname.split('/').pop();
      const target = one('SELECT * FROM users WHERE role = ?', role);
      if (!target) return redirect(res, '/login');
      const nextPath = url.searchParams.get('next');
      const dest = nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : homeFor(target);
      redirect(res, dest, { 'Set-Cookie': setSession(target) });
      return;
    }

    if (pathname === '/logout') {
      redirect(res, '/', { 'Set-Cookie': 'bp_session=; Path=/; HttpOnly; Max-Age=0' });
      return;
    }

    // ---------------- Platform dashboard ----------------
    if (pathname.startsWith('/app')) {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin') return redirect(res, homeFor(user));

      if (pathname === '/app') {
        sendHtml(
          res,
          admin.dashboardPage({
            user,
            kpis: q.todayKpis(),
            series: q.dailySeries(14),
            featured: q.featuredServices(),
            upcoming: q.upcomingBookings(6),
            flash: msg,
          })
        );
        return;
      }

      if (pathname === '/app/catalog') {
        const total = q.servicesCount();
        const p = paging(url, 24, total, '/app/catalog');
        sendHtml(res, admin.catalogPage({ user, services: q.servicesList(p.perPage, p.offset), stats: q.serviceStats(), flash: msg, error: err, pagination: p }));
        return;
      }

      if (pathname === '/app/profile') {
        sendHtml(res, admin.profilePage({ user, providers: q.providersList(), stats: q.providerStats(), flash: msg }));
        return;
      }

      if (pathname === '/app/calendar') {
        const day = url.searchParams.get('day') || todayIso();
        // the day is a filter and the pager carries it, today included: the link
        // names the day it is paging, so it never depends on what today happens to be
        const calPaging = paging(url, 24, q.bookingsForCount(day), '/app/calendar');
        sendHtml(
          res,
          admin.calendarPage({
            user,
            days: q.calendarDays(7),
            bookings: q.bookingsFor(day, calPaging.perPage, calPaging.offset),
            pagination: calPaging,
            day,
            stats: q.bookingStats(),
            flash: msg,
          })
        );
        return;
      }

      if (pathname === '/app/booking') {
        sendHtml(
          res,
          admin.bookingPage({
            user,
            upcoming: q.upcomingBookings(8),
            stats: q.bookingStats(),
            services: all('SELECT * FROM services ORDER BY id'),
            providers: q.providersList(),
            flash: msg,
            error: err,
          })
        );
        return;
      }

      if (pathname === '/app/booking/new' && req.method === 'POST') {
        const body = await readBody(req);
        const name = String(body.get('customer_name') || '').trim();
        if (!name) return redirect(res, `/app/booking?err=${encodeURIComponent('اكتب اسم العميل')}`);
        let customer = one('SELECT * FROM customers WHERE name = ?', name);
        if (!customer) {
          const ins = run(
            'INSERT INTO customers (name, phone, email, city, joined_at, notes) VALUES (?, ?, ?, ?, ?, ?)',
            name,
            '0100 000 0000',
            '',
            'القاهرة',
            new Date().toISOString(),
            'أضيف من لوحة التحكم'
          );
          customer = { id: Number(ins.lastInsertRowid) };
        }
        const result = createBooking({
          customerId: customer.id,
          serviceId: Number(body.get('service_id')),
          providerId: Number(body.get('provider_id')),
          day: String(body.get('day') || todayIso()),
          time: String(body.get('time') || '17:00'),
          status: 'confirmed',
          depositPaid: true,
        });
        redirect(
          res,
          result.ok
            ? `/app/booking?msg=${encodeURIComponent(`تم حجز ${result.service} لـ ${name} بإجمالي ${result.price} ج`)}`
            : `/app/booking?err=${encodeURIComponent(result.error)}`
        );
        return;
      }

      if (pathname === '/app/payments') {
        const total = q.paymentsCount();
        const p = paging(url, 30, total, '/app/payments');
        sendHtml(res, admin.paymentsPage({ user, payments: q.paymentsList(p.perPage, p.offset), summary: q.paymentSummary(), flash: msg, pagination: p }));
        return;
      }

      if (pathname === '/app/reschedule') {
        if (req.method === 'POST') {
          const body = await readBody(req);
          run(
            'UPDATE bookings SET day = ?, time = ?, status = ? WHERE id = ?',
            String(body.get('day')),
            String(body.get('time')),
            'confirmed',
            Number(body.get('id'))
          );
          redirect(res, `/app/reschedule?msg=${encodeURIComponent('تم تأجيل الحجز وتحديث التقويم')}`);
          return;
        }
        sendHtml(
          res,
          admin.reschedulePage({
            user,
            upcoming: q.upcomingBookings(8),
            stats: q.bookingStats(),
            flash: msg,
            error: err,
          })
        );
        return;
      }

      if (pathname === '/app/catalog/new' && req.method === 'GET') {
        sendHtml(res, admin.serviceFormPage({ user, values: {}, error: err }));
        return;
      }

      if (pathname === '/app/catalog/new' && req.method === 'POST') {
        const body = await readBody(req);
        const values = {
          name: String(body.get('name') || '').trim(),
          category: String(body.get('category') || '').trim(),
          price: String(body.get('price') || '').trim(),
          duration: String(body.get('duration') || '').trim(),
          deposit: String(body.get('deposit') || '').trim(),
          description: String(body.get('description') || '').trim(),
          photo: String(body.get('photo') || '').trim(),
        };
        const fail = (sentence) => {
          sendHtml(res, admin.serviceFormPage({ user, values, error: sentence }), 400);
          return null;
        };
        if (!values.name) { fail('اكتب اسم الخدمة'); return; }
        if (!values.category) { fail('اكتب فئة الخدمة'); return; }
        const price = Number(values.price);
        if (!Number.isFinite(price) || price <= 0) { fail('اكتب سعر صحيح أكبر من صفر'); return; }
        const duration = Number(values.duration);
        if (!Number.isInteger(duration) || duration < 5 || duration > 600) { fail('اكتب مدة بالدقائق بين 5 و600'); return; }
        const deposit = Number(values.deposit);
        if (!Number.isFinite(deposit) || deposit < 0 || deposit > price) { fail('العربون لازم يكون بين صفر والسعر'); return; }
        run(
          'INSERT INTO services (name, category, photo, price, duration, deposit, description, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)',
          values.name,
          values.category,
          values.photo,
          price,
          duration,
          deposit,
          values.description
        );
        redirect(res, `/app/catalog?msg=${encodeURIComponent(`تمت إضافة الخدمة ${values.name}`)}`);
        return;
      }

      if (pathname === '/app/catalog/delete' && req.method === 'POST') {
        const body = await readBody(req);
        const id = Number(body.get('id') || 0);
        const svc = one('SELECT * FROM services WHERE id = ?', id);
        if (!svc) {
          redirect(res, `/app/catalog?err=${encodeURIComponent('الخدمة غير موجودة')}`);
          return;
        }
        // Every kind of dependent row is counted before the refusal is written, so the
        // operator hears all of it once instead of meeting the second blocker after the first.
        const booked = one('SELECT count(*) AS n FROM bookings WHERE service_id = ?', id).n;
        const queued = one('SELECT count(*) AS n FROM waitlist WHERE service_id = ?', id).n;
        const held = [];
        if (booked > 0) held.push(arCount(booked, 'حجز واحد', 'حجزين', 'حجوزات', 'حجز'));
        if (queued > 0) held.push(arCount(queued, 'طلب انتظار واحد', 'طلبين انتظار', 'طلبات انتظار', 'طلب انتظار'));
        if (held.length) {
          redirect(res, `/app/catalog?err=${encodeURIComponent(`مش ممكن نحذف ${svc.name}: عليها ${joinAr(held)}. الخدمة اللي عليها ارتباطات بتفضل في الكتالوج.`)}`);
          return;
        }
        run('DELETE FROM services WHERE id = ?', id);
        redirect(res, `/app/catalog?msg=${encodeURIComponent(`تم حذف ${svc.name}`)}`);
        return;
      }

      if (pathname === '/app/confirm' && req.method === 'GET' && url.searchParams.get('kind') === 'service') {
        const id = Number(url.searchParams.get('id'));
        const svc = one('SELECT * FROM services WHERE id = ?', id);
        if (!svc) return redirect(res, '/app/catalog?err=' + encodeURIComponent('الخدمة غير موجودة'));
        sendHtml(res, admin.confirmPage({
          user,
          kind: 'service',
          row: svc,
          label: svc.name,
          detail: `${svc.category} · ${svc.price} EGP`,
        }));
        return;
      }

      if (pathname === '/app/confirm' && req.method === 'GET') {
        const id = Number(url.searchParams.get('id'));
        const b = one(
          `SELECT b.*, c.name AS customer, s.name AS service, p.name AS provider
             FROM bookings b JOIN customers c ON c.id = b.customer_id
             JOIN services s ON s.id = b.service_id JOIN providers p ON p.id = b.provider_id
            WHERE b.id = ?`,
          id
        );
        if (!b) return redirect(res, '/app/reschedule');
        sendHtml(res, admin.confirmPage({
          user,
          kind: 'booking',
          row: b,
          label: `${b.customer} · ${b.service}`,
          detail: `${b.day} ${b.time} · ${b.provider}`,
        }));
        return;
      }

      if (pathname === '/app/reschedule/cancel' && req.method === 'POST') {
        const body = await readBody(req);
        run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", Number(body.get('id')));
        redirect(res, `/app/reschedule?msg=${encodeURIComponent('تم إلغاء الحجز')}`);
        return;
      }

      if (pathname === '/app/waitlist') {
        const total = q.waitlistCount();
        const p = paging(url, 20, total, '/app/waitlist');
        sendHtml(res, admin.waitlistPage({ user, rows: q.waitlistList(p.perPage, p.offset), stats: q.waitlistStats(), flash: msg, pagination: p }));
        return;
      }

      if (pathname === '/app/waitlist/status' && req.method === 'POST') {
        const body = await readBody(req);
        run('UPDATE waitlist SET status = ? WHERE id = ?', String(body.get('status') || 'contacted'), Number(body.get('id')));
        redirect(res, `/app/waitlist?msg=${encodeURIComponent('تم تحديث حالة طلب الانتظار')}`);
        return;
      }

      if (pathname === '/app/reminders') {
        const total = q.remindersCount();
        const p = paging(url, 20, total, '/app/reminders');
        sendHtml(res, admin.remindersPage({ user, rows: q.remindersList(p.perPage, p.offset), stats: q.reminderStats(), flash: msg, pagination: p }));
        return;
      }

      if (pathname === '/app/reminders/send' && req.method === 'POST') {
        const body = await readBody(req);
        run("UPDATE reminders SET status = 'sent', send_at = ? WHERE id = ?", new Date().toISOString(), Number(body.get('id')));
        redirect(res, `/app/reminders?msg=${encodeURIComponent('تم إرسال التذكير')}`);
        return;
      }

      if (pathname === '/app/reviews') {
        const total = q.reviewsCount();
        const p = paging(url, 20, total, '/app/reviews');
        sendHtml(res, admin.reviewsPage({ user, rows: q.reviewsList(p.perPage, p.offset), stats: q.reviewStats(), flash: msg, pagination: p }));
        return;
      }

      if (pathname === '/app/reviews/publish' && req.method === 'POST') {
        const body = await readBody(req);
        run("UPDATE reviews SET status = 'published' WHERE id = ?", Number(body.get('id')));
        redirect(res, `/app/reviews?msg=${encodeURIComponent('تم نشر التقييم')}`);
        return;
      }

      if (pathname === '/app/reports') {
        sendHtml(
          res,
          admin.reportsPage({
            user,
            series: q.dailySeries(14),
            byService: q.revenueByService(),
            byProvider: q.revenueByProvider(),
            sources: q.sourceMix(),
            statuses: q.statusMix(),
            kpis: q.todayKpis(),
          })
        );
        return;
      }

      if (pathname === '/app/admin' && req.method === 'GET') {
        sendHtml(
          res,
          admin.adminPage({
            user,
            settings: q.settingsAll(),
            users: q.usersList(),
            branches: q.branchesList(),
            flash: msg,
          })
        );
        return;
      }

      if (pathname === '/app/admin' && req.method === 'POST') {
        const body = await readBody(req);
        for (const key of ['brand_name', 'support_phone', 'support_email', 'deposit_percent', 'address']) {
          const value = String(body.get(key) || '').trim();
          if (value) {
            run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
          }
        }
        redirect(res, `/app/admin?msg=${encodeURIComponent('تم حفظ إعدادات المنصة')}`);
        return;
      }

      failurePage(res, { status: 404, heading: 'الصفحة غير موجودة', sentence: 'الرابط اللي فتحته مش موجود في النظام.' });
      return;
    }

    // ---------------- Provider app ----------------
    if (pathname === '/m/provider') {
      if (!user) return redirect(res, '/login?next=/m/provider');
      if (!['admin', 'staff'].includes(user.role)) return redirect(res, homeFor(user));
      sendHtml(
        res,
        providerAppPage({
          user,
          portal: q.providerPortal(user.provider_id || 1),
          act: url.searchParams.get('act') || '',
          flash: msg,
          error: err,
        })
      );
      return;
    }

    if (pathname === '/m/provider/accept' && req.method === 'POST') {
      if (!user) return redirect(res, '/login');
      if (!['admin', 'staff'].includes(user.role)) return redirect(res, homeFor(user));
      const providerId = user.provider_id || 1;
      const pending = one(
        "SELECT b.*, c.name AS customer, c.name_en AS customer_en FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.provider_id = ? AND b.status = 'waiting' ORDER BY b.day, b.time LIMIT 1",
        providerId
      );
      if (!pending) {
        redirect(res, `/m/provider?err=${encodeURIComponent('مفيش حجوزات في الانتظار دلوقتي')}`);
        return;
      }
      run("UPDATE bookings SET status = 'confirmed' WHERE id = ?", pending.id);
      redirect(res, `/m/provider?msg=${encodeURIComponent(`تم قبول حجز ${pending.customer} — ${pending.reference}`)}`);
      return;
    }

    if (pathname === '/m/provider/decline' && req.method === 'GET') {
      if (!user) return redirect(res, '/login?next=/m/provider');
      if (!['admin', 'staff'].includes(user.role)) return redirect(res, homeFor(user));
      const providerId = user.provider_id || 1;
      const pending = one(
        "SELECT b.*, c.name AS customer, c.name_en AS customer_en FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.provider_id = ? AND b.status = 'waiting' ORDER BY b.day, b.time LIMIT 1",
        providerId
      );
      if (!pending) {
        redirect(res, `/m/provider?err=${encodeURIComponent('مفيش حجوزات في الانتظار دلوقتي')}`);
        return;
      }
      sendHtml(res, providerDeclinePage({ user, booking: pending, error: err }));
      return;
    }

    if (pathname === '/m/provider/decline' && req.method === 'POST') {
      if (!user) return redirect(res, '/login');
      if (!['admin', 'staff'].includes(user.role)) return redirect(res, homeFor(user));
      const providerId = user.provider_id || 1;
      const body = await readBody(req);
      const id = Number(body.get('id'));
      const booking = one(
        "SELECT b.*, c.name AS customer, c.name_en AS customer_en FROM bookings b JOIN customers c ON c.id = b.customer_id WHERE b.id = ? AND b.provider_id = ?",
        id,
        providerId
      );
      if (!booking) {
        redirect(res, `/m/provider?err=${encodeURIComponent('الحجز مش موجود')}`);
        return;
      }
      if (booking.status !== 'waiting') {
        redirect(res, `/m/provider?err=${encodeURIComponent('الحجز ده اتحدد خلاص، مش ممكن يترفض')}`);
        return;
      }
      // cancelling frees the slot: the conflict guard ignores cancelled bookings
      run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", id);
      redirect(res, `/m/provider?msg=${encodeURIComponent(`تم رفض حجز ${booking.customer} — ${booking.reference}، والوقت رجع متاح`)}`);
      return;
    }

    // ---------------- Customer app ----------------
    if (pathname === '/m/customer') {
      if (!user) return redirect(res, '/login?next=/m/customer');
      if (user.role !== 'customer' || !user.customer_id) return redirect(res, homeFor(user));
      sendHtml(
        res,
        customerAppPage({
          user,
          portal: q.customerPortal(user.customer_id),
          act: url.searchParams.get('act') || '',
          flash: msg,
          error: err,
        })
      );
      return;
    }

    if (pathname === '/m/customer/book' && req.method === 'POST') {
      if (!user) return redirect(res, '/login');
      if (user.role !== 'customer' || !user.customer_id) return redirect(res, homeFor(user));
      const body = await readBody(req);
      const result = createBooking({
        customerId: user.customer_id,
        serviceId: Number(body.get('service_id')),
        providerId: Number(body.get('provider_id')),
        day: String(body.get('day') || todayIso(1)),
        time: String(body.get('time') || '17:00'),
        status: 'confirmed',
        source: 'app',
        depositPaid: true,
      });
      redirect(
        res,
        result.ok
          ? `/m/customer?msg=${encodeURIComponent(`تم حجز ${result.service} — العربون ${result.price} ج`)}`
          : `/m/customer?act=book&err=${encodeURIComponent(result.error)}`
      );
      return;
    }

    if (pathname === '/m/customer/confirm' && req.method === 'POST') {
      if (!user) return redirect(res, '/login');
      if (user.role !== 'customer' || !user.customer_id) return redirect(res, homeFor(user));
      const pending = one(
        "SELECT * FROM bookings WHERE customer_id = ? AND status = 'waiting' ORDER BY day, time LIMIT 1",
        user.customer_id
      );
      if (!pending) {
        redirect(res, `/m/customer?err=${encodeURIComponent('مفيش حجز محتاج تأكيد')}`);
        return;
      }
      run("UPDATE bookings SET status = 'confirmed' WHERE id = ?", pending.id);
      redirect(res, `/m/customer?msg=${encodeURIComponent(`تم تأكيد حجز ${pending.reference}`)}`);
      return;
    }

    failurePage(res, { status: 404, heading: 'الصفحة غير موجودة', sentence: 'الرابط اللي فتحته مش موجود في النظام.' });
  } catch (error) {
    console.error('[bookly-pro]', error);
    const msg = String(error && error.message ? error.message : error);
    if (/FOREIGN KEY constraint/i.test(msg)) {
      failurePage(res, {
        status: 409,
        heading: 'السجل مرتبط بسجلات تانية',
        sentence: 'مش ممكن نحذف السجل ده لأنه لسه مرتبط بسجلات تانية في النظام. احذف أو أرشف السجلات المرتبطة الأول.',
      });
      return;
    }
    if (/UNIQUE constraint/i.test(msg)) {
      failurePage(res, {
        status: 409,
        heading: 'السجل موجود بالفعل',
        sentence: 'فيه سجل تاني بنفس القيمة دي في النظام، فمفيش حاجة اتغيرت. غيّر القيمة وجرّب تاني.',
      });
      return;
    }
    if (/CHECK constraint/i.test(msg)) {
      failurePage(res, {
        status: 409,
        heading: 'قيمة غير مسموح بها',
        sentence: 'القيمة اللي اتبعتت مش من القيم المسموح بها في النظام، ومفيش حاجة اتغيرت.',
      });
      return;
    }
    failurePage(res, { status: 500 });
  }
});

// Old demo wording is removed from an existing database before the server answers.
try {
  const demo = clearDemoCopy();
  if (demo.cleared) console.log('[copy migration] removed the demo-data line from settings');
} catch (error) {
  console.error('[copy migration] failed', error);
}

// The boot migration runs before the server takes a request: any Arabic label still
// stored in an enumerated column is mapped to its code, and anything unrecognised is
// left alone and logged.
try {
  const result = migrateEnumCodes();
  if (result.migrated) {
    console.log('[enum migration] labels mapped to codes; unrecognised values:', result.log.length);
  }
} catch (error) {
  console.error('[enum migration] failed', error);
}

server.listen(PORT, () => {
  console.log(`Bookly Pro running on http://localhost:${PORT}`);
});
