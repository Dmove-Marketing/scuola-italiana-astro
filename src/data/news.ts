// Notícias convertidas do WordPress (src/data/news/*.json) — ordenadas da mais recente para a mais antiga.
export interface NewsPost {
  url: string;
  slug: string;
  base: 'news' | 'noticias';
  title: string;
  metaTitle: string;
  description: string;
  published: string;
  dateLabel: string;
  image: string;
  excerpt: string;
  html: string;
}

const files = import.meta.glob<NewsPost>('./news/*.json', { eager: true, import: 'default' });
export const posts: NewsPost[] = Object.values(files).sort((a, b) => (b.published || '').localeCompare(a.published || ''));
export const PAGE_SIZE = 10;

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export function dateLabel(p: NewsPost): string {
  if (p.published) {
    const d = new Date(p.published);
    if (!isNaN(+d)) return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
  return p.dateLabel;
}
