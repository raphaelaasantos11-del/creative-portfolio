import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Uma seção por arquivo: <!-- @secao tunel --> no index.html vira o conteúdo de src/sections/tunel.html
// (vale dentro das próprias seções: o wordmark, src/sections/marca.html, entra assim na nav, no hero e no rodapé).
const MARCA = /<!--\s*@secao\s+([\w-]+)\s*-->/g;
const inclui = (html) =>
  html.replace(MARCA, (_, nome) => inclui(readFileSync(resolve(import.meta.dirname, `src/sections/${nome}.html`), 'utf8')));
const secoes = () => ({
  name: 'secoes',
  transformIndexHtml: { order: 'pre', handler: inclui },
  handleHotUpdate({ file, server }) {
    if (file.includes('/src/sections/') && file.endsWith('.html')) server.ws.send({ type: 'full-reload' });
  },
});

export default defineConfig({
  plugins: [secoes()],
  // base relativa: o dist/ abre em qualquer pasta da hospedagem, não só na raiz do domínio
  base: './',
  server: { port: 5184, strictPort: true },
  preview: { port: 5184, strictPort: true },
  // o Three.js sozinho passa de 500 kB: o aviso de tamanho só vem acima de 800 kB
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 800 },
});
