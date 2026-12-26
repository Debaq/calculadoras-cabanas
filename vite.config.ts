import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const paginas = ['index', 'lugar', 'casa-en-A', 'casa-container', 'domo', 'cabana', 'tiny', 'arbol', 'palafito', 'troncos', 'yurta', 'escaleras', 'confort', 'instalaciones', 'huerta', 'obra'];
/** Pestañas y paneles de la derecha, iguales en todas las casas: `<!-- paneles casa="domo" propio="" -->`. */
const paneles = (): Plugin => ({
  name: 'paneles-comunes',
  transformIndexHtml: { order: 'pre', handler: html => html.replace(/<!-- paneles casa="(.*?)" propio="(.*?)" -->/, (_, casa, propio) => readFileSync(new URL('src/comun/paneles.html', import.meta.url), 'utf8').replaceAll('{{casa}}', casa).replaceAll('{{propio}}', propio)) }
});
/** Aviso de versión nueva, en todas las páginas. */
const version = (): Plugin => ({ name: 'aviso-version', transformIndexHtml: { order: 'pre', handler: html => html.replace('</body>', '<script type="module" src="/src/comun/version.ts"></script>\n</body>') } });
export default defineConfig({
  base: './',
  build: { target: 'es2022', rollupOptions: { input: paginas.map(p => p + '.html') } },
  plugins: [paneles(), version(), VitePWA({
    registerType: 'prompt', injectRegister: false, includeAssets: ['icono.svg', 'icono-180.png'],
    workbox: { globPatterns: ['**/*.{html,js,css,svg,png,webmanifest}'], navigateFallback: null, cleanupOutdatedCaches: true },
    manifest: {
      name: 'Calculadoras de cabañas', short_name: 'Cabañas', description: 'Planos, materiales, costos y confort para casas en A, containers, domos, cabañas, tiny houses, yurtas, palafitos y casas en el árbol.', lang: 'es', start_url: './', scope: './', display: 'standalone', background_color: '#e7e9f1', theme_color: '#25294a',
      icons: [{ src: 'icono-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icono-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icono-mascara.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
    }
  })]
});
