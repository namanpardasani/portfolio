import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://namanpardasani.vercel.app',
  trailingSlash: 'never',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always', format: 'file' },
  integrations: [sitemap({ filter: (p) => !p.includes('404') })],
});
