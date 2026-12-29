import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.BOOKLY_DB || path.join(DB_DIR, 'bookly.db');

fs.mkdirSync(DB_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','staff','customer')),
  job_title TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'ar',
  provider_id INTEGER,
  customer_id INTEGER
);

CREATE TABLE IF NOT EXISTS branches (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  hours TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS providers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  specialty TEXT NOT NULL,
  branch_id INTEGER NOT NULL REFERENCES branches(id),
  phone TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  rating REAL NOT NULL,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  years INTEGER NOT NULL DEFAULT 3,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL,
  duration INTEGER NOT NULL,
  deposit REAL NOT NULL,
  description TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  joined_at TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  service_id INTEGER NOT NULL REFERENCES services(id),
  provider_id INTEGER NOT NULL REFERENCES providers(id),
  branch_id INTEGER NOT NULL REFERENCES branches(id),
  day TEXT NOT NULL,
  time TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('waiting','confirmed','completed','cancelled','no_show')),
  amount REAL NOT NULL,
  deposit REAL NOT NULL DEFAULT 0,
  deposit_paid INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'website' CHECK (source IN ('website','app','whatsapp','dashboard')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  amount REAL NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('payment','deposit')),
  method TEXT NOT NULL CHECK (method IN ('card','cash','wallet')),
  status TEXT NOT NULL CHECK (status IN ('paid','failed','refunded')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  provider_id INTEGER NOT NULL REFERENCES providers(id),
  booking_id INTEGER,
  rating INTEGER NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','published')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS waitlist (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  service_id INTEGER NOT NULL REFERENCES services(id),
  provider_id INTEGER NOT NULL REFERENCES providers(id),
  day TEXT NOT NULL,
  window TEXT NOT NULL CHECK (window IN ('morning','afternoon','evening','any')),
  status TEXT NOT NULL CHECK (status IN ('waiting','contacted','converted')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  channel TEXT NOT NULL CHECK (channel IN ('sms','whatsapp')),
  send_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('scheduled','sent'))
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp','call','website')),
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new','read','replied')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_book_day ON bookings(day);
CREATE INDEX IF NOT EXISTS idx_book_provider ON bookings(provider_id);
CREATE INDEX IF NOT EXISTS idx_reviews_provider ON reviews(provider_id);
`;

// ---------------------------------------------------------------- enum migration
// Older rows store the Arabic display label in these columns. The label is not data:
// the interface language decides what a value reads as. This maps the labels we know
// to their codes, rebuilds the tables so the CHECK constraints apply, and leaves any
// value we do not recognise exactly as it was, logging it rather than guessing.
const ENUM_MIGRATION = [
  { table: 'bookings', columns: {
      status: { waiting: 'في الانتظار', confirmed: 'مؤكد', completed: 'مكتمل', cancelled: 'ملغي', no_show: 'لم يحضر' },
      source: { website: 'الموقع', app: 'التطبيق', whatsapp: 'واتساب', dashboard: 'لوحة التحكم' } } },
  { table: 'payments', columns: {
      kind: { payment: 'دفعة', deposit: 'عربون' },
      method: { card: 'فيزا', cash: 'كاش', wallet: 'محفظة' },
      status: { paid: 'مدفوع', failed: 'فشل', refunded: 'مسترد' } } },
  { table: 'reminders', columns: {
      channel: { sms: 'رسالة SMS', whatsapp: 'واتساب' },
      status: { scheduled: 'مجدول', sent: 'مرسل' } } },
  { table: 'reviews', columns: {
      status: { pending: 'معلق', published: 'منشور' } } },
  { table: 'waitlist', columns: {
      status: { waiting: 'منتظر', contacted: 'تم التواصل', converted: 'تحول لحجز' },
      window: { morning: 'صباحي', afternoon: 'بعد الظهر', evening: 'مسائي', any: 'أي وقت' } } },
  { table: 'messages', columns: {
      channel: { whatsapp: 'واتساب', call: 'اتصال', website: 'الموقع' },
      status: { new: 'جديد', read: 'مقروء', replied: 'تم الرد' } } },
];

// The table's definition as this build declares it, so a rebuilt table carries the
// constraints the code expects rather than whatever the old file happened to hold.
function schemaDdlFor(table) {
  const start = SCHEMA.search(new RegExp(`CREATE TABLE (IF NOT EXISTS )?${table} \\(`));
  if (start < 0) return null;
  let depth = 0;
  let i = SCHEMA.indexOf('(', start);
  for (; i < SCHEMA.length; i += 1) {
    if (SCHEMA[i] === '(') depth += 1;
    else if (SCHEMA[i] === ')') {
      depth -= 1;
      if (depth === 0) return SCHEMA.slice(start, i + 1) + ';';
    }
  }
  return null;
}

function enumColumnsNeedMigration() {
  for (const { table, columns } of ENUM_MIGRATION) {
    const exists = db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name = ?").get(table);
    if (!exists || !exists.n) continue;
    for (const [col, map] of Object.entries(columns)) {
      const labels = Object.values(map);
      const placeholders = labels.map(() => '?').join(',');
      const hit = db.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${col} IN (${placeholders})`).get(...labels);
      if (hit && hit.n > 0) return true;
    }
  }
  return false;
}

