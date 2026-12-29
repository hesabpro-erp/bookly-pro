import { one, all } from './db.js';
import { money } from './format.js';
import { isoDay } from './seed.js';

export function todayKpis() {
  const day = isoDay(0);
  const todayBookings = one('SELECT count(*) AS n FROM bookings WHERE day = ?', day).n;
  const customers = one('SELECT count(*) AS n FROM customers').n;
  const rating = Number(one("SELECT avg(rating) AS r FROM reviews WHERE status = 'published'").r).toFixed(1);
  const revenueToday = one(
    "SELECT coalesce(sum(amount),0) AS v FROM bookings WHERE day = ? AND status = 'completed'",
    day
  ).v;
  const pending = one("SELECT count(*) AS n FROM bookings WHERE status = 'waiting'").n;
  const completedToday = one("SELECT count(*) AS n FROM bookings WHERE day = ? AND status = 'completed'", day).n;
  return { todayBookings, customers, rating, revenueToday, pending, completedToday };
}

export function dailySeries(days = 14) {
  const rows = all(
    `SELECT day, count(*) AS total, sum(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed
     FROM bookings WHERE day >= ? AND day <= ? GROUP BY day ORDER BY day`,
    isoDay(-(days - 1)),
    isoDay(0)
  );
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = isoDay(-i);
    const row = byDay.get(day);
    out.push({ day, total: row ? row.total : 0, completed: row ? row.completed : 0 });
  }
  return out;
}

// The four cards on the landing page and the dashboard activity feed.
export function featuredServices() {
  return all('SELECT * FROM services ORDER BY id LIMIT 4').map((s) => ({
    title: s.name,
    sub: money(s.price),
    price: s.price,
    img: s.photo,
    href: '/app/catalog',
    duration: s.duration,
  }));
}

