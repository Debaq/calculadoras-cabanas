// Uso: node test/offline.mjs URL — instala el service worker, corta la red y abre todas las páginas.
import { chromium } from 'playwright-core';
const u = process.argv[2], b = await chromium.launch({ executablePath: '/usr/bin/chromium' }), c = await b.newContext(), p = await c.newPage(); let mal = 0;
await p.goto(u + '/'); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await c.setOffline(true);
for (const x of ['', 'index.html', 'casa-en-A.html', 'casa-container.html', 'domo.html', 'cabana.html', 'tiny.html', 'arbol.html', 'confort.html', 'palafito.html', 'troncos.html', 'yurta.html', 'bodega.html', 'mantencion.html', 'resumen.html', 'escaleras.html', 'muebles.html', 'obra.html', 'instalaciones.html', 'huerta.html', 'calefaccion.html', 'elige.html', 'con-lo-que-hay.html', 'modo-obra.html']) { try { await p.goto(`${u}/${x}`); await p.waitForTimeout(300); console.log('sin red', x || '/', '→', await p.title(), await p.evaluate(() => document.body.innerText.length)) } catch (e) { mal++; console.log('FALLA', x, e.message) } }
await b.close(); process.exit(mal);
