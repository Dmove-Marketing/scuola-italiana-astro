// Dados globais do site (menu, rodapé, contato). Fonte: header/footer do WordPress atual.

export interface NavItem {
  label: string;
  href?: string;
  children?: NavItem[];
}

export const nav: NavItem[] = [
  {
    label: 'Escola',
    children: [
      { label: 'Sobre nós', href: '/a-escola/sobre-nos/' },
      {
        label: 'Localizações',
        children: [
          { label: 'Nossas unidades', href: '/localizacoes/as-nossas-localizacoes/' },
          { label: 'Nossas sedes no exterior', href: '/localizacoes/os-nossos-escritorios-no-estrangeiro/' },
        ],
      },
      { label: 'Parceiros', href: '/parceiros/' },
      { label: 'Certificações', href: '/a-escola/certificacoes/' },
      { label: 'F.A.Q.', href: '/a-escola/f-a-q/' },
    ],
  },
  {
    label: 'Nossos cursos',
    href: '/cursos/',
    children: [
      { label: 'Curso Pizzaiolo Profissional', href: '/cursos/curso-pizzaiolo-profissional/' },
      { label: 'Especialização Pizza Napoletana', href: '/cursos/especializacao-pizza-napoletana/' },
      {
        label: 'Especialização Pala, Pinsa, Teglia, Focaccia e Padellino',
        href: '/cursos/especializacao-pala-pinsa-teglia-focaccia-padellino/',
      },
      { label: 'Experiência Pizza Lovers', href: '/cursos/experiencia-pizza-lovers/' },
      { label: 'Alta Formazione', href: '/cursos/alta-formazione/' },
    ],
  },
  { label: 'Colaborações', href: '/colaboracoes/' },
  {
    label: 'Equipe',
    children: [
      { label: 'Equipe', href: '/a-escola/pessoal/' },
      { label: 'Instrutores', href: '/a-escola/instrutores/' },
    ],
  },
  { label: 'Consultoria', href: '/consultoria/' },
  { label: 'Notícias', href: '/category/sem-categoria/' },
  { label: 'Contato', href: '/a-escola/contacto/' },
];

// Idiomas (WPML): cada idioma é outro domínio do grupo.
export const languages = [
  { code: 'pt-br', label: 'Português (Brasil)', href: '/', flag: '/images/flags/pt-br.svg' },
  { code: 'it', label: 'Italiano', href: 'https://scuolaitalianapizzaioli.it/', flag: '/images/flags/it.svg' },
  { code: 'en', label: 'English', href: 'https://scuolaitalianapizzaioli.com/', flag: '/images/flags/en.svg' },
  { code: 'fr', label: 'Français', href: 'https://scuolaitalianapizzaioli.fr/', flag: '/images/flags/fr.svg' },
  { code: 'hr', label: 'Hrvatski', href: 'https://scuolaitalianapizzaioli.hr/', flag: '/images/flags/hr.svg' },
  { code: 'pl', label: 'Polski', href: 'https://wloskaszkolapizzy.pl/', flag: '/images/flags/pl.svg' },
  { code: 'pt', label: 'Português (Portugal)', href: 'https://scuolaitalianapizzaioli.pt/', flag: '/images/flags/pt.svg' },
  { code: 'es', label: 'Español', href: 'https://scuolaitalianapizzaioli.es/', flag: '/images/flags/es.svg' },
];

export const footerLinks = {
  useful: [
    { label: 'Sobre nós', href: '/a-escola/sobre-nos/' },
    { label: 'Instrutores', href: '/a-escola/instrutores/' },
    { label: 'Consultoria', href: '/consultoria/' },
    { label: 'F.A.Q.', href: '/a-escola/f-a-q/' },
    { label: 'Informações sobre o serviço', href: '/informacoes-sobre-o-servico/' },
    { label: 'Assine a Newsletter!', href: '/#newsletter' },
  ],
  courses: [
    { label: 'Curso Pizzaiolo Profissional', href: '/cursos/curso-pizzaiolo-profissional/' },
    { label: 'Especialização Pizza Napoletana', href: '/cursos/especializacao-pizza-napoletana/' },
    {
      label: 'Especialização Pala, Pinsa, Teglia, Focaccia e Padellino',
      href: '/cursos/especializacao-pala-pinsa-teglia-focaccia-padellino/',
    },
    { label: 'Experiência Pizza Lovers', href: '/cursos/experiencia-pizza-lovers/' },
    { label: 'Alta Formazione', href: '/cursos/alta-formazione/' },
  ],
};

export const company = {
  name: 'SCUOLA ITALIANA PIZZAIOLI SRL',
  vat: '02957980341',
  address: ['Rua Rosa Ceronato Durigan 540', '82.025-210 / Curitiba, PR'],
  email: 'info@scuolaitalianapizzaioli.com.br',
  phone: '+55 41 9104-8955',
  phoneHref: 'tel:+5541991048955',
  whatsapp: 'https://wa.me/5541991048955',
  social: [
    { label: 'facebook', href: 'https://www.facebook.com/scuolaitalianapizzaiolibrasil/?locale=pt_BR' },
    { label: 'linkedin', href: 'https://www.linkedin.com/company/le-5-stagioni-academy-brasil/' },
    { label: 'youtube', href: 'https://www.youtube.com/channel/UCNe2F6q6xiCNagtkcptGklg' },
    { label: 'instagram', href: 'https://www.instagram.com/scuola_italiana_pizzaioli_br' },
  ],
  legal: [
    { label: 'Termos e condições', href: '/termos-e-condicoes/' },
    { label: 'Política de privacidade', href: 'https://scuolaitalianapizzaioli.com/privacy-policy/' },
    { label: 'Política de cookies', href: 'https://scuolaitalianapizzaioli.com/cookie-policy/' },
  ],
};
