// Extrai da Home (WordPress) os blocos estruturados: hero, banners, cards de curso, parceiros e selos ISO.
//   node tools/home-data.mjs   ->  src/data/home.json  (+ _work/media-manifest-home.json)
import fs from 'node:fs';
import * as cheerio from 'cheerio';

const ORIGIN = 'https://scuolaitalianapizzaioli.com.br';
const d = JSON.parse(fs.readFileSync('_work/raw/inst__home.json', 'utf8'));
const $ = cheerio.load(d.html, null, false);
const media = new Map();

const local = (url) => {
  if (!url) return '';
  const u = new URL(url.replace(/&amp;/g, '&'), ORIGIN);
  if (!u.pathname.includes('/wp-content/uploads/')) return url;
  const rel = decodeURIComponent(u.pathname.split('/wp-content/uploads/')[1]);
  media.set(u.origin + u.pathname, '/wp/' + rel);
  return '/wp/' + rel;
};
const imgSrc = (el) => {
  const s = el.attribs['data-nectar-img-src'] || el.attribs['data-lazy-src'] || el.attribs.src || '';
  return s.startsWith('data:') ? '' : s;
};
const text = (s) => (s || '').replace(/\s+/g, ' ').trim();

// hero
const heroVideo = $('video source, video').map((_, e) => e.attribs.src).get().find(Boolean);
const heroPoster = ($('.nectar-video-wrap').attr('data-poster') || $('video').attr('poster') || '') || ($('.row-bg.using-image').first().attr('style') || '').match(/url\(([^)]+)\)/)?.[1] || '';
const parallaxBg = [...d.html.matchAll(/background-image:\s*url\(([^)]+)\)/g)].map((m) => m[1].replace(/['"]/g, ''));

// banners (faixa de patrocinadores abaixo do hero): <a><img></a> com imagens grandes
const banners = $('a')
  .filter((_, a) => $(a).find('img').length && /banner|970x90|900x90|_GIF/i.test(imgSrc($(a).find('img')[0])))
  .map((_, a) => ({ href: a.attribs.href, img: local(imgSrc($(a).find('img')[0])), alt: $(a).find('img').attr('alt') || '' }))
  .get();

// cards de curso em destaque: links de /cursos/ que envolvem uma imagem (o título vem dos dados do curso)
const seen = new Set();
const cards = $('a[href*="/cursos/"]')
  .filter((_, a) => $(a).find('img').length)
  .map((_, a) => ({ href: a.attribs.href.replace(ORIGIN, ''), img: local(imgSrc($(a).find('img')[0])) }))
  .get()
  .filter((c) => c.img && !seen.has(c.href) && seen.add(c.href));

// parceiros + selos
const partnersRow = $('.wpb_row').filter((_, e) => $(e).text().includes('Parceiros oficiais')).first();
const partners = partnersRow
  .find('img')
  .map((_, i) => ({ img: local(imgSrc(i)), alt: i.attribs.alt || '' }))
  .get();
const isoRow = $('.wpb_row').filter((_, e) => $(e).text().includes('ISO9001')).first();
const iso = isoRow
  .find('img')
  .map((_, i) => ({ img: local(imgSrc(i)), alt: i.attribs.alt || '', href: $(i).closest('a').attr('href') || '' }))
  .get();

const data = { heroVideo: local(heroVideo), heroPoster: local(heroPoster), parallaxBg: parallaxBg.map(local), banners, cards, partners, iso };
fs.writeFileSync('src/data/home.json', JSON.stringify(data, null, 2));
fs.writeFileSync('_work/media-manifest-home.json', JSON.stringify([...media].map(([url, loc]) => ({ url, local: loc })), null, 2));
console.log(JSON.stringify({ ...data, partners: data.partners.length, banners: data.banners.length }, null, 1).slice(0, 1500), '\nmedia:', media.size);