export function servicesList(limit = 24, offset = 0) {
  return all(
    `SELECT s.*,
            (SELECT count(*) FROM bookings b WHERE b.service_id = s.id) AS bookings,
            (SELECT coalesce(sum(amount),0) FROM bookings b WHERE b.service_id = s.id AND b.status = 'completed') AS revenue
     FROM services s ORDER BY s.id LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function servicesCount() {
  return one('SELECT count(*) AS n FROM services').n;
}

export function serviceStats() {
  return one(
    `SELECT count(*) AS total,
            coalesce(min(price),0) AS min_price,
            coalesce(max(price),0) AS max_price,
            coalesce(avg(price),0) AS avg_price
     FROM services`
  );
}

export function providersList() {
  const day = isoDay(0);
  return all(
    `SELECT p.*, b.name AS branch,
            (SELECT count(*) FROM bookings x WHERE x.provider_id = p.id AND x.day = ?) AS today_count,
            (SELECT count(*) FROM bookings x WHERE x.provider_id = p.id) AS total_bookings
     FROM providers p JOIN branches b ON b.id = p.branch_id ORDER BY p.id`,
    day
  );
}

export function providerStats() {
  return one(
    `SELECT count(*) AS active,
            (SELECT round(avg(rating),1) FROM providers) AS rating,
            (SELECT count(DISTINCT provider_id) FROM bookings) AS booked
     FROM providers WHERE active = 1`
  );
}

export function bookingsFor(day, limit = 24, offset = 0) {
  return all(
    `SELECT b.*, c.name AS customer, c.phone, s.name AS service, p.name AS provider, br.name AS branch
     FROM bookings b JOIN customers c ON c.id = b.customer_id JOIN services s ON s.id = b.service_id
     JOIN providers p ON p.id = b.provider_id JOIN branches br ON br.id = b.branch_id
     WHERE b.day = ? ORDER BY b.time LIMIT ? OFFSET ?`,
    day, limit, offset
  );
}

export function bookingsForCount(day) {
  return one('SELECT count(*) AS n FROM bookings WHERE day = ?', day).n;
}

export function upcomingBookings(limit = 8) {
  return all(
    `SELECT b.*, c.name AS customer, s.name AS service, p.name AS provider
     FROM bookings b JOIN customers c ON c.id = b.customer_id JOIN services s ON s.id = b.service_id
     JOIN providers p ON p.id = b.provider_id
     WHERE b.day >= ? AND b.status IN ('confirmed','waiting') ORDER BY b.day, b.time LIMIT ?`,
    isoDay(0),
    limit
  );
}

export function bookingStats() {
  const today = isoDay(0);
  return {
    today: one('SELECT count(*) AS n FROM bookings WHERE day = ?', today).n,
    pending: one("SELECT count(*) AS n FROM bookings WHERE status = 'waiting'").n,
    week: one('SELECT count(*) AS n FROM bookings WHERE day >= ? AND day <= ?', today, isoDay(6)).n,
    cancelled: one("SELECT count(*) AS n FROM bookings WHERE status IN ('cancelled','no_show')").n,
    total: one('SELECT count(*) AS n FROM bookings').n,
  };
}

export function calendarDays(days = 7) {
  const out = [];
  for (let i = 0; i < days; i++) {
    const day = isoDay(i);
    const row = one(
      `SELECT count(*) AS total, sum(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) AS pending
       FROM bookings WHERE day = ?`,
      day
    );
    out.push({ day, total: row.total, pending: row.pending || 0 });
  }
  return out;
}

export function paymentsList(limit = 30, offset = 0) {
  return all(
    `SELECT pay.*, b.reference, c.name AS customer, s.name AS service, p.name AS provider
     FROM payments pay JOIN bookings b ON b.id = pay.booking_id JOIN customers c ON c.id = b.customer_id
     JOIN services s ON s.id = b.service_id JOIN providers p ON p.id = b.provider_id
     ORDER BY pay.created_at DESC LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function paymentsCount() {
  return one('SELECT count(*) AS n FROM payments').n;
}

export function paymentSummary() {
  const today = isoDay(0);
  const deposits = one("SELECT coalesce(sum(amount),0) AS v, count(*) AS n FROM payments WHERE kind = 'deposit' AND status = 'paid'");
  const todayPaid = one(
    "SELECT coalesce(sum(amount),0) AS v FROM payments WHERE status = 'paid' AND substr(created_at,1,10) = ?",
    today
  ).v;
  const total = one("SELECT coalesce(sum(amount),0) AS v FROM payments WHERE status = 'paid'").v;
  const refunds = one("SELECT coalesce(sum(amount),0) AS v FROM payments WHERE status = 'refunded'").v;
  return { deposits: deposits.v, depositCount: deposits.n, todayPaid, total, refunds };
}

export function waitlistList(limit = 20, offset = 0) {
  return all(
    `SELECT w.*, c.name AS customer, c.phone, s.name AS service, p.name AS provider
     FROM waitlist w JOIN customers c ON c.id = w.customer_id JOIN services s ON s.id = w.service_id
     JOIN providers p ON p.id = w.provider_id ORDER BY w.created_at DESC LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function waitlistCount() {
  return one('SELECT count(*) AS n FROM waitlist').n;
}

export function waitlistStats() {
  return one(
    `SELECT count(*) AS total,
            sum(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) AS waiting,
            sum(CASE WHEN status = 'contacted' THEN 1 ELSE 0 END) AS contacted,
            sum(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) AS converted
     FROM waitlist`
  );
}

export function remindersList(limit = 20, offset = 0) {
  return all(
    `SELECT r.*, b.reference, b.day, b.time, c.name AS customer, s.name AS service
     FROM reminders r JOIN bookings b ON b.id = r.booking_id JOIN customers c ON c.id = b.customer_id
     JOIN services s ON s.id = b.service_id ORDER BY r.send_at DESC LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function remindersCount() {
  return one('SELECT count(*) AS n FROM reminders').n;
}

export function reminderStats() {
  return one(
    `SELECT count(*) AS total,
            sum(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS sent,
            sum(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) AS scheduled
     FROM reminders`
  );
}

export function reviewsList(limit = 20, offset = 0) {
  return all(
    `SELECT r.*, c.name AS customer, p.name AS provider
     FROM reviews r JOIN customers c ON c.id = r.customer_id JOIN providers p ON p.id = r.provider_id
     ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
    limit, offset
  );
}

export function reviewsCount() {
  return one('SELECT count(*) AS n FROM reviews').n;
}

export function reviewStats() {
  return one(
    `SELECT count(*) AS total,
            round(avg(rating),1) AS avg_rating,
            sum(CASE WHEN rating = 5 THEN 1 ELSE 0 END) AS five,
            sum(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending
     FROM reviews`
  );
}

export function revenueByService() {
  return all(
    `SELECT s.name, s.price, count(b.id) AS bookings, coalesce(sum(b.amount),0) AS revenue
     FROM services s LEFT JOIN bookings b ON b.service_id = s.id AND b.status = 'completed'
     GROUP BY s.id ORDER BY revenue DESC`
  );
}

export function revenueByProvider() {
  return all(
    `SELECT p.name, p.photo, p.rating, count(b.id) AS bookings, coalesce(sum(b.amount),0) AS revenue
     FROM providers p LEFT JOIN bookings b ON b.provider_id = p.id AND b.status = 'completed'
     GROUP BY p.id ORDER BY revenue DESC`
  );
}

export function sourceMix() {
  return all('SELECT source, count(*) AS n FROM bookings GROUP BY source ORDER BY n DESC');
}

export function statusMix() {
  // a tie is broken by the code so the list is stable between runs
  return all('SELECT status, count(*) AS n FROM bookings GROUP BY status ORDER BY n DESC, status');
}

export function branchesList() {
  return all(
    `SELECT b.*,
            (SELECT count(*) FROM bookings x WHERE x.branch_id = b.id) AS bookings,
            (SELECT count(*) FROM providers p WHERE p.branch_id = b.id) AS providers
     FROM branches b ORDER BY b.id`
  );
}

// ---- provider app ----
export function providerPortal(providerId) {
  const provider = one(
    'SELECT p.*, b.name AS branch FROM providers p JOIN branches b ON b.id = p.branch_id WHERE p.id = ?',
    providerId
  );
  if (!provider) return null;
  const today = all(
    `SELECT b.*, c.name AS customer, s.name AS service
     FROM bookings b JOIN customers c ON c.id = b.customer_id JOIN services s ON s.id = b.service_id
     WHERE b.provider_id = ? AND b.day = ? ORDER BY b.time`,
    providerId,
    isoDay(0)
  );
  const earnings = one(
    `SELECT coalesce(sum(amount),0) AS v FROM bookings
     WHERE provider_id = ? AND status = 'completed' AND substr(day,1,7) = ?`,
    providerId,
    isoDay(0).slice(0, 7)
  ).v;
  const clients = one('SELECT count(DISTINCT customer_id) AS n FROM bookings WHERE provider_id = ?', providerId).n;
  const pending = one(
    "SELECT count(*) AS n FROM bookings WHERE provider_id = ? AND status = 'waiting'",
    providerId
  ).n;
  const oldestPending = one(
    `SELECT b.*, c.name AS customer, c.name_en AS customer_en, s.name AS service FROM bookings b
     JOIN customers c ON c.id = b.customer_id JOIN services s ON s.id = b.service_id
     WHERE b.provider_id = ? AND b.status = 'waiting' ORDER BY b.day, b.time LIMIT 1`,
    providerId
  );
  const nextUp = all(
    `SELECT b.*, c.name AS customer, c.name_en AS customer_en, s.name AS service FROM bookings b
     JOIN customers c ON c.id = b.customer_id JOIN services s ON s.id = b.service_id
     WHERE b.provider_id = ? AND b.day >= ? AND b.status IN ('confirmed','waiting')
     ORDER BY b.day, b.time LIMIT 3`,
    providerId,
    isoDay(0)
  );
  return { provider, today, earnings, clients, pending, nextUp, oldestPending };
}

// ---- customer app ----
export function customerPortal(customerId) {
  const customer = one('SELECT * FROM customers WHERE id = ?', customerId);
  if (!customer) return null;
  const next = one(
    `SELECT b.*, s.name AS service, s.price, p.name AS provider, br.name AS branch
     FROM bookings b JOIN services s ON s.id = b.service_id JOIN providers p ON p.id = b.provider_id
     JOIN branches br ON br.id = b.branch_id
     WHERE b.customer_id = ? AND b.day > ? AND b.status IN ('confirmed','waiting')
     ORDER BY b.day, b.time LIMIT 1`,
    customerId,
    isoDay(0)
  );
  const history = all(
    `SELECT b.*, s.name AS service, p.name AS provider FROM bookings b
     JOIN services s ON s.id = b.service_id JOIN providers p ON p.id = b.provider_id
     WHERE b.customer_id = ? ORDER BY b.day DESC, b.time DESC LIMIT 6`,
    customerId
  );
  const count = one('SELECT count(*) AS n FROM bookings WHERE customer_id = ?', customerId).n;
  const services = all('SELECT id, name, price, duration, photo FROM services WHERE active = 1 ORDER BY id');
  const providers = all('SELECT id, name, title, photo FROM providers WHERE active = 1 ORDER BY id');
  return { customer, next, history, count, services, providers };
}

export function settingsAll() {
  const rows = all('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function usersList() {
  return all(
    `SELECT u.*, p.name AS provider_name, c.name AS customer_name
     FROM users u LEFT JOIN providers p ON p.id = u.provider_id LEFT JOIN customers c ON c.id = u.customer_id
     ORDER BY u.id`
  );
}
