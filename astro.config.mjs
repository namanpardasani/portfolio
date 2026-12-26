import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://namanpardasani.vercel.app',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always' },
});
