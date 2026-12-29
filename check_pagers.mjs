// Every pager link carries the page, the active filter and the language, in both
// directions. The hrefs are read out of the rendered pages, not the template.
import { spawn } from 'node:child_process';

const PORT = Number(process.env.PORT || 3212);
const BASE = `http://127.0.0.1:${PORT}`;
const jar = new Map();
const results = [];
const record = (name, pass, detail = '') => results.push({ name, pass, detail });

async function req(path, opts = {}) {
  const headers = {};
  if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await fetch(BASE + path, { ...opts, headers: { ...headers, ...(opts.headers || {}) }, redirect: 'manual' });
  for (const raw of res.headers.getSetCookie()) { const [p] = raw.split(';'); const i = p.indexOf('='); jar.set(p.slice(0, i), p.slice(i + 1)); }
  return { status: res.status, text: await res.text(), location: res.headers.get('location') };
}

const links = (html) => [...(html.match(/<nav class="pager"[\s\S]*?<\/nav>/) || [''])[0].matchAll(/<a[^>]*href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
// each calendar row prints the booking reference, so the rows of two pages can be
// compared without trusting their order
const rowIds = (html) => {
  const body = (/<tbody>([\s\S]*?)<\/tbody>/.exec(html) || ['', ''])[1];
  return [...body.matchAll(/(BK-[A-Za-z0-9-]+)/g)].map((m) => m[1]);
};
const totalOf = (html) => {
  const m = /(?:عرض|Showing) ([\d,]+) (?:من|of) ([\d,]+)/.exec(html);
  return m ? Number(m[2].replace(/,/g, '')) : null;
};
const isoDay = (offset) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

async function main() {
  const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stderr.on('data', (d) => { const t = String(d); if (!/Experimental|trace-warnings/.test(t)) process.stderr.write(t); });
  await new Promise((resolve) => { server.stdout.on('data', (d) => { if (/running on|listening/i.test(String(d))) resolve(); }); setTimeout(resolve, 4000); });

  try {
    const login = await req('/login', { method: 'POST', body: 'email=admin%40booklypro.app&password=admin1234', headers: { 'content-type': 'application/x-www-form-urlencoded' } });
    record('login', login.status === 302, `${login.status} ${login.location}`);

    // find a day with more than one page of bookings, today or not
    let target = null;
    for (const offset of [1, -1, 2, -2, 3, -3, 4, 5, 6, 7, -7, 10, -10, 14, -14, 0]) {
      const day = isoDay(offset);
      const page = await req(`/app/calendar?day=${day}`);
      const total = totalOf(page.text);
      if (total && total > 24 && offset !== 0) { target = { day, total, offset }; break; }
    }
    record('found a day with more than 24 bookings', !!target, JSON.stringify(target));

    if (target) {
      for (const lang of ['ar', 'en']) {
        const suffix = lang === 'en' ? '&lang=en' : '';
        const first = await req(`/app/calendar?day=${target.day}${suffix}`);
        const firstLinks = links(first.text);
        const next = firstLinks.find((l) => /page=2/.test(l));
        record(`${lang}: next carries the day`, !!next && next.includes(`day=${target.day}`), String(next));
        record(`${lang}: next carries the language`, !!next && next.includes(`lang=${lang}`), String(next));
        record(`${lang}: page 1 shows a full page`, rowIds(first.text).length === 24, String(rowIds(first.text).length));

        const second = await req(`/app/calendar?day=${target.day}&page=2${suffix}`);
        const secondLinks = links(second.text);
        const prev = secondLinks.find((l) => !/page=/.test(l));
        record(`${lang}: previous carries the day`, !!prev && prev.includes(`day=${target.day}`), String(prev));
        record(`${lang}: previous carries the language`, !!prev && prev.includes(`lang=${lang}`), String(prev));
        const rows2 = rowIds(second.text);
        record(`${lang}: page 2 holds the rest of the same day`, rows2.length === target.total - 24, `${rows2.length} of ${target.total}`);
        const overlap = rows2.filter((id) => rowIds(first.text).includes(id));
        record(`${lang}: page 2 does not repeat page 1`, overlap.length === 0, overlap.join(','));

        // following the rendered link, exactly as a reader would
        const followed = await req(next);
        record(`${lang}: following the rendered next link lands on the same day`, totalOf(followed.text) === target.total && rowIds(followed.text).length === target.total - 24, JSON.stringify({ total: totalOf(followed.text), rows: rowIds(followed.text).length }));
      }
    }

    // and today's own filter is carried literally, not left to the default
    const todayPage = await req(`/app/calendar?day=${isoDay(0)}`);
    const todayNext = links(todayPage.text).find((l) => /page=2/.test(l));
    record('today as an explicit filter is carried too', !!todayNext && todayNext.includes(`day=${isoDay(0)}`), String(todayNext));

    // every other pager still carries the language
    for (const route of ['/app/catalog', '/app/payments', '/app/waitlist', '/app/reminders', '/app/reviews']) {
      const page = await req(route + '?lang=en');
      const hrefs = links(page.text);
      if (!hrefs.length) {
        record(`${route} fits one page, so no pager to check`, true, 'no pager');
        continue;
      }
      record(`${route} pager carries lang=en`, hrefs.every((h) => h.includes('lang=en')), hrefs.join(' '));
      record(`${route} pager carries no flash message`, hrefs.every((h) => !h.includes('msg=') && !h.includes('err=')), hrefs.join(' '));
    }
  } finally {
    server.kill('SIGKILL');
  }

  const failed = results.filter((r) => !r.pass);
  if (process.env.VERBOSE) for (const r of results) console.log(`${r.pass ? 'ok  ' : 'FAIL'}  ${r.name}  ${r.detail}`);
  for (const r of failed) console.log(`FAIL  ${r.name}  ${r.detail}`);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
