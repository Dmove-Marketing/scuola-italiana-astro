// Extrai dados das páginas de listagem (equipe, instrutores, parceiros) para src/data/*.json
//   node tools/listings-data.mjs   (depois baixe as mídias novas: _work/media-manifest-listings.json)
import fs from 'node:fs';
import * as cheerio from 'cheerio';

const ORIGIN = 'https://scuolaitalianapizzaioli.com.br';
const media = new Map();
const text = (s) => (s || '').replace(/\s+/g, ' ').trim();
const local = (url) => {
  if (!url || url.startsWith('data:')) return '';
  const u = new URL(url.replace(/&amp;/g, '&'), ORIGIN);
  if (!u.pathname.includes('/wp-content/uploads/')) return url;
  const rel = decodeURIComponent(u.pathname.split('/wp-content/uploads/')[1]);
  media.set(u.origin + u.pathname, '/wp/' + rel);
  return '/wp/' + rel;
};
const load = (f) => cheerio.load(JSON.parse(fs.readFileSync(`_work/raw/${f}.json`, 'utf8')).html, null, false);

// --- pessoas (equipe + instrutores): cards .nectar-post-grid-item ---
function people($, group) {
  return $('.nectar-post-grid-item')
    .map((_, el) => {
      const $e = $(el);
      const img = $e.find('img').first();
      const name = text($e.find('.post-heading').first().text()) || $e.find('a.bg-wrap-link').attr('aria-label');
      const role = text($e.find('.content').first().text().replace(name, ''));
      return { group, name, role, img: local(img.attr('data-nectar-img-src') || img.attr('src')) };
    })
    .get()
    .filter((p) => p.name);
}
const staff = people(load('inst__a-escola__pessoal'), 'equipe');
const instructors = people(load('inst__a-escola__instrutores'), 'instrutores');
fs.writeFileSync('src/data/people.json', JSON.stringify({ staff, instructors }, null, 2));

// --- parceiros (listagem) ---
const $p = load('inst__parceiros');
const partners = [];
// grupos ("Principais parceiros", "Parceiro oficial"...) = h2/h3 em ordem de documento
const headings = $p('h2, h3').map((_, h) => ({ el: h, label: text($p(h).text()) })).get();
const all = $p('*').toArray();
const pos = new Map(all.map((e, i) => [e, i]));
$p('a').each((_, a) => {
  if (!/descubra mais/i.test($p(a).text())) return;
  // sobe até um ancestral que contenha o logo (img) e o parágrafo
  let box = $p(a).parent();
  for (let i = 0; i < 8 && !(box.find('img').length && box.find('p').length); i++) box = box.parent();
  const img = box.find('img').first();
  const group = headings.filter((h) => pos.get(h.el) < pos.get(a)).pop()?.label || '';
  partners.push({
    group,
    img: local(img.attr('data-nectar-img-src') || img.attr('src')),
    text: text(box.find('p').first().text()),
    href: a.attribs.href.replace(ORIGIN, '').replace(/\/?$/, '/'),
  });
});
fs.writeFileSync('src/data/partners.json', JSON.stringify(partners, null, 2));
fs.writeFileSync('_work/media-manifest-listings.json', JSON.stringify([...media].map(([url, loc]) => ({ url, local: loc }))));
console.log({ staff: staff.length, instructors: instructors.length, partners: partners.length, media: media.size });
console.log(staff.slice(0, 2), instructors.slice(0, 2), partners.slice(0, 2));
