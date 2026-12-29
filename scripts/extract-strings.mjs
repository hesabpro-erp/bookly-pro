// Render every route in EN mode and report Arabic strings that still leak.
// A zero here is a smoke test, not proof: read the screenshots too.
const BASE = process.argv[2] || 'http://localhost:3000';

const OWNER = ['/', '/login', '/app', '/app/catalog', '/app/profile', '/app/calendar', '/app/booking',
  '/app/payments', '/app/reschedule', '/app/waitlist', '/app/reminders', '/app/reviews', '/app/reports', '/app/admin'];
const PROVIDER = ['/m/provider'];
const CUSTOMER = ['/m/customer'];

async function session(role) {
  const res = await fetch(`${BASE}/login/demo/${role}`, { redirect: 'manual' });
  const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie')];
  const cookie = set.filter(Boolean).map((c) => c.split(';')[0]).join('; ');
  return `${cookie}; lang=en`;
}

async function grab(path, cookie) {
  const res = await fetch(`${BASE}${path}${path.includes('?') ? '&' : '?'}lang=en`, { headers: { cookie }, redirect: 'follow' });
  return res.text();
}

const found = new Map();
function scan(html, path) {
  const texts = [...html.matchAll(/>([^<]+)</g)].map((m) => m[1].trim()).filter((x) => x && /[\u0600-\u06FF]/.test(x));
  const attrs = [...html.matchAll(/\s(title|placeholder|alt|aria-label|data-label|value)="([^"]*)"/g)]
    .map((m) => `[${m[1]}] ${m[2].trim()}`).filter((x) => /[\u0600-\u06FF]/.test(x));
  for (const t of [...texts, ...attrs]) {
    if (!found.has(t)) found.set(t, new Set());
    found.get(t).add(path);
  }
}

for (const role of ['owner', 'staff', 'customer']) {
  let cookie;
  try { cookie = await session(role); } catch { continue; }
  const routes = role === 'owner' ? OWNER : role === 'staff' ? PROVIDER : CUSTOMER;
  for (const p of routes) {
    try { scan(await grab(p, cookie), p); } catch (e) { console.error(`fail ${p}: ${e.message}`); }
  }
}

const rows = [...found.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]));
console.log(`untranslated strings: ${rows.length}`);
for (const [text, paths] of rows) console.log(`${[...paths].length}\t${text}\t${[...paths].join(',')}`);
