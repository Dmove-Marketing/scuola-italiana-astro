import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Ajuste `site` para o domínio do projeto (usado em canonical/OG e no sitemap).
export default defineConfig({
  site: 'https://scuolaitalianapizzaioli.com.br',
  output: 'static',
  prefetch: true,
  // URLs do WordPress terminam com "/": mantém igual para não perder SEO
  trailingSlash: 'always',
  build: {
    inlineStylesheets: 'always',
  },
  server: {
    port: 4321,
  },
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
