// Collect the Arabic strings the views can render, so the dictionary can be built
// from evidence instead of from memory. Prints one string per line, longest first.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), 'src');
const files = [];
const walk = (d) => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.js')) files.push(p);
  }
};
walk(dir);

const AR = /[\u0600-\u06FF]/;
const found = new Set();
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/'([^'\\\n]{2,120})'/g)) if (AR.test(m[1])) found.add(m[1].trim());
  for (const m of src.matchAll(/`([^`$]{2,160})`/g)) if (AR.test(m[1])) found.add(m[1].trim());
  for (const m of src.matchAll(/>([^<>{}]{2,160})</g)) if (AR.test(m[1])) found.add(m[1].trim());
}
const list = [...found].filter((s) => AR.test(s)).sort((a, b) => b.length - a.length);
console.log(list.join('\n'));
console.error(`count: ${list.length}`);
