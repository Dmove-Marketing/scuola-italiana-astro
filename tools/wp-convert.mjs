// Converte o HTML bruto extraído do WordPress (_work/raw/*.json) em conteúdo limpo para o Astro.
//
//   node tools/wp-convert.mjs
//
// Saídas:
//   src/data/pages/<slug>.json    páginas institucionais (meta + html limpo)
//   src/data/courses/<slug>.json  cursos
//   src/data/news/<slug>.json     notícias (+ src/data/news-index.json, ordenado por data)
//   _work/media-manifest.json     URLs de mídia (wp-content/uploads) que precisam ser baixadas
//
// Regras: remove wrappers do WPBakery/Salient, formulários CF7 viram <form> simples,
// links internos ficam relativos, imagens apontam para /wp/<caminho em uploads>.
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const RAW = '_work/raw';
const ORIGIN = 'https://scuolaitalianapizzaioli.com.br';
const OUT = 'src/data';
const media = new Map(); // url absoluta -> caminho local (/wp/...)

// slugs de curso duplicados: a versão "-2" é a completa; a URL pública é a sem sufixo
const COURSE_ALIASES = {
  '/cursos/especializacao-a-pizza-segundo-roma-2/': '/cursos/especializacao-a-pizza-segundo-roma/',
  '/cursos/especializacao-pizza-gourmet-finger-food-2/': '/cursos/especializacao-pizza-gourmet-finger-food/',
};

