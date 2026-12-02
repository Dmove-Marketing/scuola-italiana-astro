// Auditoria de links/mídias internos do build:  npm run build && node tools/check-links.mjs
// Lista href/src/poster apontando para algo que não existe em dist/.
import fs from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const htmls = walk(DIST).filter((f) => f.endsWith('.html'));

const exists = (url) => {
  const p = decodeURIComponent(url.split('#')[0].split('?')[0]);
  if (!p) return true;
  const base = path.join(DIST, p);
  return fs.existsSync(base) && (fs.statSync(base).isFile() || fs.existsSync(path.join(base, 'index.html')));
};

const broken = new Map(); // alvo -> Set(páginas)
for (const f of htmls) {
  const page = '/' + path.relative(DIST, f).replace(/index\.html$/, '').replace(/\\/g, '/');
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/\s(?:href|src|poster)="(\/[^"#?]*)[^"]*"/g)) {
    const url = m[1];
    if (url.startsWith('//')) continue;
    if (!exists(url)) {
      if (!broken.has(url)) broken.set(url, new Set());
      broken.get(url).add(page);
    }
  }
}
console.log(`páginas: ${htmls.length} | alvos quebrados: ${broken.size}`);
for (const [url, pages] of [...broken].sort()) console.log(`  ${url}\n      em: ${[...pages].slice(0, 4).join(', ')}${pages.size > 4 ? ` (+${pages.size - 4})` : ''}`);
process.exitCode = broken.size ? 1 : 0;
