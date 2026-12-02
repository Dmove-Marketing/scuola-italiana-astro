// Cursos convertidos do WordPress (src/data/courses/*.json) + helpers de datas das turmas.
export interface Course {
  url: string;
  title: string;
  description: string;
  ogImage: string;
  name: string;
  location: string;
  image: string;
  turmas: string[];
  html: string;
}

const files = import.meta.glob<Course>('./courses/*.json', { eager: true, import: 'default' });
export const courses: Course[] = Object.values(files);
export const courseByUrl = (url: string) => courses.find((c) => c.url === url);

export interface Turma {
  label: string;
  city: string;
  start: Date;
  end: Date;
}

/** "São Paulo/SP - 25/01 a 29/01/2027" -> { city: 'São Paulo/SP', start, end } */
export function parseTurma(label: string): Turma | null {
  const m = label.match(/^(.*?)\s*[-–]\s*(\d{2})\/(\d{2})(?:\/(\d{4}))?\s*a\s*(\d{2})\/(\d{2})\/(\d{4})/);
  if (!m) return null;
  const [, city, d1, m1, y1, d2, m2, y2] = m;
  const end = new Date(+y2, +m2 - 1, +d2);
  const startYear = y1 ? +y1 : +m1 > +m2 ? +y2 - 1 : +y2;
  return { label, city: city.trim(), start: new Date(startYear, +m1 - 1, +d1), end };
}

export function turmasOf(c: Course): Turma[] {
  return c.turmas.map(parseTurma).filter((t): t is Turma => !!t);
}

/** Próxima turma que ainda não começou (data do build). */
export function nextTurma(c: Course, from = new Date()): Turma | undefined {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  return turmasOf(c)
    .filter((t) => t.start >= today)
    .sort((a, b) => +a.start - +b.start)[0];
}

export const fmtDate = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