const text = (s) => (s || '').replace(/\s+/g, ' ').trim();
const read = (f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8'));

/** Registra uma mídia e devolve o caminho local. */
function localMedia(url) {
  let u;
  try {
    u = new URL(url.replace(/&amp;/g, '&'), ORIGIN);
  } catch {
    return url;
  }
  if (u.origin !== ORIGIN || !u.pathname.includes('/wp-content/uploads/')) return url;
  const rel = decodeURIComponent(u.pathname.split('/wp-content/uploads/')[1]);
  const local = '/wp/' + rel;
  media.set(u.origin + u.pathname, local);
  return local;
}

// links que dão 404 no WordPress atual -> destino equivalente na réplica
const DEAD_LINKS = {
  '/torne-se-o-pizzaiolo-do-futuro-cursos/': '/cursos/curso-pizzaiolo-profissional/',
  '/aperfeicoa-as-tuas-competencias-cursos-de-formacao-avancada/': '/cursos/',
};

function rewriteHref(href) {
  if (!href) return href;
  href = href.replace(/&amp;/g, '&');
  if (/^(mailto:|tel:|#)/.test(href)) return href;
  let u;
  try {
    u = new URL(href, ORIGIN);
  } catch {
    return href;
  }
  if (u.origin === ORIGIN) {
    if (u.pathname.includes('/wp-content/uploads/')) return localMedia(u.href);
    const p = DEAD_LINKS[u.pathname] || COURSE_ALIASES[u.pathname] || u.pathname;
    return p + u.hash;
  }
  return href;
}

const KEEP_CLASS = /^(sip-|col$|num$|lbl$|has-img$|grid$|cols-\d$|align(left|right|center|none)$|btn$|is-light$|is-outline$|hl$|site-form$|row-section$|bg-\w+$)/;
const KEEP_ATTR = new Set(['href', 'src', 'alt', 'width', 'height', 'title', 'target', 'rel', 'colspan', 'rowspan', 'allow', 'allowfullscreen', 'frameborder', 'controls', 'poster', 'name', 'type', 'placeholder', 'required', 'value', 'for', 'id', 'loading', 'checked']);

/**
 * Limpa um nó do cheerio in-place. `ctx.forms` conta formulários encontrados.
 */
function clean($, $root) {
  // 1) lixo
  $root
    .find(
      'script, style, noscript, svg, .nectar-social, .nectar-sharing, .comments-section, #breadcrumbs, .yoast, .divider-wrap, .vc_empty_space, .screen-reader-text, .screen-reader-response, .wpcf7-response-output, .row-bg-wrap, .nectar-scribble, .woocommerce-notices-wrapper, #respond, .hidden-social-img, .post-meta, .wpcf7-spinner, .iubenda-cs-preferences-link',
    )
    .remove();
  $root.find('input[type=hidden]').remove();
  // texto-reserva do <video> do WordPress (link com a URL do arquivo)
  $root.find('video a, video .wp-video-shortcode > a').remove();

  // 2) formulários do Contact Form 7 -> <form> simples
  $root.find('.wpcf7').each((_, el) => {
    const $f = $(el).find('form').first();
    $f.find('.wpcf7-form-control-wrap').each((__, w) => $(w).replaceWith($(w).contents()));
    $f.removeAttr('action').removeAttr('method').removeAttr('novalidate').attr('class', 'site-form');
    $(el).replaceWith($f);
  });

  // 3) imagens
  $root.find('img').each((_, el) => {
    const $i = $(el);
    let src = $i.attr('data-nectar-img-src') || $i.attr('data-lazy-src') || $i.attr('data-src') || $i.attr('src') || '';
    if (src.startsWith('data:') || /gravatar|\/flags\//.test(src)) return $i.remove();
    $i.attr('src', localMedia(src));
    $i.attr('loading', 'lazy');
    $i.removeAttr('srcset').removeAttr('sizes');
  });
  // vídeos locais
  $root.find('video, source').each((_, el) => {
    const s = $(el).attr('src');
    if (s) $(el).attr('src', localMedia(s));
  });

  // 4) links
  $root.find('a[href]').each((_, el) => {
    const $a = $(el);
    $a.attr('href', rewriteHref($a.attr('href')));
    const h = $a.attr('href');
    // páginas /sede/... (detalhe de unidades) ainda não foram importadas: remove o link "Vai"
    if (h.startsWith('/sede/')) return $a.remove();
    if (/^https?:/.test(h)) $a.attr({ target: '_blank', rel: 'noopener noreferrer' });
    if ($a.is('.nectar-button, .vc_btn3, .btn, [class*="button"]')) $a.addClass('btn');
  });

  // 5) colunas do WPBakery -> grid (as colunas mantêm a classe "col" para não serem desembrulhadas)
  $root.find('.wpb_column, .vc_column_container').addClass('col');
  $root.find('.sip-course-highlights > div, .sip-two-col > div').addClass('col');
  $root.find('.row_col_wrap_12, .row_col_wrap_12_inner').each((_, el) => {
    const cols = $(el).children('.wpb_column, .vc_column_container');
    if (cols.length >= 2) $(el).addClass('grid cols-' + Math.min(cols.length, 4));
  });

  // 6) atributos: whitelist
  $root.find('*').each((_, el) => {
    const attrs = el.attribs || {};
    for (const name of Object.keys(attrs)) {
      if (name === 'class') {
        const keep = attrs.class.split(/\s+/).filter((c) => KEEP_CLASS.test(c));
        keep.length ? (attrs.class = keep.join(' ')) : delete attrs.class;
      } else if (!KEEP_ATTR.has(name)) delete attrs[name];
    }
  });

  // 7) desembrulha wrappers sem classe (div/span/section/article) — de dentro para fora
  for (let pass = 0; pass < 12; pass++) {
    const w = $root.find('div:not([class]), span:not([class]), section:not([class]), article:not([class]), header:not([class]), footer:not([class])');
    if (!w.length) break;
    w.each((_, el) => $(el).replaceWith($(el).contents()));
  }
  // divs que só têm um filho-bloco e nenhuma classe útil já foram desembrulhados; limpa vazios
  $root.find('p, div, li, h1, h2, h3, h4, h5, h6, strong, em, b, i, span, a').each((_, el) => {
    const $e = $(el);
    if (!$e.children('img, video, iframe, input, select, textarea, button').length && !text($e.text()).replace(/ /g, '')) $e.remove();
  });
  return $root;
}

function html($, $root) {
  return $root
    .html()
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/>\s+</g, '><')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

const slugOf = (url) => decodeURIComponent(url).replace(/^\/|\/$/g, '').replace(/\//g, '__') || 'home';
const write = (dir, slug, data) => {
  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  fs.writeFileSync(path.join(OUT, dir, slug + '.json'), JSON.stringify(data, null, 2));
};

// ---------- páginas institucionais ----------
const INSTITUTIONAL_SKIP = new Set(['/', '/cursos/', '/category/sem-categoria/']); // têm template próprio
let nPages = 0;
for (const f of fs.readdirSync(RAW).filter((f) => f.startsWith('inst__'))) {
  const d = read(f);
  if (INSTITUTIONAL_SKIP.has(d.url)) continue;
  const $ = cheerio.load(d.html, null, false);
  // remove o rodapé global repetido em todas as páginas e o cabeçalho
  $('.nectar-global-section.before-footer, #footer-outer, #header-outer, #page-header-bg, .page-header-bg-image-wrap').remove();
  const $main = $('.container.main-content').first().length ? $('.container.main-content').first() : $.root();
  const bc = $main.find('#breadcrumbs').first();
  const breadcrumb = bc.length ? bc.find('a').map((_, a) => ({ label: text($(a).text()), href: rewriteHref($(a).attr('href')) })).get() : [];
  clean($, $main);
  write('pages', slugOf(d.url), {
    url: d.url,
    title: d.title,
    description: d.desc,
    ogImage: d.ogImage ? localMedia(d.ogImage) : '',
    breadcrumb,
    html: html($, $main),
  });
  nPages++;
}

// ---------- cursos ----------
let nCourses = 0;
for (const f of fs.readdirSync(RAW).filter((f) => f.startsWith('curso__'))) {
  const d = read(f);
  // a URL sem sufixo é um stub antigo ("fora de estoque"): descartada em favor da versão -2
  if (Object.values(COURSE_ALIASES).includes(d.url)) continue;
  const publicUrl = COURSE_ALIASES[d.url] || d.url;
  const $ = cheerio.load(d.html, null, false);
  const $hero = $('.sip-course-hero').first();
  const $hl = $('.sip-course-highlights-wrap').first();
  const $grid = $('.sip-course-grid').first();
  const turmas = $grid.find('.sip-turmas li').map((_, li) => text($(li).text())).get();
  const wrap = $('<div></div>');
  [$hero, $hl, $grid].forEach(($b) => $b.length && wrap.append($b.clone()));
  clean($, wrap);
  write('courses', slugOf(publicUrl), {
    url: publicUrl,
    title: d.title,
    description: d.desc,
    ogImage: d.ogImage ? localMedia(d.ogImage) : '',
    name: text($hero.find('h1').first().text()),
    location: text($hero.find('.sip-loc').first().text()),
    image: $hero.find('img').first().attr('data-nectar-img-src') || $hero.find('img').first().attr('src') || '',
    turmas,
    html: html($, wrap),
  });
  nCourses++;
}

// ---------- notícias ----------
let nNews = 0;
const index = [];
// resumos editados no WordPress (listagem /category/sem-categoria/ páginas 1..n)
const listedExcerpt = new Map();
for (const f of fs.readdirSync(RAW).filter((f) => /^_list_p\d+\.json$/.test(f))) {
  for (const it of read(f)) if (it.url && it.excerpt) listedExcerpt.set(it.url, it.excerpt);
}
for (const f of fs.readdirSync(RAW).filter((f) => f.startsWith('news__'))) {
  const d = read(f);
  const $ = cheerio.load(d.html, null, false);
  const heroBg = ($('.page-header-bg-image').first().attr('style') || '').match(/url\(["']?([^"')]+)/)?.[1] || $('.page-header-bg-image').first().attr('data-bg-url') || d.ogImage;
  const dateText = text($('.meta-date').first().text()) || '';
  const $content = $('.post-content .content-inner, .post-content').first();
  const title = text($('h1.entry-title').first().text()) || text($('h1').first().text());
  // o conteúdo repete o título como h1 em alguns posts
  $content.find('h1, h2, h3, h4').filter((_, h) => text($(h).text()) === title).first().remove();
  clean($, $content);
  const body = html($, $content);
  // resumo: só parágrafos (blocos separados por espaço), sem repetir o título
  const $b = cheerio.load('<div>' + body + '</div>');
  const plain = $b('p').map((_, p) => text($b(p).text())).get().filter((t) => t && t !== title).join(' ');
  const slug = d.url.replace(/^\/(news|noticias)\//, '').replace(/\/$/, '');
  const entry = {
    url: d.url,
    slug: decodeURIComponent(slug),
    base: d.url.startsWith('/news/') ? 'news' : 'noticias',
    title,
    metaTitle: d.title,
    description: d.desc,
    published: d.published,
    dateLabel: dateText,
    image: heroBg ? localMedia(heroBg) : '',
    // como no WordPress: as primeiras ~30 palavras do texto do post
    excerpt:
      listedExcerpt.get(d.url) ||
      (() => {
        const w = plain.split(' ');
        return w.slice(0, 30).join(' ') + (w.length > 30 ? '…' : '');
      })(),
    html: body,
  };
  write('news', d.url.replace(/^\//, '').replace(/\/$/, '').replace(/\//g, '__'), entry);
  index.push({ ...entry, html: undefined });
  nNews++;
}
index.sort((a, b) => (b.published || '').localeCompare(a.published || ''));
fs.writeFileSync(path.join(OUT, 'news-index.json'), JSON.stringify(index, null, 2));

// ---------- manifesto de mídia ----------
fs.writeFileSync('_work/media-manifest.json', JSON.stringify([...media].map(([url, local]) => ({ url, local })), null, 2));
console.log({ pages: nPages, courses: nCourses, news: nNews, media: media.size });
