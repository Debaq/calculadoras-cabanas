import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const paginas = ['index', 'lugar', 'casa-en-A', 'casa-container', 'domo', 'cabana', 'tiny', 'arbol', 'palafito', 'troncos', 'yurta', 'bodega', 'escaleras', 'muebles', 'confort', 'instalaciones', 'huerta', 'calefaccion', 'obra', 'modo-obra', 'mantencion', 'elige', 'con-lo-que-hay', 'resumen'];
/** Pestañas y paneles de la derecha, iguales en todas las casas: `<!-- paneles casa="domo" propio="" -->`. */
const paneles = (): Plugin => ({
  name: 'paneles-comunes',
  transformIndexHtml: { order: 'pre', handler: html => html.replace(/<!-- paneles casa="(.*?)" propio="(.*?)" -->/, (_, casa, propio) => readFileSync(new URL('src/comun/paneles.html', import.meta.url), 'utf8').replaceAll('{{casa}}', casa).replaceAll('{{propio}}', propio)) }
});
/** Versión a la vista y actualización, en todas las páginas; el menú de etapas, en todas menos la portada. */
const version = (): Plugin => ({ name: 'aviso-version', transformIndexHtml: { order: 'pre', handler: html => html.replace('</body>', `<script type="module" src="/src/comun/version.ts"></script>\n${html.includes('class="volver"') ? '<script type="module" src="/src/comun/flujo.ts"></script>\n' : ''}</body>`) } });
const git = (q: string) => { try { return execSync(`git log -1 --date=format:%d-%m-%Y --format=${q}`).toString().trim() } catch { return '' } };
export default defineConfig({
  define: { VERSION: JSON.stringify({ commit: git('%h'), fecha: git('%cd') }) },
  base: './',
  build: { target: 'es2022', rollupOptions: { input: paginas.map(p => p + '.html') } },
  plugins: [paneles(), version(), VitePWA({
    registerType: 'autoUpdate', injectRegister: false, includeAssets: ['icono.svg', 'icono-180.png'],
    workbox: { globPatterns: ['**/*.{html,js,css,svg,png,webmanifest}'], navigateFallback: null, cleanupOutdatedCaches: true, skipWaiting: true, clientsClaim: true },
    manifest: {
      name: 'Calculadoras de cabañas', short_name: 'Cabañas', description: 'Planos, materiales, costos y confort para casas en A, containers, domos, cabañas, tiny houses, yurtas, palafitos y casas en el árbol.', lang: 'es', start_url: './', scope: './', display: 'standalone', background_color: '#e7e9f1', theme_color: '#25294a',
      icons: [{ src: 'icono-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icono-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icono-mascara.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
    }
  })]
});