// A database seeded by an earlier build can still hold the demo line in its settings.
// The boot migration clears it, so the line is gone from the data as well as the code.
export function clearDemoCopy() {
  const DEMO = ['بيانات تجريبية للعرض.', 'Demo data.', 'Demo data for display'];
  const hit = db.prepare("SELECT count(*) AS n FROM settings WHERE key = 'footer_note' AND value IN (?, ?, ?)").get(...DEMO);
  if (!hit || !hit.n) return { cleared: false };
  db.prepare("DELETE FROM settings WHERE key = 'footer_note'").run();
  return { cleared: true };
}

export function migrateEnumCodes() {
  if (!enumColumnsNeedMigration()) return { migrated: false };
  const log = [];
  for (const { table, columns } of ENUM_MIGRATION) {
    const exists = db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name = ?").get(table);
    if (!exists || !exists.n) continue;
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    // column names are quoted: one of them is `window`, which SQL reads as a keyword
    const cases = Object.entries(columns).map(([col, map]) => {
      const when = Object.entries(map).map(([code, label]) => `WHEN '${label.replace(/'/g, "''")}' THEN '${code}'`).join(' ');
      return `CASE "${col}" ${when} ELSE "${col}" END AS "${col}"`;
    });
    const cols = Object.keys(rows[0] || {}).length ? Object.keys(rows[0]) : [];
    if (!cols.length) continue;
    const selectList = cols
      .map((c) => cases.find((x) => x.endsWith(`AS "${c}"`)) || `"${c}"`)
      .join(', ');
    const tmp = `${table}__new`;
    // Anything the map does not recognise keeps its value, so a table holding one is
    // rebuilt from its old definition; a clean table gets the current definition, with
    // its CHECK constraints, which is the point of the rebuild.
    const unknown = [];
    for (const [col, map] of Object.entries(columns)) {
      // a value counts as known if it is either a code or one of the labels we map
      const known = [...Object.keys(map), ...Object.values(map)];
      const ph = known.map(() => '?').join(',');
      const odd = db.prepare(`SELECT DISTINCT "${col}" AS v FROM ${table} WHERE "${col}" NOT IN (${ph})`).all(...known);
      for (const r of odd) unknown.push(`${table}.${col}: left as "${r.v}" (unrecognised)`);
    }
    const currentDdl = schemaDdlFor(table);
    const storedDdl = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name = ?").get(table).sql;
    const ddl = unknown.length || !currentDdl ? storedDdl : currentDdl;
    if (unknown.length) log.push(`${table}: rebuilt without its CHECK constraints because an unrecognised value is still stored`);
    db.exec('PRAGMA foreign_keys = OFF;');
    // one table, one transaction: a failure must not leave the app without its table
    db.exec('BEGIN');
    try {
      db.exec(`DROP TABLE IF EXISTS ${tmp}`);
      const newDdl = ddl.replace(new RegExp(`CREATE TABLE (IF NOT EXISTS )?${table}\\b`), `CREATE TABLE ${tmp}`);
      db.exec(newDdl);
      db.exec(`INSERT INTO ${tmp} (${cols.map((c) => `"${c}"`).join(',')}) SELECT ${selectList} FROM ${table}`);
      db.exec(`DROP TABLE ${table}`);
      db.exec(`ALTER TABLE ${tmp} RENAME TO ${table}`);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      db.exec('PRAGMA foreign_keys = ON;');
      throw error;
    }
    log.push(...unknown);
    db.exec('PRAGMA foreign_keys = ON;');
  }
  for (const line of log) console.warn('[enum migration]', line);
  return { migrated: true, log };
}


db.exec(SCHEMA);

export function one(sql, ...params) {
  return db.prepare(sql).get(...params);
}

export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}

export function isSeeded() {
  const row = one("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='bookings'");
  if (!row || row.n === 0) return false;
  const count = one('SELECT count(*) AS n FROM bookings');
  return count.n > 0;
}
