import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://buwenzheng.github.io',
  output: 'static',
  build: {
    format: 'directory',
  },
});
